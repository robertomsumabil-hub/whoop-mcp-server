// Reads a rekordbox library: File > Export Collection in xml format.
// Text in, plain objects out. No DOM, so it runs in the worker and in Node.

const unxml = s => (s.includes('&') ? s.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (_, e) => (e[0] === '#' ? String.fromCodePoint(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1)) : { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[e.toLowerCase()])) : s);
const AUDIO_FILE = /\.(mp3|m4a|aac|wav|flac|aiff?|ogg|alac|mp4)$/i;

// file://localhost/C:/Music/A%20B.mp3 -> C:/Music/A B.mp3, null for streaming.
function rbPath(loc) {
  let p = String(loc || '').replace(/^file:\/\/(localhost)?/i, ''); try { p = decodeURIComponent(p); } catch { /* keep as is */ }
  p = p.replace(/\\/g, '/'); if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return AUDIO_FILE.test(p) && !/^\/?[a-z]+:(track|tracks)?[:/]/i.test(p.replace(/^[A-Za-z]:\//, '/')) ? p.normalize('NFC') : null;
}

// Grid markers to a beat grid whose beat 0 is the first beat of a bar.
// rekordbox may store one marker or hundreds; steady songs collapse to one line.
function rbGrid(tempo) {
  const T = tempo.filter(t => t.bpm > 20).sort((a, b) => a.at - b.at); if (!T.length) return null;
  const pts = [[T[0].at, T[0].beat - 1]];
  for (let i = 1; i < T.length; i++) { const p = T[i - 1], b = pts[i - 1][1] + (T[i].at - p.at) * p.bpm / 60, near = Math.round(b); pts.push([T[i].at, near + wrap(T[i].beat - 1 - near, 4) * (Math.abs(wrap(T[i].beat - 1 - near, 4)) <= 1 ? 1 : 0)]); }
  let bpm = T[0].bpm, long = 0; T.forEach((t, i) => { const len = (T[i + 1] ? T[i + 1].at : t.at + 60) - t.at; if (len > long) { long = len; bpm = t.bpm; } });
  const last = pts[pts.length - 1], first = pts[0][0] - pts[0][1] * 60 / bpm;
  if (pts.every(p => Math.abs(first + p[1] * 60 / bpm - p[0]) < 0.012)) return { bpm, first, anchors: null };
  const anchors = pts.filter((p, i) => !i || p[1] > pts[i - 1][1]); anchors.push([last[0] + 64 * 60 / T[T.length - 1].bpm, last[1] + 64]);
  return { bpm, first, anchors };
}

function parseRekordbox(xml) {
  if (!/<DJ_PLAYLISTS[\s>]/.test(xml.slice(0, 4000))) throw new Error('not-rekordbox');
  const tag = /<(\/?)(TRACK|TEMPO|POSITION_MARK|NODE|COLLECTION|PLAYLISTS|PRODUCT)\b((?:[^>"]|"[^"]*")*?)(\/?)>/g, at = /([\w:]+)\s*=\s*"([^"]*)"/g;
  const tracks = [], playlists = [], path = [], skipped = { streaming: 0, samples: 0 }, streams = new Map(), at0 = new Map(), short = new Set(); let cur = null, inLists = false, list = null, version = '', m;
  const attrs = s => { const o = {}; let a; at.lastIndex = 0; while ((a = at.exec(s))) o[a[1]] = unxml(a[2]); return o; };
  while ((m = tag.exec(xml))) {
    const [, close, name, raw, self] = m;
    if (name === 'PRODUCT') version = attrs(raw).Version || '';
    else if (name === 'PLAYLISTS') inLists = !close;
    else if (inLists) {
      if (name === 'NODE') {
        if (close) { if (list) list = null; else path.pop(); continue; }
        const a = attrs(raw), isList = a.Type === '1'; if (isList) { const l = { id: 'pl' + playlists.length, name: a.Name || 'Playlist', path: path.filter(p => p !== 'ROOT'), byPath: a.KeyType === '1', keys: [] }; playlists.push(l); if (!self) list = l; } else if (!self) path.push(a.Name || '');
      } else if (name === 'TRACK' && list && !close) list.keys.push(attrs(raw).Key || '');
    } else if (name === 'TRACK') {
      if (close) { cur = null; continue; }
      const a = attrs(raw), file = rbPath(a.Location), secs = +a.TotalTime || 0; cur = null;
      if (!file) { skipped.streaming++; streams.set(a.TrackID, { title: a.Name || 'Unknown song', artist: a.Artist || '', bpm: +a.AverageBpm || 0, key: a.Tonality || '' }); at0.set(a.Location, a.TrackID); continue; } if (secs && secs < 45) { skipped.samples++; short.add(a.TrackID).add(file); continue; }
      const e = (a.Comments || '').match(/energy\D{0,3}(\d{1,2})\b/i);
      const t = { rid: a.TrackID, title: a.Name || file.split('/').pop().replace(/\.\w+$/, ''), artist: a.Artist || 'Unknown artist', genre: a.Genre || '', bpm: +a.AverageBpm || 0, tonality: a.Tonality || '', duration: secs, size: +a.Size || 0, path: file, stars: Math.round((+a.Rating || 0) / 51), energy: e ? clamp(+e[1] / 10, 0.1, 1) : null, tempo: [], cues: [] };
      tracks.push(t); if (!self) cur = t;
    } else if (cur && name === 'TEMPO') { const a = attrs(raw); cur.tempo.push({ at: +a.Inizio, bpm: +a.Bpm, beat: +a.Battito || 1 }); }
    else if (cur && name === 'POSITION_MARK') { const a = attrs(raw); cur.cues.push({ sec: +a.Start, num: +(a.Num ?? -1), name: a.Name || '', loop: a.Type === '4' }); }
  }
  const byPath = new Map(tracks.map(t => [t.path, t.rid])), have = new Set(tracks.map(t => t.rid));
  // Playlists holding songs that cannot be played here, so the page can say so instead of dropping them.
  const locked = [];
  for (const l of playlists) { const songs = [], ready = l.keys.filter(k => have.has(l.byPath ? byPath.get(rbPath(k)) : k)).length, out = l.keys.filter(k => !have.has(l.byPath ? byPath.get(rbPath(k)) : k) && !short.has(l.byPath ? rbPath(k) : k)); for (const k of out) { const s = streams.get(l.byPath ? at0.get(k) : k); if (s) songs.push(s); } if (out.length) locked.push({ name: l.name, ready, out: out.length, songs }); }
  for (const l of playlists) { l.keys = l.keys.map(k => (l.byPath ? byPath.get(rbPath(k)) : k)).filter(k => have.has(k)); delete l.byPath; }
  for (const t of tracks) { t.grid = rbGrid(t.tempo); delete t.tempo; if (!t.bpm && t.grid) t.bpm = t.grid.bpm; }
  return { version, tracks, playlists: playlists.filter(l => l.keys.length), locked: locked.sort((a, b) => b.out - a.out), skipped };
}

// The folders someone must open so the songs can be found, biggest first.
// Stops at a sensible depth: never "/" or a whole home folder.
function rbFolders(paths) {
  const shallow = f => { const s = f.split('/').filter(Boolean); return s.length < 2 || (/^(Users|home)$/i.test(s[0]) && s.length < 3) || (/^[A-Za-z]:$/.test(s[0]) && (/^users$/i.test(s[1] || '') ? s.length < 4 : false)); };
  const depthOf = L => { const a = L[0].split('/').slice(0, -1); let n = a.length; for (const p of L) { const b = p.split('/'); let i = 0; while (i < n && b[i] === a[i]) i++; n = i; } return n; };
  const out = [], go = L => {
    const n = depthOf(L), here = L[0].split('/').slice(0, n).join('/'); if (!shallow(here) || L.some(p => p.split('/').length === n + 1)) return out.push({ folder: here || '/', count: L.length });
    const g = new Map(); for (const p of L) { const k = p.split('/')[n]; g.has(k) ? g.get(k).push(p) : g.set(k, [p]); } for (const v of g.values()) go(v);
  };
  if (paths.length) go(paths); const m = new Map(); for (const o of out) m.set(o.folder, (m.get(o.folder) || 0) + o.count);
  return [...m].map(([folder, count]) => ({ folder, count })).sort((a, b) => b.count - a.count);
}

// Pair library paths with files found in an opened folder. Folder names differ
// between machines, so the longest matching tail of the path wins, then size.
const fold = s => s.normalize('NFC').toLowerCase();
function rbMatch(tracks, files) {
  const by = new Map(); for (const f of files) { const k = fold(f.rel.split('/').pop()); by.has(k) ? by.get(k).push(f) : by.set(k, [f]); }
  const out = new Map();
  for (const t of tracks) {
    const parts = fold(t.path).split('/'), c = by.get(parts[parts.length - 1]); if (!c) continue; let best = null, top = -1;
    for (const f of c) { const q = fold(f.rel).split('/'); let n = 0; while (n < q.length && n < parts.length && q[q.length - 1 - n] === parts[parts.length - 1 - n]) n++; const s = n + (t.size && f.size === t.size ? 0.5 : 0); if (s > top) { top = s; best = f; } }
    out.set(t.rid, best);
  }
  return out;
}
