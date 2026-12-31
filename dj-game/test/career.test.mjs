import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './load.mjs';
const mem = {}; globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => (mem[k] = v), removeItem: k => delete mem[k] };
globalThis.WORKER_SRC = '';
const X = load(['util.js', 'synth.js', 'judge.js', 'crowd.js', 'rekordbox.js', 'guide.js', 'rooms.js', 'career.js', 'workshop.js', 'library.js', 'lessons.js'], ['GROOVES', 'tempoRatio', 'semis', 'LEVELS', 'ROOMS', 'TECHS', 'STARTERS', 'LESSONS', 'gradeLevel', 'career', 'store', 'keyMatch', 'Crowd', 'RANKS', 'DRILLS', 'BLENDS', 'PRACTISE', 'Drill', 'Race', 'goalNow', 'needFrom', 'GOAL']);
const by = id => X.STARTERS.find(s => s.id === id);
test('every level is complete and its songs really blend', () => {
  assert.equal(X.LEVELS.length, 48); assert.equal(new Set(X.LEVELS.map(l => l.id)).size, 48); for (let r = 0; r < 8; r++) assert.equal(X.LEVELS.filter(l => l.room === r).length, 6); assert.deepEqual([...new Set(X.LEVELS.map(l => l.room))], X.ROOMS.map((_, i) => i));
  for (const l of [...X.LEVELS, ...X.BLENDS]) { assert.equal(l.goals.length, 3, l.id); if (l.type === 'drill') { assert.ok(X.DRILLS.some(d => d.id === l.drill), l.id); continue; } if (l.techs) { assert.equal(l.techs.length, l.mixes, l.id); assert.equal(l.techs[0], l.tech); for (const t of l.techs) assert.ok(X.TECHS[t], l.id); } if (l.autoload) assert.equal(l.decks.length, l.mixes + 1, l.id); if (l.type === 'lesson') { assert.ok(X.LESSONS.some(q => q.id === l.lesson), l.id); continue; } if (l.tech) assert.ok(X.TECHS[l.tech], l.id); for (let i = 1; i < l.decks.length; i++) { const a = by(l.decks[i - 1]), b = by(l.decks[i]); assert.ok(a && b, l.id); const rate = a.bpm * X.tempoRatio(a.bpm, b.bpm) / b.bpm; assert.ok(Math.abs(rate - 1) <= 0.079, l.id + ' tempo'); assert.ok(X.keyMatch(a, b, 0, X.semis(rate)).score >= 68, `${l.id} ${a.id}>${b.id} ${X.keyMatch(a, b).label}`); } if (Array.isArray(l.want)) assert.equal(l.want.length, l.mixes, l.id); }
});
test('every song has company: one that fits in speed and key, two in speed', () => {
  const S = X.STARTERS, bpms = S.map(s => s.bpm); assert.equal(S.length, 30); assert.equal(new Set(S.map(s => s.id)).size, 30); assert.ok(Math.min(...bpms) <= 90 && Math.max(...bpms) >= 174);
  for (const a of S) { const ok = S.filter(b => { if (b === a) return false; const rate = a.bpm * X.tempoRatio(a.bpm, b.bpm) / b.bpm; return Math.abs(rate - 1) <= 0.08 && X.keyMatch(a, b, 0, X.semis(rate)).score >= 68; }); console.log(a.id.padEnd(16), a.bpm, ok.map(b => b.id).join(' ')); assert.ok(ok.length >= 1, a.id + ' has nothing that fits'); assert.ok(S.filter(b => b !== a && Math.abs(a.bpm * X.tempoRatio(a.bpm, b.bpm) / b.bpm - 1) <= 0.09).length >= 2, a.id + ' is alone in speed'); }
  for (const s of S) { assert.equal(s.arpPat.length, 16, s.id); assert.equal(s.riff.length, 16, s.id); assert.equal(s.line.length, 16, s.id); if (s.line2) assert.equal(s.line2.length, 16, s.id); if (s.groove) assert.ok(X.GROOVES[s.groove], s.id); }
  for (const [n, g] of Object.entries(X.GROOVES)) for (const p of [...g.k, ...g.c, g.h, g.o]) assert.equal(p.length, 16, n);
});
test('levels open one at a time, and three passes open the next room', () => {
  const c = X.career, at = id => X.LEVELS.findIndex(l => l.id === id); assert.ok(c.open(0) && !c.open(1)); assert.equal(c.next(), 0); c.save(0, 2, 70); assert.ok(c.open(1) && !c.open(2)); c.save(0, 1, 60); assert.equal(c.stars(0), 2); assert.equal(c.best(0), 70);
  c.save(1, 1, 0); assert.ok(!c.roomOpen(1)); const r = c.save(2, 3, 90); assert.equal(r.newRoom, 1); assert.ok(c.roomOpen(1) && !c.roomOpen(2)); assert.ok(c.open(6) && !c.open(7)); assert.equal(c.next(), 3); assert.equal(c.after(5), 6); assert.equal(c.total(), 6); assert.equal(c.save(3, 1, 60).newRoom, null); X.store.set('unlock', true); assert.ok(c.open(47)); X.store.set('unlock', false); assert.equal(X.RANKS.at(-1)[0], X.LEVELS.length * 3);
  // Stars from the 24-level version still count, and whatever was reached stays open.
  X.store.set('levels', Object.fromEntries(['l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'l7'].map(id => [id, { s: 1, b: 60 }]))); assert.ok(c.open(at('l7')) && c.roomOpen(1) && c.roomOpen(2)); assert.equal(c.next(), at('l25')); X.store.set('levels', {});
});
test('the card says what is still needed', () => {
  const g = X.GOAL.avg(62), mk = (...s) => ({ mixes: s.map(score => ({ score, parts: {} })) }); assert.equal(X.needFrom(g, mk(), 3), 62); assert.equal(X.needFrom(g, mk(40), 3), 73); assert.equal(X.needFrom(g, mk(20, 40), 3), 125); assert.equal(X.needFrom(g, mk(90, 90), 3), 5);
  for (const [a, b] of [[40, 73], [55, 68]]) { assert.ok(g.ok(mk(a, X.needFrom(g, mk(a), 2)))); assert.ok(!g.ok(mk(a, X.needFrom(g, mk(a), 2) - 1))); }
  assert.equal(X.goalNow(X.GOAL.each(70), mk(80, 60), 1).state, 'lost'); assert.equal(X.goalNow(X.GOAL.avg(80), mk(60), 1).state, 'off'); assert.equal(X.goalNow(X.GOAL.time(60), { mixes: [], secs: 61 }, 1).state, 'lost'); assert.equal(X.goalNow(X.GOAL.crowd(60), { mixes: [], crowd: 64 }, 1).state, 'on');
});
test('stars need the pass mark first', () => {
  const l = X.LEVELS.find(l => l.id === 'l3'), m = (score, moves) => ({ score, moves, parts: {}, beats: 40 }), g = (...x) => X.gradeLevel(l, { mixes: x, low: 50, crowd: 60 }); assert.equal(g(m(45, 99)).stars, 0); assert.equal(g(m(55, 60)).stars, 1); assert.equal(g(m(55, 90)).stars, 2); assert.equal(g(m(80, 90)).stars, 3); assert.equal(X.gradeLevel(l, { mixes: [m(90, 90)], failed: true }).pass, false); assert.equal(X.gradeLevel(X.LEVELS[0], { mixes: [], finished: true, skips: 1 }).stars, 2);
});
test('crowd goals can be reached by good play and missed by bad play', () => {
  const play = (score, want) => { const c = new X.Crowd('level', 0, want), t = { id: 'a', energy: want }; const go = s => { for (let i = 0; i < s * 20; i++) c.tick(0.05, { track: t, energyNow: 0.7 }); }; go(60); for (const n of [1, 2]) { c.mix({ score, sync: true }, { id: 'x' + n, energy: want }, { id: 'y' + n, energy: want }); go(50); } return c; };
  const good = play(88, 0.52), bad = play(40, 0.52); console.log('good', good.hype.toFixed(0), good.low.toFixed(0), 'bad', bad.hype.toFixed(0), bad.low.toFixed(0)); assert.ok(good.hype >= 65 && good.low >= 36); assert.ok(bad.hype < good.hype - 22);
});

// A pair of hands that follows the plan, `late` beats behind and `off` the line.
function play(def, late = 0, off = 0, skip = false) {
  const G = new X.Drill(def), k = { A: { vol: 0, low: 0.5, filter: 0.5, echo: false, loop: 0, play: true, playing: true, bpm: 122 }, B: { vol: 0, low: 0.5, filter: 0.5, echo: false, loop: 0, play: false, playing: !!def.both, bpm: 122 }, x: 0.5 }, ev = []; let beat = 160;
  for (let i = 0; i < 20000 && G.phase !== 'done'; i++) {
    const dt = 0.016; beat += dt * 122 / 60; const s = { A: { ...k.A, beat }, B: { ...k.B, beat }, x: k.x, ms: 0, lag: 0 }; ev.push(...G.tick(dt, s));
    if (G.phase === 'prep' || G.phase === 'count') for (const [w, c, v] of def.start) w === 'X' ? (k.x = v) : (k[w][c] = v);
    if (G.phase !== 'run' || skip) continue; const t = G.t - late;
    for (const w of ['A', 'B']) { if (k[w].undo && G.t > k[w].undo) { k[w].echo = false; k[w].play = w === 'A'; k[w].undo = 0; } }
    for (const m of G.moves) { if (m.did) continue; if (m.kind === 'ride') { if (t >= m.at && t <= m.at + m.len + 0.3) { const v = G.ideal(m, t) + off * Math.sign(m.to - m.from) * (t < m.at + m.len ? 1 : 0); m.who === 'X' ? (k.x = v) : (k[m.who][m.c] = v); } } else if (t >= m.at) { m.did = true; if (m.who === 'X') k.x = m.to; else { k[m.who][m.c] = m.c === 'echo' || m.c === 'play' ? true : m.to; if (m.c === 'echo' || m.c === 'play') k[m.who].undo = m.at + 5; } } }
  }
  return { G, ev, n: G.accuracy };
}
test('every drill can be aced, scraped and failed', () => {
  for (const d of X.DRILLS.filter(d => !d.race)) { const best = play(d), slow = play(d, 1.4, -0.16), none = play(d, 0, 0, true); console.log(d.id.padEnd(7), best.n, slow.n, none.n, slow.G.tip()); assert.ok(best.n >= 95, d.id + ' ' + best.n); assert.equal(best.G.tip(), 'Nothing to fix.'); assert.ok(slow.n < 80 && slow.n > 0 || d.id === 'one' || d.id === 'cuts' || d.id === 'echo' || d.id === 'loop', d.id + ' slow ' + slow.n); assert.ok(none.n < 40, d.id + ' none ' + none.n); assert.ok(best.ev.some(e => e.type === 'done')); }
});
test('the races score by the clock', () => {
  const d = X.DRILLS.find(d => d.id === 'tempo'), run = pace => { const G = new X.Race(d); let a = 122, b = 122; for (let i = 0; i < 40000 && G.phase !== 'done'; i++) { for (const e of G.tick(0.016, { A: { playing: true, vol: 1, bpm: a }, B: { playing: false, bpm: b }, x: 0, ms: null })) if (e.type === 'arm') a = 122 + (e.n % 2 ? 2 : -2); b += Math.sign(a - b) * Math.min(Math.abs(a - b), pace * 0.016); } return G; }; const fast = run(1), slow = run(0.12); console.log('tempo', fast.accuracy, slow.accuracy, slow.tip()); assert.ok(fast.accuracy >= 95 && slow.accuracy < 80 && slow.accuracy > 20);
  for (const k in X.PRACTISE) if (X.PRACTISE[k]) assert.ok(X.DRILLS.some(q => q.id === X.PRACTISE[k]));
});
