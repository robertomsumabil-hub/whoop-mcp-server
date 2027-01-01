// Shared helpers. Loaded in the page, in the worker and in the Node tests.
const TAU = Math.PI * 2, KEEP = 3; // records each worker keeps pressed
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// Wrap x into [-n/2, n/2): the signed distance to the nearest multiple of n.
const wrap = (x, n = 1) => x - n * Math.floor(x / n + 0.5);
const mod = (x, n) => ((x % n) + n) % n;

const NOTES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
// Camelot wheel: C major = 8B, A minor = 8A, and each fifth up adds one.
function camelot(pc, minor) {
  const maj = minor ? mod(pc + 3, 12) : pc;
  return { n: mod((maj * 7) % 12 + 7, 12) + 1, minor };
}
const camelotName = (pc, minor) => { const c = camelot(pc, minor); return c.n + (c.minor ? 'A' : 'B'); };
const keyName = (pc, minor) => (minor ? { 1: 'C#', 8: 'G#' }[pc] || NOTES[pc] : NOTES[pc]) + (minor ? 'm' : '');

// How well two keys sit together, 0-100. Shifts are in semitones and come from
// the tempo sliders: this player has no key lock, so moving tempo moves pitch.
function keyMatch(a, b, shiftA = 0, shiftB = 0) {
  if (!a || !b) return { score: 70, label: 'Key unknown' };
  const d = shiftB - shiftA, whole = Math.round(d), detune = Math.abs(d - whole);
  const ca = camelot(a.pc, a.minor), cb = camelot(mod(b.pc + whole, 12), b.minor);
  const step = Math.abs(wrap(ca.n - cb.n, 12)), same = ca.minor === cb.minor;
  let score, label;
  if (step === 0 && same) [score, label] = [100, 'Same key'];
  else if (step === 0) [score, label] = [94, 'Relative key'];
  else if (step === 1 && same) [score, label] = [94, 'Neighbour key'];
  else if (step === 1) [score, label] = [76, 'Close key'];
  else if (step === 2 && same) [score, label] = [68, 'Two steps apart'];
  else if (step === 5 && same) [score, label] = [50, 'Semitone lift'];
  else [score, label] = [step >= 5 ? 22 : 34, 'Keys clash'];
  if (detune > 0.32 && score > 50) label += ', a bit detuned';
  return { score: Math.round(score - 26 * smooth(0.2, 0.5, detune)), label, detune };
}

const semis = rate => 12 * Math.log2(Math.max(rate, 1e-3));
const fmtTime = s => { s = Math.max(0, s | 0); return ((s / 60) | 0) + ':' + String(s % 60).padStart(2, '0'); };
const gradeOf = s => (s >= 92 ? 'S' : s >= 84 ? 'A' : s >= 72 ? 'B' : s >= 58 ? 'C' : s >= 42 ? 'D' : 'F');

// A beat grid maps seconds to beats. Beat 0 is the "1" of a 32-beat phrase.
// `anchors` ([seconds, beat] pairs) bend it for songs played by real drummers.
class Grid {
  constructor({ bpm, first, anchors }) { this.bpm = bpm; this.first = first; this.anchors = anchors && anchors.length > 1 ? anchors : null; }
  seg(i, v) { const a = this.anchors; let lo = 0, hi = a.length - 2; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (a[m][i] <= v) lo = m; else hi = m - 1; } return [a[lo], a[lo + 1]]; }
  beatAt(sec) {
    if (!this.anchors) return (sec - this.first) * this.bpm / 60;
    const [p, q] = this.seg(0, sec); return p[1] + (sec - p[0]) * (q[1] - p[1]) / (q[0] - p[0]);
  }
  timeOf(beat) {
    if (!this.anchors) return this.first + beat * 60 / this.bpm;
    const [p, q] = this.seg(1, beat); return p[0] + (beat - p[1]) * (q[0] - p[0]) / (q[1] - p[1]);
  }
  bpmAt(sec) { if (!this.anchors) return this.bpm; const [p, q] = this.seg(0, sec); return 60 * (q[1] - p[1]) / (q[0] - p[0]); }
  shift(sec) { this.first += sec; if (this.anchors) this.anchors.forEach(a => (a[0] += sec)); }
  renumber(beats) { if (this.anchors) this.anchors.forEach(a => (a[1] -= beats)); this.first += beats * 60 / this.bpm; }
  scale(k) { this.bpm *= k; if (this.anchors) this.anchors.forEach(a => (a[1] *= k)); }
  toJSON() { return { bpm: this.bpm, first: this.first, anchors: this.anchors }; }
}
