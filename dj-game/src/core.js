// Sample-accurate deck player. Runs inside an AudioWorklet, or on the main
// thread through a ScriptProcessor when a page is not allowed to load one.
class DeckCore {
  constructor(sr) { this.sr = sr; this.L = this.R = null; this.len = 0; this.pos = 0; this.playing = false; this.tempo = 1; this.rate = 1; this.bend = 0; this.amp = 0; this.touch = false; this.target = 0; this.vel = 0; this.loop = null; this.ghost = 0; this.gpos = 0; this.seq = 0; this.mul = 1; this.mulTo = 1; this.mulBy = 1; }
  msg(m) {
    if (m.seq) this.seq = m.seq;
    if (m.t === 'load') { this.L = m.L; this.R = m.R; this.len = m.L.length; this.pos = m.pos || 0; this.playing = false; this.amp = 0; this.loop = null; this.touch = false; this.bend = 0; this.ghost = 0; this.mul = this.mulTo = 1; }
    else if (m.t === 'play') this.playing = m.on;
    else if (m.t === 'seek') { this.jump(m.pos); this.due = m.at; }
    else if (m.t === 'tempo') this.tempo = m.v;
    else if (m.t === 'nudge') this.bend = Math.max(-0.6, Math.min(0.6, this.bend + m.d / 0.07));
    else if (m.t === 'touch') { this.touch = m.on; this.target = this.pos; this.vel = 0; this.bend = 0; }
    else if (m.t === 'turn') this.target += m.d * this.sr;
    // Turntable tricks: the platter slows to a stop, or runs backwards.
    else if (m.t === 'mul') { this.mulTo = m.v; this.mulBy = m.sec ? 1 / (m.sec * this.sr) : 1; if (!m.sec) this.mul = m.v; }
    else if (m.t === 'loop') this.loop = m.a == null ? null : [m.a, m.b];
  }
  jump(p) { if (this.amp > 0.01) { this.ghost = this.amp; this.gpos = this.pos; this.amp = 0; } this.pos = Math.max(0, Math.min(this.len, p)); this.target = this.pos; }
  read(b, p) {
    const i = Math.floor(p); if (i < 1 || i > this.len - 3) return 0;
    const f = p - i, a = b[i - 1], c = b[i], d = b[i + 1], e = b[i + 2], k = (d - a) * 0.5, v = c - d, w = k + v, q = w + v + (e - c) * 0.5;
    return (((q * f) - (w + q)) * f + k) * f + c;
  }
  // `frame` is the audio clock at the first sample. A jump asked for at `due` arrives a little later, so the song moves on by that much.
  render(oL, oR, n, frame) {
    if (!this.L) { oL.fill(0); oR.fill(0); return; }
    if (this.due != null) { if (frame != null && this.playing && !this.touch) { this.pos = Math.min(this.len, this.pos + Math.max(0, Math.min(this.sr, frame - this.due)) * this.tempo); this.target = this.pos; } this.due = null; }
    const step = 1 / (0.0025 * this.sr), kb = Math.exp(-1 / (0.07 * this.sr)), kr = 1 - Math.exp(-1 / (0.004 * this.sr));
    for (let i = 0; i < n; i++) {
      const want = this.touch ? 1 : this.playing && this.pos < this.len ? 1 : 0;
      this.amp += Math.max(-step, Math.min(step, want - this.amp));
      if (this.mul !== this.mulTo) { const d = this.mulTo - this.mul; this.mul = Math.abs(d) <= this.mulBy ? this.mulTo : this.mul + Math.sign(d) * this.mulBy; }
      this.rate += (this.tempo * (1 + this.bend) * this.mul - this.rate) * kr; this.bend *= kb;
      let g = this.amp;
      if (this.touch) { const d = (this.target - this.pos) * 0.004; this.vel += (d - this.vel) * 0.08; this.pos += this.vel; g *= Math.min(1, Math.abs(this.vel) * 12); if (this.pos < 0) this.pos = this.target = 0; }
      else if (this.playing || this.amp > 0) { this.vel = this.rate; this.pos += this.rate; if (this.pos < 0) this.pos = 0; if (this.mul < 0.15 && this.mul >= 0) g *= this.mul / 0.15; }
      if (this.loop && this.playing && !this.touch && this.pos >= this.loop[1]) { const o = this.loop[1] - this.loop[0]; if (this.pos - this.loop[1] < o) { const p = this.pos - o; this.jump(p); } }
      let l = this.read(this.L, this.pos) * g, r = this.read(this.R, this.pos) * g;
      if (this.ghost > 0) { l += this.read(this.L, this.gpos) * this.ghost; r += this.read(this.R, this.gpos) * this.ghost; this.gpos += this.rate; this.ghost -= step; }
      oL[i] = l; oR[i] = r;
    }
    if (this.pos >= this.len && this.playing && !this.touch) this.playing = false;
  }
  state() { return { pos: this.pos, rate: this.touch ? this.vel : this.playing ? this.rate : 0, playing: this.playing, seq: this.seq }; }
}
