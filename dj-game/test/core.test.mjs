import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './load.mjs';
const X = load(['util.js', 'core.js'], ['DeckCore']);

// Two decks on one audio clock. A jump sent at `sent` only reaches the audio thread `wait` frames later.
function run(wait, at) {
  const sr = 48000, mk = () => { const c = new X.DeckCore(sr); c.msg({ t: 'load', L: new Float32Array(sr * 20), R: new Float32Array(sr * 20), pos: 0, seq: 1 }); c.msg({ t: 'play', on: true }); return c; }, a = mk(), b = mk(), L = new Float32Array(128), R = new Float32Array(128); let f = 0;
  const go = n => { for (let i = 0; i < n; i += 128) { a.render(L, R, 128, f); b.render(L, R, 128, f); f += 128; } }; go(sr); const sent = f, want = a.pos + 4800; go(wait); b.msg({ t: 'seek', pos: want, seq: 2, at: at ? sent : null }); go(sr); return Math.round(b.pos - a.pos - 4800);
}
test('a jump lands on time however late its message arrives', () => { for (const w of [0, 128, 1024, 5760]) assert.ok(Math.abs(run(w, true)) <= 1, `${w}: ${run(w, true)}`); });
test('a cue pad starts from its first sample', () => { assert.equal(run(1024, false), -1024); });
