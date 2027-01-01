// The course. A lesson sets the decks up, then walks through steps; each step
// is finished by doing the thing, never by clicking "next".
//
// step: { say, hint(app), done(app, dt) -> true | 0..1 progress, enter(app), on(event) }
const near1 = b => wrap(b, PHRASE);
// Beats between the song leaving the computer and reaching your ears. A wireless speaker can add a fifth of a second.
const heardLate = (a, d) => Math.min(0.2, a.eng.ctx.outputLatency || 0) * d.bpm / 60;
const hold = (cond, secs) => { let t = 0; return (app, dt) => { t = cond(app) ? t + dt : Math.max(0, t - dt * 2); return t >= secs ? true : t / secs; }; };
const D = (app, i) => app.eng.decks[i];

const LESSONS = [
  { id: 'hands', name: 'Meet the controls', goal: 'Find every control you will use, by ear.', decks: ['night-swim', null], x: -1, steps: () => [
    { say: 'Press play on deck 1, then push its channel fader up.', done: hold(a => D(a, 0).playing && D(a, 0).k.vol > 0.7, 0.6) },
    { say: 'Turn deck 1\u2019s low EQ all the way down. Hear the kick and bass vanish.', done: hold(a => D(a, 0).k.low < 0.06, 1.2) },
    { say: 'Bring the low back to the middle. That drop in weight is the DJ\u2019s strongest tool.', done: hold(a => Math.abs(D(a, 0).k.low - 0.5) < 0.06, 0.6) },
    { say: 'Turn the filter knob right until only the fizz is left, then back to the middle.', enter: a => (a.les.mem = 0), done: a => { if (D(a, 0).k.filter > 0.85) a.les.mem = 1; return a.les.mem ? (Math.abs(D(a, 0).k.filter - 0.5) < 0.05 ? true : 0.6) : D(a, 0).k.filter - 0.5; } },
    { say: 'Slide the crossfader fully right. Silence: deck 2 is empty. Slide it back left.', enter: a => (a.les.mem = 0), done: a => { if (a.eng.x > 0.85) a.les.mem = 1; return a.les.mem ? (a.eng.x < -0.85 ? true : 0.6) : 0; } }] },

  { id: 'count', name: 'Find the 1', goal: 'Start a track on the first beat of a phrase, three times.', decks: ['desert-radio', 'night-swim'], x: -1, steps: () => [
    { say: 'Get deck 1 playing with its fader up. House music moves in blocks of 32 beats: watch the ring on the jog fill up.', done: hold(a => D(a, 0).playing && D(a, 0).k.vol > 0.6, 1) },
    ...[1, 2, 3].map(n => ({ say: n === 1 ? 'Count with it. When the ring empties and bar 1 starts, press play on deck 2. You will not hear deck 2 yet.' : n === 2 ? 'Good. Again: press cue on deck 2 to reset it, wait for bar 1, press play.' : 'One more. Try it without looking at the ring.', hint: a => (D(a, 1).playing && !a.les.hit ? 'Press cue on deck 2 to send it back to the start.' : countIn(D(a, 0))),
      enter: a => (a.les.hit = false), done: a => a.les.hit, on: (e, a) => { if (e.type !== 'play' || e.deck !== 1) return; const heard = D(a, 0).beat() - heardLate(a, D(a, 0)), off = near1(heard); const ms = Math.round(off * 60000 / D(a, 0).bpm); if (Math.abs(off) < 0.3) { a.les.hit = true; a.call(Math.abs(ms) < 35 ? 'Dead on the 1' : 'On the 1', `${Math.abs(ms)} ms ${ms < 0 ? 'early' : 'late'}`); } else a.call('Not the 1', `You pressed on beat ${Math.floor(mod(heard + 0.5, 32)) + 1} of 32`, true); } }))] },

  { id: 'tempo', name: 'Match the tempo', goal: 'Set deck 2 to deck 1\u2019s speed with the slider. No sync.', decks: ['night-swim', 'glass-hour'], x: -1, noSync: true, steps: () => [
    { say: 'Start deck 1 with its fader up.', done: hold(a => D(a, 0).playing && D(a, 0).k.vol > 0.6, 0.6) },
    { say: 'Deck 2 was made at 124 and deck 1 runs at 122. Move deck 2\u2019s tempo slider until the big BPM numbers match.', hint: a => tempoHint(a, 0, 1), done: hold(a => Math.abs(D(a, 1).bpm - D(a, 0).bpm) < 0.12, 1.5) },
    { say: 'Now deck 1 has moved. Chase it.', enter: a => D(a, 0).setTempo(0.42), hint: a => tempoHint(a, 0, 1), done: hold(a => Math.abs(D(a, 1).bpm - D(a, 0).bpm) < 0.12, 1.5) },
    { say: 'Last one. Get within a tenth of a BPM. Small moves.', enter: a => D(a, 0).setTempo(-0.31), hint: a => tempoHint(a, 0, 1), done: hold(a => Math.abs(D(a, 1).bpm - D(a, 0).bpm) < 0.08, 2) }] },

  { id: 'nudge', name: 'Lock the beat', goal: 'Slide deck 2 into time with the jog wheel.', decks: ['night-swim', 'desert-radio'], x: 0, noSync: true, steps: () => {
    const knock = ms => a => { for (const i of [0, 1]) if (!D(a, i).playing) D(a, i).play(true); D(a, 1).sync(D(a, 0)); D(a, 1).synced = false; setTimeout(() => D(a, 1).seek(D(a, 1).position() + ms / 1000), 60); };
    const locked = beats => hold(a => a.judge.live && Math.abs(a.judge.live.ms) < 16, beats * 0.5);
    return [
      { say: 'Push both channel faders up with the crossfader in the middle.', done: hold(a => D(a, 0).k.vol > 0.6 && D(a, 1).k.vol > 0.6 && Math.abs(a.eng.x) < 0.3, 0.4) },
      { say: 'Hear the double kick? Deck 2 is behind. Push the edge of its jog wheel forward in small taps until the kicks become one.', enter: knock(-90), hint: a => msHint(a), done: locked(8) },
      { say: 'Now deck 2 is ahead. Drag its jog back.', enter: knock(70), hint: a => msHint(a), done: locked(8) },
      { say: 'Ears only: the beat meter is off. Listen for the flam, fix it, and hold it for 12 beats.', enter: a => { a.blind = true; knock(Math.random() < 0.5 ? -60 : 60)(a); }, leave: a => (a.blind = a.ears), hint: () => 'If a tap makes it worse, go the other way.', done: locked(12) }];
  } },

  { id: 'bass', name: 'Swap the bass', goal: 'Trade basslines in one move, right on the 1.', decks: ['desert-radio', 'night-swim'], x: 0, steps: () => {
    const setup = a => { for (const i of [0, 1]) { D(a, i).seek(D(a, i).grid.timeOf(96)); D(a, i).play(true); } setTimeout(() => D(a, 1).sync(D(a, 0)), 80); };
    const swap = n => ({ say: n === 1 ? 'On the next 1, turn deck 1\u2019s low down and deck 2\u2019s low up together. Two hands, one move.' : 'Now trade it back to deck 1 on the next 1.', enter: a => (a.les.hit = false), hint: a => countIn(D(a, 0)), done: a => { const from = n === 1 ? 0 : 1, lo = D(a, from).k.low < 0.14, hi = D(a, 1 - from).k.low > 0.4; if (lo && hi && !a.les.hit) { a.les.hit = true; const off = near1(D(a, 0).beat()); if (Math.abs(off) <= 2.2) { a.call('Clean swap', `${Math.abs(off).toFixed(1)} beats from the 1`); return true; } a.call('Off the phrase', `${Math.abs(off).toFixed(0)} beats ${off < 0 ? 'early' : 'late'}. Reset and try again.`, true); } if (!lo && D(a, from).k.low > 0.4) a.les.hit = false; return a.les.hit ? 0.5 : 0; } });
    return [
      { say: 'Both tracks are synced for you. Bring both faders up, crossfader in the middle, and turn deck 2\u2019s low fully down.', enter: setup, done: hold(a => D(a, 0).k.vol > 0.6 && D(a, 1).k.vol > 0.6 && D(a, 1).k.low < 0.1 && Math.abs(a.eng.x) < 0.3, 0.6) }, swap(1), swap(2)];
  } },

  { id: 'blend', name: 'Your first blend', goal: 'A full transition with sync allowed. Score 70 or more.', decks: ['night-swim', 'desert-radio'], x: 0, steps: () => [
    { say: 'Play deck 1 with its fader up. Then press sync on deck 2.', done: hold(a => D(a, 0).playing && D(a, 0).k.vol > 0.6 && D(a, 1).synced, 0.3) },
    { say: 'Low EQ down on deck 2. Press its play on the 1.', hint: a => countIn(D(a, 0)), done: hold(a => D(a, 1).playing && D(a, 1).k.low < 0.12, 0.3) },
    { say: 'Fader up on deck 2 over 8 bars. Swap the bass on the next 1. Then take deck 1 out.', hint: a => coachLine(a), done: a => a.les.mix && a.les.mix.score >= 70, on: (e, a) => { if (e.type === 'mix') { a.les.mix = e.result; if (e.result.score < 70) a.call('Not yet', 'You need 70. Read the report, reload, go again.', true); } } }] },

  { id: 'nosync', name: 'Blend without sync', goal: 'The same transition, all by hand. Score 75 or more.', decks: ['salt-air', 'desert-radio'], x: 0, noSync: true, steps: () => [
    { say: 'Sync is off. Match tempo, start on the 1, nudge until it locks, then blend. Take your time: cue it in headphones first.', hint: a => coachLine(a), done: a => a.les.mix && a.les.mix.score >= 75, on: (e, a) => { if (e.type === 'mix') { a.les.mix = e.result; if (e.result.score < 75) a.call('Not yet', 'You need 75. ' + e.result.tip, true); } } }] },

  { id: 'key', name: 'The long melodic blend', goal: 'Hold two melodies together for 32 beats or more, in key.', decks: ['night-swim', null], x: 0, steps: () => [
    { say: 'Play deck 1. Open Music and load a song to deck 2 whose key fits. The ones that fit are marked.', done: a => { const t = D(a, 1).track; return !!t && D(a, 0).playing && keyMatch(D(a, 0).info.key, D(a, 1).info.key).score >= 76 && t.id !== D(a, 0).track.id; } },
    { say: 'Blend for 32 beats or more, harmony 70 or more, overall 80 or more.', hint: a => coachLine(a), done: a => a.les.mix && a.les.mix.score >= 80 && a.les.mix.beats >= 32 && a.les.mix.parts.key >= 70, on: (e, a) => { if (e.type === 'mix') { const r = (a.les.mix = e.result); if (r.beats < 32) a.call('Too short', `You overlapped for ${r.beats} beats.`, true); else if (r.score < 80) a.call('Close', 'You need 80. ' + r.tip, true); } } }] },

  { id: 'three', name: 'Three in a row', goal: 'Three clean transitions back to back, 72 or more each.', decks: ['low-tide', 'salt-air'], x: 0, steps: () => [
    { say: 'Work up the energy: load each next track while the last one plays. A score under 72 resets the count.', enter: a => (a.les.run = 0), hint: a => `${a.les.run || 0} of 3. ${coachLine(a)}`, done: a => ((a.les.run || 0) >= 3 ? true : (a.les.run || 0) / 3), on: (e, a) => { if (e.type === 'mix') a.les.run = e.result.score >= 72 ? (a.les.run || 0) + 1 : 0; } }] },

  { id: 'extras', name: 'The other buttons', goal: 'Loops, jumps, effects and the sampler: what the rest of the controller is for.', decks: ['night-swim', null], x: -1, steps: () => { const pad = m => ({ enter: a => (a.lastPad = null), done: a => !!(a.lastPad && m.includes(a.lastPad.m)) }), screen = t => a => (a.midi.device ? '' : t); return [
    { say: 'Press play on deck 1 and push its fader up.', done: hold(a => D(a, 0).playing && D(a, 0).k.vol > 0.6, 0.6) },
    { say: 'Hold IN / 4 BEAT on deck 1 for half a second. The song now circles over four beats.', hint: screen('On screen: press Loop 4.'), done: a => !!D(a, 0).loop },
    { say: 'Press CUE/LOOP CALL \u25c4 twice. Each press cuts the loop in half, and the room gets nervous.', hint: screen('On screen: press Hot cue until it says Beat loop, then Loop 1.'), done: a => { const l = D(a, 0).loop; return l ? l.beats <= 1 || (l.beats <= 2 ? 0.5 : 0) : 0; } },
    { say: 'Press RELOOP/EXIT to let the song go. That release is a small drop of its own.', hint: screen('On screen: press the lit loop pad again.'), done: a => !D(a, 0).loop },
    { say: 'Press BEAT JUMP, then pad 8. You skip eight beats and the beat never breaks.', hint: screen('On screen: change the pads to Beat jump.'), ...pad(['jump']) },
    { say: 'Press PAD FX and hold pad 1. Let go, and the song is exactly where it would have been.', hint: screen('On screen: change the pads to Pad FX 1.'), ...pad(['fx1', 'fx2']) },
    { say: 'Press SAMPLER, then pad 1. One horn on the 1 is plenty. Ten is a crime.', hint: screen('On screen: change the pads to Sampler.'), ...pad(['smp']) },
    { say: 'Press BEAT FX ON/OFF, listen to the echo pile up, then press it again.', hint: a => (a.eng.fx.on ? 'Now switch it off.' : 'SELECT changes the effect, LEVEL/DEPTH sets how much.'), enter: a => (a.les.mem = 0), done: a => { if (a.eng.fx.on) a.les.mem = 1; return a.les.mem ? (a.eng.fx.on ? 0.6 : true) : 0; } }]; } },
];

// Beats until the playing deck starts its next phrase, as an instruction.
function countIn(d) { const left = PHRASE - mod(d.beat(), PHRASE); if (left > 31.4) return 'Now'; return left <= 4.05 ? `Phrase starts in ${Math.ceil(left)}` : `Next 1 in ${Math.ceil(left / 4)} bars`; }
function tempoHint(a, from, to) { const d = D(a, from).bpm - D(a, to).bpm; return Math.abs(d) < 0.12 ? 'Matched. Hold it there.' : `Deck ${to + 1} is ${Math.abs(d).toFixed(1)} BPM too ${d > 0 ? 'slow. Slide toward +.' : 'fast. Slide toward \u2212.'}`; }
function msHint(a) { const l = a.judge.live; if (!l) return 'Start both decks.'; const m = Math.round(l.ms); return Math.abs(m) < 16 ? 'Locked. Hold it.' : `Deck 2 is ${Math.abs(m)} ms ${m > 0 ? 'late. Push forward.' : 'early. Drag back.'}`; }

// The next sensible move in any situation. Drives the coach line.
function coachLine(a) {
  const [p, q] = a.eng.decks, on = i => audible(a.snap[i]) > AUDIBLE, name = i => 'deck ' + (i + 1);
  if (!p.track && !q.track) return 'Load a track to deck 1.';
  if (!p.playing && !q.playing) { const i = p.track ? 0 : 1; return `Press play on ${name(i)}${a.eng.decks[i].k.vol < 0.5 ? ' and push its fader up' : ''}.`; }
  if (a.judge.mix) {
    const f = a.judge.mix.from, t = 1 - f, L = a.judge.live, A = a.eng.decks[f], B = a.eng.decks[t]; if (L && Math.abs(L.ms) > 28 && !a.blind) return `Sliding apart: ${name(t)} is ${Math.abs(L.ms).toFixed(0)} ms ${L.ms > 0 ? 'late, push its jog' : 'early, drag its jog'}.`;
    if (L && L.clash > 0.45) return `Two basslines. Cut the low on ${name(A.k.low > 0.3 && B.k.low > 0.3 ? f : t)}.`;
    if (a.snap[t].low < 0.2 && B.k.vol > 0.5) return `Swap the bass on the 1. ${countIn(A)}.`; if (a.snap[f].low < 0.2) return `${name(t)[0].toUpperCase() + name(t).slice(1)} has the bass. Fade ${name(f)} out.`; return `Bring ${name(t)} up slowly.`;
  }
  const live = on(0) ? 0 : on(1) ? 1 : p.playing ? 0 : 1, nx = 1 - live, A = a.eng.decks[live], B = a.eng.decks[nx];
  if (!on(live)) return `${name(live)[0].toUpperCase() + name(live).slice(1)} is playing but nobody can hear it. Fader and crossfader up.`;
  if (!B.track || B.spent || B.track.id === A.track.id) return `Pick the next song for ${name(nx)}.`;
  const r = tempoRatio(A.bpm, B.bpm), d = A.bpm * r - B.bpm; if (Math.abs(d) > 0.15) return `Match tempo: ${name(nx)} is ${Math.abs(d).toFixed(1)} BPM too ${d > 0 ? 'slow, slide toward +' : 'fast, slide toward \u2212'}.`;
  if (!B.playing) return `Start ${name(nx)} on the 1. ${countIn(A)}.`;
  const L = a.judge.live; if (L && Math.abs(L.ms) > 16 && !a.blind) return `${name(nx)[0].toUpperCase() + name(nx).slice(1)} is ${Math.abs(L.ms).toFixed(0)} ms ${L.ms > 0 ? 'late. Push its jog forward' : 'early. Drag its jog back'}.`;
  if (L && Math.abs(L.phrase) % 4) return `Beats match but the 1s do not. Restart ${name(nx)} on the 1.`; if (B.k.low > 0.2) return `Locked. Turn ${name(nx)}\u2019s low down before you bring it in.`; return `Ready. Bring ${name(nx)} in on the 1. ${countIn(A)}.`;
}
