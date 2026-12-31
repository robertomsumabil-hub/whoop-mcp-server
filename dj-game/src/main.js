// The app: wires input, audio, judging, crowd, lessons and screen together.
const LEN_NIGHT = 720;
const app = window.app = {
  mode: 'home', x: 0, ears: store.get('ears', false), blind: false, sel: 0, sort: 'fit', query: '', snap: [SILENT, SILENT], les: {}, lv: null, guide: null, gf: 0, pops: [], started: false, tick: 0,

  async boot() {
    this.blind = this.ears; this.eng = new Engine(); this.tape = new Tape(this.eng); this.judge = new Judge(); this.crowd = new Crowd(); this.jobs = new Jobs(2); this.lib = new Library(this.jobs); this.lib.onchange = () => { this.renderCrate(); if (this.mode === 'home') this.renderHome(); };
    this.midi = new Midi((a, v, kind) => this.act(a, v, kind, 'midi')); this.midi.onstate = () => { this.renderSetup(); this.showDevice(); };
    try { this.club = new Club($('#club')); } catch (e) { console.warn('3D view off', e); this.club = { frame() {}, say() {}, confetti() {}, fire() {}, setRoom() {}, stills: () => [], lookT: [0, 0] }; }
    buildBooth($('#booth')); this.bind(); $('#ears').setAttribute('aria-pressed', this.ears); $('#ears').classList.toggle('on', this.ears); this.renderHome();
    requestAnimationFrame(t => this.frame(t));
    const paintSigns = () => { this.club.msg = ''; this.stills = this.club.stills(400, 225); this.renderHome(); }; if (document.fonts) document.fonts.load('800 100px Archivo').then(paintSigns, paintSigns); else paintSigns();
    this.ready = (async () => { const lib = this.lib.restore(); await this.eng.start(); this.eng.master.gain.value = store.get('master', 0.85); this.eng.crowdBus.gain.value = store.get('crowd', 0.5); await lib; })();
    this.ready.catch(e => { console.error(e); this.toast('Audio could not start in this browser. Try Chrome.'); });
    this.jobs.run({ cmd: 'crowd', sr: 44100 }).then(r => { this.noise = {}; for (const k in r.crowd) { const b = this.eng.ctx.createBuffer(2, r.crowd[k].L.length, 44100); b.copyToChannel(r.crowd[k].L, 0); b.copyToChannel(r.crowd[k].R, 1); this.noise[k] = b; } });
    try { const q = await navigator.permissions.query({ name: 'midi', sysex: true }); if (q.state === 'granted') await this.midi.connect(); } catch { /* ask when they press Connect */ }
  },

  // Every way into play goes through here, always from a click.
  async start(mode, arg) {
    this.eng.ctx && this.eng.ctx.resume(); if (store.get('source', 'starter') !== 'starter' || (Array.isArray(arg) && String(arg[0]).startsWith('rb:'))) try { if (await this.lib.locked()) await this.lib.unlock(); } catch (e) { console.warn(e); }
    document.body.classList.add('playing-ui'); document.body.classList.remove('done'); $('#result').hidden = true; this.closePanels(); await this.ready; await this.eng.ctx.resume(); this.started = true; $('#report').classList.remove('on');
    try { navigator.wakeLock && navigator.wakeLock.request('screen').catch(() => {}); } catch { /* optional */ }
    if (mode === 'level') return this.startLevel(arg); if (mode === 'lesson') return this.startLesson(arg || 0); if (mode === 'night') return this.startNight();
    return this.openDecks(arg || this.songsFor({ decks: ['night-swim', 'desert-radio'] }));
  },

  // ---- modes
  resetDecks(x = 0) { for (const d of this.eng.decks) { if (d.playing) d.play(false); d.setTempo(0); d.pick = true; d.synced = false; for (const k of ['trim', 'high', 'mid', 'low', 'filter']) d.setKnob(k, 0.5); d.setKnob('vol', 0); } this.eng.setX(x); this.midi.resync(); this.judge.reset(); this.settling = null; this.ledHold = false; this.club.say(this.club.room ? this.club.room.cap.toUpperCase() : 'DOORS OPEN'); },
  // Leave whatever is running: lesson, level, night or free play.
  endPlay() { this.finale = false; const s = this.les.steps && this.les.steps[this.les.n]; if (s && s.leave && !this.les.complete) s.leave(this); this.les = {}; this.lv = null; this.guide = null; this.pops = []; this.settling = null; this.take = null; clearTimeout(this.endT); clearTimeout(this.nextT); if (this.eng.decks) { for (const d of this.eng.decks) if (d.playing) d.play(false); this.tape.dropMix(); this.tape.dropSet(); this.tape.hush(); } this.blind = this.ears; $('#lesson').hidden = true; this.card = ''; $('#report').classList.remove('on'); this.paintGhosts([]); },
  async openDecks(ids, x = 0) { this.endPlay(); this.mode = 'free'; this.crowd = new Crowd(); this.club.setRoom(LEVELS[career.next()].room); this.resetDecks(x); this.closePanels(); this.setGuide(store.get('guide', true) ? store.get('tech', 'swap') : null); await this.loadPair(ids); },
  async startNight() { this.club.setRoom(5); await this.openDecks(this.songsFor({ decks: ['low-tide', 'salt-air'], want: 0.42 })); this.club.setRoom(5); this.mode = 'night'; this.crowd = new Crowd('night', LEN_NIGHT); this.tape.startSet(); this.call('Doors open', 'Twelve minutes. Start mellow, build to a peak.'); },

  async startLevel(i) {
    const L = LEVELS[i]; if (!L) return; this.endPlay(); document.body.classList.add('playing-ui'); document.body.classList.remove('done'); $('#result').hidden = true; this.closePanels(); this.pick = i; this.club.setRoom(L.room); const lv = (this.lv = { i, L, run: { mixes: [], skips: 0, finished: false }, queue: [] });
    if (L.type === 'lesson') return this.startLesson(LESSONS.findIndex(l => l.id === L.lesson), lv);
    this.mode = 'level'; this.crowd = new Crowd('level', 0, Array.isArray(L.want) ? L.want[0] : L.want ?? 0.55); this.blind = this.ears || !!L.ears; this.guide = L.tech && L.help !== 'none' ? new Guide(L.tech, { sync: L.sync, help: L.help }) : null; this.resetDecks(L.tech === 'cut' ? -1 : 0);
    lv.busy = true; this.renderCard();
    // A file can turn out to be gone or unreadable. Try other songs, then the starters, so a level always begins.
    for (let k = 0; k < 4; k++) { const ids = k < 3 ? this.songsFor(L) : L.decks; lv.queue = L.autoload ? ids.slice(2) : []; const got = await this.loadPair(ids.slice(0, 2)); if (this.lv !== lv) return; if (got.every(Boolean)) break; }
    lv.busy = false;
    const a = this.eng.decks[0]; if (a.track) { const b = Math.max(0, Math.round(((a.dropBeat ?? 128) - 128) / PHRASE) * PHRASE); a.cue = Math.max(0, a.grid.timeOf(b)); a.hot[0] = a.cue; a.seek(a.cue); }
    if (L.type === 'set') this.tape.startSet(); this.call(`Level ${i + 1}`, L.name); this.renderCard();
  },
  // Upkeep while a level runs: keep the first song alive, feed the next one.
  levelTick() {
    const v = this.lv; if (!v || v.over || v.busy || v.L.type === 'lesson') return; const D2 = this.eng.decks, i = this.lead().id, a = D2[i], b = D2[1 - i];
    if (v.L.help === 'none' || !a.playing || b.playing) return;
    // Room for the blend being taught, a full count-in, and matching by hand if there is no Sync.
    const G = this.guide, beat = a.beat(), left = (a.duration - a.position()) * a.bpm / 60, need = (G ? G.def.len : 44) + PHRASE + (v.L.sync === false ? PHRASE : 0), edge = mod(beat, PHRASE) < 0.5;
    if (beat > 80 && ((left < need && edge) || left < 44)) { const back = clamp(Math.ceil((need + 12 - left) / PHRASE), 1, Math.floor(beat / PHRASE) - 1) * PHRASE; a.jump(-back); this.toast(`${deckName(i)[0].toUpperCase() + deckName(i).slice(1)} was running out, so I sent it back a few phrases. No rush.`); }
  },
  async endLevel(failed = false) {
    const v = this.lv; if (!v || v.over) return; v.over = true; const { i, L, run } = v; run.failed = failed; run.crowd = this.crowd.hype; run.low = this.crowd.low; this.settle(true); const g = gradeLevel(L, run), score = Math.round(avgOf(run.mixes, m => m.score)), saved = career.save(i, g.stars, score); this.take = v.take || this.take; const tape = L.type === 'set' ? await this.tape.endSet() : null; this.setTape = tape; if (this.lv !== v) return;
    if (g.pass) { this.cheer('big', 0.9); this.club.confetti(); this.club.fire(); this.led(g.stars === 3 ? 'HELD THE FLOOR' : 'ONE MORE'); } this.guide = null; this.paintGhosts([]); $('#lesson').hidden = true; this.renderResult({ i, L, g, saved, run, failed, tape });
  },
  loadPair(ids) { return Promise.all(ids.map((id, i) => { const it = this.lib.items.find(t => t.id === id); if (it) return this.load(i, it, true); const d = this.eng.decks[i]; d.track = null; d.info = null; d.grid = null; d.post({ t: 'play', on: false }); return this.paintDeck(d); })); },
  async startLesson(i, lv = null) { const def = LESSONS[i]; if (!def) return; if (!lv) { this.endPlay(); this.club.setRoom(0); } this.mode = 'lesson'; this.closePanels(); this.crowd = new Crowd(); this.resetDecks(def.x); this.les = { def, i, steps: def.steps(), n: -1, busy: true }; $('#lesson').hidden = false; this.renderLesson(); $('#report').classList.remove('on'); await this.loadPair(def.decks); if (this.les.def !== def) return; this.les.busy = false; this.nextStep(); },
  nextStep() { const L = this.les, was = L.steps[L.n]; if (was && was.leave) was.leave(this); L.n++; L.p = 0; L.mix = null; const s = L.steps[L.n]; if (!s) { const done = store.get('done', []); if (!done.includes(L.def.id)) store.set('done', [...done, L.def.id]); L.complete = true; this.cheer('big', 0.6); this.club.confetti(); if (this.lv) { this.lv.run.finished = true; this.endT = setTimeout(() => this.endLevel(), 1500); } else this.call('Lesson passed', L.def.name); } else if (s.enter) s.enter(this); this.renderLesson(); },
  renderLesson() {
    const L = this.les, el = $('#lesson'); if (!L.def) { el.hidden = true; return; } const s = L.steps[L.n];
    el.innerHTML = `<h2>${this.lv ? 'Level ' + (this.lv.i + 1) : L.i + 1}. ${esc(this.lv ? this.lv.L.name : L.def.name)}</h2><div class="pips">${L.steps.map((_, i) => `<i class="${i < L.n || L.complete ? 'd' : i === L.n ? 'c' : ''}"></i>`).join('')}</div><p class="say">${esc(L.busy ? 'Setting up the decks\u2026' : L.complete && this.lv ? 'Passed.' : L.complete ? (LESSONS[L.i + 1] ? 'Passed. Next up: ' + LESSONS[L.i + 1].name.toLowerCase() + '.' : 'That was the last lesson. Go and play a club night.') : s.say)}</p>${L.complete || L.busy ? '' : '<p class="hint"></p><div class="bar"><i></i></div>'}<div class="btns">${L.complete && this.lv ? '' : L.complete ? `<button data-les="${LESSONS[L.i + 1] ? L.i + 1 : 'night'}">${LESSONS[L.i + 1] ? 'Next lesson' : 'Club night'}</button><button data-les="${L.i}">Repeat</button>` : `<button data-les="${L.i}">Start over</button><button data-les="skip">Skip step</button>`}<button data-les="exit">Leave</button></div>`;
  },
  emit(e) { const L = this.les, s = L.steps && L.steps[L.n]; if (s && s.on && !L.complete) s.on(e, this); },

  // ---- decks
  async load(i, item, force) {
    const d = this.eng.decks[i]; if (!item || d.loading) return; if (!force && d.playing && audible(d.snap()) > AUDIBLE) return this.toast(`Deck ${i + 1} is live. Load the other deck.`);
    d.loading = item; $(`.deck[data-d="${i}"] .ti`).textContent = 'Loading ' + item.title; $(`.deck[data-d="${i}"] .by`).textContent = item.starter ? 'Pressing the record, a few seconds' : item.info ? item.artist : 'First listen, a few seconds';
    try { const { L, R, info } = await this.lib.audio(item, this.eng.ctx); if (d.playing) d.play(false); if (item.gridFix) info.grid = item.gridFix; d.load(item, L, R, info); this.setCue(d); if (i === this.judge.solo && !this.eng.decks[1 - i].playing) this.judge.reset(); return true; }
    catch (e) { console.warn(item.title, e.message); if (e.message === 'unreadable' || e.message === 'missing') item.bad = true; this.toast(`Could not load ${item.title}. ${{ missing: item.rb ? 'The file is not where rekordbox said. Open its folder again under Music.' : 'Import the file again.', locked: 'Chrome needs permission to read your music folder again. Open Music and press Open a folder.', unreadable: 'Chrome cannot read it. It may be locked, damaged or Apple Lossless.' }[e.message] || ''}`); } finally { d.loading = null; this.paintDeck(d); this.renderCrate(); }
  },
  // With the guide on, a track waits just before its drop so the drop lands on the swap.
  setCue(d) { if (!this.guide || !d.track || d.playing) return; d.cue = Math.max(0, d.grid.timeOf(this.guide.cueBeat(d.dropBeat))); d.hot[0] = d.cue; d.seek(d.cue); },
  setGuide(tech) { this.guide = tech ? new Guide(tech, { sync: !(this.lv && this.lv.L.sync === false), help: 'full' }) : null; $('#guideb').classList.toggle('on', !!tech); $('#guideb').setAttribute('aria-pressed', !!tech); const live = this.eng.decks && this.lead(); if (this.guide && live) for (const d of this.eng.decks) if (d !== live) this.setCue(d); if (!tech) this.paintGhosts([]); this.card = ''; this.renderCard(); },
  paintDeck(d) { const r = $(`.deck[data-d="${d.id}"]`), t = d.track; $('.ti', r).textContent = t ? t.title : 'Deck ' + (d.id + 1); $('.by', r).textContent = t ? (d.info.confidence.tempo < 0.3 ? 'Beat grid unsure. Check it with Grid.' : t.artist) : 'Empty'; $('.ky', r).textContent = t ? camelotName(d.info.key.pc, d.info.key.minor) : '\u2013'; $('.ky', r).title = t ? keyName(d.info.key.pc, d.info.key.minor) : ''; $('[data-act="range"]', r).textContent = Math.round(d.range * 100) + '%'; this.roots[d.id].hot.forEach((b, i) => (b.textContent = (t && d.names && d.names[i]) || ['Start', 'Drop', 'Break', 'Out'][i])); },
  saveGrid(d) { d.info.grid = d.grid.toJSON(); const t = d.track; t.bpm = d.grid.bpm; if (t.starter) t.gridFix = d.info.grid; else { t.info = d.info; this.lib.save(t); } d._ovT = null; this.renderCrate(); this.paintDeck(d); },
  fixGrid(d, what) {
    if (!d.track) return; const g = d.grid, c = d.info.curve;
    if (what === 'early') g.shift(-0.005); else if (what === 'late') g.shift(0.005);
    else if (what === 'one') { const b = Math.round(d.beat()); g.renumber(b); c.beat0 -= b; }
    else if (what === 'half' || what === 'double') { const k = what === 'half' ? 0.5 : 2, sc = a => Array.from({ length: Math.floor(a.length * k) }, (_, i) => a[Math.min(a.length - 1, Math.floor(i / k))]); g.scale(k); c.beat0 = Math.round(c.beat0 * k); c.energy = sc(c.energy); c.low = sc(c.low); }
    else if (what === 'tap') return this.tap(d);
    this.saveGrid(d); this.toast({ early: 'Grid moved 5 ms earlier', late: 'Grid moved 5 ms later', one: 'This beat is now the 1', half: 'Tempo halved', double: 'Tempo doubled' }[what]);
  },
  tap(d) { const n = performance.now(), T = (this.taps = (this.taps || []).filter(t => n - t < 6000)); T.push(n); const need = 9; if (T.length < need) return this.toast(`Keep tapping on the beat: ${need - T.length} more`); const bpm = 60000 * (T.length - 1) / (n - T[0]) / d.rate; this.taps = []; if (d.track.starter) return this.toast('Starter tracks already have an exact grid'); this.toast(`About ${bpm.toFixed(0)} BPM. Re-reading the track\u2026`); this.lib.reanalyse(d.track, { tap: bpm }, this.eng.ctx).then(info => { d.info = info; d.grid = new Grid(info.grid); this.saveGrid(d); this.toast(`Grid rebuilt at ${info.grid.bpm.toFixed(1)} BPM`); }); },

  // ---- input. Every source ends up here: "deck.control", value, kind.
  act(a, v, kind, src) {
    const [q, c] = a.split('.'), ctx = this.eng.ctx; if (!this.eng.decks) return; if (this.started && ctx.state !== 'running') ctx.resume();
    if (q === 'x') { if (c === 'fader') this.eng.setX(v * 2 - 1); else if (c === 'browse' && this.mode !== 'home') this.browse(v); return; }
    const d = this.eng.decks[+q], on = v > 0;
    if (c in d.k) return d.setKnob(c, v);
    if (this.mode === 'home' && c !== 'tempo') return; // the decks rest on the home screen
    switch (c) {
      case 'tempo': { const t = v * 2 - 1; if (src === 'midi' && d.pick) { const was = d.hw; d.hw = t; if (Math.abs(t - d.tempo) > 0.03 && !(was != null && (was - d.tempo) * (t - d.tempo) < 0)) { if (performance.now() - (this.pickMsg || 0) > 4000 && performance.now() - this.midi.asked > 600) { this.pickMsg = performance.now(); this.toast(`Move deck ${d.id + 1}\u2019s tempo slider ${t < d.tempo ? 'toward +' : 'toward \u2212'} until it catches`); } return; } } d.pick = false; d.hw = t; d.setTempo(t); const o = this.eng.decks[1 - d.id]; if (o.synced && !d.synced) { o.follow(d); o.pick = true; } return; }
      case 'play': if (on) { const o = this.eng.decks[1 - d.id]; d.startOff = null; if (!d.playing && d.track && o.playing) { const lag = Math.min(0.2, ctx.outputLatency || 0); if (d.synced) d.startOff = wrap(o.beat() - d.beat() - lag * o.bpm / 60, 16); if (audible(o.snap()) > AUDIBLE) { this.again = { from: o.id, beat: o.beat(), cue: d.position(), ids: [o.track.id, d.track.id] }; this.tape.dropMix(); this.tape.startMix(); } if (lag > 0.004) d.seek(d.position() + lag * d.rate); } d.play(); if (d.playing && d.synced && o.playing) d.sync(o, this.guide && d.startOff != null && Math.abs(d.startOff) <= this.guide.reach ? d.startOff : null); if (!d.playing && !this.judge.mix) this.tape.dropMix(); this.emit({ type: d.playing ? 'play' : 'stop', deck: d.id }); } return;
      case 'cue': return on ? d.cueDown() : d.cueUp();
      case 'sync': if (on) { if ((this.les.def && this.les.def.noSync && !this.les.complete) || (this.lv && this.lv.L.sync === false)) return this.toast('Sync is off here. Use your hands.'); d.sync(this.eng.decks[1 - d.id]); d.pick = true; this.paintDeck(d); } return;
      case 'pfl': if (on) d.setPfl(!d.pfl); return;
      case 'load': if (on) { const it = this.view()[this.sel]; if (it) this.load(d.id, it); } return;
      case 'touch': return d.touch(on);
      case 'turn': return d.turn(v);
      case 'bend': return d.nudge(v * 0.12);
      case 'echo': if (on) d.echoOut(); return;
      case 'range': if (on) { const b = d.rate; d.range = d.range < 0.1 ? 0.16 : 0.08; d.setTempo((b - 1) / d.range); d.pick = true; this.paintDeck(d); } return;
      case 'pad5': if (on) d.setLoop(4); return; case 'pad6': if (on) d.setLoop(8); return; case 'pad7': if (on) d.jump(-16); return; case 'pad8': if (on) d.echoOut(); return; case 'fwd': if (on) d.jump(16); return;
      default: if (c.startsWith('pad') && on) d.hotcue(+c[3] - 1);
    }
  },

  // ---- frame loop
  frame(now) {
    requestAnimationFrame(t => this.frame(t)); const real = (now - (this.last || now)) / 1000, dt = Math.min(1, real); this.last = now; this.tick++;
    // Scoring runs on real time however slowly the room draws. If it draws slowly, use fewer pixels.
    if (real < 1) this.pace = lerp(this.pace || 0.016, real, 0.04); // The room gives up sharpness before the page gives up smoothness. Full-screen views are judged apart from play.
    const view = this.mode === 'home' || document.body.classList.contains('done') ? 'full' : 'play', Q = (this.q ??= { full: 1, play: 1 }); if (view !== this.qView) { this.qView = view; this.pace = 0.016; this.paceN = 0; } this.paceN++; if (this.paceN > 60 && this.pace > 0.0235 && Q[view] > 0.3) { Q[view] *= 0.8; this.paceN = 0; this.pace = 0.016; } this.club.quality = Q[view];
    this.paintMap(); if (this.mode === 'home') { this.club.frame(dt, { beat: now / 1000 * 2, hype: 0.72, energy: 0.7 + 0.2 * Math.sin(now / 4000), mix: 0.5 + 0.5 * Math.sin(now / 5200), playing: true }); return; }
    const E = this.eng, S = (this.snap = E.decks.map(d => d.snap())), vis = E.ctx.currentTime - Math.min(0.2, E.ctx.outputLatency || 0);
    for (const e of this.judge.tick(dt, S)) this.onJudge(e); this.guideTick(dt); this.levelTick();
    const au = S.map(audible), lead = au[1] > au[0] ? 1 : 0, L = S[lead], heard = au[lead] > AUDIBLE, track = heard ? E.decks[lead].track : null;
    for (const e of this.crowd.tick(dt, { track, energyNow: L.energyNow, silent: this.judge.solo >= 0 && !heard, live: this.judge.live, mixing: !!this.judge.mix })) this.onCrowd(e);
    if (this.les.steps && !this.les.busy && !this.les.complete) { const s = this.les.steps[this.les.n], r = s && s.done(this, dt); if (r === true) this.nextStep(); else if (s) this.les.p = +r || 0; }
    const sum = au[0] + au[1], mix = sum > 0.02 ? au[1] / sum : lead; this.club.frame(dt, { beat: heard ? E.decks[lead].beat(vis) : now / 2000, hype: this.crowd.hype / 100, energy: heard ? clamp(L.energyNow * Math.max(0.35, Math.min(1, L.low))) : 0, mix, playing: heard });
    const lane = $('#lane'), G = this.guide; if (lane.hidden === !!G) lane.hidden = !G; if (G) drawLane(lane, G, this.gf, E.decks[this.gf].bpm || 120, E.ctx.currentTime - vis, this.pops, now); drawWaves($('#wave'), E.decks, S, vis, this.blind); for (const d of E.decks) { drawJog(this.jogs[d.id], d, vis); if ((this.tick + d.id * 2) % 4 === 0) drawOverview(this.overs[d.id], d); }
    this.paint(S, track); if (this.tick % 3 === 0) for (const s of this.syncs) s();
    if (this.murmur) this.murmur.g.gain.setTargetAtTime((0.05 + 0.12 * (1 - this.crowd.hype / 100)) * this.roomGain(), E.ctx.currentTime, 0.5); else if (this.noise) this.murmur = E.sfx(this.noise.murmur, 0.08, true);
  },
  roomGain() { return [0.14, 0.4, 0.55, 0.65, 0.8, 1, 1, 1.15][this.club.ri ?? 5]; },

  // ---- the guide on screen
  guideState() {
    const G = this.guide, D2 = this.eng.decks, S = this.snap; if (G.phase === 'prep' || G.phase === 'count') { const a = S.map(audible); if (Math.max(...a) > AUDIBLE) this.gf = a[1] > a[0] ? 1 : 0; else if (D2[0].playing !== D2[1].playing) this.gf = D2[0].playing ? 0 : 1; else if (!D2[0].playing) this.gf = this.judge.solo > 0 ? 1 : 0; }
    const f = this.gf, x = (this.eng.x + 1) / 2, one = d => ({ loaded: !!d.track && !d.loading && (d.playing || !this.crowd.played.includes(d.track.id)), playing: d.playing, play: d.playing, touching: d.touching, beat: d.beat(), bpm: d.bpm || 120, vol: d.k.vol, low: d.k.low, filter: d.k.filter, echo: d.echo, loop: d.loop ? 1 : 0, startOff: d.startOff }), A = one(D2[f]), B = one(D2[1 - f]), b = D2[1 - f];
    if (b.track && D2[f].track) { const r = tempoRatio(D2[f].bpm, b.grid.bpm); B.tempoWant = clamp((1 - (D2[f].bpm * r / b.grid.bpm - 1) / b.range) / 2); } return { A, B, x: f ? 1 - x : x, ms: this.judge.live ? this.judge.live.ms : null, lag: Math.min(0.2, this.eng.ctx.outputLatency || 0) * A.bpm / 60 };
  },
  guideTick(dt) {
    const G = this.guide; if (!G || !this.eng.decks || (this.lv && (this.lv.busy || this.lv.over))) return; for (const e of G.tick(dt, this.guideState())) {
      if (e.type === 'move') { this.pops = this.pops.slice(-5); this.pops.push({ row: e.move.who === 'A' ? this.gf : 1 - this.gf, text: e.text, verdict: e.verdict, at: performance.now() }); } else if (e.type === 'offbeat') this.call('Not the 1', `That was beat ${e.beat} of 32. ${e.misses > 1 && Math.abs(e.off) < 4 ? (e.off > 0 ? 'Late again. Press as you hear the 1, not after it.' : 'Early again. Wait for the count to say 1.') : 'Press cue, then catch the next one.'}`, true);
    }
    this.settle(false); if (G.phase === 'done' && !this.judge.mix && !this.settling) { this.idle = (this.idle || 0) + dt; if (this.idle > 2.5) { this.idle = 0; G.reset(); } } else this.idle = 0;
    this.paintGhosts(G.help === 'full' || G.phase === 'prep' ? G.targets() : []);
  },
  // The judge often calls a blend finished a moment before the last hand move.
  settle(now) { const p = this.settling, G = this.guide; if (!p || !G) return; if (now || G.phase === 'done' || performance.now() > p.t) { this.settling = null; G.finish(); if (G.accuracy != null) { p.r.moves = G.accuracy; p.r.hands = G.moves.map(m => ({ label: m.label, verdict: m.verdict })); const el = $('#report .hands'); if (el && this.report === p.r) el.innerHTML = this.handsLine(p.r); } G.reset(); if (this.lv && this.finale) { this.guide = null; this.paintGhosts([]); } } },
  handsLine: r => (r.moves == null ? '' : `<b>${r.moves}% of your moves on time.</b> ${r.hands.map(h => `<span style="color:${VCOL[h.verdict]}">${esc(h.label)}</span>`).join(', ')}.`),
  paintGhosts(T) {
    const on = new Set(), D2 = i => this.roots[i], f = this.gf; for (const t of T) {
      const d = t.who === 'A' ? f : 1 - f, c = t.c; if (c === 'jog' || c === 'load') continue; if (['play', 'cue', 'sync', 'echo', 'loop', 'pad1'].includes(c)) { const b = c === 'loop' ? D2(d).l8 : c === 'pad1' ? D2(d).hot[0] : D2(d)[c]; on.add(b); b.classList.toggle('now', !!t.now); b.classList.toggle('soon', !t.now); continue; }
      const el = this.ctl[c === 'x' ? 'x.fader' : d + '.' + c]; if (!el || t.v == null) continue; on.add(el); el.classList.add('g'); const v = c === 'x' ? (f ? 1 - t.v : t.v) : t.v; if (el.classList.contains('k')) el.style.setProperty('--g', v); else place($('.gh', el), v, c !== 'x');
    }
    for (const e of this.ghosted || []) if (!on.has(e)) e.classList.remove('g', 'now', 'soon'); this.ghosted = on;
  },
  say(t) { t = t.replace(/\{A\}/g, deckName(this.gf)).replace(/\{B\}/g, deckName(1 - this.gf)); return t[0] ? t[0].toUpperCase() + t.slice(1) : ''; },

  // The card on the left: goals, progress and what to play next.
  renderCard() {
    if (this.les.def || this.mode === 'home') return; const el = $('#lesson'), v = this.lv, C = this.crowd, set = v ? v.L.type === 'set' : true, D2 = this.eng.decks; if (v && v.over) return; const done = v ? v.run.mixes.length : C.mixes.length, lead = D2 && this.lead(), nx = lead && D2[1 - lead.id];
    const need = !!lead && !!lead.track && lead.playing && set && !this.judge.mix && !nx.playing && !nx.loading && !(v && (v.queue.length || done >= v.L.mixes || v.busy)) && (!nx.track || C.played.includes(nx.track.id)), sug = need ? this.suggest(3) : [], ask = v && Array.isArray(v.L.want) ? v.L.want[Math.min(done, v.L.want.length - 1)] : null, G = this.guide, free = !v;
    const sig = [v && v.i, done, sug.map(s => s.t.id).join(), G && G.tech, free && !!G, v && v.busy, ask].join('|'); if (sig === this.card) return; this.card = sig; if (free && !G && !sug.length) { el.hidden = true; return; } el.hidden = false;
    el.innerHTML = `<h2>${v ? `Level ${v.i + 1}. ${esc(v.L.name)}` : G ? esc(G.def.name) : 'Next song'}</h2>${v && set ? `<div class="pips">${Array.from({ length: v.L.mixes }, (_, k) => `<i class="${k < done ? 'd' : k === done ? 'c' : ''}"></i>`).join('')}</div>` : ''}${v ? (v.busy ? '<p class="say">Setting up the decks\u2026</p>' : done ? '' : `<p class="say">${esc(v.L.brief)}</p>`) : G ? `<p class="say">${esc(G.def.line)}</p>` : ''}
      ${v ? `<ul class="goals" style="margin:6px 0 12px">${v.L.goals.map((g, k) => `<li>${star(false)}${esc(g.text)}</li>`).join('')}</ul>` : ''}${ask != null && set ? `<p style="margin-bottom:8px">${v.L.ask ? 'They want ' : 'This moment wants '}energy ${Math.round(ask * 10)} of 10.</p>` : ''}
      ${sug.length ? `<p style="color:var(--dim)">Fits next, for ${deckName(nx.id)}:</p><div class="sug">${sug.map(o => `<button data-sug="${esc(o.t.id)}"><b>${esc(o.t.title)}</b><span>${o.t.bpm.toFixed(0)}</span><small>${o.f ? o.f.k.label : 'Key unknown'}, energy ${Math.round(o.t.energy * 10)}, ${esc(o.t.artist)}</small></button>`).join('')}</div>` : ''}
      ${free && G ? `<div class="tech">${Object.entries(TECHS).map(([k, t]) => `<button data-tech="${k}" class="${k === G.tech ? 'on' : ''}">${esc(t.name.replace('Long melodic blend', 'Long blend').replace(' on the drop', ''))}</button>`).join('')}</div>` : ''}${v ? `<div class="btns" style="margin-top:10px"><button data-level="${v.i}">Start over</button><button id="leave">Leave</button></div>` : ''}`;
  },

  paint(S, track) {
    const E = this.eng, C = this.crowd, txt = (el, t) => { if (el._t !== t) { el._t = t; el.textContent = t; } };
    if (this.tick % 4 === 0) {
      for (const d of E.decks) { const r = this.roots[d.id]; txt(r.bpm, d.track ? d.bpm.toFixed(1) : '\u2013'); txt(r.lf, d.track ? fmtTime((d.duration - d.position()) / d.rate) : '0:00'); r.play.classList.toggle('on', d.playing); txt(r.play, d.playing ? 'Pause' : 'Play'); r.cue.classList.toggle('on', !!d.track && !d.playing); r.sync.classList.toggle('on', d.synced); r.echo.classList.toggle('on', d.echo); r.l4.classList.toggle('on', !!d.loop && d.loop.beats === 4); r.l8.classList.toggle('on', !!d.loop && d.loop.beats === 8); r.hot.forEach((b, i) => b.classList.toggle('set', d.hot[i] != null && !!d.track)); r.pfl.classList.toggle('on', d.pfl);
        r.vu.style.height = clamp(d.level() * 0.95) * 100 + '%'; const m = this.midi; m.setLight(d.id + '.play', d.playing); m.setLight(d.id + '.cue', !!d.track && !d.playing); m.setLight(d.id + '.sync', d.synced); m.setLight(d.id + '.pfl', d.pfl); }
      txt($('#score'), Math.round(C.score).toLocaleString('en')); txt($('#combo'), C.combo > 1 ? `${C.combo} clean in a row` : ''); $('#hypebar i').style.width = C.hype + '%'; txt($('#mood'), C.hype > 80 ? 'going off' : C.hype > 60 ? 'into it' : C.hype > 38 ? 'nodding' : C.hype > 18 ? 'drifting' : 'leaving');
      txt($('#clock'), this.mode === 'level' ? (track ? `Energy ${Math.round(track.energy * 10)} of 10` : '') : this.mode === 'night' ? `${arcName(C.progress())}, ${fmtTime(C.length - C.t)} left. They want energy ${Math.round(C.wants() * 10)}.` : track ? `Energy ${Math.round(track.energy * 10)} of 10` : '');
      const lv = this.judge.live, nd = $('#needle'); if (lv && !this.blind) { const ms = Math.round(lv.ms); nd.style.visibility = 'visible'; nd.firstElementChild.style.left = 50 + clamp(-lv.ms / 60, -1, 1) * 49 + '%'; nd.classList.toggle('lock', Math.abs(ms) < 16); const off = Math.abs(lv.phrase); txt($('#syncl'), Math.abs(ms) < 16 ? 'Beats locked' : `Deck 2 ${Math.abs(ms)} ms ${ms > 0 ? 'late' : 'early'}`); txt($('#syncr'), off === 0 ? 'Phrases aligned' : off % 4 ? `The 1s are ${off} beat${off > 1 ? 's' : ''} apart` : `Phrases ${off / 4} bar${off > 4 ? 's' : ''} apart`); } else { nd.style.visibility = 'hidden'; txt($('#syncl'), ''); txt($('#syncr'), ''); }
    }
    if (this.tick % 10 === 0) { const les = this.les.steps && !this.les.complete && !this.les.busy, s = les && this.les.steps[this.les.n]; if (s) { const h = $('#lesson .hint'), b = $('#lesson .bar i'); if (h) txt(h, s.hint ? s.hint(this) : ''); if (b) b.style.width = clamp(this.les.p || 0) * 100 + '%'; } this.renderCard(); }
    if (this.tick % 5 === 0) { const c = $('#coach'), G = this.guide, les = !!this.les.def, L = this.finale && !G ? { now: 'That is the set. Let them dance.', next: '' } : G && !les ? (G.phase === 'done' && this.judge.mix ? { now: 'Take {A}\u2019s fader all the way down to finish', next: '' } : G.line()) : null, warn = L && G && G.phase === 'run' && this.judge.mix && this.judge.live && Math.abs(this.judge.live.ms) > 30 && !this.blind ? coachLine(this) : null; c.classList.toggle('g', !!L); if (L && L.now) { const h = esc(warn || this.say(L.now)) + (L.next && !warn ? `<small>${esc(this.say(L.next))}</small>` : ''); c.hidden = false; if (c._h !== h) { c._h = h; c._t = null; c.innerHTML = h; } } else if (les || (L && !L.now) || store.get('coach', true) === false) c.hidden = true; else { c.hidden = false; c._h = null; txt(c, coachLine(this)); } txt($('#count'), L && L.big ? String(L.big) : '');
      if (track && !this.ledHold) this.club.say(track.title.toUpperCase()); }
  },

  // ---- events
  onJudge(e) {
    if (e.type === 'bail') { this.tape.dropMix(); if (this.guide && this.guide.phase === 'run') this.guide.reset(); if (e.beats > 3) this.call('Backed out', 'Same track still playing. No score.'); return; } if (e.type === 'air') { if (e.seconds > 0.8) this.call('Dead air', `${e.seconds.toFixed(1)} s of silence`, true); return; } if (e.type !== 'mix') return;
    const r = e.result, it = id => this.lib.items.find(t => t.id === id), from = it(r.fromId), to = it(r.toId); if (!to) return; const { pick, pts } = this.crowd.mix(r, from, to, this.blind ? 1.25 : 1); r.pick = pick; r.pts = pts; r.ears = this.blind; r.tech = techOf(r); this.report = r; if (this.guide && this.guide.phase !== 'prep') this.settling = { r, t: performance.now() + 2600 }; if (this.mode === 'free') r.again = this.again; this.keepTake(r); if (this.lv && this.lv.L.type !== 'lesson') this.onLevelMix(r);
    const H = store.get('history', []); H.push({ t: Date.now(), s: r.score, k: r.kind, p: r.parts, a: r.from, b: r.to, y: r.sync ? 1 : 0, e: r.ears ? 1 : 0 }); store.set('history', H.slice(-300));
    this.call(r.grade, `${r.kind} scored ${r.score}. ${{ S: 'Flawless.', A: 'Smooth.', B: 'Good.', C: 'They noticed.', D: 'Rough.', F: 'Train wreck.' }[r.grade]}`, r.score < 58); this.led({ S: 'HANDS UP', A: 'HANDS UP', B: 'NICE', C: 'STEADY', D: 'HOLD ON', F: 'HOLD ON' }[r.grade]);
    if (r.score >= 84) { this.cheer('big', 0.75); } else if (r.score >= 72) this.cheer('cheer', 0.6); else if (r.score < 50) this.cheer('boo', 0.5); if (r.score >= 92) this.club.confetti(); if (r.score >= 80) this.club.fire(); this.renderReport(r); this.emit(e);
    this.eng.decks[r.fromDeck].synced = false;
  },
  onLevelMix(r) {
    const v = this.lv, L = v.L; if (v.over || v.run.mixes.length >= (L.mixes || 1)) return; const n = v.run.mixes.push(r), left = (L.mixes || 1) - n; if (Array.isArray(L.want) && left > 0) { const was = L.want[n - 1], w = L.want[n]; this.crowd.want = w; if (L.ask) this.nextT = setTimeout(() => this.lv === v && this.call(w < was ? 'They want to breathe' : 'They want it harder', `Find something around energy ${Math.round(w * 10)}`), 3600); }
    if (left <= 0) { this.finale = true; this.endT = setTimeout(() => this.lv === v && this.endLevel(), 5200); return; }
    if (v.queue.length) { const it = this.lib.items.find(t => t.id === v.queue.shift()); setTimeout(() => { if (this.lv === v && it) { const d = this.eng.decks[r.fromDeck]; if (d.playing) d.play(false); this.load(r.fromDeck, it).then(ok => { if (!ok && this.lv === v) { v.queue = []; this.card = ''; } }); } }, 2900); }
  },
  // Keep the recording of the last transition, with a few seconds after it.
  keepTake(r) { const m = this.tape.mix; if (!m) return; setTimeout(async () => { if (this.tape.mix !== m) return; const b = await this.tape.endMix(); if (b) { r.take = this.take = b; if (this.report === r && $('#report').classList.contains('on')) { const x = $('#report [data-listen]'); if (x) x.hidden = false; } const y = $('#result [data-listen]'); if (y) y.hidden = false; } }, 2500); },
  async listen(btn) { const b = (this.report && $('#report').classList.contains('on') && this.report.take) || this.take; if (!b) return; if (this.tape.src) { this.tape.hush(); $$('[data-listen]').forEach(x => (x.textContent = 'Listen back')); return; } btn.textContent = 'Stop'; clearTimeout(this.repT); try { await this.tape.play(b, () => (btn.textContent = 'Listen back')); } catch { btn.textContent = 'Listen back'; this.toast('That recording could not be played.'); } },
  // Rewind to just before the last blend and hand the decks back.
  async tryAgain() {
    const g = this.report && this.report.again; if (!g) return; const D2 = this.eng.decks, A = D2[g.from], B = D2[1 - g.from], it = id => this.lib.items.find(t => t.id === id); $('#report').classList.remove('on'); this.tape.hush(); this.judge.reset(); this.settling = null; B.play(false); if (!A.track || A.track.id !== g.ids[0]) await this.load(A.id, it(g.ids[0]), true); if (!B.track || B.track.id !== g.ids[1]) await this.load(B.id, it(g.ids[1]), true);
    A.clearEcho(); A.loop = null; A.post({ t: 'loop' }); this.eng.setX(this.guide && this.guide.tech === 'cut' ? (g.from ? 1 : -1) : 0); for (const [k, a, b] of [['vol', 1, 0], ['low', 0.5, 0], ['filter', 0.5, 0.5]]) { A.setKnob(k, a); B.setKnob(k, b); } this.midi.resync(); B.cue = g.cue; B.seek(g.cue); A.seek(A.grid.timeOf(Math.round(g.beat) - 32)); if (!A.playing) A.play(true); this.crowd.played = this.crowd.played.filter(id => id !== g.ids[0]); if (this.guide) this.guide.reset(); this.call('Take two', 'Same blend, one phrase earlier.');
  },
  onCrowd(e) { if (e.type === 'drop') { if (this.crowd.hype > 45) this.cheer('cheer', 0.35); } else if (e.type === 'bored') { this.call('They want a new song', 'This track has run long.', true); } else { const C = this.crowd, clean = C.mixes.filter(m => m.score >= 72).length; if (this.mode === 'level') { this.cheer('boo', 0.6); this.endLevel(true); return; } if (e.type === 'cleared') this.cheer('boo', 0.6); else { this.cheer('big', 0.8); this.club.confetti(); } const best = store.get('best', 0); if (C.score > best) store.set('best', Math.round(C.score)); this.night = { cleared: e.type === 'cleared', score: Math.round(C.score), best, mixes: C.mixes.length, clean, combo: C.bestCombo, peak: Math.round(C.peak) }; this.tape.endSet().then(b => { this.setTape = b; const s = $('#p-stats [data-save]'); if (s && b) s.hidden = false; }); this.panel('stats'); } },
  cheer(k, g) { if (this.noise) this.eng.sfx(this.noise[k], g * this.roomGain()); },
  led(t) { this.club.say(t); this.ledHold = true; clearTimeout(this.ledT); this.ledT = setTimeout(() => (this.ledHold = false), 4500); },
  call(a, b = '', bad = false) { const c = $('#call'); c.children[0].textContent = a; c.children[1].textContent = b; c.className = 'on' + (bad ? ' bad' : '') + (a.length > 2 ? ' long' : ''); clearTimeout(this.callT); this.callT = setTimeout(() => (c.className = ''), 2600); },
  toast(t) { const e = $('#toast'); e.textContent = t; e.className = 'on'; clearTimeout(this.toastT); this.toastT = setTimeout(() => (e.className = ''), 3200); },

  // ---- panels
  panel(n) { const el = $('#p-' + n), on = !el.classList.contains('on'); this.closePanels(); if (on) { el.classList.add('on'); { this['render' + { learn: 'Learn', crate: 'Crate', stats: 'Stats', setup: 'Setup' }[n]](); } $$('#top [data-panel]').forEach(b => b.classList.toggle('on', b.dataset.panel === n)); } },
  closePanels() { $$('.panel.on').forEach(p => p.classList.remove('on')); $$('#top [data-panel]').forEach(b => b.classList.remove('on')); $('#gridpop').classList.remove('on'); },
  renderReport(r) {
    const el = $('#report'); el.innerHTML = `<header><b class="grade wide">${r.grade}</b><div><b>${r.kind}, ${r.score} of 100</b><br><span style="color:var(--dim)">${esc(r.from)} into ${esc(r.to)}${r.beats ? `, ${r.beats} beats` : ''}</span></div><button data-close style="margin-left:auto">Close</button></header><p class="tip">${esc(r.tip)}</p><div class="btns" style="margin-bottom:10px"><button data-listen ${r.take ? '' : 'hidden'}>Listen back</button>${r.again && this.mode === 'free' ? '<button data-again2>Try that blend again</button>' : ''}</div><p class="hands" style="margin-bottom:8px">${this.handsLine(r)}</p>${r.trace.length > 3 ? '<canvas></canvas><div class="key"><span>Top: which deck was loud. Pink: bass clash.</span></div><div class="key" style="margin-top:-6px"><span>Line: beat error. Inside the band is locked.</span></div>' : ''}
      ${Object.keys(WEIGHTS).map(k => `<div class="part ${r.parts[k] < 58 ? 'low' : ''}"><span>${PART_NAMES[k]}</span><div class="t"><i style="width:${r.parts[k]}%"></i></div><b>${r.parts[k]}</b><small>${esc(r.notes[k])}</small></div>`).join('')}
      <p style="margin-top:12px">Song choice ${r.pick.score}. ${esc(r.pick.why)}. <b>+${r.pts.toLocaleString('en')} points</b>${r.sync ? ', reduced because sync was on' : ''}${r.ears ? ', boosted for ears only' : ''}.</p>${r.shaky ? '<p style="color:var(--dim);margin-top:8px">One track has an unsure beat grid, so treat the beat and phrase scores as rough.</p>' : ''}`;
    el.classList.add('on'); el.scrollTop = 0; const c = $('canvas', el); if (c) drawTrace(c, r); clearTimeout(this.repT); this.repT = setTimeout(() => el.matches(':hover') || document.body.classList.contains('done') || el.classList.remove('on'), 16000);
  },
  renderLearn() { const done = store.get('done', []); $('#p-learn').innerHTML = `<header><h2>Lessons</h2><button data-close>Close</button></header>${LESSONS.map((l, i) => `<div class="les ${done.includes(l.id) ? 'done' : ''}"><b class="st">${done.includes(l.id) ? '\u2713' : i + 1}</b><div><b>${esc(l.name)}</b><small>${esc(l.goal)}</small></div><button data-les="${i}">${done.includes(l.id) ? 'Again' : 'Start'}</button></div>`).join('')}`; },
  lead() { const S = this.snap, i = audible(S[1]) > audible(S[0]) ? 1 : audible(S[0]) > AUDIBLE ? 0 : this.eng.decks[0].track ? 0 : 1; return this.eng.decks[i]; },
  renderStats() {
    const H = store.get('history', []), n = H.length, avg = k => Math.round(H.slice(-20).reduce((a, m) => a + m.p[k], 0) / Math.max(1, Math.min(20, n))), ks = Object.keys(WEIGHTS), worst = n ? ks.reduce((a, b) => (avg(b) < avg(a) ? b : a)) : null, N = this.night;
    const advice = { beat: 'Do lesson 4 again, then mix with ears only.', phrase: 'Do lesson 2 until you stop looking at the ring.', bass: 'Do lesson 5. Two hands, one move.', key: 'Sort the crate by fit and stay within one key step.', level: 'Watch both channel meters while you blend.' };
    $('#p-stats').innerHTML = `<header><h2>${N ? (N.cleared ? 'The floor emptied' : 'Lights up') : 'Progress'}</h2>${N ? `<button data-save ${this.setTape ? '' : 'hidden'}>Save the set</button><button data-again>Play another night</button>` : ''}<button data-close>Close</button></header>${N ? `<p style="font-size:18px;margin-bottom:20px"><b class="wide" style="font-size:44px">${N.score.toLocaleString('en')}</b> points${N.score > N.best && N.best ? ', a new best' : N.best ? `, best is ${N.best.toLocaleString('en')}` : ''}. ${N.clean} of ${N.mixes} transitions were clean, longest run ${N.combo}, crowd peaked at ${N.peak}.</p>` : ''}
      ${n ? `<div class="cols"><div><h3>${n} transition${n > 1 ? 's' : ''} so far</h3><canvas id="hist" style="width:100%;height:150px;display:block"></canvas><p style="color:var(--dim);font-size:14px">Oldest to newest. The line is 72, a clean mix.</p></div><div><h3>Your last ${Math.min(20, n)}, by skill</h3>${ks.map(k => `<div class="part ${avg(k) < 58 ? 'low' : ''}"><span>${PART_NAMES[k]}</span><div class="t"><i style="width:${avg(k)}%"></i></div><b>${avg(k)}</b></div>`).join('')}<p style="margin-top:14px"><b>Work on ${PART_NAMES[worst].toLowerCase()}.</b> ${advice[worst]}</p></div></div><h3 style="margin:22px 0 4px;font-size:18px">Recent</h3><table><tbody>${H.slice(-12).reverse().map(m => `<tr><td class="n"><b>${gradeOf(m.s)}</b> ${m.s}</td><td>${esc(m.a)} into ${esc(m.b)}<small>${m.k}${m.y ? ', sync' : ''}${m.e ? ', ears only' : ''}</small></td><td class="n"><small>${new Date(m.t).toLocaleDateString()}</small></td></tr>`).join('')}</tbody></table>` : '<p>No transitions yet. Every blend you finish lands here, with your average for each skill and what to practise next.</p>'}`;
    const c = $('#hist'); if (c) { const [g, W, h] = sized(c), L = H.slice(-60), bw = Math.min(26, W / L.length); g.fillStyle = '#ff4d6d'; L.forEach((m, i) => { const y = m.s / 100 * (h - 4); g.fillStyle = m.s >= 72 ? '#f6ece1' : '#9b6a63'; g.fillRect(i * bw + 1, h - y, bw - 2, y); }); g.fillStyle = '#dcf763'; g.fillRect(0, h - 0.72 * (h - 4), W, 1.5); } this.night = null;
  },
};
// Detected keys are a guess, so imported tracks get a menu to correct them.
const keyPicker = t => `<select data-key="${esc(t.id)}" aria-label="Key of ${esc(t.title)}">${[true, false].flatMap(minor => Array.from({ length: 12 }, (_, i) => { const pc = mod((minor ? 9 : 0) + (i - 7) * 7, 12); return `<option value="${pc},${+minor}" ${t.key.pc === pc && t.key.minor === minor ? 'selected' : ''}>${camelotName(pc, minor)} ${keyName(pc, minor)}</option>`; })).join('')}</select>`;
Object.assign(app, Home, Crate);
Library.prototype.reanalyse = async function (item, known, ctx) { const { L, R } = await this.audio(item, ctx), { info } = await this.jobs.run({ cmd: 'analyse', L, R, sr: ctx.sampleRate, known }, [L.buffer, R.buffer]); item.info = info; item.bpm = info.grid.bpm; await this.save(item); return info; };

app.bind = function () {
  this.ctl = Object.fromEntries($$('[data-c]').map(e => [e.dataset.c, e]));
  this.jogs = $$('.jog'); this.overs = $$('.over'); this.roots = $$('.deck').map((r, i) => ({ bpm: $('.bpm', r), lf: $('.lf', r), play: $('.play', r), cue: $('.cue', r), sync: $('.sync', r), echo: $('[data-act="pad8"]', r), l4: $('[data-act="pad5"]', r), l8: $('[data-act="pad6"]', r), hot: $$('.hot', r), pfl: $(`[data-pfl="${i}"]`), vu: $(`.vf[data-d="${i}"] .vu`) }));
  this.syncs = $$('[data-c]').map(el => { const [q, c] = el.dataset.c.split('.'), d = () => this.eng.decks && this.eng.decks[+q]; if (q === 'x') return bindControl(el, { get: () => (this.eng.x + 1) / 2, set: v => this.eng.setX(clamp(v) * 2 - 1), reset: 0.5, vertical: false, name: 'Crossfader' }); if (c === 'tempo') return bindControl(el, { get: () => (d() ? (1 - d().tempo) / 2 : 0.5), set: v => { d().setTempo(1 - 2 * clamp(v)); d().pick = true; }, reset: 0.5, name: `Deck ${+q + 1} tempo` }); return bindControl(el, { get: () => (d() ? d().k[c] : 0.5), set: v => d().setKnob(c, v), reset: c === 'vol' ? 1 : 0.5, name: `Deck ${+q + 1} ${c}` }); });
  $$('.deck').forEach((r, i) => {
    r.addEventListener('pointerdown', e => { const b = e.target.closest('[data-act]'); if (!b) return; e.preventDefault(); if (e.shiftKey && b.classList.contains('hot')) return this.eng.decks[i].hotcue(+b.dataset.act[3] - 1, true); if (b.dataset.act === 'cue') { b.setPointerCapture(e.pointerId); b.onpointerup = b.onpointercancel = () => this.act(i + '.cue', 0, 'button'); } this.act(i + '.' + b.dataset.act, 1, 'button'); });
    r.addEventListener('click', e => { if (e.detail === 0) { const b = e.target.closest('[data-act]'); if (b) { this.act(i + '.' + b.dataset.act, 1, 'button'); if (b.dataset.act === 'cue') this.act(i + '.cue', 0, 'button'); } } const g = e.target.closest('[data-grid]'); if (g) this.gridPop(i, g); });
    const ov = this.overs[i]; ov.onpointerdown = e => { const d = this.eng.decks[i], b = ov.getBoundingClientRect(); if (!d.track) return; if (d.playing && audible(d.snap()) > AUDIBLE) return this.toast('That deck is live'); d.seek((e.clientX - b.left) / b.width * d.duration); };
    const jog = this.jogs[i]; let a0 = null, rim = false; const ang = e => { const b = jog.getBoundingClientRect(); return [Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2), Math.hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2) / b.width * 2]; };
    jog.onpointerdown = e => { jog.setPointerCapture(e.pointerId); const [a, r2] = ang(e); a0 = a; rim = r2 > 0.62; if (!rim) this.act(i + '.touch', 1); }; jog.onpointermove = e => { if (a0 == null) return; const [a] = ang(e), da = wrap(a - a0, TAU); a0 = a; this.act(i + (rim ? '.bend' : '.turn'), da / TAU * 1.8); }; jog.onpointerup = jog.onpointercancel = () => { a0 = null; if (!rim) this.act(i + '.touch', 0); };
    jog.addEventListener('wheel', e => { e.preventDefault(); this.act(i + '.bend', -Math.sign(e.deltaY) * 0.02); }, { passive: false });
  });
  $('#booth').addEventListener('click', e => { const b = e.target.closest('[data-pfl]'); if (b) { this.act(b.dataset.pfl + '.pfl', 1); if (this.eng.mode === 'speakers' && this.eng.decks[+b.dataset.pfl].pfl) this.toast('Choose a headphone output under Controller to hear this'); } });
  const st = $('#stage'); st.addEventListener('pointermove', e => { const b = st.getBoundingClientRect(); this.club.lookT = [clamp((e.clientX - b.left) / b.width * 2 - 1, -1, 1), clamp(1 - (e.clientY - b.top) / b.height * 2, -1, 1) * 0.6]; });
  // Buttons on the home screen, the results, the card and the top bar.
  document.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
    if (d.level != null) return this.start('level', +d.level); if (d.start) return this.start(d.start); if (d.panel) return this.panel(d.panel);
    if (d.pick != null) { this.pick = +d.pick; return this.renderHome(); } if (d.room != null) { const r = +d.room, own = LEVELS.map((l, i) => i).filter(i => LEVELS[i].room === r); this.pick = own.find(i => career.open(i) && !career.stars(i)) ?? own.find(i => career.open(i)) ?? own[0]; return this.renderHome(); }
    if (b.id === 'homeb' || b.id === 'homer' || b.id === 'leave') return this.goHome(b.id === 'homer' ? undefined : this.lv ? this.lv.i : undefined);
    if (b.id === 'ears') { this.ears = !this.ears; store.set('ears', this.ears); this.blind = this.ears || !!(this.lv && this.lv.L.ears); b.classList.toggle('on', this.ears); b.setAttribute('aria-pressed', this.ears); return; }
    if (b.id === 'guideb') { if (this.les.def || this.lv) return this.toast(this.les.def ? 'The lesson is the guide here' : this.guide ? 'The guide is part of this level' : 'This level is played without the guide'); const on = !this.guide; store.set('guide', on); return this.setGuide(on ? store.get('tech', 'swap') : null); }
    if (d.tech) { store.set('tech', d.tech); return this.setGuide(d.tech); } if (d.sug) { const it = this.lib.items.find(i => i.id === d.sug); return this.load(1 - this.lead().id, it); }
    if ('listen' in d) return this.listen(b); if ('again2' in d) return this.tryAgain(); if (d.report != null) { const r = this.lv && this.lv.run.mixes[+d.report]; if (r) { this.report = r; $('#report').style.visibility = 'visible'; this.renderReport(r); $('#report').style.visibility = ''; } return; }
    if ('save' in d && this.setTape) { const a = document.createElement('a'), t = this.setTape.type; a.href = URL.createObjectURL(this.setTape); a.download = `hold-the-floor-set-${new Date().toISOString().slice(0, 10)}.${/mp4/.test(t) ? 'm4a' : /ogg/.test(t) ? 'ogg' : 'webm'}`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return this.toast('Saved to your downloads'); }
  });
  $('#stage').addEventListener('click', e => {
    const t = e.target, L = t.closest('[data-les]'); if (t.closest('[data-close]')) { $('#report').classList.remove('on'); return this.closePanels(); } if (t.closest('[data-again]')) return this.start('night');
    if (L) { const v = L.dataset.les; if (v === 'exit') this.goHome(this.lv ? this.lv.i : undefined); else if (v === 'skip') { if (!this.les.busy) { if (this.lv) this.lv.run.skips++; this.nextStep(); } } else if (v === 'night') this.start('night'); else if (this.lv && this.les.i === +v) this.start('level', this.lv.i); else this.start('lesson', +v); return; }
    const so = t.closest('[data-sort]'); if (so) { this.sort = so.dataset.sort; return this.renderCrate(); } const act = { pickf: () => $('#file').click(), pickxml: () => $('#xml').click(), pickdir: () => this.takeFolder(), pickdir2: () => this.takeFolder(true), rbforget: async () => { await this.lib.forgetRekordbox(); if (store.get('source', 'starter') !== 'starter') store.set('source', 'starter'); this.renderCrate(); } }[(t.closest('button') || {}).id]; if (act) return act();
    const sr = t.closest('[data-src]'); if (sr) { this.src = sr.dataset.src; this.sel = 0; this.rows = 0; this.sort = this.lib.lists.some(l => l.id === this.src) ? 'list' : this.sort === 'list' ? 'fit' : this.sort; this.renderCrate(); return; } const us = t.closest('[data-use]'); if (us) { store.set('source', us.dataset.use); this.renderCrate(); if (this.mode === 'home') this.renderHome(); return this.toast(`Your levels now use ${this.lib.sourceName(us.dataset.use)}`); } if (t.closest('[data-more]')) { this.rows = (this.rows || ROWS) + ROWS * 2; return this.renderCrate(); }
    const ch = t.closest('[data-chime]'); if (ch) { this.eng.ctx.resume(); this.eng.chime(ch.dataset.chime === '1'); if (ch.dataset.chime === '1' && this.eng.mode === 'speakers') this.toast('Choose a headphone option first'); return; } if (t.closest('[data-outs]')) return this.listOutputs();
    const en = t.closest('[data-en]'); if (en) { const it = this.lib.items.find(i => i.id === en.dataset.en), r = en.getBoundingClientRect(); if (e.detail) it.energy = clamp(Math.ceil((e.clientX - r.left) / r.width * 10), 1, 10) / 10; else it.energy = it.energy >= 1 ? 0.1 : +(it.energy + 0.1).toFixed(1); this.lib.save(it); return this.renderCrate(); }
    const row = t.closest('tr[data-i]'); if (row && !t.closest('select')) { const it = this.view()[+row.dataset.i]; this.sel = +row.dataset.i; if (t.closest('[data-to]')) { const to = +t.closest('[data-to]').dataset.to; if (this.mode === 'home') return this.start('free', to ? [null, it.id] : [it.id, null]); this.closePanels(); this.load(to, it); } else if (t.closest('[data-del]')) this.lib.remove(it); else this.renderCrate(); return; }
    const m = t.closest('[data-m]'); if (m) this.midiCmd(m.dataset.m); const ck = t.closest('[data-chk]'); if (ck) this.midi.startLearn(LEARN.findIndex(l => l[0] === ck.dataset.chk), true);
  });
  $('#stage').addEventListener('input', e => { const t = e.target; if (t.id === 'q') { this.query = t.value; this.sel = 0; this.renderCrate(); } else if (t.id === 'vm') { store.set('master', +t.value); this.eng.master.gain.value = +t.value; } else if (t.id === 'vc') { store.set('crowd', +t.value); this.eng.crowdBus.gain.value = +t.value; } });
  $('#stage').addEventListener('change', e => { const t = e.target; if (t.dataset.key) { const it = this.lib.items.find(i => i.id === t.dataset.key), [pc, mn] = t.value.split(',').map(Number); it.key = { pc, minor: !!mn, confidence: 1 }; if (it.info) it.info.key = { pc, minor: !!mn, confidence: 1 }; this.lib.save(it); this.eng.decks.forEach(d => this.paintDeck(d)); this.renderCrate(); } else if (t.id === 'file') { this.addFiles([...t.files]); t.value = ''; } else if (t.id === 'xml') { if (t.files[0]) this.takeXml(t.files[0]); t.value = ''; } else if (t.id === 'folder') { const f = [...t.files]; if (f.length) this.walk(async () => this.lib.openFiles(f)); t.value = ''; } else if (t.id === 'unlock') { store.set('unlock', t.checked); if (this.mode === 'home') this.renderHome(); } else if (t.id === 'out') this.eng.output(t.value === 'default' ? '' : t.value).then(() => this.renderSetup(), () => this.toast('That output could not be opened.')); else if (t.name === 'hp') { if (!this.eng.route(t.value)) this.toast('The sound output has only 2 channels. Set your controller as the computer\u2019s output, then reload.'); store.set('hp', t.value); } else if (t.id === 'coachon') store.set('coach', t.checked); });
  for (const ev of ['dragover', 'dragleave', 'drop']) addEventListener(ev, e => { e.preventDefault(); const z = $('#drop'); if (z) z.classList.toggle('over', ev === 'dragover'); if (ev === 'drop' && e.dataTransfer && e.dataTransfer.files.length) { if (!$('#p-crate').classList.contains('on')) this.panel('crate'); this.addFiles(e.dataTransfer.files); } });
  const step = { q: ['0.play'], w: ['0.cue'], e: ['0.sync'], i: ['1.play'], o: ['1.cue'], p: ['1.sync'], a: ['0.bend', -0.04], s: ['0.bend', 0.04], k: ['1.bend', -0.04], l: ['1.bend', 0.04], 1: ['0.pad1'], 2: ['0.pad2'], 3: ['0.pad3'], 4: ['0.pad4'], 7: ['1.pad1'], 8: ['1.pad2'], 9: ['1.pad3'], 0: ['1.pad4'], x: ['0.pad8'], n: ['1.pad8'], v: ['0.pad6'], b: ['1.pad6'] };
  addEventListener('keydown', e => {
    if (!this.started || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'range' && e.target.type !== 'radio' && e.target.type !== 'checkbox') return; const k = e.key.toLowerCase(), D2 = this.eng.decks;
    if (k === 'escape') { this.closePanels(); $('#report').classList.remove('on'); return; } if (k === 'c') return this.panel('crate'); if (this.mode === 'home') return; if (k === 'arrowleft' || k === 'arrowright') { e.preventDefault(); return this.eng.setX(this.eng.x + (k === 'arrowleft' ? -0.06 : 0.06)); }
    const v = { r: [0, 1], f: [0, -1], y: [1, 1], h: [1, -1] }[k]; if (v) return D2[v[0]].setKnob('vol', D2[v[0]].k.vol + v[1] * 0.05); if ((k === 'z' || k === 'm') && !e.repeat) { const d = D2[k === 'z' ? 0 : 1]; return d.setKnob('low', d.k.low < 0.25 ? 0.5 : 0); }
    const s = step[k]; if (!s || (e.repeat && s[1] == null)) return; this.act(s[0], s[1] ?? 1, 'button');
  });
  addEventListener('keyup', e => { const k = e.key.toLowerCase(); if (this.started && (k === 'w' || k === 'o')) this.act(k === 'w' ? '0.cue' : '1.cue', 0, 'button'); });
  $('#gridpop').addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (!b) return; if (b.dataset.g === 'x') return $('#gridpop').classList.remove('on'); this.fixGrid(this.eng.decks[this.gridDeck], b.dataset.g); });
  addEventListener('click', e => { if (!e.target.closest('#gridpop,[data-grid]')) $('#gridpop').classList.remove('on'); });
};
app.midiCmd = async function (c) {
  const m = this.midi; if (c === 'connect') { this.midiErr = ''; try { await m.connect(); if (!m.device) this.midiErr = 'Permission is fine, but no MIDI device is visible. Check the USB cable and that no other DJ app is open.'; } catch (e) { this.midiErr = !m.supported ? 'This browser has no MIDI support. Use Chrome or Edge on a computer.' : 'The page was not allowed to use MIDI. If this is the online preview, download the file and open it in Chrome instead. Otherwise allow MIDI from the icon beside the address bar.'; } this.renderSetup(); }
  else if (c === 'learn') m.startLearn(0); else if (c === 'skip') m.next(); else if (c === 'stop') m.finishLearn(); else if (c === 'flip') { m.flip = !m.flip; store.set('flipTempo', m.flip); this.renderSetup(); } else if (c === 'forget') m.forget();
};
app.learnNames = () => LEARN.map(l => l[0]);
app.gridPop = function (i, btn) { this.gridDeck = i; const p = $('#gridpop'), r = btn.getBoundingClientRect(), b = $('#app').getBoundingClientRect(); p.innerHTML = `<p>The beat grid is what grades you. If the lime lines miss the kicks in the waveform, fix it here.</p><div class="btns"><button data-g="early">5 ms earlier</button><button data-g="late">5 ms later</button><button data-g="one">This is the 1</button><button data-g="tap">Tap the beat</button><button data-g="half">Half tempo</button><button data-g="double">Double tempo</button><button data-g="x">Done</button></div>`; p.classList.add('on'); p.style.left = clamp(r.left - b.left - 120, 8, Math.max(8, b.width - 328)) + 'px'; p.style.top = Math.max(8, r.top - b.top - p.offsetHeight - 8) + 'px'; };
app.boot();
