// The blend guide. Each technique is a short score of moves, timed in beats
// from the moment the new track starts. The guide checks the setup, counts you
// in, says what your hands should do, and marks every move. No DOM in here.
//
// move: [at, length, who, control, target, short label, spoken line]
//   who      A = the track playing now, B = the one coming in, X = crossfader
//   target   a value to reach, or [from, to] for a slow ride
//   play, echo and loop are button presses

const TECHS = {
  swap: { name: 'Bass swap', len: 48, line: 'Two songs, one bassline. The move behind almost every house mix.', moves: [
    [0, 0, 'B', 'play', 1, 'Play', 'Press play on {B}'], [0, 24, 'B', 'vol', [0, 1], 'Fader up', 'Ride {B}\u2019s fader up, slow and even'],
    [32, 0, 'A', 'low', 0, 'Low out', 'Swap the bass: {A} low down, {B} low to the middle'], [32, 0, 'B', 'low', 0.5, 'Low in', 'Swap the bass: {A} low down, {B} low to the middle'], [32, 16, 'A', 'vol', [1, 0], 'Fader down', 'Take {A} out, slow and even']] },
  long: { name: 'Long melodic blend', len: 80, line: 'Let two melodies breathe together. Anjuna-style, no hurry.', moves: [
    [0, 0, 'B', 'play', 1, 'Play', 'Press play on {B}'], [0, 32, 'B', 'vol', [0, 1], 'Fader up', 'Eight bars to bring {B} up. Barely move it'],
    [32, 0, 'A', 'low', 0, 'Low out', 'Swap the bass: {A} low down, {B} low to the middle'], [32, 0, 'B', 'low', 0.5, 'Low in', 'Swap the bass: {A} low down, {B} low to the middle'], [48, 32, 'A', 'vol', [1, 0], 'Fader down', 'Let {A} go over eight bars']] },
  filter: { name: 'Filter fade', len: 40, line: 'Thin the old track until only the fizz is left, then drop the new one in.', moves: [
    [0, 0, 'B', 'play', 1, 'Play', 'Press play on {B}'], [0, 12, 'B', 'vol', [0, 1], 'Fader up', 'Bring {B} up'], [12, 20, 'A', 'filter', [0.5, 0.92], 'Filter right', 'Turn {A}\u2019s filter right, bit by bit'],
    [32, 0, 'B', 'low', 0.5, 'Low in', 'Drop it: {B} low to the middle'], [32, 8, 'A', 'vol', [1, 0], 'Fader down', 'Take {A} out']] },
  echo: { name: 'Echo out', len: 34, line: 'One button and the old track dissolves. Great when keys do not match.', moves: [
    [0, 0, 'B', 'play', 1, 'Play', 'Press play on {B}'], [0, 24, 'B', 'vol', [0, 1], 'Fader up', 'Ride {B}\u2019s fader up'], [31, 0, 'A', 'echo', 1, 'Echo', 'Press Echo on {A}, one beat before the 1'], [32, 0, 'B', 'low', 0.5, 'Low in', 'And {B} low to the middle']] },
  loop: { name: 'Loop and layer', len: 46, line: 'Freeze eight beats of the old track so it never runs out while you build.', moves: [
    [0, 0, 'B', 'play', 1, 'Play', 'Press play on {B}'], [0, 24, 'B', 'vol', [0, 1], 'Fader up', 'Ride {B}\u2019s fader up'], [16, 0, 'A', 'loop', 1, 'Loop 8', 'Press Loop 8 on {A}'],
    [32, 0, 'A', 'low', 0, 'Low out', 'Swap the bass: {A} low down, {B} low to the middle'], [32, 0, 'B', 'low', 0.5, 'Low in', 'Swap the bass: {A} low down, {B} low to the middle'], [32, 12, 'A', 'vol', [1, 0], 'Fader down', 'Take {A} out']] },
  xfade: { name: 'Crossfader blend', len: 48, side: true, line: 'Leave both faders up. One hand on the crossfader, one on the bass.', moves: [
    [0, 0, 'B', 'play', 1, 'Play', 'Press play on {B}. Nobody hears it yet'], [0, 24, 'X', 'x', [0, 0.5], 'To the middle', 'Crossfader to the middle, slow and even'],
    [32, 0, 'A', 'low', 0, 'Low out', 'Swap the bass: {A} low down, {B} low to the middle'], [32, 0, 'B', 'low', 0.5, 'Low in', 'Swap the bass: {A} low down, {B} low to the middle'], [32, 16, 'X', 'x', [0.5, 1], 'All the way', 'Crossfader the rest of the way to {B}']] },
  cut: { name: 'Cut on the drop', len: 33, side: true, line: 'No blend at all. One flick, exactly on the 1.', moves: [
    [0, 0, 'B', 'play', 1, 'Play', 'Press play on {B}. Nobody hears it yet'], [32, 0, 'X', 'x', 1, 'Flick', 'Flick the crossfader all the way to {B}']] },
};
const PRESS = { play: 1, echo: 1, loop: 1 };
const TIGHT = { play: [0.14, 0.32, 0.7], echo: [0.35, 0.8, 2], loop: [0.6, 1.5, 4], x: [0.16, 0.4, 1], low: [0.7, 1.6, 4] }; // beats: perfect, good, ok
const SNAP = 0.95; // with Sync on, a start this close to the 1 is pulled onto it
const VERDICTS = [['perfect', 100], ['good', 82], ['ok', 55], ['miss', 0]];

class Guide {
  // sync false adds a phrase to lock the beat by hand before anyone hears it.
  constructor(tech, { sync = true, help = 'full' } = {}) { this.def = typeof tech === 'object' ? tech : TECHS[tech]; this.tech = this.def.id || tech; this.sync = sync; this.help = help; this.shift = sync ? 0 : 32; this.len = this.def.len + this.shift; this.misses = 0; this.reset(); }
  // How far from the 1 a start may be. After three misses in a row Sync does more of the work, so nobody gets stuck.
  get reach() { return !this.sync ? 0.5 : this.misses > 2 ? 2.5 : SNAP; }
  reset() {
    this.phase = 'prep'; this.t = -99; this.anchor = null; this.b0 = 0; this.wasB = true; this.accuracy = null; this.list = []; this.todo = null;
    this.moves = this.def.moves.map(([at, len, who, c, to, label, say], i) => ({ i, at: c === 'play' ? at : at + this.shift, len, who, c, from: Array.isArray(to) ? to[0] : null, to: Array.isArray(to) ? to[1] : to, label, say, kind: PRESS[c] ? 'press' : len ? 'ride' : 'set', state: 'wait', w: 0, err: 0, trail: [] }));
    if (!this.sync) this.moves.splice(1, 0, { i: 9, at: 4, len: 27, who: 'B', c: 'lock', label: 'Lock the beat', say: 'In your headphones: nudge {B} until the kicks are one', kind: 'lock', state: 'wait', w: 0, err: 0, trail: [] });
  }
  // Where the new track should be cued so its drop lands on the swap.
  cueBeat(drop) { return drop == null ? 0 : Math.max(0, Math.round(drop / PHRASE) * PHRASE - PHRASE - this.shift); }

  // Everything that must be true before the count-in. `v` is where the control belongs.
  checks(s) {
    const { A, B, x } = s, cut = this.tech === 'cut', side = !!this.def.side, near = (v, t, e = 0.1) => Math.abs(v - t) <= e, L = [];
    const add = (id, ok, text, who, c, v) => L.push({ id, ok: !!ok, text, who, c, v });
    add('A.play', A.playing, 'Press play on {A}', 'A', 'play'); add('A.vol', A.vol > 0.85, '{A} fader up', 'A', 'vol', 1); add('B.load', B.loaded, 'Pick the next song for {B}', 'B', 'load');
    if (A.low != null) add('A.low', near(A.low, 0.5, 0.14), '{A} low in the middle', 'A', 'low', 0.5); add('A.filter', near(A.filter, 0.5, 0.05), '{A} filter in the middle', 'A', 'filter', 0.5);
    add('x', side ? x < 0.04 : near(x, 0.5, 0.12), side ? 'Crossfader all the way to {A}' : 'Crossfader in the middle', 'X', 'x', side ? 0 : 0.5);
    if (B.loaded) {
      add('B.vol', side ? B.vol > 0.85 : B.vol < 0.07, side ? '{B} fader up' : '{B} fader down', 'B', 'vol', side ? 1 : 0); add('B.low', cut ? near(B.low, 0.5, 0.14) : B.low < 0.1, cut ? '{B} low in the middle' : '{B} low all the way down', 'B', 'low', cut ? 0.5 : 0); add('B.filter', near(B.filter, 0.5, 0.05), '{B} filter in the middle', 'B', 'filter', 0.5);
      const r = tempoRatio(A.bpm, B.bpm), d = A.bpm * r - B.bpm; /* the same tempo by luck is not the same as in time */ add('tempo', Math.abs(d) < 0.13 && (!this.sync || B.held !== false), this.sync ? 'Press Sync on {B}' : `Match {B}\u2019s tempo${Math.abs(d) < 0.13 ? '' : `: ${Math.abs(d).toFixed(1)} BPM too ${d > 0 ? 'slow, slide toward +' : 'fast, slide toward \u2212'}`}`, 'B', this.sync ? 'sync' : 'tempo', B.tempoWant);
      if (this.phase !== 'run') add('B.cue', !B.playing && Math.abs(wrap(B.beat, 16)) < 0.3, B.playing ? 'Press Cue on {B} to send it back' : 'Press the first pad on {B} to go to its start', 'B', B.playing ? 'cue' : 'pad1');
    }
    return L;
  }

  tick(dt, s) {
    const ev = [], { A, B } = s, started = B.playing && !this.wasB; this.wasB = B.playing; this.last = s;
    if (this.phase === 'done') return ev;
    if (this.phase !== 'run') {
      this.list = this.checks(s); this.todo = this.list.find(c => !c.ok) || null; const ready = !this.todo || (this.list.every(c => c.ok || c.id === 'B.cue') && started);
      if (started && A.playing) {
        const off = B.startOff ?? wrap(A.beat - B.beat, 16); // whole phrases and half phrases both count as the 1
        if (Math.abs(off) <= this.reach) { this.misses = 0; this.begin(B, this.sync && B.startOff != null ? off : 0); const p = this.moves[0]; this.mark(p, off, ev); }
        else { this.phase = 'missed'; this.missT = 0; this.misses++; ev.push({ type: 'offbeat', beat: Math.floor(mod(A.beat + 0.5, PHRASE)) + 1, off, misses: this.misses }); }
      } else if (this.phase === 'missed') { this.missT += dt * A.bpm / 60; if (!B.playing) this.phase = 'prep'; else if (this.missT > 8 || (this.def.side ? s.x > 0.2 : B.vol > 0.2)) { this.begin(B); this.moves[0].state = 'miss'; this.moves[0].pts = 0; } }
      else if (ready && A.playing) { if (this.anchor == null || A.beat > this.anchor + 0.5 || this.anchor - A.beat > PHRASE + 3) this.anchor = Math.ceil((A.beat + 1.5) / PHRASE) * PHRASE; this.phase = 'count'; this.t = A.beat - this.anchor; }
      else { this.phase = 'prep'; this.anchor = null; this.t = -99; }
      return ev;
    }
    if (!B.playing && !B.touching) { this.reset(); return ev; }
    this.t = B.beat - this.b0; const lag = s.lag || 0; const val = m => (m.who === 'X' ? s.x : (m.who === 'A' ? A : B)[m.c]);
    for (const m of this.moves) {
      if (m.pts != null) continue; const e = this.t - lag - m.at, v = val(m);
      if (m.kind === 'press') { if (v) this.mark(m, e, ev); else if (e > 6) this.mark(m, 99, ev); }
      else if (m.kind === 'set') { if (Math.abs(v - m.to) < 0.13) this.mark(m, e, ev); else if (e > 8) this.mark(m, 99, ev); }
      else if (m.kind === 'lock') { if (e > 0) m.state = 'now'; if (e > m.len - 9 && s.ms != null) { m.w += dt; m.err += dt * Math.abs(s.ms); } if (e > m.len) this.close(m, m.w ? m.err / m.w : 99, [9, 17, 30], ev); }
      else {
        if (e >= 0 && e <= m.len) { m.state = 'now'; const want = this.ideal(m, this.t - lag), w = dt; m.w += w; m.err += w * Math.abs(v - want); if (!m.trail.length || e - m.trail[m.trail.length - 1][0] > 0.25) m.trail.push([e, v]); }
        if (e > m.len + 1.5) { if (Math.abs(v - m.to) > 0.25) m.err += m.w * 0.12; this.close(m, m.w ? m.err / m.w : 1, [0.09, 0.18, 0.32], ev); }
      }
    }
    if (this.moves.every(m => m.pts != null)) this.finish(ev);
    return ev;
  }
  begin(B, off = 0) { this.phase = 'run'; this.b0 = Math.round(B.beat - off); this.t = B.beat - this.b0; this.anchor = null; }
  ideal(m, t = this.t) { return m.from == null ? m.to : lerp(m.from, m.to, clamp((t - m.at) / m.len)); }
  mark(m, e, ev) { this.close(m, Math.abs(e), TIGHT[m.c] || TIGHT.low, ev, e); }
  close(m, x, lim, ev, signed) {
    const k = x <= lim[0] ? 0 : x <= lim[1] ? 1 : x <= lim[2] ? 2 : 3; [m.verdict, m.pts] = VERDICTS[k]; m.state = m.verdict; m.off = signed;
    const word = signed == null || k === 0 ? '' : signed > 0 ? 'late' : 'early'; ev && ev.push({ type: 'move', move: m, verdict: m.verdict, text: k === 0 ? 'Perfect' : k === 1 ? (word ? `Good, a touch ${word}` : 'Good') : k === 2 ? (word ? (word === 'late' ? 'Late' : 'Early') : 'Uneven') : m.kind === 'ride' ? 'Off the line' : word && x < 90 ? `Too ${word}` : 'Missed' });
  }
  // The blend is over, by our count or the judge's. Settle whatever is open.
  finish(ev = []) {
    if (this.phase !== 'run') return ev; for (const m of this.moves) if (m.pts == null) { if (m.kind === 'ride' && m.w > 0) this.close(m, m.err / m.w + Math.max(0, 1 - (this.t - m.at) / m.len) * 0.12, [0.09, 0.18, 0.32], null); else this.close(m, 99, [0, 0, 0], null); }
    this.accuracy = Math.round(this.moves.reduce((a, m) => a + m.pts, 0) / this.moves.length); this.phase = 'done'; ev.push({ type: 'done', accuracy: this.accuracy }); return ev;
  }
  // Where each control should be right now, for the ghost markers.
  targets() {
    const out = []; if (this.phase === 'prep' && this.todo) { const c = this.todo; out.push({ who: c.who, c: c.c, v: c.v, now: true }); return out; }
    if (this.phase === 'missed') return [{ who: 'B', c: 'cue', now: true }]; if (this.phase === 'count') return [{ who: 'B', c: 'play', wait: -this.t, now: this.t > -1 }];
    if (this.phase !== 'run') return out;
    for (const m of this.moves) { if (m.pts != null && m.kind !== 'ride') continue; const d = m.at - this.t; if (m.kind === 'ride') { if (d < 2 && this.t < m.at + m.len + 1.5) out.push({ who: m.who, c: m.c, v: this.ideal(m), now: d <= 0 }); } else if (m.kind === 'lock') { if (d < 0) out.push({ who: 'B', c: 'jog', now: true }); } else if (d < 8) out.push({ who: m.who, c: m.c, v: m.to, wait: d, now: d < 0.5 }); }
    return out;
  }
  // What to say: the thing to do now and the thing after it.
  line() {
    if (this.phase === 'prep') return { now: this.todo ? this.todo.text : 'Setting up', next: '' }; if (this.phase === 'missed') return { now: 'Press Cue on {B}, then catch the next 1', next: '' };
    if (this.phase === 'count') { const w = -this.t; return { now: `Press play on {B} ${w <= 0.4 ? 'now' : w <= 4.05 ? 'in ' + Math.ceil(w) : `in ${Math.ceil(w / 4)} bars`}`, next: '', big: w <= 4.05 ? Math.max(1, Math.ceil(w)) : 0 }; }
    if (this.phase !== 'run') return { now: '', next: '' }; const open = this.moves.filter(m => m.pts == null), cur = open.find(m => m.at <= this.t), nx = open.find(m => m.at > this.t), d = nx ? nx.at - this.t : 0, when = d <= 4.05 ? `in ${Math.ceil(d)}` : `in ${Math.ceil(d / 4)} bars`;
    if (nx && nx.kind !== 'ride' && d <= 4.05) return { now: nx.say, next: '', big: Math.max(1, Math.ceil(d)) }; return { now: cur ? cur.say : nx ? `Hold it there. Next ${when}: ${nx.say.replace(/^Swap the bass:/, 'swap the bass,')}` : 'Hold it there', next: cur && nx ? `Next ${when}: ${nx.label.toLowerCase()} on {${nx.who === 'X' ? 'B' : nx.who}}` : '' };
  }
}

// Which technique a finished transition amounted to, judged from what happened.
function techOf(r) { return r.kind === 'Cut' ? 'cut' : r.used.echo ? 'echo' : r.used.loop ? 'loop' : r.used.filter ? 'filter' : r.used.cross ? 'xfade' : r.beats >= 60 ? 'long' : 'swap'; }
