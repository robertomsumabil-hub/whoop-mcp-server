// The judge. It watches both decks many times a second, works out when a
// transition starts and ends, and grades it. No audio or DOM in here.
//
// Each tick receives two deck snapshots:
//  { id, playing, beat, bpm, rate, gain, low, mid, high, lowNow, energyNow,
//    key, shift, title, sync, echo, loop, filter, gridConf }
// beat     position in beats, 0 = the 1 of a phrase
// gain     fader x crossfader x trim, 0-1ish
// low/mid/high  EQ+filter gain of each band
// lowNow/energyNow  how much bass/energy the song itself has right now, 0-1

const PHRASE = 32;
const AUDIBLE = 0.06;

// Tempo relation: 1, or 2 / 0.5 when one song runs double-time.
function tempoRatio(a, b) { const r = b / a; return r > 1.6 ? 2 : r < 0.62 ? 0.5 : 1; }

// Signed beat error in ms. Positive: deck B is late.
function beatError(A, B) {
  const r = tempoRatio(A.bpm, B.bpm);
  const d = r === 1 ? wrap(A.beat - B.beat) : r === 2 ? wrap(2 * A.beat - B.beat) : wrap(A.beat - 2 * B.beat);
  return d * 60000 / Math.max(A.bpm, B.bpm);
}
// Distance between the phrase counters, in beats, -16..16. A looping deck has no
// phrase of its own, so it only has to agree within the length of its loop.
// When one song runs double-time, its beats are the ones that count.
const phraseOffset = (A, B) => { const r = tempoRatio(A.bpm, B.bpm), a = r === 2 ? 2 : 1, b = r === 0.5 ? 2 : 1; return wrap(Math.round(A.beat * a - B.beat * b), Math.min(PHRASE, A.loop * a || PHRASE, B.loop * b || PHRASE)); };

const beatPoints = ms => { ms = Math.abs(ms); return ms <= 9 ? 100 : ms <= 18 ? lerp(100, 88, (ms - 9) / 9) : ms <= 30 ? lerp(88, 62, (ms - 18) / 12) : ms <= 60 ? lerp(62, 12, (ms - 30) / 30) : 0; };
function phrasePoints(off) {
  const o = Math.abs(off);
  if (o === 0) return 100; if (o === 16) return 84; if (o === 8) return 66;
  if (o % 4 === 0) return 46; return o % 2 === 0 ? 20 : 6;
}
const audible = d => (d.playing ? d.gain * Math.max(d.low, d.mid, d.high) : 0);
const bassOf = d => (d.playing ? clamp(d.gain, 0, 1.2) * d.low * d.lowNow : 0);
const WEIGHTS = { beat: 32, phrase: 20, bass: 20, key: 16, level: 12 };
const PART_NAMES = { beat: 'Beatmatch', phrase: 'Phrasing', bass: 'Bass swap', key: 'Harmony', level: 'Volume' };

class Judge {
  constructor() { this.reset(); }
  reset() { this.solo = -1; this.mix = null; this.gone = 0; this.out = null; this.live = null; this.silence = 0; this.soloLevel = 1; }

  tick(dt, decks) {
    const ev = [], a = [audible(decks[0]) > AUDIBLE, audible(decks[1]) > AUDIBLE];
    const both = decks[0].playing && decks[1].playing;
    this.live = both ? { ms: beatError(decks[0], decks[1]), phrase: phraseOffset(decks[0], decks[1]), clash: Math.min(bassOf(decks[0]), bassOf(decks[1])) } : null;

    if (a[0] || a[1]) { if (this.silence > 0.35 && this.solo >= 0) ev.push({ type: 'air', seconds: this.silence }); this.silence = 0; }
    else if (this.solo >= 0) { this.silence += dt; }

    if (this.mix) {
      const m = this.mix, from = m.from, to = 1 - from;
      if (a[from] && a[to]) { this.gone = 0; this.sample(dt, decks); }
      else {
        this.gone += dt;
        if (this.gone > 0.3 || (!a[from] && !a[to])) {
          this.mix = null; this.gone = 0;
          if (a[to] || (!a[from] && m.lead > 0.5)) { ev.push({ type: 'mix', result: this.gradeBlend(m, decks[to]) }); this.solo = to; this.soloLevel = decks[to].gain; }
          else ev.push({ type: 'bail', from, beats: m.beats });
        }
      }
      return ev;
    }
    if (a[0] && a[1]) {
      const from = this.solo >= 0 ? this.solo : audible(decks[0]) >= audible(decks[1]) ? 0 : 1;
      this.mix = this.start(from, decks); this.sample(dt, decks); ev.push({ type: 'start', from });
      return ev;
    }
    const now = a[0] ? 0 : a[1] ? 1 : -1;
    if (now >= 0 && this.solo >= 0 && now !== this.solo && this.out) ev.push({ type: 'mix', result: this.gradeCut({ ...this.out, beat: this.out.beat + dt * this.out.bpm / 60 }, decks[now], this.outGap || 0) }); // the last look at the old deck is one frame old
    if (now >= 0) { this.solo = now; this.out = { ...decks[now] }; this.outGap = 0; this.soloLevel = lerp(this.soloLevel, decks[now].gain, 0.02); }
    else { this.outGap = (this.outGap || 0) + dt; if (this.out && this.outGap > 4) this.out = null; }
    return ev;
  }

  start(from, decks) {
    const A = decks[from], B = decks[1 - from];
    return { from, A: { ...A }, B: { ...B }, at: A.beat, beats: 0, secs: 0, w: 0, beatSum: 0, late: 0, phr: new Map(), clash: 0, hollow: 0, dip: 0, bump: 0, ref: Math.max(0.3, A.gain), trace: [], next: 0, lead: 0, swap: null, sync: false, used: {}, key: 0, keyW: 0, keyInfo: null, echo: false, gridConf: Math.min(A.gridConf ?? 1, B.gridConf ?? 1) };
  }

  sample(dt, decks) {
    const m = this.mix, A = decks[m.from], B = decks[1 - m.from], db = dt * A.bpm / 60;
    const ga = audible(A), gb = audible(B), w = Math.min(ga, gb) * db, ms = beatError(A, B);
    m.beats += db; m.secs += dt; m.sync = m.sync || B.sync || A.sync; m.echo = m.echo || A.echo; if (A.echo) m.used.echo = 1; if (A.loop) m.used.loop = 1; if ((A.cross ?? 1) < 0.5) m.used.cross = 1; if (Math.abs((A.filter ?? 0.5) - 0.5) > 0.2) m.used.filter = 1;
    m.w += w; m.beatSum += w * beatPoints(ms); m.late += w * ms;
    const p = phraseOffset(A, B); m.phr.set(p, (m.phr.get(p) || 0) + w);
    const la = bassOf(A), lb = bassOf(B);
    m.clash += db * smooth(0.2, 0.55, Math.min(la, lb));
    if (Math.max(A.lowNow, B.lowNow) > 0.6 && Math.max(la, lb) < 0.15) m.hollow += db;
    const lvl = Math.hypot(ga, gb) / m.ref; m.dip += db * smooth(0.72, 0.4, lvl); m.bump += db * smooth(1.5, 2.1, lvl);
    const k = keyMatch(A.key, B.key, A.shift, B.shift), kw = w * (0.3 + 0.7 * Math.min(A.energyNow, B.energyNow)); m.key += k.score * kw; m.keyW += kw; m.keyInfo = k;
    const lead = gb / (ga + gb + 1e-6); if (m.lead <= 0.5 && lead > 0.5) m.handoff = B.beat; m.lead = lead;
    if (lb > la && lb > 0.3) { if (m.swap == null) m.swap = B.beat; } else if (la > lb * 1.5) m.swap = null;
    m.next -= db; if (m.next <= 0 && m.trace.length < 1200) { m.next += 0.25; m.trace.push([m.beats, ms, ga, gb, la, lb]); }
  }

  gradeBlend(m, B) {
    if (m.beats < 2) return this.gradeCut(m.A, m.B, 0, m);
    const parts = {}, notes = {};
    parts.beat = m.w ? m.beatSum / m.w : 0; const late = m.w ? m.late / m.w : 0;
    notes.beat = Math.abs(late) < 9 && parts.beat > 88 ? 'Kicks landed together.' : `Average ${Math.abs(late).toFixed(0)} ms ${late > 0 ? 'late' : 'early'}${parts.beat < 60 && Math.abs(late) < 25 ? ', drifting both ways' : ''}.`;
    let off = 0, top = -1; for (const [k, v] of m.phr) if (v > top) { top = v; off = k; }
    parts.phrase = phrasePoints(off);
    notes.phrase = off === 0 ? 'Phrases lined up.' : Math.abs(off) === 16 ? 'Half a phrase apart. It works, just less natural.' : off % 4 === 0 ? `Bars matched but phrases were ${Math.abs(off) / 4} bars apart.` : `The 1s were ${Math.abs(off % 4) === 3 ? 1 : Math.abs(off % 4)} beat${Math.abs(off % 4) === 2 ? 's' : ''} apart.`;
    parts.bass = clamp(100 * Math.exp(-Math.max(0, m.clash - 1.5) / 11) - Math.max(0, m.hollow - 8) * 2, 0, 100);
    notes.bass = m.clash > 3 ? `Two basslines fought for ${Math.round(m.clash)} beats.` : m.hollow > 10 ? `No bass at all for ${Math.round(m.hollow)} beats.` : 'One bassline at a time.';
    const longness = smooth(4, 16, m.beats), kv = m.keyW ? m.key / m.keyW : 80; parts.key = lerp(90, kv, longness); notes.key = (m.keyInfo ? m.keyInfo.label : 'Key unknown') + (longness < 0.4 ? ', but too short to matter.' : '.');
    const end = B.gain / m.ref, jump = Math.abs(20 * Math.log10(clamp(end, 0.05, 20)));
    parts.level = clamp(100 - m.dip * 9 - m.bump * 6 - Math.max(0, jump - 2) * 9, 0, 100);
    notes.level = m.dip > 2 ? 'The room went quiet in the middle.' : jump > 4 ? `Came out ${jump.toFixed(0)} dB ${end > 1 ? 'louder' : 'quieter'}.` : m.bump > 3 ? 'Both channels ran hot together.' : 'Level held steady.';
    if (m.swap != null) { const s = Math.abs(wrap(m.swap, 4)), onPhrase = Math.abs(wrap(m.swap, 16)) < 0.6; if (onPhrase) { parts.bass = Math.min(100, parts.bass + 6); if (parts.bass > 80) notes.bass = 'Bass swapped right on the phrase.'; } else if (s > 0.8 && parts.bass > 70) notes.bass += ' Next time swap it on the 1.'; }
    if (m.echo) { parts.beat = Math.max(parts.beat, 70); }
    return this.finish('Blend', m, parts, notes, B, { late, phraseOff: off, clash: m.clash, swap: m.swap });
  }

  // How the blend in progress would score if it carried on like this. For the live meter only.
  peek(decks) { const m = this.mix; if (!m || m.beats < 3 || !m.w) return null; const B = decks[1 - m.from], r = this.gradeBlend({ ...m }, { ...B, gain: Math.max(B.gain, m.ref) }); return { score: r.score, parts: r.parts, beats: r.beats, worst: r.worst }; }

  // A hard cut has no overlap, so it lives or dies on timing.
  gradeCut(A, B, gap, m) {
    const parts = {}, notes = {}, spb = 60 / A.bpm, abeat = A.beat + gap / spb, err = wrap(abeat - B.beat) * spb * 1000, silence = Math.max(0, gap - 0.03);
    parts.beat = gap < 2.5 ? beatPoints(err * 0.8) : 20; notes.beat = Math.abs(err) < 14 ? 'The beat never broke.' : `The beat jumped ${Math.abs(err).toFixed(0)} ms.`;
    // Dead on the 1 is full marks. A hand that is a little late loses points bit by bit, not all at once.
    const land = b => Math.max(12, ...[[32, 100], [16, 88], [4, 70], [1, 42]].map(([n, top]) => { const d = Math.abs(wrap(b, n)); return d < 0.3 ? top : lerp(top, 12, clamp((d - 0.3) / 0.7)); })), slip = wrap(abeat, 16);
    parts.phrase = (land(abeat) + land(B.beat)) / 2; notes.phrase = parts.phrase > 85 ? 'Cut on the phrase.' : Math.abs(slip) < 1 && Math.abs(slip) >= 0.3 ? `Cut ${Math.abs(slip).toFixed(1)} of a beat ${slip > 0 ? 'late' : 'early'}.` : parts.phrase > 60 ? 'Cut on the bar, not the phrase.' : 'Cut in the middle of a bar.';
    parts.bass = 100; notes.bass = 'No overlap, so no clash.'; const k = keyMatch(A.key, B.key, A.shift, B.shift); parts.key = lerp(86, k.score, 0.35); notes.key = k.label + '.';
    const jump = Math.abs(20 * Math.log10(clamp(B.gain / Math.max(0.1, A.gain), 0.05, 20)));
    parts.level = clamp(100 - silence * 70 - Math.max(0, jump - 2) * 9, 0, 100); notes.level = silence > 0.25 ? `${silence.toFixed(1)} s of silence.` : 'No gap.';
    const mm = m || { A, B, from: A.id, beats: 0, trace: [], used: { echo: A.echo ? 1 : 0 }, sync: B.sync, gridConf: Math.min(A.gridConf ?? 1, B.gridConf ?? 1) };
    return this.finish('Cut', mm, parts, notes, B, { late: err, phraseOff: 0, clash: 0 });
  }

  finish(kind, m, parts, notes, B, extra) {
    let sum = 0, w = 0; for (const k in WEIGHTS) { parts[k] = Math.round(clamp(parts[k], 0, 100)); sum += parts[k] * WEIGHTS[k]; w += WEIGHTS[k]; }
    // One bad habit should show, so the weakest part drags the average down.
    let score = 0.75 * sum / w + 0.25 * Math.min(...Object.values(parts));
    // A train wreck is a train wreck however good the EQ was.
    if (parts.beat < 55) score = Math.min(score, 38 + parts.beat * 0.45);
    if (parts.phrase < 25) score = Math.min(score, 64);
    score = Math.round(score);
    const worst = Object.keys(WEIGHTS).map(k => [k, (100 - parts[k]) * WEIGHTS[k]]).sort((x, y) => y[1] - x[1])[0];
    return { kind, score, grade: gradeOf(score), parts, notes, tip: worst[1] < 260 ? 'Nothing to fix. Do it again without the beat meter.' : tipFor(worst[0], parts, extra, kind), worst: worst[0], beats: Math.round(m.beats), trace: m.trace, from: m.A.title, to: B.title, fromId: m.A.trackId, toId: B.trackId, fromDeck: m.from ?? 0, sync: !!m.sync, used: m.used || {}, shaky: m.gridConf < 0.3, extra };
  }
}

function tipFor(part, parts, x, kind) {
  if (part === 'beat') {
    if (kind === 'Cut') return 'Start the new track exactly on the 1. Hold cue, count 4, release as the old track hits its next 1.';
    return Math.abs(x.late) > 14 ? `The new track ran ${x.late > 0 ? 'behind. Push its jog wheel forward' : 'ahead. Drag its jog wheel back'} in your headphones before you touch the fader.` : 'The tempos were not quite equal, so it slid apart. Fix the tempo slider first, then nudge.';
  }
  if (part === 'phrase') return kind === 'Cut' ? 'Wait for the phrase counter to reach bar 1, then cut.' : 'Press play on the new track when the playing track\u2019s phrase counter rolls back to bar 1.';
  if (part === 'bass') return x.clash > 3 ? 'Start the new track with its low EQ fully down. On a phrase change, bring it up while you take the other one out.' : 'You left the room with no low end. Swap the basses in one move instead of cutting both.';
  if (part === 'key') return 'Pick a track one step away on the key wheel (8A goes to 7A, 9A or 8B), or mix over drums only.';
  return 'Raise the new fader before you lower the old one, and match the trims so both channel meters peak the same.';
}
