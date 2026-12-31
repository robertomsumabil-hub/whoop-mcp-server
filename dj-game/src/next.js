// Changing songs: which deck is free, what fits next, and getting it there.
const Next = {
  // The deck whose song is over, or that never had one, while the other one plays.
  freeDeck() { const D2 = this.eng.decks; if (!D2) return null; const f = D2.find(d => d.spent) || D2.find(d => !d.track && !d.loading), o = f && D2[1 - f.id]; return f && o.track && o.playing && !o.spent ? f : null; },
  // Is it time to pick? Returns the deck to fill.
  pickFor() { const v = this.lv, f = this.freeDeck(); if (!f || f.loading || this.judge.mix || this.les.def || this.drill || this.finale) return null; if (v && (v.busy || v.over || v.L.type !== 'set' || v.queue.length || v.run.mixes.length >= v.L.mixes)) return null; return f; },
  // The old song is out of the mix. Stop it, so the deck is plainly free, then bring the queued song.
  retire() {
    const f = this.eng.decks.find(d => d.spent), v = this.lv; if (!f || this.judge.mix || this.settling || this.finale || this.drill || !(v || this.guide || this.mode === 'night')) return;
    if (f.playing && audible(f.snap()) <= AUDIBLE) { f.play(false); f.synced = false; if (f.loop) { f.loop = null; f.post({ t: 'loop' }); } }
    if (v && !v.over && v.queue.length && !f.playing && !f.loading) { const id = v.queue[0], it = this.lib.items.find(t => t.id === id); this.load(f.id, it).then(ok => { if (this.lv !== v) return; v.queue.shift(); if (!ok && f.spent) v.queue = []; this.warmNext(); }); }
  },
  // Press the records ahead of time, so a pick lands on the deck at once.
  warmNext(ids) { const v = this.lv; for (const id of ids || (v && v.queue.length ? v.queue.slice(0, 1) : [])) { const it = this.lib.items.find(t => t.id === id); if (it) this.lib.warm(it, this.eng.ctx); } },

  async load(i, item, force) {
    const d = this.eng.decks[i], o = this.eng.decks[1 - i]; if (!item) return; if (d.loading) { if (d.loading !== item) { d.nextUp = item; this.toast(`${item.title} is next for deck ${i + 1}`); } return; }
    if (!force && d.playing && !d.spent && audible(d.snap()) > AUDIBLE) return this.toast(`Deck ${i + 1} is live. Load the other deck.`);
    d.loading = item; $(`.deck[data-d="${i}"] .ti`).textContent = 'Loading ' + item.title; $(`.deck[data-d="${i}"] .by`).textContent = item.starter ? 'Pressing the record, a few seconds' : item.info ? item.artist : 'First listen, a few seconds'; let ok = false;
    try { const { L, R, info } = await this.lib.audio(item, this.eng.ctx); if (d.nextUp) return; if (d.playing) d.play(false); if (item.gridFix) info.grid = item.gridFix; if (!force) { d.range = 0.08; d.tempo = d.hw ?? 0; if (d.hw != null) d.pick = false; } d.load(item, L, R, info); d.spent = false; this.setCue(d); if (i === this.judge.solo && !o.playing) this.judge.reset(); this.autoCue(); return (ok = true); }
    catch (e) { console.warn(item.title, e.message); if (e.message === 'unreadable' || e.message === 'missing') item.bad = true; this.toast(`Could not load ${item.title}. ${{ missing: item.rb ? 'The file is not where rekordbox said. Open its folder again under Music.' : 'Import the file again.', locked: 'Chrome needs permission to read your music folder again. Open Music and press Open a folder.', unreadable: 'Chrome cannot read it. It may be locked, damaged or Apple Lossless.' }[e.message] || ''}`); }
    finally { d.loading = null; this.paintDeck(d); this.renderCrate(); const nx = d.nextUp; d.nextUp = null; if (nx && !ok) return this.load(i, nx, force); }
  },
  // A Load button or a pick from a list. If that deck is on air, the song goes to the other one.
  loadTo(i, it) {
    const D2 = this.eng.decks, on = d => d.playing && !d.spent && audible(d.snap()) > AUDIBLE; if (!it) return; if (on(D2[i])) { if (on(D2[1 - i])) return this.toast('Both decks are live. Finish the blend first.'); i = 1 - i; this.toast(`Deck ${2 - i} is on air, so ${it.title} went to deck ${i + 1}`); }
    if (this.mode !== 'home') this.closePanels(); return this.load(i, it);
  },
  // Browse knob, its push button, and the two Load buttons.
  browse(n) {
    if (this.drill) return this.lv ? undefined : this.tell('Push the knob for the next drill');
    if (this.lv && !this.les.def && (this.lv.L.autoload || this.lv.L.type !== 'set') && !$('#p-crate').classList.contains('on')) return this.tell('This level brings its own songs');
    const T = this.tray; if (T && T.list && !$('#p-crate').classList.contains('on')) { T.sel = clamp(T.sel + Math.sign(n), 0, T.list.length); return this.paintTray(); }
    if (!$('#p-crate').classList.contains('on')) { this.panel('crate'); if (this.src === 'add') this.src = 'all'; } const l = this.view(); let k = l.findIndex(t => t.id === this.selId); k = k < 0 ? 0 : clamp(k + Math.sign(n), 0, Math.min(l.length, this.rows || ROWS) - 1); this.selId = l[k] && l[k].id; this.renderCrate(); const r = $('#p-crate tr.sel'); if (r) r.scrollIntoView({ block: 'nearest' });
  },
  picked() { if ($('#p-crate').classList.contains('on')) return this.lib.items.find(t => t.id === this.selId); const T = this.tray; return T && T.list ? T.list[T.sel] || null : null; },
  pressLoad(i) {
    if (this.drill) return this.tell('This drill brings its own songs');
    const it = this.picked(), D2 = this.eng.decks, T = this.tray; if (it) return this.loadTo(i ?? (this.freeDeck() || D2[1 - this.lead().id]).id, it); if ($('#p-crate').classList.contains('on')) return;
    // Nothing to choose right now, so say what is going on instead of covering the decks with a list.
    if (this.lv && !(T && T.list)) { const d = D2[i ?? 1 - this.lead().id], o = D2[1 - d.id], n = d.id + 1, air = d.playing && !d.spent && audible(d.snap()) > AUDIBLE; return this.tell(d.loading ? `${d.loading.title} is on its way` : air ? `Deck ${n} is on air.${o.track && !o.spent && !o.loading ? ` ${o.track.title} is ready on deck ${o.id + 1}.` : ''}` : d.track && !d.spent ? `${d.track.title} is already on deck ${n}` : 'The next song comes by itself'); }
    this.panel('crate'); const l = this.view(); this.selId = l[0] && l[0].id; this.renderCrate(); this.toast('Turn the browse knob to choose, then press Load');
  },
  tell(t) { const n = performance.now(); if (this.told && this.told[0] === t && n - this.told[1] < 2500) return; this.told = [t, n]; this.toast(t); },

  // The strip across the bottom of the room: what to play next.
  renderTray() {
    const el = $('#tray'), f = this.pickFor(), v = this.lv, D2 = this.eng.decks, C = this.crowd, coming = !f && v && v.L.type === 'set' && !this.judge.mix && D2 && !this.finale && D2.find(d => d.spent && (d.loading || v.queue.length)), done = v ? v.run.mixes.length : C.mixes.length;
    const sig = this.mode === 'home' || this.les.def || this.drill || (v && v.over) ? '' : f ? `pick${f.id}|${done}` : coming ? 'load' + (coming.loading || {}).id : ''; if (sig === this.traySig) return; this.traySig = sig; document.body.classList.toggle('tray-on', !!sig); el.hidden = !sig; if (!sig) { this.tray = null; return; }
    if (coming) { const it = coming.loading || this.lib.items.find(t => t.id === v.queue[0]) || { title: '' }; this.tray = {}; el.innerHTML = `<div class="th"><b>Next up: ${esc(it.title)}</b><span>Coming to deck ${coming.id + 1} by itself. Get its fader and low down.</span></div><div class="spin"><i></i></div>`; return; }
    const S = this.suggest(4), want = C.wants(); this.tray = { list: S.map(s => s.t), sug: S, sel: 0, want, deck: f.id, asked: !!(v && Array.isArray(v.L.want)) }; this.warmNext(S.slice(0, 2).map(s => s.t.id)); this.paintTray();
  },
  paintTray() {
    const T = this.tray, el = $('#tray'); if (!T || !T.list) return; const w = Math.round(T.want * 10);
    el.innerHTML = `<div class="th"><b>Pick the next song for deck ${T.deck + 1}</b><span>${T.asked || this.mode === 'night' ? `${this.lv && this.lv.L.ask ? 'The crowd wants' : 'This moment wants'} energy ${w} of 10. ` : ''}${this.midi.device ? 'Turn the browse knob, then press Load.' : 'Click one.'}</span></div><div class="tl">${T.sug.map(({ t, f }, i) => { const e = Math.round(t.energy * 10), good = f && f.k.score >= 76; return `<button data-sug="${esc(t.id)}" class="${i === T.sel ? 'sel' : ''}"><b>${esc(t.title)}</b><span class="bars" aria-label="Energy ${e} of 10">${Array.from({ length: 10 }, (_, k) => `<i class="${k < e ? 'f1' : ''}${k === w - 1 ? ' w' : ''}"></i>`).join('')}</span><small class="${!f ? '' : good ? 'fit' : f.k.score >= 50 ? 'meh' : 'no'}">${f ? esc(f.k.label) : 'Key unknown'}</small><small>${t.bpm.toFixed(0)} BPM</small></button>`; }).join('')}<button data-panel="crate" class="all ${T.sel === T.list.length ? 'sel' : ''}">All music</button></div>`;
  },
};
