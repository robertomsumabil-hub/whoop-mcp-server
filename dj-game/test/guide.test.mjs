import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './load.mjs';
const X = load(['util.js', 'judge.js', 'crowd.js', 'guide.js'], ['Guide', 'TECHS', 'Judge', 'techOf', 'mod', 'lerp', 'clamp', 'gradeOf']);

// Two pretend decks and a pair of hands that follow the guide, `late` beats behind.
function run(tech, { late = 0, sync = true, startOff = 0, sloppy = 0, dt = 1 / 60 } = {}) {
  const g = new X.Guide(tech, { sync }), cut = tech === 'cut', side = !!X.TECHS[tech].side, bpm = 122, D = () => ({ loaded: true, playing: false, beat: 0, bpm, vol: 0, low: 0.5, filter: 0.5, echo: false, loop: 0 });
  const A = { ...D(), playing: true, beat: 5, vol: 1 }, B = { ...D(), vol: side ? 1 : 0, low: cut ? 0.5 : 0 }, s = { A, B, x: side ? 0 : 0.5, ms: 4 }, ev = [], judge = new X.Judge(), J = [], curve = v => v * v * (3 - 2 * v), xg = (i, x) => Math.min(1, 1.18 * (i ? Math.sin(x * Math.PI / 2) : Math.cos(x * Math.PI / 2)));
  let peek = null; let end = 0, loopAt = 0, echoT = 0; const key = { pc: 9, minor: true };
  for (let i = 0; i < 60 * 130 && !end; i++) {
    const b = dt * bpm / 60; if (A.playing) { A.beat += b; if (A.loop && A.beat >= loopAt + A.loop) A.beat -= A.loop; } if (B.playing) B.beat += b; if (A.echo) echoT += b;
    if (!B.playing && g.phase === 'count' && g.t >= startOff + late * 0.2 - 1e-9 && g.t < startOff + 2) B.playing = true;
    if (!B.playing && startOff && A.beat > 32 + startOff && g.anchor != null && !g.tried) { g.tried = true; B.playing = true; }
    if (g.phase === 'run') for (const m of g.moves) { const t = g.t - late; if (t < m.at) continue; const o = m.who === 'A' ? A : B; if (m.c === 'x') s.x = m.kind === 'ride' ? X.lerp(m.from, m.to, X.clamp((t - m.at) / m.len)) : 1; else if (m.c === 'echo') A.echo = true; else if (m.c === 'loop') { if (!A.loop) { A.loop = 8; loopAt = Math.floor(A.beat + 0.1); } } else if (m.kind === 'ride') o[m.c] = X.clamp(X.lerp(m.from, m.to, X.clamp((t - m.at) / m.len)) + sloppy * Math.sin(t * 1.3)); else if (m.kind === 'set') o[m.c] = m.to; }
    ev.push(...g.tick(dt, s)); const snap = (d, id) => ({ id, trackId: 't' + id, title: 't' + id, playing: d.playing, beat: d.beat, bpm, rate: 1, gain: curve(d.vol) * xg(id, s.x) * (d.echo && echoT > 1 ? 0 : 1), low: d.filter > 0.6 ? 0.15 : d.low < 0.1 ? 0.01 : 1, mid: 1, high: 1, lowNow: 0.9, energyNow: 0.7, key, shift: 0, echo: d.echo, loop: d.loop, filter: d.filter, cross: xg(id, s.x) }), now = [snap(A, 0), snap(B, 1)];
    for (const e of judge.tick(dt, now)) if (e.type === 'mix') J.push(e.result); peek = judge.peek(now) || peek; if (g.phase === 'done' && J.length) end = 1;
  }
  return { g, ev, mix: J[0], peek };
}
for (const t of ['swap', 'long', 'filter', 'echo', 'loop', 'xfade', 'cut']) test(`${t}: following the guide exactly earns a top score`, () => {
  const { g, mix, ev, peek } = run(t); if (t !== 'cut') assert.ok(Math.abs(peek.score - mix.score) <= 6, `live ${peek.score} final ${mix.score}`); console.log(t, 'moves', g.accuracy, 'live', peek && peek.score, 'judge', mix && mix.score, JSON.stringify(mix && mix.parts), mix && mix.beats, X.techOf(mix)); assert.ok(g.accuracy >= 95, 'accuracy ' + g.accuracy + ' ' + JSON.stringify(g.moves.map(m => [m.label, m.verdict]))); assert.ok(mix.score >= 88, 'judge ' + mix.score); assert.equal(X.techOf(mix), t); assert.ok(!ev.some(e => e.type === 'offbeat'));
});
test('two beats late on everything costs moves, and says so', () => { const { g, ev } = run('swap', { late: 2 }); assert.ok(g.accuracy < 80 && g.accuracy > 25, String(g.accuracy)); assert.ok(ev.some(e => e.type === 'move' && /late/i.test(e.text))); });
test('shaky fader is marked uneven', () => { const { g } = run('swap', { sloppy: 0.35 }); assert.ok(g.moves.find(m => m.label === 'Fader up').pts < 82); });
test('by hand: adds a phrase to lock the beat first', () => { const { g, mix } = run('swap', { sync: false }); assert.equal(g.moves[1].c, 'lock'); assert.equal(g.moves.find(m => m.label === 'Low in').at, 64); assert.ok(g.accuracy >= 95 && mix.score >= 88); });
test('starting on beat 6 is refused and explained', () => { const { ev } = run('swap', { startOff: 5 }); const o = ev.find(e => e.type === 'offbeat'); assert.ok(o); assert.equal(o.beat, 6); });
test('the setup list names the first wrong control', () => {
  const g = new X.Guide('swap'), d = o => ({ loaded: true, playing: false, beat: 0, bpm: 120, vol: 0, low: 0.5, filter: 0.5, ...o }); g.tick(0.02, { A: d({ playing: true, vol: 1 }), B: d({ bpm: 122 }), x: 0.5 }); assert.equal(g.todo.id, 'B.low'); assert.deepEqual(g.targets(), [{ who: 'B', c: 'low', v: 0, now: true }]);
  g.tick(0.02, { A: d({ playing: true, vol: 1 }), B: d({ bpm: 122, low: 0 }), x: 0.5 }); assert.equal(g.todo.id, 'tempo'); g.tick(0.02, { A: d({ playing: true, vol: 1 }), B: d({ low: 0 }), x: 0.5 }); assert.equal(g.phase, 'count');
});
test('a song that happens to have the same tempo still needs Sync, unless it was matched by hand', () => {
  const d = o => ({ loaded: true, playing: false, beat: 0, bpm: 120, vol: 0, low: 0, filter: 0.5, ...o }), at = held => { const g = new X.Guide('swap'); g.tick(0.02, { A: d({ playing: true, vol: 1, low: 0.5 }), B: d({ held }), x: 0.5 }); return g; }; assert.equal(at(false).todo.c, 'sync'); assert.equal(at(true).phase, 'count'); const n = new X.Guide('swap', { sync: false }); n.tick(0.02, { A: d({ playing: true, vol: 1, low: 0.5 }), B: d({ held: false }), x: 0.5 }); assert.equal(n.phase, 'count');
});
test('cue point puts the drop on the swap', () => { const g = new X.Guide('swap'); assert.equal(g.cueBeat(96), 64); assert.equal(g.cueBeat(0), 0); assert.equal(new X.Guide('swap', { sync: false }).cueBeat(128), 64); });

test('with Sync, a start most of a beat late still lands on the 1 and is called late', () => {
  for (const off of [0.8, -0.8]) {
    const G = new X.Guide('swap', { sync: true }), A = { loaded: true, playing: true, beat: 60, bpm: 120, vol: 1, low: 0.5, filter: 0.5, echo: 0, loop: 0, startOff: null }, B = { ...A, playing: false, beat: 144, vol: 0, low: 0 };
    let got = []; for (let i = 0; i < 4000 && G.phase !== 'run'; i++) { A.beat += 0.02; if (A.beat >= 64 + off && !B.playing) { B.playing = true; B.startOff = off; B.beat = 144 + off; } got.push(...G.tick(0.01, { A, B, x: 0.5, ms: 0 })); }
    assert.equal(G.phase, 'run'); assert.equal(G.b0, 144); assert.ok(!got.some(e => e.type === 'offbeat')); assert.match(got.find(e => e.type === 'move').text, off > 0 ? /late/ : /early/);
  }
});
test('without Sync, more than half a beat off is sent back', () => {
  const G = new X.Guide('swap', { sync: false }), A = { loaded: true, playing: true, beat: 60, bpm: 120, vol: 1, low: 0.5, filter: 0.5, echo: 0, loop: 0, startOff: null }, B = { ...A, playing: false, beat: 144, vol: 0, low: 0 };
  let got = []; for (let i = 0; i < 400 && !got.length; i++) { A.beat += 0.02; if (A.beat >= 64.7 && !B.playing) { B.playing = true; B.beat = 144; } got.push(...G.tick(0.01, { A, B, x: 0.5, ms: 0 })); } assert.equal(got[0].type, 'offbeat');
});

test('three missed starts in a row and Sync reaches further, so nobody is stuck', () => {
  const G = new X.Guide('swap', { sync: true }), mk = () => ({ loaded: true, playing: true, beat: 62, bpm: 120, vol: 1, low: 0.5, filter: 0.5, echo: 0, loop: 0, startOff: null }); let miss = 0;
  for (let n = 0; n < 4; n++) { const A = mk(), B = { ...mk(), playing: false, beat: 144, vol: 0, low: 0 }; for (let i = 0; i < 230; i++) { A.beat += 0.02; if (A.beat >= 66 && !B.playing) { B.playing = true; B.startOff = 2; B.beat = 146; } for (const e of G.tick(0.01, { A, B, x: 0.5, ms: 0 })) if (e.type === 'offbeat') miss = e.misses; } if (G.phase === 'missed') { B.playing = false; B.beat = 144; G.tick(0.01, { A, B, x: 0.5, ms: 0 }); } }
  assert.equal(miss, 3); assert.equal(G.phase, 'run'); assert.equal(G.b0, 144); assert.equal(G.moves[0].verdict, 'miss');
});
test('slow speakers do not make good timing look late', () => {
  const G = new X.Guide('echo', { sync: true }), A = { loaded: true, playing: true, beat: 64, bpm: 120, vol: 1, low: 0.5, filter: 0.5, echo: 0, loop: 0 }, B = { ...A, playing: false, beat: 144, vol: 0, low: 0, startOff: null }, m = G.def.moves.find(m => m[3] === 'echo'), lag = 0.4, got = []; A.beat = 60; while (A.beat < 64) { A.beat += 0.02; G.tick(0.01, { A, B, x: 0.5, ms: 0, lag }); } B.playing = true; B.startOff = 0; got.push(...G.tick(0.01, { A, B, x: 0.5, ms: 0, lag })); assert.equal(G.phase, 'run');
  for (let i = 0; i < 4000 && G.phase !== 'done'; i++) { A.beat += 0.02; B.beat += 0.02; if (B.beat - 144 >= m[0] + lag) A.echo = 1; got.push(...G.tick(0.01, { A, B, x: 0.5, ms: 0, lag })); if (A.echo) break; } assert.equal(got.find(e => e.type === 'move' && e.move.c === 'echo').verdict, 'perfect');
});
