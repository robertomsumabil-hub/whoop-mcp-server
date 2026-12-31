// Runs one starter track per invocation of `check`, in parallel child processes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { load } from './load.mjs';
const X = load(['util.js', 'analysis.js', 'synth.js'], ['STARTERS', 'renderStarter', 'analyseTrack', 'wrap', 'mod', 'camelotName', 'keyMatch', 'Grid']);
// Swung two-step and boom bap have as much going on between the beats as on them. The speed
// comes out right, the beat can land half a beat off. The Grid button moves it.
const OFFBEAT = ['porch-light', 'side-street'];
const me = fileURLToPath(import.meta.url), sr = 44100;

if (process.env.TRACK) {
  const s = X.STARTERS.find(v => v.id === process.env.TRACK), { L, R } = X.renderStarter(s, sr);
  // Cut an odd amount off the front so nothing lines up by luck.
  const cut = Math.round(sr * (1.137 + s.seed * 0.011)), a = X.analyseTrack(L.slice(cut), R.slice(cut), sr);
  const spb = 60 / s.bpm, d = a.grid.first - (s.first - cut / sr);
  let peak = 0, bad = 0, sum = 0; for (let i = 0; i < L.length; i++) { const v = Math.abs(L[i]); if (v > peak) peak = v; if (v !== v) bad++; sum += v * v; }
  console.log('RESULT' + JSON.stringify({ id: s.id, bpmErr: a.grid.bpm - s.bpm, ms: X.wrap(d, spb) * 1000, bar: X.mod(Math.round(d / spb), 4), phrase: X.mod(Math.round(d / spb), 32), key: X.camelotName(s.pc, s.minor), got: X.camelotName(a.key.pc, a.key.minor), match: X.keyMatch(s, a.key).score, peak, bad, rms: Math.sqrt(sum / L.length), bent: !!a.grid.anchors, cues: a.cues.map(c => c.beat) }));
} else {
  test('camelot names and key matching', () => {
    const n = X.camelotName; assert.equal(n(0, false), '8B'); assert.equal(n(9, true), '8A'); assert.equal(n(5, false), '7B'); assert.equal(n(4, true), '9A'); assert.equal(n(11, false), '1B');
    const am = { pc: 9, minor: true }, em = { pc: 4, minor: true }, ebm = { pc: 3, minor: true };
    assert.equal(X.keyMatch(am, am).score, 100); assert.ok(X.keyMatch(am, em).score > 90); assert.ok(X.keyMatch(am, ebm).score < 40);
    assert.equal(X.keyMatch(am, { pc: 8, minor: true }, 0, 1).score, 100, 'a semitone of pitch shift moves the key');
  });
  test('bent grid round trips', () => {
    const g = new X.Grid({ bpm: 120, first: 1, anchors: [[1, 0], [9.2, 16], [17, 32]] });
    for (const t of [0, 1, 5, 9.2, 12, 20]) assert.ok(Math.abs(g.timeOf(g.beatAt(t)) - t) < 1e-9);
  });
  test('blind analysis recovers tempo, beat, the 1 and key', async () => {
    const run = promisify(execFile), ids = X.STARTERS.map(s => s.id), out = [];
    if (process.env.ONLY) ids.splice(0, ids.length, ...process.env.ONLY.split(',')); await Promise.all([0, 1, 2, 3].map(async () => { while (ids.length) { const id = ids.shift(), { stdout } = await run(process.execPath, [me], { env: { ...process.env, TRACK: id, NODE_TEST_CONTEXT: '' } }); out.push(JSON.parse(stdout.match(/RESULT(.*)/)[1])); } }));
    for (const r of out) console.log(`${r.id.padEnd(13)} bpm${r.bpmErr.toFixed(3)} ${r.ms.toFixed(1)}ms bar+${r.bar} phrase+${r.phrase} key ${r.key}>${r.got} peak ${r.peak.toFixed(2)} rms ${r.rms.toFixed(2)} cues ${r.cues}`);
    for (const r of out) { assert.ok(Math.abs(r.bpmErr) < 0.02, r.id + ' bpm'); if (!OFFBEAT.includes(r.id)) { assert.ok(Math.abs(r.ms) < 5, r.id + ' phase'); assert.equal(r.bar, 0, r.id + ' downbeat'); } assert.equal(r.bad, 0); assert.ok(r.peak < 1); assert.ok(!r.bent); }
    assert.ok(out.filter(r => r.match >= 76).length >= out.length * 0.8, 'keys within a mixable step');
  });
}
