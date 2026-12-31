// Worker entry: heavy audio work off the main thread.
onmessage = ({ data: m }) => {
  try {
    if (m.cmd === 'starter') {
      const spec = STARTERS.find(s => s.id === m.id), { L, R } = renderStarter(spec, m.sr);
      const info = analyseTrack(L, R, m.sr, { bpm: spec.bpm, first: spec.first, key: { pc: spec.pc, minor: spec.minor, confidence: 1 } });
      postMessage({ n: m.n, L, R, info }, [L.buffer, R.buffer]);
    } else if (m.cmd === 'crowd') { const c = renderCrowd(m.sr); postMessage({ n: m.n, crowd: c }, Object.values(c).flatMap(v => [v.L.buffer, v.R.buffer]));
    } else if (m.cmd === 'rekordbox') { const lib = parseRekordbox(m.xml); postMessage({ n: m.n, lib: { ...lib, folders: rbFolders(lib.tracks.map(t => t.path)) } });
    } else postMessage({ n: m.n, info: analyseTrack(m.L, m.R, m.sr, m.known || {}) });
  } catch (e) { postMessage({ n: m.n, error: String(e && e.message || e) }); }
};
