// Saved settings, the crate of tracks, file tags and background audio jobs.
const store = {
  get(k, d) { try { const v = localStorage.getItem('htf:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('htf:' + k, JSON.stringify(v)); } catch { /* storage may be off */ } },
  del(k) { try { localStorage.removeItem('htf:' + k); } catch { /* storage may be off */ } },
};

class Jobs {
  constructor(n = 2) { this.n = 0; this.wait = new Map(); const u = URL.createObjectURL(new Blob([WORKER_SRC], { type: 'text/javascript' })); this.ws = Array.from({ length: n }, () => { const w = new Worker(u); w.load = 0; w.has = []; w.onmessage = ({ data }) => { w.load--; const p = this.wait.get(data.n); this.wait.delete(data.n); data.error ? p.no(new Error(data.error)) : p.ok(data); }; return w; }); }
  run(m, tr = []) { const own = m.cmd === 'starter' && this.ws.find(w => w.has.includes(m.id)), w = own || this.ws.reduce((a, b) => (b.load < a.load ? b : a)); if (m.cmd === 'starter') w.has = [m.id, ...w.has.filter(x => x !== m.id)].slice(0, KEEP); w.load++; m.n = ++this.n; return new Promise((ok, no) => { this.wait.set(m.n, { ok, no }); w.postMessage(m, tr); }); }
}

function parseKey(s) {
  s = String(s || '').trim(); let m = s.match(/^(\d{1,2})\s*([ABab])$/); if (m) { const n = +m[1], minor = /a/i.test(m[2]); if (n < 1 || n > 12) return null; const maj = mod((n - 8) * 7, 12); return { pc: minor ? mod(maj - 3, 12) : maj, minor, confidence: 1 }; }
  m = s.match(/^([A-G])\s*([#b\u266f\u266d]?)\s*(m(?!aj)|min|minor)?/i); if (!m) return null; const pc = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1].toUpperCase()] + (/[#\u266f]/.test(m[2]) ? 1 : /[b\u266d]/.test(m[2]) ? -1 : 0); return { pc: mod(pc, 12), minor: !!m[3], confidence: 1 };
}

// Title, artist, genre, tempo and key from ID3v2, MP4 or FLAC tags.
function readTags(ab) {
  const u = new Uint8Array(ab), v = new DataView(ab), out = {}, str = (a, b) => String.fromCharCode(...u.subarray(a, b));
  const put = (k, t) => { t = (t || '').replace(/\0/g, '').trim(); if (t && !out[k]) out[k] = t.slice(0, 140); };
  if (u.length > 12 && /^(FORM|RIFF)$/.test(str(0, 4))) { const le = u[0] === 82; for (let p = 12; p + 8 < u.length;) { const n = v.getUint32(p + 4, le); if (str(p, p + 4).toUpperCase() === 'ID3 ') return readTags(ab.slice(p + 8, p + 8 + n)); p += 8 + n + (n & 1); } return out; }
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

// First guess at energy from tempo and genre, until the song has been heard.
const roughEnergy = t => +clamp(0.3 + 0.42 * smooth(108, 132, t.bpm) + (/techno|trance|hard|peak|tech house/i.test(t.genre) ? 0.12 : /deep|organic|chill|ambient|down/i.test(t.genre) ? -0.12 : 0), 0.15, 0.95).toFixed(2);

// The crate. Four kinds of track live here:
//  starter   rendered in the browser
//  file      dropped in, kept in this browser's own storage
//  rekordbox listed from an exported library, read from your music folder when needed
// Browsers do not read AIFF, and plenty of bought music is AIFF. Rewrap the samples as WAV, which they do read.
function aiffToWav(ab) {
  const v = new DataView(ab), n = ab.byteLength, id = p => String.fromCharCode(v.getUint8(p), v.getUint8(p + 1), v.getUint8(p + 2), v.getUint8(p + 3)); if (n < 54 || id(0) !== 'FORM' || !/^AIF[FC]$/.test(id(8))) return null;
  let ch = 0, bits = 0, sr = 0, kind = 'NONE', at = 0, size = 0; for (let p = 12; p + 8 <= n;) { const t = id(p), len = v.getUint32(p + 4); if (t === 'COMM') { ch = v.getUint16(p + 8); bits = v.getUint16(p + 14); sr = v.getUint32(p + 18) * 2 ** ((v.getUint16(p + 16) & 0x7fff) - 16414); if (id(8) === 'AIFC') kind = id(p + 26); } else if (t === 'SSND') { at = p + 16 + v.getUint32(p + 8); size = Math.min(len - 8, n - at); } p += 8 + len + (len & 1); }
  const float = /^fl32$/i.test(kind), le = kind === 'sowt'; if (!ch || !at || !(sr >= 8000 && sr <= 192000) || !(float || le || /^(NONE|twos|in24|in32)$/.test(kind)) || ![8, 16, 24, 32].includes(bits)) throw new Error('unreadable');
  const by = bits / 8, step = by * ch, len = Math.floor(size / step) * step, src = new Uint8Array(ab, at, len), out = new Uint8Array(44 + len), w = new DataView(out.buffer), txt = (p, t) => { for (let i = 0; i < 4; i++) out[p + i] = t.charCodeAt(i); };
  txt(0, 'RIFF'); w.setUint32(4, 36 + len, true); txt(8, 'WAVE'); txt(12, 'fmt '); w.setUint32(16, 16, true); w.setUint16(20, float ? 3 : 1, true); w.setUint16(22, ch, true); w.setUint32(24, sr, true); w.setUint32(28, sr * step, true); w.setUint16(32, step, true); w.setUint16(34, bits, true); txt(36, 'data'); w.setUint32(40, len, true);
  if (by === 1) for (let i = 0; i < len; i++) out[44 + i] = src[i] ^ 128; else if (le) out.set(src, 44); else for (let i = 0; i + by <= len; i += by) for (let k = 0; k < by; k++) out[44 + i + k] = src[i + by - 1 - k];
  return out.buffer;
}
class Library {
  constructor(jobs) { this.jobs = jobs; this.items = STARTERS.map(s => ({ id: s.id, starter: true, title: s.title, artist: s.artist, genre: s.genre, bpm: s.bpm, key: { pc: s.pc, minor: s.minor }, energy: s.energy, duration: s.duration })); this.memory = new Map(); this.dirs = []; this.lists = []; this.rb = null; this.onchange = () => {}; }
  open() { return this.db ||= new Promise(ok => { try { const r = indexedDB.open('hold-the-floor', 2); r.onupgradeneeded = () => { const d = r.result, has = n => d.objectStoreNames.contains(n); if (!has('files')) d.createObjectStore('files'); if (!has('tracks')) d.createObjectStore('tracks', { keyPath: 'id' }); if (!has('rb')) d.createObjectStore('rb'); }; r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => ok(null); } catch { ok(null); } }); }
  async tx(name, mode, fn) { const db = await this.open(); if (!db) return null; return new Promise((ok, no) => { const t = db.transaction(name, mode), r = fn(t.objectStore(name)); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error); }); }
  async restore() {
    try {
      const rows = (await this.tx('tracks', 'readonly', s => s.getAll())) || [], [rb, dirs] = await Promise.all([this.tx('rb', 'readonly', s => s.get('lib')), this.tx('rb', 'readonly', s => s.get('dirs'))]);
      this.saved = new Map(rows.map(r => [r.id, r])); this.items.push(...rows.filter(r => !r.rb).sort((a, b) => a.added - b.added)); this.dirs = dirs || []; if (rb) this.useRekordbox(rb); this.onchange();
    } catch (e) { console.warn('Library could not be restored', e); }
  }
  async add(file, ctx) {
    const ab = await file.arrayBuffer(), tags = readTags(ab), base = file.name.replace(/\.[^.]+$/, '').replace(/^\d+[\s.\-_]+/, ''), cut = base.split(/\s+-\s+/), id = 'f' + file.size + '-' + base.slice(0, 40);
    if (this.items.some(i => i.id === id)) return null; const known = {}, tk = parseKey(tags.key), tb = parseFloat(tags.bpm); if (tk) known.key = tk; if (tb > 70 && tb < 190) known.tap = tb;
    const { L, R } = await this.decode(ab, ctx), { info } = await this.jobs.run({ cmd: 'analyse', L, R, sr: ctx.sampleRate, known }, [L.buffer, R.buffer]);
    const item = { id, title: tags.title || cut[1] || base, artist: tags.artist || (cut[1] ? cut[0] : 'Unknown artist'), genre: tags.genre || '', bpm: info.grid.bpm, key: info.key, energy: guessEnergy(info), duration: info.duration, info, added: Date.now() };
    this.items.push(item); this.memory.set(id, file); try { await this.tx('files', 'readwrite', s => s.put(file, id)); await this.save(item); } catch { item.unsaved = true; }
    this.onchange(); return item;
  }
  async decode(ab, ctx) { let a; const wav = aiffToWav(ab); try { a = await ctx.decodeAudioData(wav || ab.slice(0)); } catch { throw new Error('unreadable'); } const L = a.getChannelData(0).slice(), R = (a.numberOfChannels > 1 ? a.getChannelData(1) : a.getChannelData(0)).slice(); return { L, R }; }
  save(item) { if (item.starter) return; const { unsaved, grid, marks, hots, ok, ...row } = item; if (this.saved) this.saved.set(row.id, row); return this.tx('tracks', 'readwrite', s => s.put(row)); }
  async remove(item) { this.items = this.items.filter(i => i !== item); this.memory.delete(item.id); this.onchange(); await this.tx('files', 'readwrite', s => s.delete(item.id)); await this.tx('tracks', 'readwrite', s => s.delete(item.id)); }

  // ---- rekordbox
  async readRekordbox(file) { const { lib } = await this.jobs.run({ cmd: 'rekordbox', xml: await file.text() }); lib.name = file.name; lib.at = Date.now(); if (this.rb) for (const t of lib.tracks) { const o = this.rb.where && this.rb.where[t.path]; if (o) (lib.where ||= {})[t.path] = o; } this.useRekordbox(lib); await this.keepRekordbox(); this.onchange(); return lib; }
  keepRekordbox() { return this.tx('rb', 'readwrite', s => s.put(this.rb, 'lib')).catch(e => console.warn('Could not save the rekordbox list', e)); }
  useRekordbox(lib) {
    this.rb = lib; lib.where ||= {}; this.items = this.items.filter(i => !i.rb); const ids = new Map();
    for (const t of lib.tracks) { const id = 'rb:' + t.path, was = this.saved && this.saved.get(id); ids.set(t.rid, id); this.items.push({ id, rb: true, path: t.path, title: t.title, artist: t.artist, genre: t.genre, bpm: t.bpm || 0, key: parseKey(t.tonality), energy: t.energy ?? roughEnergy(t), given: t.energy != null, duration: t.duration, stars: t.stars, grid: t.grid, marks: t.cues.map(c => c.sec), hots: t.cues.filter(c => c.num >= 0 && c.num < 4), ...(was ? { info: was.info, bpm: was.bpm, key: was.key, energy: was.energy } : {}), ok: !!lib.where[t.path] }); }
    this.lists = lib.playlists.map(l => ({ id: l.id, name: l.name, path: l.path, ids: l.keys.map(k => ids.get(k)).filter(Boolean) }));
  }
  async forgetRekordbox() { this.items = this.items.filter(i => !i.rb); this.lists = []; this.rb = null; this.dirs = []; this.onchange(); await this.tx('rb', 'readwrite', s => s.clear()); }
  // Reads every folder below `dir` and remembers where each song sits in it.
  async openFolder(dir, tell = () => {}) {
    let n = this.dirs.findIndex(d => d.name === dir.name); for (const [i, d] of this.dirs.entries()) if (d.isSameEntry && (await d.isSameEntry(dir).catch(() => false))) n = i; if (n < 0) n = this.dirs.length; this.dirs[n] = dir; const files = [];
    const walk = async (h, rel) => { for await (const e of h.values()) { if (e.name.startsWith('.')) continue; const p = rel + e.name; if (e.kind === 'directory') await walk(e, p + '/').catch(() => {}); else if (AUDIO_FILE.test(e.name)) { files.push({ rel: p, dir: n }); if (files.length % 200 === 0) tell(files.length); } } };
    await walk(dir, ''); await this.tx('rb', 'readwrite', s => s.put(this.dirs, 'dirs')).catch(e => console.warn('Folder access will not be remembered', e)); return this.place(files);
  }
  // The same from a plain folder picker. Works everywhere, but only until the page closes.
  openFiles(list) { return this.place([...list].filter(f => AUDIO_FILE.test(f.name)).map(f => ({ rel: (f.webkitRelativePath || f.name).replace(/^[^/]*\//, ''), size: f.size, file: f }))); }
  async place(files) {
    if (!this.rb) return { found: 0, total: 0, files }; const m = rbMatch(this.rb.tracks, files), by = new Map(this.items.filter(i => i.rb).map(i => [i.path, i])); let found = 0;
    for (const t of this.rb.tracks) { const f = m.get(t.rid), it = by.get(t.path); if (f && it) { if (f.file) this.memory.set(it.id, f.file); else this.rb.where[t.path] = { d: f.dir, rel: f.rel }; it.ok = true; } if (it && it.ok) found++; }
    await this.keepRekordbox(); this.onchange(); return { found, total: this.rb.tracks.length, files };
  }
  // Browsers ask again after a restart before a page may read a saved folder.
  async locked() { for (const d of this.dirs) if (d && d.queryPermission && (await d.queryPermission({ mode: 'read' })) !== 'granted') return true; return false; }
  async unlock() { let ok = true; for (const d of this.dirs) if (d && d.requestPermission && (await d.queryPermission({ mode: 'read' })) !== 'granted') ok = (await d.requestPermission({ mode: 'read' })) === 'granted' && ok; return ok; }
  async file(item) {
    if (this.memory.has(item.id)) return this.memory.get(item.id); const w = this.rb && this.rb.where[item.path];
    if (w && this.dirs[w.d]) { try { let h = this.dirs[w.d]; if (h.queryPermission && (await h.queryPermission({ mode: 'read' })) !== 'granted') throw new Error('locked'); const seg = w.rel.split('/'); for (const s of seg.slice(0, -1)) h = await h.getDirectoryHandle(s); return await (await h.getFileHandle(seg.at(-1))).getFile(); } catch (e) { if (e.message === 'locked') throw e; } }
    return this.tx('files', 'readonly', s => s.get(item.id));
  }

  // Which tracks a level may draw from: 'starter', 'mine', or one playlist.
  pool(source) { const no = new Set(store.get('skips', [])), own = i => !no.has(i.id) && !i.starter && (!i.rb || i.ok) && !i.bad && i.bpm > 0; if (source === 'mine') return this.items.filter(own); const l = this.lists.find(l => l.id === source); if (l) { const s = new Set(l.ids); return this.items.filter(i => s.has(i.id) && own(i)); } return this.items.filter(i => i.starter && !no.has(i.id)); }
  sourceName(source) { const l = this.lists.find(l => l.id === source); return l ? l.name : source === 'mine' ? 'All your music' : 'Starter tracks'; }

  // Render a starter track ahead of time. The worker keeps the last few.
  warm(item, ctx) { if (item.starter && !this.jobs.ws.some(w => w.has.includes(item.id))) this.jobs.run({ cmd: 'starter', id: item.id, sr: ctx.sampleRate, warm: true }).catch(() => {}); }
  // Audio plus analysis, ready for a deck.
  async audio(item, ctx) {
    if (item.starter) { const r = await this.jobs.run({ cmd: 'starter', id: item.id, sr: ctx.sampleRate }); return { L: r.L, R: r.R, info: r.info }; }
    const file = await this.file(item); if (!file) throw new Error('missing'); const { L, R } = await this.decode(await file.arrayBuffer(), ctx);
    if (!item.info) { // first time on a deck: listen to it once, starting from what rekordbox knows
      const l2 = L.slice(), r2 = R.slice(), known = { ...(item.grid ? { grid: item.grid, marks: item.marks } : item.bpm > 60 ? { tap: item.bpm } : {}), ...(item.key ? { key: item.key } : {}) }, { info } = await this.jobs.run({ cmd: 'analyse', L: l2, R: r2, sr: ctx.sampleRate, known }, [l2.buffer, r2.buffer]);
      info.drop = info.cues[1] ? info.cues[1].beat : null; for (const h of item.hots || []) info.cues[h.num] = { sec: h.sec, beat: Math.round(new Grid(info.grid).beatAt(h.sec)), name: h.name || 'ABCD'[h.num] };
      item.info = info; item.bpm = info.grid.bpm; item.key ||= info.key; if (!item.given) item.energy = guessEnergy(info); item.duration = info.duration; try { await this.save(item); } catch { /* no room to save, analyse again next time */ }
      if (this.memory.has(item.id) && item.rb) this.tx('files', 'readwrite', s => s.put(file, item.id)).catch(() => {});
    }
    return { L, R, info: item.info };
  }
}
