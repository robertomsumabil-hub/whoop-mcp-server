// Saved settings, the crate of tracks, file tags and background audio jobs.
const store = {
  get(k, d) { try { const v = localStorage.getItem('htf:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('htf:' + k, JSON.stringify(v)); } catch { /* storage may be off */ } },
  del(k) { try { localStorage.removeItem('htf:' + k); } catch { /* storage may be off */ } },
};

class Jobs {
  constructor(n = 2) { this.n = 0; this.wait = new Map(); const u = URL.createObjectURL(new Blob([WORKER_SRC], { type: 'text/javascript' })); this.ws = Array.from({ length: n }, () => { const w = new Worker(u); w.load = 0; w.onmessage = ({ data }) => { w.load--; const p = this.wait.get(data.n); this.wait.delete(data.n); data.error ? p.no(new Error(data.error)) : p.ok(data); }; return w; }); }
  run(m, tr = []) { const w = this.ws.reduce((a, b) => (b.load < a.load ? b : a)); w.load++; m.n = ++this.n; return new Promise((ok, no) => { this.wait.set(m.n, { ok, no }); w.postMessage(m, tr); }); }
}

function parseKey(s) {
  s = String(s || '').trim(); let m = s.match(/^(\d{1,2})\s*([ABab])$/); if (m) { const n = +m[1], minor = /a/i.test(m[2]); if (n < 1 || n > 12) return null; const maj = mod((n - 8) * 7, 12); return { pc: minor ? mod(maj - 3, 12) : maj, minor, confidence: 1 }; }
  m = s.match(/^([A-G])\s*([#b\u266f\u266d]?)\s*(m(?!aj)|min|minor)?/i); if (!m) return null; const pc = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1].toUpperCase()] + (/[#\u266f]/.test(m[2]) ? 1 : /[b\u266d]/.test(m[2]) ? -1 : 0); return { pc: mod(pc, 12), minor: !!m[3], confidence: 1 };
}

// Title, artist, genre, tempo and key from ID3v2, MP4 or FLAC tags.
function readTags(ab) {
  const u = new Uint8Array(ab), v = new DataView(ab), out = {}, str = (a, b) => String.fromCharCode(...u.subarray(a, b));
  const put = (k, t) => { t = (t || '').replace(/\0/g, '').trim(); if (t && !out[k]) out[k] = t.slice(0, 140); };
  try {
    if (str(0, 3) === 'ID3') {
      const ver = u[3], sync = p => (u[p] << 21) | (u[p + 1] << 14) | (u[p + 2] << 7) | u[p + 3], end = Math.min(u.length, 10 + sync(6)); let p = 10; if (u[5] & 64) p += ver === 4 ? sync(p) : v.getUint32(p) + 4;
      const names = { TIT2: 'title', TPE1: 'artist', TCON: 'genre', TBPM: 'bpm', TKEY: 'key', TT2: 'title', TP1: 'artist', TCO: 'genre', TBP: 'bpm', TKE: 'key' }, h = ver === 2 ? 6 : 10;
      while (p + h < end && u[p]) { const id = str(p, p + (ver === 2 ? 3 : 4)), size = ver === 2 ? (u[p + 3] << 16) | (u[p + 4] << 8) | u[p + 5] : ver === 4 ? sync(p + 4) : v.getUint32(p + 4); if (size <= 0) break; if (names[id]) { const e = u[p + h], d = u.subarray(p + h + 1, p + h + size); put(names[id], new TextDecoder(e === 1 ? (d[0] === 0xfe ? 'utf-16be' : 'utf-16le') : e === 2 ? 'utf-16be' : e === 3 ? 'utf-8' : 'windows-1252').decode(d).replace(/^\ufeff/, '')); } p += h + size; }
    } else if (str(0, 4) === 'fLaC') {
      let p = 4, last = false; while (!last && p < u.length) { last = !!(u[p] & 128); const type = u[p] & 127, size = (u[p + 1] << 16) | (u[p + 2] << 8) | u[p + 3]; p += 4; if (type === 4) { let q = p + 4 + v.getUint32(p, true), n = v.getUint32(q, true); q += 4; while (n--) { const l = v.getUint32(q, true), t = new TextDecoder().decode(u.subarray(q + 4, q + 4 + l)), i = t.indexOf('='); q += 4 + l; const k = { TITLE: 'title', ARTIST: 'artist', GENRE: 'genre', BPM: 'bpm', INITIALKEY: 'key', KEY: 'key' }[t.slice(0, i).toUpperCase()]; if (k) put(k, t.slice(i + 1)); } } p += size; }
    } else if (str(4, 8) === 'ftyp') {
      const walk = (a, b) => { while (a + 8 <= b) { const s = v.getUint32(a) || b - a, t = str(a + 4, a + 8); if (s < 8) return; if (/moov|udta|ilst/.test(t)) walk(a + 8, Math.min(b, a + s)); else if (t === 'meta') walk(a + 12, Math.min(b, a + s)); else { const k = { '\u00a9nam': 'title', '\u00a9ART': 'artist', '\u00a9gen': 'genre' }[t]; if (k) put(k, new TextDecoder().decode(u.subarray(a + 24, a + s))); else if (t === 'tmpo') put('bpm', String(v.getUint16(a + 24))); } a += s; } }; walk(0, u.length);
    }
  } catch { /* tags are a bonus */ }
  return out;
}

// Rough 0-1 guess at how hard a song goes. The user can correct it.
function guessEnergy(info) { const e = info.curve.energy, avg = e.reduce((a, b) => a + b, 0) / Math.max(1, e.length), l = info.curve.low, la = l.reduce((a, b) => a + b, 0) / Math.max(1, l.length); return +clamp(0.1 + 0.42 * smooth(108, 132, info.grid.bpm) + 0.32 * avg + 0.2 * la, 0.1, 1).toFixed(2); }

class Library {
  constructor(jobs) { this.jobs = jobs; this.items = STARTERS.map(s => ({ id: s.id, starter: true, title: s.title, artist: s.artist, genre: s.genre, bpm: s.bpm, key: { pc: s.pc, minor: s.minor }, energy: s.energy, duration: s.duration })); this.memory = new Map(); this.onchange = () => {}; }
  open() { return this.db ||= new Promise(ok => { try { const r = indexedDB.open('hold-the-floor', 1); r.onupgradeneeded = () => { r.result.createObjectStore('files'); r.result.createObjectStore('tracks', { keyPath: 'id' }); }; r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch { ok(null); } }); }
  async tx(name, mode, fn) { const db = await this.open(); if (!db) return null; return new Promise((ok, no) => { const t = db.transaction(name, mode), r = fn(t.objectStore(name)); t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); }); }
  async restore() { try { const rows = (await this.tx('tracks', 'readonly', s => s.getAll())) || []; this.items.push(...rows.sort((a, b) => a.added - b.added)); this.onchange(); } catch { /* start fresh */ } }
  async add(file, ctx) {
    const ab = await file.arrayBuffer(), tags = readTags(ab), base = file.name.replace(/\.[^.]+$/, '').replace(/^\d+[\s.\-_]+/, ''), cut = base.split(/\s+-\s+/), id = 'f' + file.size + '-' + base.slice(0, 40);
    if (this.items.some(i => i.id === id)) return null;
    let audio; try { audio = await ctx.decodeAudioData(ab.slice(0)); } catch { throw new Error('unreadable'); }
    const L = audio.getChannelData(0).slice(), R = (audio.numberOfChannels > 1 ? audio.getChannelData(1) : audio.getChannelData(0)).slice(), known = {}, tk = parseKey(tags.key), tb = parseFloat(tags.bpm); if (tk) known.key = tk; if (tb > 70 && tb < 190) known.tap = tb;
    const { info } = await this.jobs.run({ cmd: 'analyse', L, R, sr: ctx.sampleRate, known }, [L.buffer, R.buffer]);
    const item = { id, title: tags.title || cut[1] || base, artist: tags.artist || (cut[1] ? cut[0] : 'Unknown artist'), genre: tags.genre || '', bpm: info.grid.bpm, key: info.key, energy: guessEnergy(info), duration: info.duration, info, added: Date.now() };
    this.items.push(item); this.memory.set(id, file); try { await this.tx('files', 'readwrite', s => s.put(file, id)); await this.save(item); } catch { item.unsaved = true; }
    this.onchange(); return item;
  }
  save(item) { if (item.starter) return; const { unsaved, ...row } = item; return this.tx('tracks', 'readwrite', s => s.put(row)); }
  async remove(item) { this.items = this.items.filter(i => i !== item); this.memory.delete(item.id); this.onchange(); await this.tx('files', 'readwrite', s => s.delete(item.id)); await this.tx('tracks', 'readwrite', s => s.delete(item.id)); }
  // Audio plus analysis, ready for a deck.
  async audio(item, ctx) {
    if (item.starter) { const r = await this.jobs.run({ cmd: 'starter', id: item.id, sr: ctx.sampleRate }); return { L: r.L, R: r.R, info: r.info }; }
    const file = this.memory.get(item.id) || (await this.tx('files', 'readonly', s => s.get(item.id))); if (!file) throw new Error('missing');
    const a = await ctx.decodeAudioData(await file.arrayBuffer()); return { L: a.getChannelData(0).slice(), R: (a.numberOfChannels > 1 ? a.getChannelData(1) : a.getChannelData(0)).slice(), info: item.info };
  }
}
