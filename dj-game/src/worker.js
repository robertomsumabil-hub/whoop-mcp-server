// Worker entry: heavy audio work off the main thread.
const pressed = new Map(), to16 = a => { const o = new Int16Array(a.length); for (let i = 0; i < a.length; i++) o[i] = a[i] * 32767; return o; }, toF = a => { const o = new Float32Array(a.length); for (let i = 0; i < a.length; i++) o[i] = a[i] / 32767; return o; };
onmessage = ({ data: m }) => {
  try {
    if (m.cmd === 'starter') {
      let p = pressed.get(m.id); if (!p) { const spec = STARTERS.find(s => s.id === m.id), { L, R } = renderStarter(spec, m.sr), info = analyseTrack(L, R, m.sr, { bpm: spec.bpm, first: spec.first, key: { pc: spec.pc, minor: spec.minor, confidence: 1 } }); info.cues = spec.marks.map(beat => ({ beat, sec: spec.first + beat * 60 / spec.bpm })); info.drop = spec.marks[1]; p = { L: to16(L), R: to16(R), info }; }
      pressed.delete(m.id); pressed.set(m.id, p); while (pressed.size > KEEP) pressed.delete(pressed.keys().next().value);
      if (m.warm) return postMessage({ n: m.n }); const L = toF(p.L), R = toF(p.R); postMessage({ n: m.n, L, R, info: p.info }, [L.buffer, R.buffer]);
    } else if (m.cmd === 'crowd') { const c = renderCrowd(m.sr); postMessage({ n: m.n, crowd: c }, Object.values(c).flatMap(v => [v.L.buffer, v.R.buffer]));
    } else if (m.cmd === 'shots') { const s = renderShots(m.sr); postMessage({ n: m.n, shots: s }, s.flatMap(v => [v.L.buffer, v.R.buffer]));
    } else if (m.cmd === 'rekordbox') { const lib = parseRekordbox(m.xml); postMessage({ n: m.n, lib: { ...lib, folders: rbFolders(lib.tracks.map(t => t.path)) } });
    } else postMessage({ n: m.n, info: analyseTrack(m.L, m.R, m.sr, m.known || {}) });
  } catch (e) { postMessage({ n: m.n, error: String(e && e.message || e) }); }
};
