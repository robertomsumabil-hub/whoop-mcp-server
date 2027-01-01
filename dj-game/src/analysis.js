// Track analysis: tempo, beat grid, where the "1" is, key, energy and waveform.
// Pure functions on Float32Array audio, run in a worker.

function fftPlan(n) {
  const rev = new Uint32Array(n), cos = new Float32Array(n / 2), sin = new Float32Array(n / 2), bits = Math.log2(n);
  for (let i = 0; i < n; i++) { let r = 0; for (let b = 0; b < bits; b++) if (i & (1 << b)) r |= 1 << (bits - 1 - b); rev[i] = r; }
  for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos(TAU * i / n); sin[i] = Math.sin(TAU * i / n); }
  return (re, im) => {
    for (let i = 0; i < n; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let size = 2; size <= n; size <<= 1) {
      const h = size >> 1, step = n / size;
      for (let i = 0; i < n; i += size) for (let j = 0, k = 0; j < h; j++, k += step) {
        const a = i + j, b = a + h, wr = cos[k], wi = -sin[k];
        const xr = re[b] * wr - im[b] * wi, xi = re[b] * wi + im[b] * wr;
        re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
      }
    }
  };
}

// Split into three bands and return per-frame energy. hop is in samples.
function bandEnergies(L, R, sr, hop) {
  const n = L.length, F = Math.floor(n / hop);
  const low = new Float32Array(F), mid = new Float32Array(F), high = new Float32Array(F);
  const kl = 1 - Math.exp(-TAU * 150 / sr), kh = 1 - Math.exp(-TAU * 2200 / sr);
  let l1 = 0, l2 = 0, h1 = 0, h2 = 0;
  for (let f = 0, i = 0; f < F; f++) {
    let a = 0, b = 0, c = 0;
    for (let j = 0; j < hop; j++, i++) {
      const x = (L[i] + R[i]) * 0.5;
      l1 += (x - l1) * kl; l2 += (l1 - l2) * kl; h1 += (x - h1) * kh; h2 += (h1 - h2) * kh;
      const lo = l2, hi = x - h2, mi = h2 - l2;
      a += lo * lo; b += mi * mi; c += hi * hi;
    }
    low[f] = Math.sqrt(a / hop); mid[f] = Math.sqrt(b / hop); high[f] = Math.sqrt(c / hop);
  }
  return { low, mid, high, F };
}

const maxOf = a => { let m = 1e-9; for (let i = 0; i < a.length; i++) if (a[i] > m) m = a[i]; return m; };
function percentile(a, p) { const s = Float32Array.from(a).sort(); return s[Math.min(s.length - 1, Math.floor(p * s.length))] || 0; }

// Rise in log energy: large at note and drum attacks, blind to loudness.
function onsetEnvelope(e, lag) {
  const n = e.length, o = new Float32Array(n), ref = percentile(e, 0.95) || 1e-6, g = 60 / ref;
  for (let i = lag; i < n; i++) { const d = Math.log1p(e[i] * g) - Math.log1p(e[i - lag] * g); o[i] = d > 0 ? d : 0; }
  const m = percentile(o, 0.98) || 1; for (let i = 0; i < n; i++) o[i] = Math.min(o[i] / m, 1.5);
  return o;
}

function estimateTempo(on, fps, hint) {
  const D = 2, m = Math.floor(on.length / D), x = new Float32Array(m), fr = fps / D;
  let mean = 0; for (let i = 0; i < m; i++) { x[i] = on[i * D] + on[i * D + 1]; mean += x[i]; } mean /= m;
  for (let i = 0; i < m; i++) x[i] -= mean;
  const maxLag = Math.min(m - 1, Math.ceil(fr * 4)), ac = new Float32Array(maxLag + 2);
  for (let l = 1; l <= maxLag; l++) { let s = 0; for (let i = l; i < m; i++) s += x[i] * x[i - l]; ac[l] = s / (m - l); }
  const at = l => { const i = Math.floor(l); return i + 1 > maxLag ? 0 : lerp(ac[i], ac[i + 1], l - i); };
  let best = 120, top = -1e9;
  for (let bpm = 78; bpm <= 180; bpm += 0.25) {
    const lag = fr * 60 / bpm;
    let s = at(lag) + 0.5 * at(2 * lag) + 0.25 * at(3 * lag) + 0.35 * at(4 * lag) - 0.3 * at(1.5 * lag);
    const p = Math.log2(bpm / 122) / 0.5; s *= Math.exp(-0.5 * p * p);
    if (s > top) { top = s; best = bpm; }
  }
  // Drum and bass and other broken beats can read as two thirds or three quarters of
  // their speed. A bar repeats itself, so the speed whose bars match best is the right one.
  const bar = c => { let t = -1e9, w = c; for (let k = -10; k <= 10; k++) { const q = c * (1 + k * 0.0015), v = at(fr * 240 / q); if (v > t) { t = v; w = q; } } return [t, w]; }, was = best, plain = bar(best)[0];
  const need = plain * 1.6; for (const q of [1.5, 4 / 3, 2 / 3, 0.75]) if (was * q >= 78 && was * q <= 184) { const [v, w] = bar(was * q); if (v > need) { best = w; break; } }
  if (hint) best = hint;
  // Phase coherence over the whole song pins the tempo to about 0.01 BPM.
  const power = bpm => {
    let sum = 0;
    for (const [k, w] of [[1, 1], [2, 0.7], [4, 0.4]]) {
      const w0 = TAU * k * bpm / 60 / fr, c = Math.cos(w0), s = Math.sin(w0);
      let re = 0, im = 0, zr = 1, zi = 0;
      for (let i = 0; i < m; i++) { re += x[i] * zr; im += x[i] * zi; const t = zr * c - zi * s; zi = zr * s + zi * c; zr = t; if ((i & 1023) === 0) { const q = 1 / Math.hypot(zr, zi); zr *= q; zi *= q; } }
      sum += w * Math.hypot(re, im);
    }
    return sum;
  };
  let span = hint ? 0.4 : best * 0.02, step = 0.1, c = best, val = 0;
  for (let pass = 0; pass < 3; pass++) {
    let b = c, v = -1; for (let q = c - span; q <= c + span; q += step) { const p = power(q); if (p > v) { v = p; b = q; } }
    c = b; val = v; span = step * 1.5; step /= 6;
  }
  for (const grid of [1, 0.5]) { const r = Math.round(c / grid) * grid; if (Math.abs(r - c) < 0.035 && power(r) > val * 0.985) { c = r; break; } }
  let tot = 1e-9; for (let i = 0; i < m; i++) tot += Math.abs(x[i]);
  return { bpm: c, strength: clamp(power(c) / tot / 0.9) };
}

// Offset (frames) in [0, period) that lines the grid up with attacks between a and b.
function phaseOf(on, period, a = 0, b = on.length) {
  const N = Math.max(8, Math.round(period)), h = new Float32Array(N);
  for (let i = a; i < b; i++) if (on[i] > 0) { const p = mod(i / period, 1) * N, k = Math.floor(p), t = p - k; h[k % N] += on[i] * (1 - t); h[(k + 1) % N] += on[i] * t; }
  const s = new Float32Array(N); let bi = 0;
  for (let i = 0; i < N; i++) { for (let j = -2; j <= 2; j++) s[i] += h[mod(i + j, N)] * (3 - Math.abs(j)); if (s[i] > s[bi]) bi = i; }
  let w = 0, sum = 0, all = 1e-9; for (let j = -3; j <= 3; j++) { const v = h[mod(bi + j, N)]; w += v * j; sum += v; }
  for (let i = 0; i < N; i++) all += h[i];
  return { frame: mod((bi + (sum ? w / sum : 0)) / N, 1) * period, focus: sum / all };
}

// Key templates shaped for chord-based dance music.
const PROFILE_MAJ = [5, 0.5, 2.5, 0.5, 4, 3, 0.5, 4.5, 0.5, 2.7, 0.5, 2.2];
const PROFILE_MIN = [5, 0.5, 2.4, 4, 0.5, 3, 0.5, 4.5, 2.5, 0.5, 2.8, 0.6];

function chromaFrames(L, R, sr) {
  const dec = Math.max(1, Math.round(sr / 11025)), fs = sr / dec, m = Math.floor(L.length / dec), x = new Float32Array(m);
  let p = 0, q = 0; const k = 1 - Math.exp(-TAU * 2600 / sr);
  for (let i = 0, j = 0; j < m; j++) { for (let d = 0; d < dec; d++, i++) { p += ((L[i] + R[i]) * 0.5 - p) * k; q += (p - q) * k; } x[j] = q; }
  const N = 4096, hop = 2048, fft = fftPlan(N), win = new Float32Array(N), map = new Int8Array(N / 2).fill(-1), wt = new Float32Array(N / 2);
  for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(TAU * i / N);
  for (let i = 1; i < N / 2; i++) { const f = i * fs / N; if (f < 110 || f > 1800) continue; const n = 69 + 12 * Math.log2(f / 440), r = Math.round(n); map[i] = mod(r, 12); wt[i] = Math.max(0, 1 - 1.6 * Math.abs(n - r)); }
  const F = Math.max(1, Math.floor((m - N) / hop) + 1), out = [], re = new Float32Array(N), im = new Float32Array(N);
  for (let f = 0; f < F; f++) {
    const c = new Float32Array(12);
    for (let i = 0; i < N; i++) { re[i] = (x[f * hop + i] || 0) * win[i]; im[i] = 0; }
    fft(re, im);
    for (let i = 1; i < N / 2; i++) if (map[i] >= 0) { const a = Math.hypot(re[i], im[i]); c[map[i]] += Math.sqrt(a) * wt[i]; }
    out.push(c);
  }
  return { frames: out, fps: fs / hop, total: keyChroma(x, fs) };
}

// Whole-song pitch profile from spectral peaks. Each peak also votes for the
// notes it could be a harmonic of; without that, fifths read as the root.
function keyChroma(x, fs) {
  const N = 8192, fft = fftPlan(N), re = new Float32Array(N), im = new Float32Array(N), m = new Float32Array(N / 2), tot = new Float32Array(12);
  for (let f = 0; f + N <= x.length; f += N) {
    for (let i = 0; i < N; i++) { re[i] = x[f + i] * (0.5 - 0.5 * Math.cos(TAU * i / N)); im[i] = 0; }
    fft(re, im); for (let i = 0; i < N / 2; i++) m[i] = Math.hypot(re[i], im[i]);
    const c = new Float32Array(12); let top = 1e-9;
    for (let i = 2; i < N / 2 - 1; i++) {
      if (m[i] < m[i - 1] || m[i] < m[i + 1]) continue;
      const d = 0.5 * (m[i - 1] - m[i + 1]) / (m[i - 1] - 2 * m[i] + m[i + 1] || 1), fr = (i + d) * fs / N; if (fr < 60 || fr > 2000) continue;
      for (let h = 1; h <= 4 && fr / h > 30; h++) { const n = 69 + 12 * Math.log2(fr / h / 440), r = Math.round(n); c[mod(r, 12)] += Math.sqrt(m[i]) * Math.cos(Math.PI * (n - r)) ** 2 * 0.55 ** (h - 1); }
    }
    for (let k = 0; k < 12; k++) top = Math.max(top, c[k]); for (let k = 0; k < 12; k++) tot[k] += c[k] / top;
  }
  return tot;
}

function keyFromChroma(c) {
  let best = { r: -2 }, second = -2; const mc = c.reduce((a, b) => a + b, 0) / 12;
  for (const minor of [false, true]) {
    const P = minor ? PROFILE_MIN : PROFILE_MAJ, mp = P.reduce((a, b) => a + b, 0) / 12;
    for (let k = 0; k < 12; k++) {
      let s = 0, a = 1e-9, b = 1e-9; for (let i = 0; i < 12; i++) { const u = c[(i + k) % 12] - mc, v = P[i] - mp; s += u * v; a += u * u; b += v * v; }
      const r = s / Math.sqrt(a * b); if (r > best.r) { second = best.r; best = { r, pc: k, minor }; } else if (r > second) second = r;
    }
  }
  return { pc: best.pc, minor: best.minor, confidence: clamp((best.r - second) * 8) };
}

// `known` carries { bpm, first, key } for tracks whose grid is already exact, or
// { grid, marks, key } from a DJ library: beats and bars are right, the phrase is
// not stored, and the times may be off by the decoder's start-up delay.
function analyseTrack(L, R, sr, known = {}) {
  const hop = Math.round(sr / 344.5), fps = sr / hop, dur = L.length / sr;
  const e = bandEnergies(L, R, sr, hop), F = e.F;
  const oL = onsetEnvelope(e.low, 4), oM = onsetEnvelope(e.mid, 3), oH = onsetEnvelope(e.high, 3);
  const on = new Float32Array(F); for (let i = 0; i < F; i++) on[i] = 1.4 * oL[i] + 0.8 * oM[i] + 0.7 * oH[i];

  if (known.grid) known = { ...known, bpm: known.grid.bpm };
  let { bpm, strength } = known.bpm ? { bpm: known.bpm, strength: 1 } : estimateTempo(on, fps, known.tap);
  let period = fps * 60 / bpm, anchors = null, base, focus = 1;
  if (known.first != null) base = known.first * fps;
  else if (known.grid) {
    anchors = known.grid.anchors ? known.grid.anchors.map(a => [...a]) : null; base = known.grid.first * fps;
    const g = new Grid(known.grid), sharp = new Float32Array(F), h = new Float32Array(41); for (let i = 0; i < F; i++) sharp[i] = oL[i] + 0.6 * oM[i] + 0.3 * oH[i];
    // Average attack around every beat, 58 ms either side. The peak is the true beat.
    for (let b = Math.ceil(g.beatAt(1)), n = g.beatAt(dur - 1); b < n; b++) { const c = Math.round(g.timeOf(b) * fps); for (let j = -20; j <= 20; j++) h[j + 20] += sharp[c + j] || 0; }
    let k = 0, tot = 1e-9; for (let j = 0; j < 41; j++) { tot += h[j]; if (h[j] > h[k]) k = j; } let w = 0, sum = 1e-9; for (let j = Math.max(0, k - 2); j <= Math.min(40, k + 2); j++) { w += h[j] * j; sum += h[j]; }
    const d = w / sum - 20 - 1.6; if (h[k] / tot > 0.06 && Math.abs(d / fps) < 0.05) { base += d; if (anchors) anchors.forEach(a => (a[0] += d / fps)); }
  }
  else {
    // Kick and hat attacks agree on the beat; the high band is the sharpest clock.
    const sharp = new Float32Array(F); for (let i = 0; i < F; i++) sharp[i] = oL[i] + 0.6 * oM[i] + 0.3 * oH[i];
    const coarse = phaseOf(on, period), fine = phaseOf(sharp, period); focus = fine.focus;
    base = Math.abs(wrap(fine.frame - coarse.frame, period)) < period * 0.12 ? fine.frame : coarse.frame;
    base -= 1.6; // the envelope peaks a few ms after the true attack
    // Follow drift in windows of 16 beats. Studio-quantised songs come out flat.
    const win = Math.round(period * 16), pts = []; let off = 0;
    for (let a = 0; a + win <= F; a += win) {
      const p = phaseOf(on, period, a, a + win); if (p.focus < 0.16) continue;
      const d = wrap(p.frame - 1.6 - base - off, period); if (Math.abs(d) > period * 0.2) continue;
      off += d * 0.7; pts.push([a + win / 2, off]);
    }
    if (pts.length > 4) {
      const sm = pts.map((p, i) => { const q = pts.slice(Math.max(0, i - 1), i + 2).map(v => v[1]).sort((x, y) => x - y); return [p[0], q[q.length >> 1]]; });
      const dev = sm.map(p => p[1]).sort((x, y) => x - y), spread = dev[Math.floor(dev.length * 0.9)] - dev[Math.floor(dev.length * 0.1)];
      if (spread / fps > 0.022) anchors = sm.map(p => { const b = Math.round((p[0] - base) / period); return [(base + b * period + p[1]) / fps, b]; });
    }
  }
  const grid = new Grid({ bpm, first: base / fps, anchors });

  // Beat-synchronous features.
  const b0 = Math.ceil(grid.beatAt(0) - 0.02), b1 = Math.floor(grid.beatAt(dur)), nb = Math.max(1, b1 - b0);
  const chroma = chromaFrames(L, R, sr), feat = [];
  for (let i = 0; i < nb; i++) {
    const fa = Math.max(0, Math.round(grid.timeOf(b0 + i) * fps)), fb = Math.min(F, Math.round(grid.timeOf(b0 + i + 1) * fps));
    let l = 0, m = 0, h = 0, hit = 0; for (let f = fa; f < fb; f++) { l += e.low[f] ** 2; m += e.mid[f] ** 2; h += e.high[f] ** 2; }
    for (let f = Math.max(0, fa - 8); f < Math.min(F, fa + 14); f++) hit = Math.max(hit, oM[f] + oH[f]);
    const n = Math.max(1, fb - fa), c = new Float32Array(12), ca = Math.floor(grid.timeOf(b0 + i) * chroma.fps), cb = Math.max(ca + 1, Math.floor(grid.timeOf(b0 + i + 1) * chroma.fps));
    for (let f = ca; f < cb; f++) { const s = chroma.frames[clamp(f, 0, chroma.frames.length - 1)]; for (let k = 0; k < 12; k++) c[k] += s[k]; }
    feat.push({ l: Math.sqrt(l / n), m: Math.sqrt(m / n), h: Math.sqrt(h / n), hit, c });
  }
  const refL = percentile(feat.map(f => f.l), 0.9) || 1e-6;
  const rms = feat.map(f => Math.sqrt(f.l ** 2 + f.m ** 2 + f.h ** 2)), refE = percentile(rms, 0.92) || 1e-6;
  const loud = Math.sqrt(rms.filter(v => v > refE * 0.4).reduce((a, v) => a + v * v, 0) / Math.max(1, rms.filter(v => v > refE * 0.4).length)) || 0.1;
  const key = known.key || keyFromChroma(chroma.total);

  // Which beat is the 1, then which bar starts the 8-bar phrase. Chords change on the 1 in nearly
  // everything; a snare on 2 and 4 is only a hint, since broken beats put it elsewhere.
  let downConf = 1, moved = 0;
  if (known.first == null) {
    const vec = (i, w) => { const v = new Float32Array(15); for (let j = i; j < i + w; j++) { const f = feat[j]; if (!f) continue; let s = 1e-9; for (const c of f.c) s += c * c; s = Math.sqrt(s); for (let k = 0; k < 12; k++) v[k] += f.c[k] / s / w; v[12] += 1.6 * f.l / refL / w; v[13] += 1.2 * f.m / refE / w; v[14] += 2 * f.h / refE / w; } return v; };
    const dist = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2; return Math.sqrt(s); };
    const bar = [0, 0, 0, 0], back = [0, 0, 0, 0];
    for (let i = 2; i < nb - 2; i++) { bar[i % 4] += dist(vec(i - 2, 2), vec(i, 2)); back[i % 4] += feat[i].hit; }
    for (let i = 8; i < nb - 8; i++) bar[i % 4] += 1.5 * dist(vec(i - 8, 8), vec(i, 8)) ** 1.5;
    const tb = back.reduce((a, v) => a + v, 1e-9), ta = bar.reduce((a, v) => a + v, 1e-9);
    const s = bar.map((v, k) => 4 * v / ta + 0.3 * (back[(k + 1) % 4] + back[(k + 3) % 4] - back[k] - back[(k + 2) % 4]) / tb);
    const ord = [0, 1, 2, 3].sort((x, y) => s[y] - s[x]), d = known.grid ? mod(-b0, 4) : ord[0]; downConf = known.grid ? 1 : clamp((s[d] - s[ord[1]]) * 8);
    const ph = new Array(8).fill(0), nbar = Math.floor((nb - d) / 4);
    for (let q = 2; q < nbar - 2; q++) ph[q % 8] += dist(vec(d + q * 4 - 8, 8), vec(d + q * 4, 8)) ** 2;
    // Cue points set by a DJ nearly always sit on the 1 of a phrase.
    if (known.marks) { const top = Math.max(...ph, 1e-6); for (const t of known.marks) { const q = (grid.beatAt(t) - b0 - d) / 4; if (Math.abs(q - Math.round(q)) < 0.06) ph[mod(Math.round(q), 8)] += top * 0.45; } }
    const p = ph.indexOf(Math.max(...ph));
    moved = b0 + d + p * 4; grid.renumber(moved);
    while (grid.timeOf(-32) > -0.05) { grid.renumber(-32); moved -= 32; }
  }

  // Per-beat curves; entry i belongs to beat `beat0 + i` of the final numbering.
  const curve = { beat0: b0 - moved, energy: [], low: [] };
  for (let i = 0; i < nb; i++) { curve.energy.push(+clamp(rms[i] / refE, 0, 1.2).toFixed(3)); curve.low.push(+clamp(feat[i].l / refL, 0, 1.2).toFixed(3)); }

  // Colour waveform at 150 columns a second.
  const wps = 150, W = Math.floor(dur * wps), wave = new Uint8Array(W * 3), ml = percentile(e.low, 0.995), mm = percentile(e.mid, 0.995), mh = percentile(e.high, 0.995);
  for (let i = 0; i < W; i++) {
    const a = Math.floor(i * fps / wps), b = Math.min(F, Math.max(a + 1, Math.floor((i + 1) * fps / wps))); let l = 0, m = 0, h = 0;
    for (let f = a; f < b; f++) { l = Math.max(l, e.low[f]); m = Math.max(m, e.mid[f]); h = Math.max(h, e.high[f]); }
    wave[i * 3] = 255 * clamp(l / ml); wave[i * 3 + 1] = 255 * clamp(m / mm); wave[i * 3 + 2] = 255 * clamp(h / mh);
  }
  return {
    grid: grid.toJSON(), key, duration: dur, curve, wave, wps, gain: clamp(0.17 / loud, 0.2, 4),
    confidence: { tempo: clamp(strength * 1.1), phase: clamp(focus * 2), one: downConf }, cues: findCues(grid, curve, dur),
  };
}

// Mix-in, first drop, breakdown and mix-out points, all on 8-bar phrases.
function findCues(grid, curve, dur) {
  const avg = (b, n) => { let s = 0, c = 0; for (let i = b; i < b + n; i++) { const v = curve.low[i - curve.beat0], w = curve.energy[i - curve.beat0]; if (v != null) { s += v * 0.6 + w * 0.4; c++; } } return c ? s / c : 0; };
  const last = Math.floor(grid.beatAt(dur)), ph = []; for (let b = 0; b + 16 <= last; b += 16) ph.push(b);
  let drop = 32, up = -1, brk = 0, down = -1;
  for (const b of ph) { if (b < 16) continue; const d = avg(b, 16) - avg(b - 16, 16); if (d > up + 0.02 && b < last * 0.7) { up = d; drop = b; } if (-d > down + 0.02 && b > last * 0.2 && b < last * 0.8) { down = -d; brk = b; } }
  let out = Math.floor((last - 32) / 32) * 32; while (out > last * 0.6 && avg(out, 16) < 0.35) out -= 32;
  return [0, drop, brk || drop + 64, Math.max(out, 0)].map(b => ({ beat: b, sec: Math.max(0, grid.timeOf(b)) }));
}
