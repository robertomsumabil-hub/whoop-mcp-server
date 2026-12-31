import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './load.mjs';
const mem = {}; globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => (mem[k] = v), removeItem: k => delete mem[k] };
globalThis.WORKER_SRC = '';
const X = load(['util.js', 'synth.js', 'judge.js', 'crowd.js', 'rekordbox.js', 'guide.js', 'rooms.js', 'career.js', 'library.js', 'lessons.js'], ['LEVELS', 'ROOMS', 'TECHS', 'STARTERS', 'LESSONS', 'gradeLevel', 'career', 'store', 'keyMatch', 'Crowd', 'RANKS']);
const by = id => X.STARTERS.find(s => s.id === id);
test('every level is complete and its songs really blend', () => {
  assert.equal(X.LEVELS.length, 24); assert.deepEqual([...new Set(X.LEVELS.map(l => l.room))], X.ROOMS.map((_, i) => i));
  for (const l of X.LEVELS) { assert.equal(l.goals.length, 3, l.id); if (l.type === 'lesson') { assert.ok(X.LESSONS.some(q => q.id === l.lesson), l.id); continue; } if (l.tech) assert.ok(X.TECHS[l.tech], l.id); for (let i = 1; i < l.decks.length; i++) { const a = by(l.decks[i - 1]), b = by(l.decks[i]); assert.ok(a && b, l.id); assert.ok(Math.abs(a.bpm - b.bpm) <= 3, l.id + ' tempo'); assert.ok(X.keyMatch(a, b).score >= 68, `${l.id} ${a.id}>${b.id} ${X.keyMatch(a, b).label}`); } if (Array.isArray(l.want)) assert.equal(l.want.length, l.mixes, l.id); }
});
test('levels open one at a time and keep the best result', () => {
  const c = X.career; assert.ok(c.open(0) && !c.open(1)); assert.equal(c.next(), 0); c.save(0, 2, 70); assert.ok(c.open(1) && !c.open(2)); c.save(0, 1, 60); assert.equal(c.stars(0), 2); assert.equal(c.best(0), 70);
  c.save(1, 1, 0); const r = c.save(2, 3, 90); assert.equal(r.newRoom, 1); assert.ok(c.roomOpen(1) && !c.roomOpen(2)); assert.equal(c.total(), 6); assert.equal(c.rank(), 'House party hero'); X.store.set('unlock', true); assert.ok(c.open(23)); X.store.set('unlock', false); assert.equal(X.RANKS.at(-1)[0], X.LEVELS.length * 3);
});
test('stars need the pass mark first', () => {
  const l = X.LEVELS[2], m = (score, moves) => ({ score, moves, parts: {}, beats: 40 }), g = (...x) => X.gradeLevel(l, { mixes: x, low: 50, crowd: 60 }); assert.equal(g(m(45, 99)).stars, 0); assert.equal(g(m(55, 60)).stars, 1); assert.equal(g(m(55, 90)).stars, 2); assert.equal(g(m(80, 90)).stars, 3); assert.equal(X.gradeLevel(l, { mixes: [m(90, 90)], failed: true }).pass, false); assert.equal(X.gradeLevel(X.LEVELS[0], { mixes: [], finished: true, skips: 1 }).stars, 2);
});
test('crowd goals can be reached by good play and missed by bad play', () => {
  const play = (score, want) => { const c = new X.Crowd('level', 0, want), t = { id: 'a', energy: want }; const go = s => { for (let i = 0; i < s * 20; i++) c.tick(0.05, { track: t, energyNow: 0.7 }); }; go(60); for (const n of [1, 2]) { c.mix({ score, sync: true }, { id: 'x' + n, energy: want }, { id: 'y' + n, energy: want }); go(50); } return c; };
  const good = play(88, 0.52), bad = play(40, 0.52); console.log('good', good.hype.toFixed(0), good.low.toFixed(0), 'bad', bad.hype.toFixed(0), bad.low.toFixed(0)); assert.ok(good.hype >= 65 && good.low >= 36); assert.ok(bad.hype < good.hype - 22);
});
