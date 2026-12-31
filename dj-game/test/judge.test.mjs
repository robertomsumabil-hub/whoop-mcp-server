import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './load.mjs';
const { Judge, Crowd, STARTERS } = load(['util.js', 'synth.js', 'judge.js', 'crowd.js'], ['Judge', 'Crowd', 'STARTERS']);
const Am = { pc: 9, minor: true }, Em = { pc: 4, minor: true }, Ebm = { pc: 3, minor: true };

// Simulated DJ: deck 0 is playing, deck 1 comes in over `len` beats.
function perform({ off = 0, phrase = 0, bpmB = 124, len = 32, bass = 'swap', keyB = Em, endGain = 1, dipMid = false, wobble = 0 } = {}) {
  const j = new Judge(), out = [], dt = 1 / 60, bpm = 124; let A = 64 - 8, B = 64 - 8 + phrase - off * bpm / 60000;
  const mk = (id, o) => ({ id, playing: true, rate: 1, low: 1, mid: 1, high: 1, lowNow: 0.95, energyNow: 0.9, shift: 0, title: 'T' + id, gridConf: 1, ...o });
  for (let t = 0; t < (len + 40) * 60 / bpm; t += dt) {
    A += dt * bpm / 60; B += dt * bpmB / 60; const p = (A - 64) / len; let ga = 1, gb = 0, la = 1, lb = 1;
    if (len >= 2) {
      gb = Math.min(1, Math.max(0, p * 3)) * endGain; ga = Math.min(1, Math.max(0, (1 - p) * 3));
      if (dipMid && p > 0.3 && p < 0.7) { ga *= 0.2; gb *= 0.2; }
      if (bass === 'swap') { la = p < 0.5 ? 1 : 0.02; lb = p < 0.5 ? 0.02 : 1; }
    } else { ga = p < 0 ? 1 : 0; gb = p < 0 ? 0 : 1; }
    for (const e of j.tick(dt, [mk(0, { beat: A, bpm, gain: ga, low: la, key: Am }), mk(1, { beat: B + wobble * Math.sin(t), bpm: bpmB, gain: gb, low: lb, key: keyB })])) out.push(e);
  }
  const mixes = out.filter(e => e.type === 'mix'); assert.equal(mixes.length, 1, 'exactly one transition: ' + JSON.stringify(out.map(e => e.type))); return mixes[0].result;
}
const show = (n, r) => console.log(n.padEnd(24), r.grade, r.score, JSON.stringify(r.parts), r.tip.slice(0, 60));

test('a textbook blend earns an S', () => { const r = perform(); show('textbook', r); assert.equal(r.grade, 'S'); assert.equal(r.kind, 'Blend'); assert.ok(r.trace.length > 60); });
test('late kicks cost points and the tip names the direction', () => {
  const a = perform({ off: 25 }), b = perform({ off: 45 }), c = perform({ off: 90 }), e = perform({ off: -45 });
  show('25ms late', a); show('45ms late', b); show('90ms late', c); show('45ms early', e);
  assert.ok(a.score > b.score && b.score > c.score); assert.ok(c.score < 42); assert.match(b.notes.beat, /45 ms late/); assert.match(b.tip, /behind/); assert.match(e.tip, /ahead/);
});
test('tempo mismatch drifts and is caught', () => { const r = perform({ bpmB: 124.9 }); show('0.9 bpm out', r); assert.ok(r.parts.beat < 60); });
test('phrase offsets rank correctly', () => {
  const s = [0, 16, 8, 4, 1].map(p => perform({ phrase: p })); s.forEach((r, i) => show('phrase ' + [0, 16, 8, 4, 1][i], r));
  for (let i = 1; i < s.length; i++) assert.ok(s[i].parts.phrase < s[i - 1].parts.phrase);
});
test('double time counts as in time: 88 into 176', () => {
  const run = (phrase, off = 0) => { const j = new Judge(), out = [], dt = 1 / 60, mk = (id, o) => ({ id, playing: true, rate: 1, low: 1, mid: 1, high: 1, lowNow: 0.95, energyNow: 0.9, shift: 0, title: 'T' + id, gridConf: 1, ...o }); let A = 52;
    for (let t = 0; t < 50; t += dt) { A += dt * 88 / 60; const p = (A - 64) / 32; for (const e of j.tick(dt, [mk(0, { beat: A, bpm: 88, gain: Math.min(1, Math.max(0, (1 - p) * 3)), low: p < 0.5 ? 1 : 0.02, key: Am }), mk(1, { beat: (A - 64) * 2 + 64 + phrase + off, bpm: 176, gain: Math.min(1, Math.max(0, p * 3)), low: p < 0.5 ? 0.02 : 1, key: Em })])) out.push(e); }
    return out.find(e => e.type === 'mix').result; }; const good = run(0), bar = run(4), late = run(0, 0.12); show('double time', good); assert.equal(good.grade, 'S'); assert.equal(good.parts.phrase, 100); assert.ok(bar.parts.phrase < 60); assert.ok(late.parts.beat < 70);
});
test('leaving both basslines up is punished', () => { const r = perform({ bass: 'both' }); show('bass clash', r); assert.ok(r.parts.bass < 45); assert.ok(r.score < 70, 'one serious flaw caps the grade'); assert.equal(r.worst, 'bass'); });
test('clashing keys matter on long blends, not on quick ones', () => { const a = perform({ keyB: Ebm, len: 64 }), b = perform({ keyB: Ebm, len: 4 }); show('key clash long', a); show('key clash short', b); assert.ok(a.parts.key < 40 && b.parts.key > 75); });
test('volume dips and jumps are caught', () => { const a = perform({ dipMid: true }), b = perform({ endGain: 0.4 }); show('dip', a); show('ends quiet', b); assert.ok(a.parts.level < 60 && b.parts.level < 60); });
test('a hard cut on the phrase scores as a cut', () => { const a = perform({ len: 0.01 }), b = perform({ len: 0.01, off: 120 }); show('cut', a); show('sloppy cut', b); assert.equal(a.kind, 'Cut'); assert.ok(a.score >= 84); assert.ok(b.score < 70); });
test('bringing a track in and backing out is not a transition', () => {
  const j = new Judge(), ev = []; for (let i = 0; i < 1200; i++) { const b = i * 124 / 3600, d = (id, g) => ({ id, playing: true, beat: b, bpm: 124, rate: 1, gain: g, low: 1, mid: 1, high: 1, lowNow: 1, energyNow: 1, key: Am, shift: 0 }); ev.push(...j.tick(1 / 60, [d(0, 1), d(1, i > 300 && i < 700 ? 0.8 : 0)])); }
  assert.deepEqual(ev.map(e => e.type), ['start', 'bail']);
});
test('crowd: good mixing lifts the room, silence and boredom kill it', () => {
  const c = new Crowd('night', 600), tr = STARTERS[3], run = (secs, o) => { const ev = []; for (let i = 0; i < secs * 10; i++) ev.push(...c.tick(0.1, { track: tr, energyNow: 0.8, live: null, ...o })); return ev; };
  run(60); const settled = c.hype; c.mix({ score: 95 }, tr, STARTERS[4]); assert.ok(c.hype > settled + 8); assert.equal(c.combo, 1);
  const up = c.hype; c.mix({ score: 20 }, tr, STARTERS[4]); assert.ok(c.hype < up - 10); assert.equal(c.combo, 0);
  run(20); const b4 = c.hype, ev = run(300); assert.ok(ev.some(e => e.type === 'bored')); assert.ok(c.hype < b4 - 15);
  const e2 = run(60, { track: null, silent: true }); assert.ok(e2.some(e => e.type === 'cleared'), 'room clears, hype ' + c.hype);
});
test('a late cut loses points bit by bit', () => {
  const J = new Judge(), deck = beat => ({ id: 0, trackId: 'a', title: 'a', playing: true, beat, bpm: 120, gain: 1, key: { pc: 9, minor: true }, shift: 0 }), at = late => J.gradeCut(deck(64 + late), { ...deck(160 + late), id: 1, trackId: 'b' }, 0, null), p = [0, 0.2, 0.4, 0.6, 0.9, 2].map(l => Math.round(at(l).parts.phrase)); console.log(p.join(' ')); assert.ok(p[0] === 100 && p[1] === 100 && p[2] > 80 && p[3] > 50 && p[3] < p[2] && p[4] < p[3] && p[5] <= 42); assert.match(at(0.5).notes.phrase, /0\.5 of a beat late/);
});
