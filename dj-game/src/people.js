// Crowd sprites, drawn once into a sheet: eight people in four poses.
const CELL_W = 128, CELL_H = 256, KINDS = 8, POSES = 4;

function drawPeople() {
  const W = CELL_W * KINDS, H = CELL_H * POSES, mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c.getContext('2d', { willReadFrequently: true }); };
  const cloth = mk(), skin = mk(), hair = mk(), all = [cloth, skin, hair];
  // Kind: shoulder half-width, waist, sleeves (0 bare, 1 short, 2 long), hair style, cloth lightness.
  const K = [[19, 14, 0, 'long', 0.75], [24, 19, 1, 'crop', 0.35], [18, 14, 1, 'bun', 1], [25, 20, 2, 'crop', 0.2], [22, 17, 1, 'curl', 0.6], [20, 15, 0, 'bob', 0.3], [24, 20, 1, 'cap', 0.95], [21, 17, 2, 'long', 0.45]];
  const line = (g, w, ...pts) => { g.lineWidth = w; g.beginPath(); g.moveTo(...pts[0]); if (pts.length === 3) g.quadraticCurveTo(...pts[1], ...pts[2]); else g.lineTo(...pts[1]); g.stroke(); };
  for (let pose = 0; pose < POSES; pose++) for (let k = 0; k < KINDS; k++) {
    const [sh, wa, slv, hs, lum] = K[k], tilt = [-5, 3, 6, -2, 0, 5, -4, 2][k] * (pose ? 1.3 : 0.8), T = 98;
    for (const g of all) { g.save(); g.beginPath(); g.rect(k * CELL_W + 2, pose * CELL_H + 2, CELL_W - 4, CELL_H - 4); g.clip(); g.translate(k * CELL_W + 64, pose * CELL_H + 4); g.lineCap = g.lineJoin = 'round'; }
    const c = cloth, s = skin, h = hair, tone = v => { const x = Math.round(255 * v); return `rgb(${x},${x},${x})`; }; c.fillStyle = c.strokeStyle = tone(lum); s.fillStyle = s.strokeStyle = tone(0.8); h.fillStyle = h.strokeStyle = tone(0.2);
    // legs and torso
    c.strokeStyle = tone(0.16); line(c, 17, [-9, 172], [-12, 210], [-13, 252]); line(c, 17, [9, 172], [12, 210], [14, 252]); c.strokeStyle = tone(lum);
    c.beginPath(); c.moveTo(-9, T - 6); c.quadraticCurveTo(-sh + 2, T - 4, -sh, T + 12); c.quadraticCurveTo(-wa + 1, 134, -wa, 150); c.lineTo(-wa - 2, 184); c.lineTo(wa + 2, 184); c.lineTo(wa, 150); c.quadraticCurveTo(wa - 1, 134, sh, T + 12); c.quadraticCurveTo(sh - 2, T - 4, 9, T - 6); c.closePath(); c.fill();
    // neck, head, hair
    const hx = tilt, hy = T - 25; line(s, 10, [0, T], [hx * 0.6, T - 14]);
    if (hs === 'long') { h.beginPath(); h.moveTo(hx, hy - 19); h.bezierCurveTo(hx - 17, hy - 19, hx - 13, hy + 8, hx - 17 - tilt * 0.4, hy + 36); h.quadraticCurveTo(hx - tilt * 0.4, hy + 43, hx + 16 - tilt * 0.4, hy + 35); h.bezierCurveTo(hx + 13, hy + 8, hx + 17, hy - 19, hx, hy - 19); h.fill(); }
    if (hs === 'bob') { h.beginPath(); h.moveTo(hx, hy - 19); h.bezierCurveTo(hx - 19, hy - 19, hx - 14, hy + 6, hx - 15, hy + 15); h.lineTo(hx + 15, hy + 15); h.bezierCurveTo(hx + 14, hy + 6, hx + 19, hy - 19, hx, hy - 19); h.fill(); } if (hs === 'curl') { h.beginPath(); for (let i = 0; i < 9; i++) { const a = Math.PI * (0.88 + i / 8 * 1.24), r = 5 + (i * 7 % 3); h.moveTo(hx, hy); h.arc(hx + Math.cos(a) * 11, hy - 3 + Math.sin(a) * 12, r, 0, 7); } h.fill(); } if (hs === 'bun') { h.beginPath(); h.arc(hx + 3, hy - 20, 6, 0, 7); h.fill(); }
    const face = hs === 'long' || hs === 'bob' || hs === 'curl' ? hair : skin; face.fillStyle = tone(0.8); face.beginPath(); face.ellipse(hx, hy + 1, 10, 13.2, 0, 0, 7); face.fill(); face.fillStyle = tone(face === hair ? 0.12 : 0.8);
    h.beginPath(); const q = k % 2 ? 1 : -1; h.moveTo(hx - 11, hy + 3); h.bezierCurveTo(hx - 15, hy - 24, hx + 15, hy - 24, hx + 11, hy + 3); h.lineTo(hx + 8.6, hy - 4); h.quadraticCurveTo(hx + 5 + q * 3, hy - 8, hx + q * 4, hy - 10); h.quadraticCurveTo(hx - q * 3, hy - 5, hx - 8.6, hy - 4); h.closePath(); h.fill();
    if (hs === 'cap') { h.beginPath(); h.ellipse(hx, hy - 6, 14, 3.4, 0.05, 0, 7); h.fill(); }
    // arms: upper arm to the elbow, forearm to the hand, tapered
    const arm = (q, ex, ey, x, y, front) => { const a = [q * (sh - 3), T + 8], e = [q * ex, ey], w = [q * x, y], up = slv ? cloth : skin, lo = slv === 2 ? cloth : skin, top = front ? hair : null; for (const [g, wd, m, n] of [[top || up, 11, a, e], [top || lo, 8.2, e, w]]) { const was = g.strokeStyle; if (top) g.strokeStyle = tone(g === top && (m === a ? slv : slv === 2) ? lum : 0.8); line(g, wd, m, n); g.strokeStyle = was; } const g = top || skin, f = g.fillStyle; g.fillStyle = tone(0.85); g.beginPath(); g.ellipse(w[0], w[1] - 3, 4.6, 6, 0, 0, 7); g.fill(); g.fillStyle = f; };
    const j = i => ((k * 31 + pose * 17 + i * 13) % 11) - 5;
    if (pose === 0) { arm(-1, sh + 5, 134, sh - 3 + j(1) * 0.6, 164); arm(1, sh + 5, 134, sh - 2 + j(2) * 0.6, 162); }
    else if (pose === 1) { arm(-1, sh + 6, 134, sh - 8, 158); arm(1, sh + 10 + j(1) * 0.5, 82, sh + 4 + j(2), 40 + j(3)); }
    else if (pose === 2) { arm(-1, sh + 11, 84 + j(1) * 0.8, sh + 5 + j(2), 38 + j(3)); arm(1, sh + 10, 80 + j(4) * 0.8, sh + 7 + j(5), 34 + j(6)); }
    else if (k % 3 === 0) { arm(-1, sh + 5, 134, sh - 6, 160); arm(1, sh + 8, 90, 15, 46, true); h.fillStyle = tone(1); h.fillRect(8, 26, 15, 23); h.fillStyle = tone(0.2); }
    else { arm(-1, sh + 9, 112, 3, 66, true); arm(1, sh + 9, 112, 3, 64, true); }
    for (const g of all) g.restore();
  }
  const flat = mk(), rim = mk(); for (const g of all) flat.drawImage(g.canvas, 0, 0); rim.filter = 'blur(.7px)'; rim.drawImage(flat.canvas, 0, 0); rim.globalCompositeOperation = 'destination-out'; rim.drawImage(flat.canvas, -1, 2.6); rim.drawImage(flat.canvas, 1, 2.6);
  const o = flat.getImageData(0, 0, W, H), d = o.data, r = rim.getImageData(0, 0, W, H).data;
  // Red: lightness. Green: rim light. Blue: how much stage light reaches it.
  for (let i = 0; i < d.length; i += 4) { const y = ((i / 4 / W) | 0) % CELL_H, dark = d[i] < 70 && y < 100; d[i + 1] = d[i + 3] > 90 ? r[i + 3] * (dark ? 0.42 : 0.8) : 0; d[i + 2] = 255 * clamp(1.25 - y / 190); }
  return o;
}
