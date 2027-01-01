// Drawing and on-screen controls.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const COL = [['#ff6242', '#ffa48e', '#ffe6dc'], ['#7fcbff', '#b7e1ff', '#eef8ff']];
const KNOBS = [['trim', 'Trim'], ['high', 'High'], ['mid', 'Mid'], ['low', 'Low'], ['filter', 'Filter']];

const deckName = i => 'deck ' + (i + 1);
const star = on => `<svg class="star${on ? ' on' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5L7 14.3l-5.3-5 7.2-.9z"/></svg>`;
const stars = n => `<span class="stars" role="img" aria-label="${n} of 3 stars">${[1, 2, 3].map(i => star(i <= n)).join('')}</span>`;

function buildBooth(root) {
  const deck = d => `<section class="deck" data-d="${d}" aria-label="Deck ${d + 1}">
    <div class="info"><div class="name"><span class="ti">Deck ${d + 1}</span><span class="by">Empty</span></div><div class="kv"><small>Key</small><b class="ky">\u2013</b></div><div class="kv"><small>Left</small><b class="lf">0:00</b></div><div class="bpm wide">\u2013</div></div>
    <canvas class="over" aria-label="Deck ${d + 1} overview. Click to jump."></canvas>
    <div class="works"><canvas class="jog" aria-label="Deck ${d + 1} jog wheel. Drag the rim to nudge, the middle to scratch."></canvas>
      <div class="pads"><button class="main cue" data-act="cue">Cue</button><button class="main play" data-act="play">Play</button>
        ${[0, 1, 2, 3].map(i => `<button class="hot" data-act="pad${i + 1}" title="Hot cue ${i + 1}. Shift-click to clear.">${['Start', 'Drop', 'Break', 'Out'][i]}</button>`).join('')}
        <button data-act="pad5" title="Loop 4 beats">Loop 4</button><button data-act="pad6" title="Loop 8 beats">Loop 8</button><button data-act="pad7" title="Back 16 beats">\u2212 16</button><button data-act="pad8" title="Echo the track out over one beat">Echo</button>
        <button class="main sync" data-act="sync">Sync</button><button class="pmode" data-act="mode" title="What the eight pads do. Press for the next set.">Hot cue</button><button data-grid="${d}" title="Fix the beat grid">Grid</button></div>
      <div class="tcol"><div class="f tempo" data-c="${d}.tempo"><div class="rail"></div><div class="cap"></div><i class="gh"></i><span style="top:-3px">\u2212</span><span style="bottom:-3px">+</span></div><button data-act="range" title="Tempo slider range">8%</button></div></div></section>`;
  const ks = d => `<div class="ks" data-d="${d}">${KNOBS.map(([k, n]) => `<div class="kn"><div class="k" data-c="${d}.${k}" style="--v:.5"><i class="gh"></i></div><span>${n}</span></div>`).join('')}</div>`;
  const vf = d => `<div class="vf" data-d="${d}"><button data-pfl="${d}" title="Send deck ${d + 1} to headphones">Phones</button><div class="f" data-c="${d}.vol"><div class="rail"></div><div class="vu"></div><div class="cap"></div><i class="gh"></i></div></div>`;
  root.innerHTML = deck(0) + `<section id="mixer" aria-label="Mixer"><div class="chs">${ks(0)}${vf(0)}${vf(1)}${ks(1)}</div><div class="f" id="x" data-c="x.fader"><div class="rail"></div><div class="cap"></div><i class="gh"></i></div></section>` + deck(1);
}

const place = (c, v, vertical) => (c.style[vertical ? 'top' : 'left'] = `calc(${vertical ? 12 : 14}px + (100% - ${vertical ? 24 : 28}px) * ${vertical ? 1 - v : v})`);

// Knobs and faders: drag, wheel, arrow keys, double-click to reset.
function bindControl(el, { get, set, reset, vertical = true, name }) {
  const knob = el.classList.contains('k'); el.tabIndex = 0; el.setAttribute('role', 'slider'); el.setAttribute('aria-label', name); el.setAttribute('aria-valuemin', 0); el.setAttribute('aria-valuemax', 100);
  let last = null;
  el.onpointerdown = e => { e.preventDefault(); el.setPointerCapture(e.pointerId); el.focus({ preventScroll: true }); last = [e.clientX, e.clientY]; if (!knob) at(e); };
  const at = e => { const r = el.getBoundingClientRect(); set(vertical ? 1 - (e.clientY - r.top - 12) / (r.height - 24) : (e.clientX - r.left - 14) / (r.width - 28)); };
  el.onpointermove = e => { if (!last) return; if (knob) { set(get() + ((last[1] - e.clientY) + (e.clientX - last[0]) * 0.5) / (e.shiftKey ? 600 : 160)); last = [e.clientX, e.clientY]; } else if (e.shiftKey) { set(get() + (vertical ? last[1] - e.clientY : e.clientX - last[0]) / 1500); last = [e.clientX, e.clientY]; } else at(e); };
  el.onpointerup = el.onpointercancel = () => (last = null); el.ondblclick = () => set(reset);
  el.addEventListener('wheel', e => { e.preventDefault(); set(get() - Math.sign(e.deltaY) * (e.shiftKey ? 0.002 : 0.02)); }, { passive: false });
  el.onkeydown = e => { const s = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (s) { e.preventDefault(); e.stopPropagation(); set(get() + s * (e.shiftKey ? 0.002 : 0.02)); } };
  return () => { const v = get(); if (el._v === v) return; el._v = v; el.setAttribute('aria-valuenow', Math.round(v * 100)); if (knob) el.style.setProperty('--v', v); else { place($('.cap', el), v, vertical); } };
}

const sized = c => { const r = Math.min(devicePixelRatio || 1, 2), w = Math.round(c.clientWidth * r), h = Math.round(c.clientHeight * r); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const g = c.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); return [g, c.clientWidth, c.clientHeight]; };

// Both tracks share one centre line: deck 1 rises from it, deck 2 hangs below.
// When the kicks are locked, the two halves mirror each other.
function drawWaves(canvas, decks, snaps, t, blind) {
  const [g, W, H] = sized(canvas), mid = H / 2, cx = Math.round(W / 2), pps = clamp(W / 9, 70, 150); g.clearRect(0, 0, W, H);
  if (blind) { g.fillStyle = '#bfa49b'; g.font = '600 17px Archivo, sans-serif'; g.textAlign = 'center'; g.fillText('Ears only. The waveforms are hidden.', cx, mid + 6); return; }
  for (const d of decks) {
    const up = d.id === 0 ? -1 : 1; if (!d.track) { g.fillStyle = '#7d625c'; g.font = '500 15px Archivo, sans-serif'; g.textAlign = 'center'; g.fillText(d.loading ? 'Loading\u2026' : `Deck ${d.id + 1} is empty`, cx, mid + up * H / 4 + 5); continue; }
    const pos = d.position(t), wv = d.info.wave, wps = d.info.wps, n = wv.length / 3, rate = d.rate, amp = mid - 13, s = snaps[d.id], C = COL[d.id], lowG = Math.min(1, s.low), P = [new Path2D(), new Path2D(), new Path2D()], heard = clamp(s.gain * 1.4);
    const step = 1.5, spanCols = Math.max(1, Math.round(step / pps * rate * wps));
    for (let x = 0; x < W; x += step) {
      const i0 = Math.floor((pos + (x - cx) / pps * rate) * wps); if (i0 < 0 || i0 >= n) continue; const q = i0 - (i0 % spanCols); let a = 0, b = 0, c = 0; for (let i = q; i < q + spanCols && i < n; i++) { a = Math.max(a, wv[i * 3]); b = Math.max(b, wv[i * 3 + 1]); c = Math.max(c, wv[i * 3 + 2]); }
      const h = [a / 255 * amp * lowG, b / 255 * amp * 0.66 * Math.min(1, s.mid), c / 255 * amp * 0.4 * Math.min(1, s.high)]; for (let k = 0; k < 3; k++) if (h[k] > 0.4) P[k].rect(x, up < 0 ? mid - h[k] : mid, step - 0.35, h[k]);
    }
    g.globalAlpha = 0.42 + 0.58 * heard; for (let k = 0; k < 3; k++) { g.fillStyle = C[k]; g.globalAlpha = (0.42 + 0.58 * heard) * [0.95, 0.6, 0.85][k]; g.fill(P[k]); } g.globalAlpha = 1;
    const b0 = Math.ceil(d.grid.beatAt(Math.max(0, pos - cx / pps * rate))), b1 = d.grid.beatAt(Math.min(d.duration, pos + (W - cx) / pps * rate)); g.textAlign = 'left'; g.font = '700 13px Archivo, sans-serif';
    for (let b = b0; b <= b1; b++) { const x = cx + (d.grid.timeOf(b) - pos) / rate * pps, bar = mod(b, 4) === 0, phr = mod(b, PHRASE) === 0; g.fillStyle = phr ? '#dcf763' : bar ? '#f6ece1' : '#f6ece155'; const len = phr ? H / 2 : bar ? 11 : 6; g.fillRect(x - 0.5, up < 0 ? 0 : H - len, phr ? 2 : 1, len); if (phr) g.fillText('1', x + 5, up < 0 ? 12 : H - 3); else if (bar && mod(b, 16) === 0) { g.fillStyle = '#bfa49b'; g.fillText(String(mod(b / 4, 8) + 1), x + 4, up < 0 ? 12 : H - 3); } }
    if (d.loop) { const a = cx + (d.loop.a - pos) / rate * pps, e = cx + (d.loop.e - pos) / rate * pps; g.fillStyle = '#dcf76326'; g.fillRect(a, up < 0 ? 0 : mid, e - a, mid); }
  }
  g.fillStyle = '#47292b'; g.fillRect(0, mid - 0.5, W, 1); g.fillStyle = '#f6ece1'; g.fillRect(cx - 1, 0, 2, H);
}

function drawOverview(canvas, d) {
  const [g, W, H] = sized(canvas); g.clearRect(0, 0, W, H); if (!d.track) return; const wv = d.info.wave, n = wv.length / 3, C = COL[d.id], pos = d.position() / d.duration * W;
  if (d._ovT !== d.track || d._ovW !== W) { const o = d._ov = document.createElement('canvas'); o.width = W * 2; o.height = H * 2; const q = o.getContext('2d'); q.scale(2, 2); for (let x = 0; x < W; x += 1.5) { let a = 0, b = 0; const i0 = Math.floor(x / W * n), i1 = Math.floor((x + 1.5) / W * n); let k = 0; for (let i = i0; i < i1; i += 3) { a += wv[i * 3]; b += wv[i * 3 + 1]; k++; } a = a / k / 255 * H * 1.7; b = b / k / 255 * H * 1.1; q.fillStyle = C[0]; q.fillRect(x, H - Math.min(H, a), 1.1, a); q.fillStyle = C[2]; q.globalAlpha = 0.55; q.fillRect(x, H - Math.min(H, b), 1.1, b); q.globalAlpha = 1; } d._ovT = d.track; d._ovW = W; }
  g.globalAlpha = 0.35; g.drawImage(d._ov, 0, 0, W, H); g.globalAlpha = 1; g.save(); g.beginPath(); g.rect(pos, 0, W, H); g.clip(); g.drawImage(d._ov, 0, 0, W, H); g.restore();
  d.hot.forEach(h => { if (h != null) { const x = h / d.duration * W; g.fillStyle = '#dcf763'; g.beginPath(); g.moveTo(x - 4, 0); g.lineTo(x + 4, 0); g.lineTo(x, 6); g.fill(); } }); g.fillStyle = '#f6ece1'; g.fillRect(pos - 1, 0, 2, H);
}

// The jog doubles as a phrase clock: 32 ticks fill, the middle counts bars.
function drawJog(canvas, d, t) {
  const [g, W] = sized(canvas), c = W / 2, R = c - 3; if (R < 20) return; g.clearRect(0, 0, W, W); const beat = d.track ? d.beat(t) : 0, in32 = mod(beat, PHRASE), C = COL[d.id][0];
  for (let i = 0; i < 32; i++) { const a = -Math.PI / 2 + (i + 0.5) / 32 * TAU, on = d.track && i <= in32, big = i % 4 === 0; g.strokeStyle = on ? (d.playing ? C : '#bfa49b') : '#47292b'; g.lineWidth = big ? 4 : 2.6; g.beginPath(); g.moveTo(c + Math.cos(a) * (R - (big ? 9 : 7)), c + Math.sin(a) * (R - (big ? 9 : 7))); g.lineTo(c + Math.cos(a) * R, c + Math.sin(a) * R); g.stroke(); }
  const r = R - 14; g.fillStyle = '#33201f'; g.beginPath(); g.arc(c, c, r, 0, TAU); g.fill(); g.strokeStyle = '#5a3d3a'; g.lineWidth = 1; for (const k of [0.9, 0.78, 0.66]) { g.beginPath(); g.arc(c, c, r * k, 0, TAU); g.stroke(); }
  const ang = d.track ? d.position(t) / 1.8 * TAU - Math.PI / 2 : -Math.PI / 2; g.strokeStyle = '#f6ece1'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(c + Math.cos(ang) * r * 0.66, c + Math.sin(ang) * r * 0.66); g.lineTo(c + Math.cos(ang) * r * 0.94, c + Math.sin(ang) * r * 0.94); g.stroke(); g.lineCap = 'butt';
  g.fillStyle = '#1d1011'; g.beginPath(); g.arc(c, c, r * 0.54, 0, TAU); g.fill(); g.textAlign = 'center'; g.fillStyle = d.track ? '#f6ece1' : '#7d625c'; const s = r * 0.54; g.font = `800 ${Math.round(s * 0.95)}px Archivo, sans-serif`; g.fillText(d.track ? Math.floor(in32 / 4) + 1 : '\u2013', c, c + s * 0.24); g.font = `500 ${Math.max(11, Math.round(s * 0.34))}px Archivo, sans-serif`; g.fillStyle = '#bfa49b'; g.fillText(d.track ? 'bar of 8' : 'empty', c, c + s * 0.68);
}

// One transition over time: which deck was loud, and how far off the beat was.
function drawTrace(canvas, r) {
  const [g, W, H] = sized(canvas), T = r.trace; g.clearRect(0, 0, W, H); if (T.length < 2) return; const h1 = H * 0.42, y0 = H * 0.5, h2 = H - y0, end = T[T.length - 1][0] || 1, X = v => v / end * W, c = [COL[r.fromDeck][0], COL[1 - r.fromDeck][0]];
  const area = (k, col, flip) => { g.fillStyle = col; g.globalAlpha = 0.85; g.beginPath(); g.moveTo(0, flip ? 0 : h1); for (const p of T) { const s = p[2] + p[3] || 1, v = p[k] / Math.max(1, s) * h1; g.lineTo(X(p[0]), flip ? v : h1 - v); } g.lineTo(W, flip ? 0 : h1); g.closePath(); g.fill(); g.globalAlpha = 1; };
  area(2, c[0], true); area(3, c[1], false);
  for (let i = 1; i < T.length; i++) if (Math.min(T[i][4], T[i][5]) > 0.38) { g.fillStyle = '#ff4d6d'; g.fillRect(X(T[i - 1][0]), h1 + 2, X(T[i][0]) - X(T[i - 1][0]) + 0.6, 4); }
  const cy = y0 + h2 / 2, Y = ms => cy + clamp(ms / 60, -1, 1) * h2 / 2; g.fillStyle = '#4b4a1d'; g.fillRect(0, Y(-16), W, Y(16) - Y(-16)); g.fillStyle = '#bfa49b55'; g.fillRect(0, cy, W, 1); g.strokeStyle = '#f6ece1'; g.lineWidth = 2; g.lineJoin = 'round'; g.beginPath(); T.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](X(p[0]), Y(p[1]))); g.stroke();
}

// The guide's score: moves slide toward the playhead, lined up with the
// waveforms below. During setup it shows the whole plan at once.
const VCOL = { perfect: '#dcf763', good: '#f6ece1', ok: '#bfa49b', miss: '#ff4d6d' };
function drawLane(canvas, g2, from, bpm, lag, pops, now) {
  const [g, W, H] = sized(canvas), rh = H / 2, cx = Math.round(W / 2), live = g2.phase === 'run' || g2.phase === 'count', px = live ? clamp(W / 9, 70, 150) * 60 / bpm : (W - 60) / (g2.len + 4), T = live ? g2.t - lag * bpm / 60 : 0, X = b => (live ? cx + (b - T) * px : 30 + b * px); g.clearRect(0, 0, W, H);
  g.fillStyle = '#0003'; g.fillRect(0, rh - 0.5, W, 1); g.textBaseline = 'middle'; g.globalAlpha = live ? 1 : 0.75; const rowOf = m => (m.who === 'A' ? from : 1 - from);
  if (live) for (let b = Math.ceil(T - cx / px); b < T + cx / px; b++) { g.fillStyle = mod(b, 32) === 0 ? '#dcf76388' : mod(b, 4) === 0 ? '#f6ece130' : '#f6ece114'; g.fillRect(X(b) - 0.5, 0, 1, H); }
  for (const m of g2.moves) {
    const d = rowOf(m), y0 = d * rh, x0 = X(m.at), x1 = X(m.at + m.len), C = COL[d][0]; if (x1 < -160 || x0 > W + 40) continue; const Y = f => y0 + rh - 5 - f * (rh - 10);
    if (m.kind === 'ride' || m.kind === 'lock') {
      const up = m.kind === 'lock' ? null : m.to > m.from, a = up === null ? 0.5 : up ? 0 : 1, b = up === null ? 0.5 : up ? 1 : 0, nrm = v => (m.kind === 'lock' ? 0.5 : (v - Math.min(m.from, m.to)) / Math.abs(m.to - m.from)); g.fillStyle = C; g.globalAlpha *= 0.28; g.beginPath(); if (up === null) g.rect(x0, y0 + rh * 0.3, x1 - x0, rh * 0.4); else { g.moveTo(x0, y0 + rh - 3); g.lineTo(x0, Y(a)); g.lineTo(x1, Y(b)); g.lineTo(x1, y0 + rh - 3); } g.fill(); g.globalAlpha = live ? 1 : 0.75;
      if (up !== null) { g.strokeStyle = C; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, Y(a)); g.lineTo(x1, Y(b)); g.stroke(); }
      if (m.trail.length > 1) { g.strokeStyle = '#f6ece1'; g.lineWidth = 2; g.lineJoin = 'round'; g.beginPath(); m.trail.forEach(([e, v], i) => g[i ? 'lineTo' : 'moveTo'](X(m.at + e), Y(clamp(nrm(v))))); g.stroke(); }
      if (live && m.kind === 'ride' && T >= m.at && T <= m.at + m.len) { g.fillStyle = '#dcf763'; g.beginPath(); g.arc(cx, Y(clamp(nrm(g2.ideal(m, T)))), 6, 0, TAU); g.fill(); }
      const mate = g2.moves.find(q => q !== m && q.who === m.who && q.at === m.at && q.kind !== 'ride'); g.font = '700 14px Archivo, sans-serif'; const lx = clamp(x0 + 10 + (mate ? g.measureText(mate.label).width + 20 : 0), 10, Math.max(10, x1 - 90)); g.textAlign = 'left'; g.fillStyle = m.verdict ? VCOL[m.verdict] : '#f6ece1'; if ((!live || Math.abs(lx - cx) > 4) && (!mate || x1 - x0 > g.measureText(mate.label).width + g.measureText(m.label).width + 34)) g.fillText(m.label, lx, y0 + rh * (up === null ? 0.5 : mate ? 0.5 : up ? 0.3 : 0.74));
    } else {
      g.font = '700 14px Archivo, sans-serif'; const w = g.measureText(m.label).width + 18, done = m.verdict, col = done ? VCOL[done] : '#dcf763', bh = 24, by = y0 + (rh - bh) / 2; g.fillStyle = col; g.fillRect(x0 - 1.5, y0 + 2, 3, rh - 4); g.beginPath(); g.roundRect(x0 + 5, by, w, bh, 5); g.fill(); g.fillStyle = '#1d1011'; g.textAlign = 'left'; g.fillText(m.label, x0 + 14, by + bh / 2 + 1);
    }
  }
  g.globalAlpha = 1; if (live) { g.fillStyle = '#f6ece1'; g.fillRect(cx - 1, 0, 2, H); }
  for (const p of pops) { const age = (now - p.at) / 1000; if (age > 1.5) continue; const y = p.row * rh + rh / 2 - age * 10; g.globalAlpha = clamp(3 - age * 2); g.font = '800 17px Archivo, sans-serif'; g.textAlign = 'right'; g.lineWidth = 5; g.strokeStyle = '#120406'; g.strokeText(p.text, cx - 14, y); g.fillStyle = VCOL[p.verdict]; g.fillText(p.text, cx - 14, y); } g.globalAlpha = 1;
}

// A drawing of a two-deck controller. Every part lights up once it has been
// heard, and moves with the real one.
function controllerMap(has) {
  const el = (id, cls, x, y, w, h, label = '') => `<button class="cc ${cls}${has(id) ? '' : ' none'}" data-chk="${id}" style="left:${x}%;top:${y}%;width:${w}%;${h ? `height:${h}%` : ''}" title="${esc((LEARN.find(l => l[0] === id) || [0, 'Pad'])[1])}. Click to teach it again.">${label ? `<span>${label}</span>` : ''}<i></i></button>`;
  const deck = d => { const o = d ? 63 : 0; return el(d + '.turn', 'jogc', o + 9, 8, 20, 0) + el(d + '.tempo', 'fad', o + 31, 10, 4, 42) + el(d + '.sync', 'btn', o + 1.5, 12, 6, 9, 'Sync') + el(d + '.cue', 'btn', o + 1.5, 66, 6, 12, 'Cue') + el(d + '.play', 'btn', o + 1.5, 81, 6, 12, 'Play') + `<div class="cpads" style="left:${o + 9.5}%;top:64%;width:25%;height:30%">${[1, 2, 3, 4, 5, 6, 7, 8].map(i => `<span class="${has(`${d}.pad${i}`) ? '' : 'none'}" data-pad="${d}.pad${i}">${['Start', 'Drop', 'Break', 'Out', 'Loop 4', 'Loop 8', '\u221216', 'Echo'][i - 1]}</span>`).join('')}</div>`; };
  const ch = d => { const x = d ? 53 : 41.5; return ['high', 'mid', 'low', 'filter'].map((k, i) => el(`${d}.${k}`, `kno s${d}`, x, 13 + i * 11.7, 4.6, 0, k[0].toUpperCase() + k.slice(1))).join('') + el(d + '.pfl', 'btn', x - 0.4, 60, 5.4, 6, 'Phones') + el(d + '.vol', 'fad', x + 0.6, 68, 3.4, 18); };
  return `<div class="ctlmap">${deck(0)}${ch(0)}${el('0.load', 'btn', 37.2, 2.5, 5.6, 7, 'Load')}${el('x.browse', 'kno', 47.6, 1.5, 4.6, 0)}${el('1.load', 'btn', 57, 2.5, 5.6, 7, 'Load')}${ch(1)}${el('x.fader', 'fad hz', 41, 89, 18, 7)}${deck(1)}</div>`;
}
