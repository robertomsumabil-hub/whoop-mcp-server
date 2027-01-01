// Pressing play a little early or late with Sync on must land on the phrase, at any pair of speeds.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './load.mjs';
const X = load(['util.js', 'analysis.js', 'judge.js', 'engine.js'], ['Deck', 'Grid', 'phraseOffset', 'beatError'], { });
const deck = (bpm, beat) => { const d = Object.create(X.Deck.prototype); const grid = new X.Grid({ bpm, first: 0.1 }); Object.assign(d, { id: 0, sr: 48000, seq: 0, tempo: 0, range: 0.08, playing: true, track: {}, info: { grid, duration: 600 }, grid, slip: null, eng: { ctx: { currentTime: 0 }, onchange() {} }, post() {}, rep: { pos: grid.timeOf(beat) * 48000, frame: 0, rate: 1, playing: true } }); return d; };
test('a start near the 1 is pulled onto it, half time and double time included', () => {
  for (const [a, b] of [[122, 124], [88, 176], [176, 88], [88, 174], [174, 92], [150, 144]]) for (const off of [-0.9, -0.45, -0.1, 0, 0.1, 0.4, 0.9]) { const o = deck(a, 128 + off), d = deck(b, 0); d.sync(o, off); const A = { beat: o.beat(), bpm: o.bpm, loop: 0 }, B = { beat: d.beat(), bpm: d.bpm, loop: 0 };
    // Starting early asks for a place before the song begins. The deck stops at its first sample, so only late starts can be checked there.
    if (off < 0) { const e = deck(b, 64); e.sync(o, off); B.beat = e.beat(); B.bpm = e.bpm; }
    assert.ok(Math.abs(X.phraseOffset(A, B)) % 16 === 0, `${a} into ${b}, ${off} beats: phrase ${X.phraseOffset(A, B)}`); assert.ok(Math.abs(X.beatError(A, B)) < 2, `${a} into ${b}, ${off} beats: ${X.beatError(A, B)} ms`); }
});
