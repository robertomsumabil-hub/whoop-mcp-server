// The crowd: how many people are on the floor and how much they are into it.

// The energy a room wants at each point of a night, 0-1 across the set.
const ARC = [[0, 0.4], [0.2, 0.52], [0.45, 0.7], [0.7, 0.9], [0.88, 0.86], [1, 0.62]];
const arcAt = t => { for (let i = 1; i < ARC.length; i++) if (t <= ARC[i][0]) return lerp(ARC[i - 1][1], ARC[i][1], (t - ARC[i - 1][0]) / (ARC[i][0] - ARC[i - 1][0])); return ARC.at(-1)[1]; };
const arcName = t => (t < 0.2 ? 'Warm-up' : t < 0.55 ? 'Building' : t < 0.88 ? 'Peak time' : 'Last tracks');

class Crowd {
  constructor(mode = 'free', length = 720, want = null) { this.want = want; this.low = 100; this.trust = 0.62; this.mode = mode; this.length = length; this.hype = 36; this.t = 0; this.stale = 0; this.score = 0; this.combo = 0; this.bestCombo = 0; this.played = []; this.lastTrack = null; this.over = false; this.mixes = []; this.avgE = 0.5; this.peak = 36; }
  progress() { return this.mode === 'night' ? clamp(this.t / this.length) : 0.45; }
  wants() { return this.want ?? arcAt(this.progress()); }

  // `s`: { track: {id, energy}, energyNow, silent, live: {ms, clash}, mixing }
  tick(dt, s) {
    const ev = []; if (this.over) return ev;
    if (s.track) this.t += dt;
    let target = 30, rate = 0.05;
    if (s.track) {
      if (s.track.id !== this.lastTrack) { this.lastTrack = s.track.id; this.stale = 0; }
      this.stale += dt; const e = s.energyNow, jump = e - this.avgE; this.avgE = lerp(this.avgE, e, 1 - Math.exp(-dt / 5));
      if (jump > 0.38 && !this.dropCool) { this.hype += 7; this.dropCool = 12; ev.push({ type: 'drop' }); }
      this.dropCool = Math.max(0, (this.dropCool || 0) - dt);
      const fit = 1 - Math.min(1, Math.abs(s.track.energy - this.wants()) * 1.7);
      target = 34 + 30 * fit + 14 * e + Math.min(16, this.combo * 4) + (this.trust - 0.62) * 60; // they remember how the last mixes felt
      const bored = smooth(150, 260, this.stale); target -= 46 * bored; if (bored > 0.5 && !this.warned) { this.warned = true; ev.push({ type: 'bored' }); } if (bored < 0.1) this.warned = false;
    } else if (s.silent) { target = 0; rate = 0.22; }
    this.hype += (target - this.hype) * (1 - Math.exp(-dt * rate));
    if (s.mixing && s.live) { const ms = Math.abs(s.live.ms); if (ms > 38) { this.hype -= dt * lerp(1.5, 5, smooth(38, 110, ms)); this.wince = 1; } if (s.live.clash > 0.5) this.hype -= dt * 0.7; }
    this.wince = Math.max(0, (this.wince || 0) - dt * 1.5);
    this.hype = clamp(this.hype, 0, 100); this.peak = Math.max(this.peak, this.hype); if (this.t > 12) this.low = Math.min(this.low, this.hype);
    if (s.track) this.score += dt * this.hype * 0.12;
    if (this.mode !== 'free') { if (this.mode === 'night' && this.t >= this.length) { this.over = true; ev.push({ type: 'end' }); } else if (this.hype < 2 && this.t > 20) { this.over = true; ev.push({ type: 'cleared' }); } }
    return ev;
  }

  // Song choice: right energy for this moment, not a repeat, no wild tempo leap.
  rate(from, to) {
    const want = this.wants(), off = to.energy - want; let s = 100 - Math.abs(off) * 150, why = Math.abs(off) < 0.14 ? 'Right energy for the room' : off > 0 ? 'Hotter than the room is ready for' : 'Too mellow for this moment';
    if (this.played.includes(to.id)) { s -= 45; why = 'They already heard that one tonight'; }
    if (from && Math.abs(to.energy - from.energy) > 0.42) { s -= 18; why = 'Big jump in energy from the last track'; }
    return { score: Math.round(clamp(s, 0, 100)), why };
  }
  mix(result, from, to, assist = 1) {
    const pick = this.rate(from, to), good = result.score >= 72; this.trust = lerp(this.trust, result.score / 100, 0.5);
    this.combo = good ? this.combo + 1 : 0; this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.hype = clamp(this.hype + (result.score - 62) * (result.score < 62 ? 0.7 : 0.42) + (pick.score - 55) * 0.12, 0, 100); this.peak = Math.max(this.peak, this.hype);
    const pts = Math.round((result.score * 10 + pick.score * 3) * (1 + Math.min(this.combo, 8) * 0.15) * assist * (result.sync ? 0.6 : 1));
    this.score += pts; if (from) this.played.push(from.id); this.mixes.push({ ...result, trace: undefined, pick: pick.score }); return { pick, pts };
  }
}
