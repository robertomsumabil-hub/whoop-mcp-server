// Starter tracks: original melodic, tropical and progressive house, rendered on
// the fly so there is something to practise with before any music is imported.

const CH = { m: [0, 3, 7], M: [0, 4, 7], m7: [0, 3, 7, 10], M7: [0, 4, 7, 11], s2: [0, 2, 7], a9: [0, 4, 7, 14], m9: [0, 3, 7, 14] };

// Sections: [bars, layers]. k kick, c clap, h hats, o open hat, p percussion,
// b bass, s stabs, d pad, a arp, l lead, r riser, x crash, f filtered intro.
const FULL = 'kchopbsdal';
const STARTERS = [
  { id: 'low-tide', title: 'Low Tide', genre: 'Tropical house', bpm: 118, pc: 0, minor: false, energy: 0.42, seed: 3, swing: 0.08,
    prog: [[0, 'M7'], [9, 'm7'], [5, 'M7'], [7, 'a9']], arp: 'marimba', lead: 'flute', bass: 'round', stab: 'keys',
    arpPat: '0..2.1..3..2.1..', motif: [[0, 16, 3], [3, 14, 3], [6, 12, 6], [16, 11, 3], [19, 12, 3], [22, 14, 8]],
    form: [[8, 'khp'], [8, 'khpc'], [8, 'khpcbs'], [16, 'kchpbsda'], [8, 'dalr'], [16, FULL + 'x'], [8, 'kchpbs'], [8, 'khpc'], [4, 'khp']] },
  { id: 'last-light', title: 'Last Light', genre: 'Deep house', bpm: 119, pc: 2, minor: true, energy: 0.38, seed: 9, swing: 0.1,
    prog: [[0, 'm9'], [8, 'M7'], [3, 'M7'], [10, 'a9']], arp: 'keys', lead: 'bell', bass: 'round', stab: 'keys',
    arpPat: '0...2...1...3...', motif: [[0, 14, 6], [8, 12, 6], [16, 10, 6], [24, 7, 8]],
    form: [[8, 'kh'], [8, 'khcp'], [8, 'khcpb'], [16, 'khcpbsd'], [8, 'dlr'], [16, 'kchpobsdlx'], [8, 'khcpbs'], [8, 'khcp'], [4, 'kh']] },
  { id: 'salt-air', title: 'Salt Air', genre: 'Tropical house', bpm: 120, pc: 7, minor: false, energy: 0.52, seed: 5, swing: 0.06,
    prog: [[5, 'M7'], [7, 'M'], [9, 'm7'], [0, 'a9']], arp: 'pluck', lead: 'marimba', bass: 'round', stab: 'pluck',
    arpPat: '0.2.1.3.0.2.3.1.', motif: [[0, 12, 2], [3, 14, 2], [6, 16, 4], [12, 14, 3], [16, 12, 2], [19, 11, 2], [22, 7, 8]],
    form: [[8, 'khp'], [8, 'khpc'], [8, 'khpcb'], [16, 'kchpbsa'], [8, 'dalr'], [16, FULL + 'x'], [8, 'kchpba'], [8, 'khpc'], [4, 'khp']] },
  { id: 'desert-radio', title: 'Desert Radio', genre: 'Melodic house', bpm: 121, pc: 4, minor: true, energy: 0.6, seed: 12, swing: 0.05,
    prog: [[0, 'm7'], [0, 'm7'], [8, 'M7'], [10, 's2']], arp: 'pluck', lead: 'vox', bass: 'drive', stab: 'pad2',
    arpPat: '0.0.2.0.3.0.2.1.', motif: [[0, 7, 6], [8, 10, 4], [12, 12, 8], [24, 10, 6]],
    form: [[8, 'khp'], [8, 'khpc'], [8, 'khpcb'], [16, 'kchopba'], [8, 'dalr'], [16, FULL + 'x'], [8, 'kchpba'], [8, 'khpc'], [4, 'khp']] },
  { id: 'night-swim', title: 'Night Swim', genre: 'Melodic house', bpm: 122, pc: 9, minor: true, energy: 0.66, seed: 7, swing: 0.03,
    prog: [[0, 'm9'], [8, 'M7'], [3, 'a9'], [10, 's2']], arp: 'pluck', lead: 'saw', bass: 'drive', stab: 'pluck',
    arpPat: '0.1.2.3.2.1.2.3.', motif: [[0, 12, 6], [6, 15, 6], [12, 14, 4], [16, 10, 8], [24, 7, 8]],
    form: [[8, 'khp'], [8, 'khpc'], [8, 'khpcb'], [16, 'kchopba'], [8, 'dalr'], [16, FULL + 'x'], [8, 'kchpba'], [8, 'khpc'], [4, 'khp']] },
  { id: 'glass-hour', title: 'Glass Hour', genre: 'Progressive house', bpm: 124, pc: 11, minor: true, energy: 0.76, seed: 21, swing: 0,
    prog: [[0, 'm7'], [3, 'M'], [8, 'M7'], [10, 'M']], arp: 'saw', lead: 'bell', bass: 'offbeat', stab: 'saw',
    arpPat: '0123120321302132', motif: [[0, 19, 4], [6, 17, 4], [12, 15, 4], [18, 14, 6], [26, 12, 6]],
    form: [[16, 'khp'], [8, 'khpcb'], [16, 'kchopba'], [8, 'dalr'], [16, FULL + 'x'], [8, 'kchpba'], [8, 'khpc'], [8, 'khp']] },
  { id: 'long-way-up', title: 'Long Way Up', genre: 'Progressive house', bpm: 126, pc: 2, minor: false, energy: 0.88, seed: 33, swing: 0,
    prog: [[9, 'm7'], [5, 'M7'], [0, 'M'], [7, 'M']], arp: 'saw', lead: 'saw', bass: 'offbeat', stab: 'saw',
    arpPat: '0213021302130213', motif: [[0, 16, 6], [6, 19, 6], [12, 16, 4], [16, 14, 6], [22, 12, 4], [26, 14, 6]],
    form: [[16, 'khp'], [8, 'khpcb'], [16, 'kchopba'], [12, 'dalr'], [16, FULL + 'x'], [8, 'kchpba'], [8, 'khpc'], [8, 'khp']] },
  { id: 'switchback', title: 'Switchback', genre: 'Tech house', bpm: 126, pc: 6, minor: true, energy: 0.92, seed: 41, swing: 0.09,
    prog: [[0, 'm7'], [0, 'm7'], [0, 'm7'], [10, 's2']], arp: 'keys', lead: 'vox', bass: 'tech', stab: 'stab',
    arpPat: '0..0..2..0..3...', motif: [[4, 7, 2], [12, 10, 2], [20, 7, 2], [28, 12, 3]],
    form: [[16, 'khp'], [8, 'khpcb'], [16, 'kchopbs'], [8, 'pslr'], [16, 'kchopbslax'], [8, 'kchpbs'], [8, 'khpc'], [8, 'khp']] },
];
for (const s of STARTERS) { s.artist = 'House originals'; s.bars = s.form.reduce((a, f) => a + f[0], 0); s.first = 0.06; s.duration = s.first + s.bars * 240 / s.bpm + 2.5; }

function rng(seed) { let s = seed * 7919 + 1; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
const hz = m => 440 * Math.pow(2, (m - 69) / 12);

function svf(sr) { let l = 0, b = 0; return (x, fc, q) => { const f = 2 * Math.sin(Math.PI * Math.min(fc, sr / 6.5) / sr); l += f * b; const h = x - l - q * b; b += f * h; return { l, b, h }; }; }
// Same filter without the object, returning low-pass only (hot path).
function lp2(sr) { let l = 0, b = 0; return (x, fc, q) => { const f = 2 * Math.sin(Math.PI * Math.min(fc, sr / 6.5) / sr); l += f * b; b += f * (x - l - q * b); return l; }; }

const MUSIC = 2.3;
function renderStarter(spec, sr) {
  const rnd = rng(spec.seed), noise = () => rnd() * 2 - 1;
  const spb = 60 / spec.bpm, st = spb / 4, N = Math.ceil(spec.duration * sr);
  const L = new Float32Array(N), R = new Float32Array(N), dL = new Float32Array(N), dR = new Float32Array(N), send = new Float32Array(N), bs = new Float32Array(N);
  const buf = sec => new Float32Array(Math.ceil(sec * sr)), env = (t, a, d) => (t < a ? t / a : Math.exp(-(t - a) / d));

  const kick = (() => { const o = buf(0.42); let p = 0; for (let i = 0; i < o.length; i++) { const t = i / sr; p += (52 + 150 * Math.exp(-t / 0.021) + 26 * Math.exp(-t / 0.08)) / sr; o[i] = Math.tanh(1.9 * Math.sin(TAU * p)) * Math.exp(-t / 0.125) * Math.min(1, (0.42 - t) / 0.05) + (t < 0.004 ? noise() * 0.35 * (1 - t / 0.004) : 0); } return o; })();
  const clap = (() => { const o = buf(0.34), f = svf(sr); for (let i = 0; i < o.length; i++) { const t = i / sr; let e = 0; for (const d of [0, 0.011, 0.021]) if (t >= d) e = Math.max(e, Math.exp(-(t - d) / 0.006)); if (t > 0.028) e = Math.max(e, 0.62 * Math.exp(-(t - 0.028) / 0.075)); o[i] = f(noise(), 1500, 0.55).b * e * 1.1; } return o; })();
  const mkHat = (d, g) => { const o = buf(d * 5), f = svf(sr); for (let i = 0; i < o.length; i++) { const t = i / sr; let m = 0; for (const q of [5230, 6110, 7450, 8390]) m += Math.sign(Math.sin(TAU * q * t)); o[i] = f(noise() * 0.8 + m * 0.12, sr / 7, 0.9).h * Math.exp(-t / d) * Math.min(1, t / 0.0006) * g; } return o; };
  const hat = mkHat(0.024, 0.5), open = mkHat(0.085, 0.42), shake = mkHat(0.04, 0.26);
  const drum = (f0, d) => { const o = buf(d * 5); let p = 0; for (let i = 0; i < o.length; i++) { const t = i / sr; p += f0 * (1 + 0.6 * Math.exp(-t / 0.012)) / sr; o[i] = (Math.sin(TAU * p) + 0.3 * Math.sin(TAU * p * 1.51)) * env(t, 0.001, d) * 0.6; } return o; };
  const cHi = drum(330, 0.05), cLo = drum(215, 0.08), rim = drum(880, 0.016);
  const crash = (() => { const o = buf(2.2), f = svf(sr); for (let i = 0; i < o.length; i++) { const t = i / sr; o[i] = f(noise(), 5200, 0.8).h * Math.exp(-t / 0.55) * 0.32; } return o; })();

  const cache = new Map(), memo = (k, fn) => { let v = cache.get(k); if (!v) cache.set(k, v = fn()); return v; };
  const voice = {
    pluck: (m, d) => { const o = buf(0.75), f = lp2(sr), w = hz(m) / sr; for (let i = 0; i < o.length; i++) { const t = i / sr, p = i * w, x = ((p % 1) + ((p * 1.004 + 0.3) % 1) - 1) * 0.6 + 0.35 * Math.sin(TAU * p); o[i] = f(x, 260 + hz(m) * 7 * Math.exp(-t / 0.075), 0.65) * env(t, 0.002, 0.17) * Math.min(1, (0.75 - t) / 0.1); } return o; },
    keys: (m, d) => { const o = buf(1.1), w = TAU * hz(m) / sr; for (let i = 0; i < o.length; i++) { const t = i / sr; o[i] = Math.sin(i * w + 1.5 * Math.exp(-t / 0.16) * Math.sin(i * w * 2) + 0.35 * Math.exp(-t / 0.03) * Math.sin(i * w * 9)) * env(t, 0.003, 0.33) * 0.55 * Math.min(1, (1.1 - t) / 0.1); } return o; },
    marimba: (m, d) => { const o = buf(0.7), w = TAU * hz(m) / sr; for (let i = 0; i < o.length; i++) { const t = i / sr; o[i] = (Math.sin(i * w) * Math.exp(-t / 0.2) + 0.42 * Math.sin(i * w * 3.93) * Math.exp(-t / 0.045) + 0.14 * Math.sin(i * w * 9.2) * Math.exp(-t / 0.018)) * Math.min(1, t / 0.0015) * 0.75; } return o; },
    bell: (m, d) => { const o = buf(1.6), w = TAU * hz(m) / sr; for (let i = 0; i < o.length; i++) { const t = i / sr; o[i] = Math.sin(i * w + 0.9 * Math.exp(-t / 0.3) * Math.sin(i * w * 3.5)) * env(t, 0.003, 0.45) * 0.42 * Math.min(1, (1.6 - t) / 0.2); } return o; },
    saw: (m, d) => { const len = d + 0.25, o = buf(len), f = lp2(sr), w = hz(m) / sr; for (let i = 0; i < o.length; i++) { const t = i / sr, p = i * w; let x = 0; for (const q of [0.9935, 1, 1.0067]) x += ((p * q + q * 7) % 1) * 2 - 1; const e = Math.min(1, t / 0.006) * (t < d ? 0.55 + 0.45 * Math.exp(-t / 0.12) : (0.55 + 0.45 * Math.exp(-d / 0.12)) * Math.exp(-(t - d) / 0.06)); o[i] = f(x * 0.24, 700 + 3600 * Math.exp(-t / 0.2), 0.8) * e; } return o; },
    flute: (m, d) => { const len = d + 0.2, o = buf(len), f = lp2(sr); let p = 0; for (let i = 0; i < o.length; i++) { const t = i / sr; p += hz(m) * (1 + 0.005 * Math.sin(TAU * 5.2 * t) * Math.min(1, t / 0.3)) / sr; const e = Math.min(1, t / 0.045) * (t < d ? 1 : Math.exp(-(t - d) / 0.05)); o[i] = (Math.sin(TAU * p) + 0.22 * Math.sin(2 * TAU * p) + 0.1 * Math.sin(3 * TAU * p) + f(noise(), 3000, 1) * 0.06) * e * 0.5; } return o; },
    vox: (m, d) => { const len = d + 0.2, o = buf(len), A = svf(sr), B = svf(sr), C = svf(sr); let p = 0; for (let i = 0; i < o.length; i++) { const t = i / sr, g = clamp(t / Math.max(0.12, d * 0.7)); p += hz(m) * (1 + 0.007 * Math.sin(TAU * 5.5 * t) * Math.min(1, t / 0.25) - 0.03 * Math.exp(-t / 0.03)) / sr; const x = ((p % 1) * 2 - 1) * 0.5 + noise() * 0.03, e = Math.min(1, t / 0.025) * (t < d ? 1 : Math.exp(-(t - d) / 0.05)); o[i] = (A(x, lerp(430, 760, g), 0.13).b * 0.34 + B(x, lerp(900, 1250, g), 0.1).b * 0.24 + C(x, 2700, 0.09).b * 0.1) * e; } return o; },
    pad: (m, d) => { const o = buf(d + 0.5), f = lp2(sr), w = hz(m) / sr; for (let i = 0; i < o.length; i++) { const t = i / sr, p = i * w; const x = ((p * 0.996) % 1) + ((p * 1.0045 + 0.37) % 1) - 1; o[i] = f(x * 0.42, 500 + 500 * Math.sin(Math.PI * Math.min(1, t / d)), 0.9) * Math.min(1, t / 0.18) * (t < d ? 1 : Math.exp(-(t - d) / 0.14)); } return o; },
    stab: (m, d) => { const o = buf(0.35), f = lp2(sr), w = hz(m) / sr; for (let i = 0; i < o.length; i++) { const t = i / sr, p = i * w; o[i] = f(((p % 1) - 0.5) + (((p * 1.007) % 1) > 0.5 ? 0.4 : -0.4), 400 + 2600 * Math.exp(-t / 0.05), 0.5) * env(t, 0.002, 0.08) * 0.7; } return o; },
  };
  voice.pad2 = voice.pad;
  const bassNote = (m, d, type) => memo('b' + type + m + d.toFixed(3), () => {
    const o = buf(d + 0.06), f = lp2(sr), w = hz(m) / sr;
    for (let i = 0; i < o.length; i++) {
      const t = i / sr, p = i * w, sub = Math.sin(TAU * p), saw = (p % 1) * 2 - 1, e = Math.min(1, t / 0.004) * (t < d ? 1 : Math.exp(-(t - d) / 0.014));
      o[i] = type === 'round' ? Math.tanh(1.5 * (sub + 0.25 * Math.sin(2 * TAU * p))) * e * (0.6 + 0.4 * Math.exp(-t / 0.2)) * 0.8
        : type === 'tech' ? (Math.tanh(2 * sub) * 0.55 + f(saw + 0.5 * Math.sign(sub), 240 + 1500 * Math.exp(-t / 0.045), 0.4) * 0.42) * e
        : (sub * 0.5 + f(saw + (((p * 1.006) % 1) * 2 - 1), 220 + 950 * Math.exp(-t / 0.1), 0.6) * 0.34) * e;
    } return o;
  });

  const add = (buff, at, s, g) => { const i0 = Math.round(at * sr); if (i0 < 0) return; const n = Math.min(s.length, N - i0); for (let i = 0; i < n; i++) buff[i0 + i] += s[i] * g; };
  const hit = (t, s, g, pan = 0, wet = 0) => { add(dL, t, s, g * Math.min(1, 1 - pan)); add(dR, t, s, g * Math.min(1, 1 + pan)); if (wet) add(send, t, s, g * wet); };
  const mus = (t, s, g, pan = 0, wet = 0.25) => { add(L, t, s, g * Math.min(1, 1 - pan)); add(R, t, s, g * Math.min(1, 1 + pan)); add(send, t, s, g * wet); };

  const kicks = [], root = 36 + spec.pc, base = root < 41 ? root + 12 : root, chordAt = b => { const [o, q] = spec.prog[Math.floor(b / (spec.slow || 1)) % 4]; return { o, notes: CH[q].map(n => n + o) }; };
  const fold = (n, lo) => { while (n < lo) n += 12; while (n >= lo + 12) n -= 12; return n; };
  let bar = 0;
  for (const [bars, lay] of spec.form) {
    const has = c => lay.includes(c), t0 = spec.first + bar * 4 * spb;
    if (has('x')) hit(t0, crash, 0.8, 0.1, 0.3);
    if (has('r')) { const d = Math.min(8, bars) * 4 * spb, s0 = t0 + bars * 4 * spb - d, f = svf(sr), n = Math.floor(d * sr), i0 = Math.floor(s0 * sr); for (let i = 0; i < n; i++) { const p = i / n, v = f(noise(), 350 + 6000 * p * p, 0.45).b * p * p * 0.2; dL[i0 + i] += v; dR[i0 + i] += v * 0.9; } }
    for (let b = 0; b < bars; b++, bar++) {
      const tb = spec.first + bar * 4 * spb, ch = chordAt(b), lastBar = b === bars - 1, at = s => tb + s * st + (s % 2 ? spec.swing * st : 0);
      for (let s = 0; s < 16; s++) {
        const t = at(s);
        if (has('k') && s % 4 === 0 && !(lastBar && s === 12 && bars >= 16)) { hit(t, kick, 0.7); kicks.push(t); }
        if (has('c') && s % 8 === 4) hit(t, clap, 0.72, 0.05, 0.22);
        if (has('h')) { if (s % 4 === 2) hit(t, hat, 0.5, 0.12); else hit(t, shake, (s % 2 ? 0.34 : 0.22) * (0.8 + 0.4 * rnd()), -0.2); }
        if (has('o') && s % 4 === 2) hit(t, open, 0.42, 0.1, 0.05);
        if (has('p')) { if ('0010010000100100'[s] === '1') hit(t, cHi, 0.42, -0.35, 0.12); if ('0000001000000010'[s] === '1') hit(t, cLo, 0.46, 0.3, 0.12); if (spec.seed % 2 && '1001001000101000'[s] === '1') hit(t, rim, 0.24, 0.4, 0.15); }
        if (has('r') && !has('k') && b >= bars - 2 && (b === bars - 1 || s % 2 === 0)) hit(t, clap, 0.12 + 0.02 * s, 0, 0.1);
        if (has('a')) { const c = spec.arpPat[s]; if (c !== '.') { const ns = ch.notes, k = +c, m = fold(spec.pc + ns[k % ns.length], 60) + (k >= ns.length ? 12 : 0); mus(t, memo('a' + m, () => voice[spec.arp](m, st * 1.4)), 0.3 * (s % 4 === 0 ? 1 : 0.78), s % 2 ? 0.3 : -0.3, 0.38); } }
        if (has('s') && ('0010001000100010'[s] === '1' && spec.stab !== 'pad2' && (spec.seed % 3 ? true : s !== 2))) for (const n of ch.notes) { const m = fold(spec.pc + n, 57); mus(t, memo('s' + m, () => voice[spec.stab](m, st * 1.5)), 0.13, n % 2 ? 0.25 : -0.25, 0.25); }
      }
      if (has('b')) {
        const m = fold(base + ch.o, 38), P = { round: [[0, 3], [6, 2], [10, 3], [14, 2]], drive: [[2, 1.6], [3, 0.8], [6, 1.6], [7, 0.8], [10, 1.6], [11, 0.8], [14, 1.6], [15, 0.8]], offbeat: [[2, 1.8], [6, 1.8], [10, 1.8], [14, 1.8]], tech: [[2, 1], [5, 0.8], [6, 1], [9, 0.7], [11, 1], [14, 1.5]] }[spec.bass];
        for (const [s, d] of P) { const o = bassNote(spec.bass === 'tech' && s === 11 ? m + 3 : spec.bass === 'round' && s === 14 ? m + 7 : m, d * st, spec.bass); add(bs, at(s), o, 0.5); }
      }
      if (has('d')) for (const n of ch.notes) { const m = fold(spec.pc + n, 55); mus(tb, memo('d' + m, () => voice.pad(m, 4 * spb)), 0.12, n % 2 ? 0.45 : -0.45, 0.3); }
      if (has('l') && b % 2 === 0) for (const [s, n, d] of spec.motif) { const m = 60 + spec.pc + n - (spec.pc > 6 ? 12 : 0); mus(tb + s * st, memo('l' + m + '_' + d, () => voice[spec.lead](m, d * st * 0.9)), spec.lead === 'saw' ? 0.34 : 0.4, 0, 0.45); }
    }
  }
  // Duck music under the kick, then add a small stereo reverb and dotted echo.
  const duck = new Float32Array(N).fill(1), dl = Math.floor(0.26 * sr);
  for (const t of kicks) { const i0 = Math.round(t * sr); for (let i = 0; i < dl && i0 + i < N; i++) { const p = i / dl, g = 0.22 + 0.78 * p * p * (3 - 2 * p); if (g < duck[i0 + i]) duck[i0 + i] = g; } }
  const comb = (ms, fb) => { const b = new Float32Array(Math.round(ms * sr / 1000)); let i = 0, z = 0; return x => { const y = b[i]; z += (y - z) * 0.55; b[i] = x + z * fb; i = (i + 1) % b.length; return y; }; };
  const ap = ms => { const b = new Float32Array(Math.round(ms * sr / 1000)); let i = 0; return x => { const y = b[i], o = y - 0.6 * x; b[i] = x + 0.6 * o; i = (i + 1) % b.length; return o; }; };
  const cl = [29.7, 37.1, 41.1, 43.7].map(m => comb(m, 0.8)), cr = [30.9, 35.6, 40.2, 45.1].map(m => comb(m, 0.8)), al = [ap(5), ap(1.7)], ar = [ap(5.3), ap(1.9)];
  const D = Math.round(st * 3 * sr), eb = new Float32Array(D); let ei = 0, peak = 0, hp = 0;
  for (let i = 0; i < N; i++) {
    const s = send[i], e = eb[ei]; eb[ei] = s * 0.7 + e * 0.38; ei = (ei + 1) % D; hp += (s - hp) * 0.03; const w = s - hp + e * 0.3;
    let a = 0, b = 0; for (let k = 0; k < 4; k++) { a += cl[k](w); b += cr[k](w); } a = al[1](al[0](a)); b = ar[1](ar[0](b));
    // Lift the music over the drums and widen it; the bass stays in the middle.
    const g = duck[i], ml = L[i] + a * 0.13 + e * 0.34, mr = R[i] + b * 0.13 + e * 0.16, mid = (ml + mr) * 0.5, side = (ml - mr) * 0.95, mg = MUSIC * g, low = bs[i] * g;
    L[i] = Math.tanh((mid + side) * mg + low + dL[i]); R[i] = Math.tanh((mid - side) * mg + low + dR[i]);
    const m = Math.max(Math.abs(L[i]), Math.abs(R[i])); if (m > peak) peak = m;
  }
  const g = 0.93 / peak, fade = Math.floor(1.5 * sr); for (let i = 0; i < N; i++) { const f = i > N - fade ? (N - i) / fade : 1; L[i] *= g * f; R[i] *= g * f; }
  return { L, R };
}

// Crowd noises built from many small synthetic voices: cheer, boo, murmur.
function renderCrowd(sr) {
  const rnd = rng(77), out = {};
  const make = (sec, voices, fn, stereo = true) => {
    const n = Math.floor(sec * sr), L = new Float32Array(n), R = new Float32Array(n);
    for (let v = 0; v < voices; v++) { const p = fn(v), A = svf(sr), B = svf(sr), pan = rnd(), i0 = Math.floor(p.at * sr), len = Math.min(n - i0, Math.floor(p.len * sr)); let ph = rnd(); for (let i = 0; i < len; i++) { const t = i / len, f = p.f0 * p.bend(t) * (1 + 0.012 * Math.sin(TAU * 6 * i / sr + v)); ph += f / sr; const x = ((ph % 1) * 2 - 1) * (1 - p.air) + (rnd() * 2 - 1) * p.air, e = Math.min(1, t / p.a) * Math.min(1, (1 - t) / p.r) * p.g, y = (A(x, p.F1, 0.16).b + 0.6 * B(x, p.F2, 0.14).b) * e; L[i0 + i] += y * (1 - pan * 0.8); R[i0 + i] += y * (0.2 + pan * 0.8); } }
    let m = 1e-6; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(L[i]), Math.abs(R[i])); for (let i = 0; i < n; i++) { L[i] *= 0.85 / m; R[i] *= 0.85 / m; } return { L, R };
  };
  const cheer = up => () => ({ at: rnd() * 0.5, len: 0.9 + rnd() * 1.5, f0: 190 + rnd() * 260, bend: t => 1 + up * Math.sin(Math.PI * Math.min(1, t * 1.3)) * 0.6, air: 0.25 + rnd() * 0.4, F1: 600 + rnd() * 350, F2: 1300 + rnd() * 900, a: 0.08, r: 0.5, g: 0.4 + rnd() * 0.6 });
  out.cheer = make(2.8, 34, cheer(1)); out.big = make(3.6, 60, cheer(1.4));
  out.boo = make(2.6, 26, () => ({ at: rnd() * 0.4, len: 1.4 + rnd() * 0.7, f0: 105 + rnd() * 75, bend: t => 1.06 - 0.2 * t, air: 0.12, F1: 330, F2: 780, a: 0.2, r: 0.4, g: 0.5 + rnd() * 0.5 }));
  out.murmur = make(6, 70, () => ({ at: rnd() * 5, len: 0.3 + rnd() * 0.7, f0: 95 + rnd() * 140, bend: t => 1 + 0.12 * Math.sin(9 * t), air: 0.3, F1: 350 + rnd() * 400, F2: 1000 + rnd() * 800, a: 0.2, r: 0.4, g: 0.2 + rnd() * 0.5 }));
  return out;
}
