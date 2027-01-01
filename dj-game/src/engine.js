// Two decks, a mixer and the output routing, on the Web Audio API.
const eqGain = v => (v <= 0.5 ? -44 * Math.pow(1 - v * 2, 1.6) : (v - 0.5) * 12);  // knob 0-1 to dB, 0.5 is flat
const db2 = d => Math.pow(10, d / 20);
const SILENT = { id: 0, playing: false, beat: 0, bpm: 120, rate: 1, gain: 0, low: 1, mid: 1, high: 1, lowNow: 0, energyNow: 0, key: null, shift: 0, title: '', gridConf: 1 };

class Deck {
  constructor(eng, id) {
    this.eng = eng; this.id = id; this.track = null; this.grid = null; this.info = null; this.playing = false; this.tempo = 0; this.range = 0.08; this.rep = { pos: 0, rate: 0, frame: 0 };
    this.cue = 0; this.padMode = 'hot'; this.slip = null; this.inAt = null; this.hot = [null, null, null, null]; this.loop = null; this.synced = false; this.echo = false; this.touching = false; this.previewing = false; this.seq = 1;
    this.k = { trim: 0.5, high: 0.5, mid: 0.5, low: 0.5, filter: 0.5, vol: 0 }; this.pfl = false;
    const c = eng.ctx, G = v => { const g = c.createGain(); g.gain.value = v; return g; }, B = (type, f, q) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
    this.trimN = G(1); this.lowN = B('lowshelf', 230, 1); this.midN = B('peaking', 900, 0.55); this.highN = B('highshelf', 3200, 1); this.lp = B('lowpass', 20000, 0.8); this.hp = B('highpass', 10, 0.8);
    this.dry = G(1); this.vol = G(0); this.gate = G(1); this.xf = G(1); this.meter = c.createAnalyser(); this.meter.fftSize = 1024; this.cueSend = G(0);
    this.send = G(0); this.delay = c.createDelay(2); this.fb = G(0.58); this.ehp = B('highpass', 280, 0.5); this.wet = G(0.8);
    [this.trimN, this.lowN, this.midN, this.highN, this.lp, this.hp, this.dry, this.vol, this.gate, this.xf, eng.mix].reduce((a, b) => (a.connect(b), b));
    this.fx = { echo: G(0), reverb: G(0), flanger: G(0) }; for (const k in this.fx) { this.xf.connect(this.fx[k]); this.fx[k].connect(eng.fx.in[k]); } this.cfx = G(0); this.xf.connect(this.cfx); this.cfx.connect(eng.fx.in.echo);
    this.hp.connect(this.meter); this.hp.connect(this.cueSend); this.cueSend.connect(eng.cueBus);
    this.vol.connect(this.send); this.send.connect(this.delay); this.delay.connect(this.ehp); this.ehp.connect(this.fb); this.fb.connect(this.delay); this.ehp.connect(this.wet); this.wet.connect(eng.mix);
    this.buf = new Float32Array(1024);
  }
  attach(node, post) { node.connect(this.trimN); this.post = post; }
  // Reports sent before our latest jump are stale; `seq` filters them out.
  report(r) { if (r.seq !== this.seq) return; this.rep = r; if (this.playing && !r.playing && r.pos >= (this.len || 1) - 1) { this.playing = false; this.eng.onchange(this.id); } }
  load(track, L, R, info) {
    this.track = track; this.info = info; this.grid = new Grid(info.grid); this.len = L.length; this.sr = this.eng.ctx.sampleRate; this.playing = false; this.loop = null; this.synced = false; this.ease = false; this.byHand = false; this.echo = false; this.previewing = false; this.ended = false; this.slip = null; this.inAt = null; this.lastLoop = null;
    this.cue = Math.max(0, this.grid.timeOf(0)); this.hot = info.cues.map(c => c.sec); while (this.hot.length < 8) this.hot.push(null); this.names = info.cues.map((c, i) => c.name || ['Start', 'Drop', 'Break', 'Out'][i]); this.startOff = null; this.dropBeat = info.drop ?? (info.cues[1] ? info.cues[1].beat : null); this.setTempo(this.tempo); this.setKnob('trim', this.k.trim); this.clearEcho();
    this.post({ t: 'load', L, R, pos: this.cue * this.sr, seq: ++this.seq }, [L.buffer, R.buffer]); this.rep = { pos: this.cue * this.sr, rate: 0, frame: 0, playing: false };
  }
  get duration() { return this.info ? this.info.duration : 0; }
  // Seconds into the track at audio time t (default: now).
  // During a roll, a brake or a reverse the song runs on silently underneath, and this is where it would be.
  position(t = this.eng.ctx.currentTime) { if (!this.track) return 0; if (this.slip) return clamp(this.slip.p + (t - this.slip.t) * this.rate, 0, this.duration); const r = this.rep, p = r.frame ? r.pos + (t * this.sr - r.frame) * r.rate : r.pos; return clamp(p / this.sr, 0, this.duration); }
  beat(t) { return this.grid ? this.grid.beatAt(this.position(t)) : 0; }
  get rate() { return 1 + this.tempo * this.range; }
  get bpm() { return this.grid ? this.grid.bpmAt(this.position()) * this.rate : 0; }
  play(on = !this.playing) { if (!this.track) return; if (this.slip) this.slipOff(); if (on && this.position() >= this.duration - 0.05) this.seek(this.cue); this.playing = on; this.previewing = false; if (on && this.echo) this.clearEcho(); this.post({ t: 'play', on }); this.eng.onchange(this.id); }
  // While playing, the jump carries the moment it was meant for, so both songs stay on the beat however long the message takes.
  seek(sec, onTime = this.playing) { if (!this.track) return; sec = clamp(sec, 0, this.duration); this.post({ t: 'seek', pos: sec * this.sr, seq: ++this.seq, at: onTime ? this.eng.ctx.currentTime * this.sr : null }); this.rep = { pos: sec * this.sr, frame: this.eng.ctx.currentTime * this.sr, rate: this.playing || this.previewing ? this.rate : 0, playing: this.playing }; }
  cueDown() {
    if (!this.track) return;
    if (this.playing) { this.playing = false; this.post({ t: 'play', on: false }); this.seek(this.cue); }
    else if (Math.abs(this.position() - this.cue) < 0.012) { this.previewing = true; this.post({ t: 'play', on: true }); }
    else { let p = this.position(); const g = this.grid.timeOf(Math.round(this.grid.beatAt(p))); if (Math.abs(g - p) < 0.07) p = Math.max(0, g); this.cue = p; this.seek(p); }
    this.eng.onchange(this.id);
  }
  cueUp() { if (this.previewing) { this.previewing = false; if (!this.playing) { this.post({ t: 'play', on: false }); this.seek(this.cue); } this.eng.onchange(this.id); } }
  setTempo(v) { this.tempo = clamp(v, -1, 1); if (this.post) this.post({ t: 'tempo', v: this.rate }); }
  nudge(sec) { if (this.playing || this.previewing) this.post({ t: 'nudge', d: sec }); else this.seek(this.position() + sec * 4); }
  touch(on) { if (!this.track || this.touching === on) return; this.touching = on; this.post({ t: 'touch', on }); }
  turn(sec) { if (this.touching) this.post({ t: 'turn', d: sec }); else this.nudge(sec * 0.12); }
  hotcue(i, clear) { if (!this.track) return; if (clear) this.hot[i] = null; else if (this.hot[i] == null) { const p = this.position(); this.hot[i] = Math.max(0, this.grid.timeOf(Math.round(this.grid.beatAt(p)))); } else this.seek(this.hot[i], false); this.eng.onchange(this.id); }
  setLoop(beats) {
    if (!this.track) return; if (this.slip) this.slipOff(); this.inAt = null; if (this.loop && this.loop.beats === beats) { this.lastLoop = this.loop; this.loop = null; this.post({ t: 'loop' }); }
    else { const u = Math.min(1, beats), b = Math.floor(this.beat() / u + 0.1) * u, a = this.grid.timeOf(b), e = this.grid.timeOf(b + beats); this.loop = { beats, a, e }; this.post({ t: 'loop', a: a * this.sr, b: e * this.sr }); }
    this.eng.onchange(this.id);
  }
  putLoop(b, beats) { const a = this.grid.timeOf(b), e = this.grid.timeOf(b + beats); this.loop = { beats, a, e }; this.post({ t: 'loop', a: a * this.sr, b: e * this.sr }); this.eng.onchange(this.id); }
  // The loop buttons: mark a start, close it, leave it and come back, make it shorter or longer.
  loopIn() { if (!this.track) return; if (this.loop) return this.setLoop(this.loop.beats); this.inAt = Math.round(this.beat()); if (!this.playing) this.seek(this.grid.timeOf(this.inAt)); }
  loopOut() { if (!this.track || this.inAt == null) return; const b = this.inAt, n = Math.round(this.beat()) - b; this.inAt = null; if (n >= 1) this.putLoop(b, n); }
  reloop() { if (!this.track) return; if (this.loop) return this.setLoop(this.loop.beats); const l = this.lastLoop; if (!l) return; const b = Math.round(this.grid.beatAt(l.a) * 8) / 8; this.putLoop(b, l.beats); this.seek(this.grid.timeOf(b + mod(this.beat() - b, l.beats))); }
  scaleLoop(x) { const l = this.loop, n = l && l.beats * x; if (l && n >= 0.125 && n <= 64) this.putLoop(Math.round(this.grid.beatAt(l.a) * 8) / 8, n); }
  // The next or previous marked place, keeping the beat if the song is running.
  callCue(dir) { if (!this.track) return; const p = this.position(), l = this.hot.filter(h => h != null).sort((a, b) => a - b), h = dir > 0 ? l.find(x => x > p + 0.1) : l.filter(x => x < p - (this.playing ? 1 : 0.1)).pop(); if (h == null) return; if (this.playing) { const b = this.beat(); this.seek(this.grid.timeOf(Math.round(this.grid.beatAt(h)) + b - Math.floor(b))); } else { this.cue = h; this.seek(h); } this.eng.onchange(this.id); }
  slipOn(kind, beats) {
    if (!this.track || !this.playing) return; const p = this.position(); if (this.slip) this.post(this.slip.kind === 'roll' ? { t: 'loop' } : { t: 'mul', v: 1 }); this.slip = { kind, p, t: this.eng.ctx.currentTime, loop: this.slip ? this.slip.loop : this.loop };
    if (kind === 'roll') { const b = Math.floor(this.grid.beatAt(p) / beats + 0.02) * beats; this.post({ t: 'loop', a: this.grid.timeOf(b) * this.sr, b: this.grid.timeOf(b + beats) * this.sr }); } else this.post({ t: 'mul', v: kind === 'rev' ? -1 : 0, sec: kind === 'brake' ? 0.9 : 0 });
  }
  slipOff() { const s = this.slip; if (!s) return; const p = this.position(); this.slip = null; if (s.kind === 'roll') { const l = s.loop; this.post(l ? { t: 'loop', a: l.a * this.sr, b: l.e * this.sr } : { t: 'loop' }); } else this.post({ t: 'mul', v: 1 }); this.seek(p); }
  jump(beats) { if (!this.track) return; const p = this.position(); this.seek(this.grid.timeOf(this.grid.beatAt(p) + beats)); }
  // `off` is how many beats off a phrase the start was. Given that, land on the phrase, not just on the nearest beat.
  // In double time the phrase is counted in the fast song's beats.
  sync(o, off = null) {
    if (!this.track || !o.track) return; const r = tempoRatio(o.bpm, this.grid.bpm); let rate = o.bpm * (r === 1 ? 1 : r) / this.grid.bpmAt(this.position());
    if (Math.abs(rate - 1) > this.range) this.range = Math.abs(rate - 1) <= 0.16 ? 0.16 : 0.5;
    this.setTempo((rate - 1) / this.range); this.synced = true;
    if (this.playing && o.playing) { const a = r === 2 ? 2 : 1, b = r === 0.5 ? 2 : 1, d = off != null ? wrap(o.beat() * a - this.beat() * b, 16) * 60 / (o.bpm * a) : beatError({ beat: o.beat(), bpm: o.bpm }, { beat: this.beat(), bpm: this.bpm }) / 1000; this.seek(this.position() + d * this.rate); }
    this.eng.onchange(this.id);
  }
  // A song that was bent to match goes back to its own speed once it has the floor, about one percent every two seconds.
  settle(dt, o) { const off = this.rate - 1, step = dt * 0.005; if (!this.playing || Math.abs(off) <= step) { this.setTempo(0); this.ease = false; } else this.setTempo((off - Math.sign(off) * step) / this.range); if (o.synced && o.track) o.follow(this); }
  // Keep pace with the other deck while Sync is on.
  follow(o) { if (!this.track || !o.track) return; const r = tempoRatio(o.bpm, this.grid.bpm), rate = o.bpm * r / this.grid.bpmAt(this.position()); if (Math.abs(rate - 1) <= this.range) this.setTempo((rate - 1) / this.range); }
  setKnob(name, v) {
    this.k[name] = v = clamp(v); const t = this.eng.ctx.currentTime, s = (p, x, tc = 0.012) => p.setTargetAtTime(x, t, tc);
    if (name === 'trim') s(this.trimN.gain, db2((v - 0.5) * 24) * (this.info ? this.info.gain : 1));
    else if (name === 'low') s(this.lowN.gain, Math.max(-60, eqGain(v) + this.eng.autoLow(this.id))); else if (name === 'mid') s(this.midN.gain, eqGain(v) * 0.75); else if (name === 'high') s(this.highN.gain, eqGain(v));
    else if (name === 'vol') s(this.vol.gain, v * v * (3 - 2 * v), 0.006);
    else if (name === 'filter') { const f = this.filterHz(); s(this.lp.frequency, f.lp); s(this.hp.frequency, f.hp); const q = 0.8 + 3.2 * smooth(0.04, 0.3, Math.abs(v - 0.5)); s(this.lp.Q, v < 0.48 ? q : 0.8); s(this.hp.Q, v > 0.52 ? q : 0.8); s(this.cfx.gain, this.eng.smartCfx ? smooth(0.05, 0.4, Math.abs(v - 0.5)) * 0.7 : 0, 0.03); }
  }
  filterHz() { const v = this.k.filter; return { lp: v < 0.48 ? 20000 * Math.pow(120 / 20000, (0.48 - v) / 0.48) : 20000, hp: v > 0.52 ? 20 * Math.pow(6000 / 20, (v - 0.52) / 0.48) : 10 }; }
  setPfl(on) { this.pfl = on; this.cueSend.gain.setTargetAtTime(on ? 1 : 0, this.eng.ctx.currentTime, 0.01); this.eng.onchange(this.id); }
  // Echo out: one more beat rings into the delay, then the dry sound stops.
  echoOut() {
    if (!this.track) return; if (this.echo) { this.clearEcho(); this.eng.onchange(this.id); return; }
    const t = this.eng.ctx.currentTime, beat = 60 / (this.bpm || 120); this.echo = true; this.echoAt = t + beat; this.delay.delayTime.setValueAtTime(Math.min(1.9, beat * 0.75), t);
    this.send.gain.cancelScheduledValues(t); this.send.gain.setTargetAtTime(0.9, t, 0.01); this.send.gain.setTargetAtTime(0, t + beat, 0.02); this.dry.gain.setTargetAtTime(0, t + beat, 0.02); this.eng.onchange(this.id);
  }
  clearEcho() { const t = this.eng.ctx.currentTime; this.echo = false; for (const p of [this.dry.gain, this.send.gain]) p.cancelScheduledValues(t); this.dry.gain.setTargetAtTime(1, t, 0.01); this.send.gain.setTargetAtTime(0, t, 0.01); }
  level() { this.meter.getFloatTimeDomainData(this.buf); let m = 0; for (let i = 0; i < 1024; i++) { const v = Math.abs(this.buf[i]); if (v > m) m = v; } return m; }
  curveAt(name, beat) { const c = this.info.curve, i = Math.floor(beat) - c.beat0; return c[name][clamp(i, 0, c[name].length - 1)] ?? 0; }
  // Snapshot for the judge.
  snap() {
    if (!this.track) return { ...SILENT, id: this.id }; const b = this.beat(), f = this.filterHz(), v = this.k.vol, playing = this.playing && !(this.touching);
    const dry = this.echo && this.eng.ctx.currentTime > this.echoAt ? 0 : 1, lo = db2(eqGain(this.k.low) + this.eng.autoLow(this.id)) / Math.sqrt(1 + (f.hp / 85) ** 4), hi = db2(eqGain(this.k.high)) / Math.sqrt(1 + (6000 / f.lp) ** 4), mi = db2(eqGain(this.k.mid) * 0.75) / Math.sqrt(1 + (f.hp / 700) ** 4) / Math.sqrt(1 + (900 / f.lp) ** 4);
    return { id: this.id, trackId: this.track.id, title: this.track.title, playing, beat: b, bpm: this.bpm, rate: this.rate, gain: v * v * (3 - 2 * v) * this.eng.xfGain(this.id) * db2((this.k.trim - 0.5) * 24) * dry, low: lo, mid: mi, high: hi, lowNow: this.curveAt('low', b), energyNow: this.curveAt('energy', b), key: this.info.key, shift: semis(this.rate), sync: this.synced, cross: this.eng.xfGain(this.id), echo: this.echo, loop: this.loop && this.playing ? this.loop.beats : 0, filter: this.k.filter, gridConf: this.info.confidence.tempo };
  }
}

class Engine {
  constructor() { this.onchange = () => {}; this.x = 0; this.crowdVol = 0.5; this.sink = ''; this.outs = { room: { id: '', pair: 0 }, phones: null }; }
  async start() {
    const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); c.resume().catch(() => {});
    const G = v => { const g = c.createGain(); g.gain.value = v; return g; };
    this.mix = G(1.06); this.cueBus = G(0.9); this.phones = G(1); this.roomToPhones = G(0); this.limit = c.createDynamicsCompressor(); Object.entries({ threshold: -4, knee: 3, ratio: 16, attack: 0.002, release: 0.12 }).forEach(([k, v]) => (this.limit[k].value = v));
    this.master = G(0.85); this.crowdBus = G(this.crowdVol); this.scope = c.createAnalyser(); this.scope.fftSize = 512; this.scope.smoothingTimeConstant = 0.6;
    this.duck = G(1); this.mix.connect(this.limit); this.limit.connect(this.duck); this.duck.connect(this.master); this.limit.gainDown = on => this.duck.gain.setTargetAtTime(on ? 0 : 1, c.currentTime, 0.05); this.crowdBus.connect(this.master); this.mix.connect(this.scope);
    this.fx = new BeatFx(this); this.decks = [new Deck(this, 0), new Deck(this, 1)]; this.setX(0);
    const M = () => { const a = c.createAnalyser(); a.fftSize = 512; return a; }; this.roomMeter = M(); this.phoneMeter = M(); this.cueBus.connect(this.phones); this.duck.connect(this.roomToPhones); this.roomToPhones.connect(this.phones); this.setCueMix(0.5); await this.setOutputs();
    let ok = false;
    // A page opened from disk may only load a worklet from a data: address; some
    // hosts only allow blob:. Try both before falling back.
    const urls = [() => 'data:text/javascript;charset=utf-8,' + encodeURIComponent(WORKLET_SRC), () => URL.createObjectURL(new Blob([WORKLET_SRC], { type: 'text/javascript' }))];
    if (c.audioWorklet) for (const u of urls) { try { await c.audioWorklet.addModule(u()); ok = true; break; } catch { /* next */ } }
    if (ok) for (const d of this.decks) { const n = new AudioWorkletNode(c, 'deck', { numberOfInputs: 0, outputChannelCount: [2] }); n.port.onmessage = e => d.report(e.data); d.attach(n, (m, tr) => n.port.postMessage(m, tr || [])); }
    if (!ok) for (const d of this.decks) { const core = new DeckCore(c.sampleRate), n = c.createScriptProcessor(1024, 0, 2); n.onaudioprocess = e => { const o = e.outputBuffer; core.render(o.getChannelData(0), o.getChannelData(1), 1024, Math.round(e.playbackTime * c.sampleRate)); d.report({ ...core.state(), frame: Math.round((e.playbackTime + 1024 / c.sampleRate) * c.sampleRate) }); }; d.attach(n, m => core.msg(m)); }
    this.worklet = ok; for (const d of this.decks) for (const k in d.k) d.setKnob(k, d.k[k]);
  }
  xfGain(i, x = this.x) { const p = (x + 1) / 2; return Math.min(1, 1.18 * (i ? Math.sin(p * Math.PI / 2) : Math.cos(p * Math.PI / 2))); }
  setX(x) { this.x = clamp(x, -1, 1); const t = this.ctx.currentTime; for (const d of this.decks) d.xf.gain.setTargetAtTime(this.xfGain(d.id), t, 0.005); if (this.smart) for (const d of this.decks) d.setKnob('low', d.k.low); }
  // Smart Fader: the crossfader takes one bass out as it brings the other in.
  autoLow(i) { if (!this.smart) return 0; const p = smooth(0.42, 0.58, (this.x + 1) / 2); return -44 * (i ? 1 - p : p); }
  setSmart(on) { this.smart = on; for (const d of this.decks) d.setKnob('low', d.k.low); }
  // Where the sound goes. The room and the headphones each have a place: a device and a pair of
  // sockets on it. Same device: one context with four channels. Two devices: a second context that is
  // fed from the first. 'split' puts the room in the left ear and the headphones in the right.
  async setOutputs({ room = { id: '', pair: 0 }, phones = null } = {}) {
    const turn = (this.turn = (this.turn || 0) + 1), c = this.ctx; for (const n of [this.master, this.phones, this.merge]) if (n) try { n.disconnect(); } catch { /* not connected yet */ } this.master.connect(this.roomMeter); this.phones.connect(this.phoneMeter);
    if (c.setSinkId && (this.sink || '') !== (room.id || '')) { try { await c.setSinkId(room.id || ''); this.sink = room.id || ''; } catch (e) { this.sink = null; await c.setSinkId('').then(() => (this.sink = ''), () => {}); if (turn === this.turn) { this.plug({ id: '', pair: 0 }, null); } throw new Error('room'); } }
    if (turn !== this.turn) return; const own = phones && phones !== 'split' && (phones.id || '') !== (room.id || '');
    if (!own) this.dropSecond(); this.plug(room, own ? null : phones); if (own) try { await this.second(phones); } catch (e) { console.warn(e); this.outs.phones = null; throw new Error('phones'); }
  }
  // Wire both into the main context's sockets.
  plug(room, phones) {
    const c = this.ctx, D = c.destination, max = D.maxChannelCount, split = phones === 'split', P = p => (p * 2 + 2 <= max ? p : 0), r = P(room.pair || 0), q = phones && !split ? P(phones.pair || 0) : -1, n = split ? 2 : 2 * Math.max(r, q) + 2, both = q >= 0 && q !== r; this.outs = { room: { ...room, pair: r }, phones: split ? 'split' : both ? { ...phones, pair: q } : null };
    D.channelCount = Math.min(max, n); D.channelInterpretation = n > 2 ? 'discrete' : 'speakers'; if (n === 2 && !split) { this.master.connect(D); return; }
    const m = (this.merge = c.createChannelMerger(n)); if (split) { const mono = x => { const g = c.createGain(); g.channelCount = 1; g.channelCountMode = 'explicit'; x.connect(g); return g; }; mono(this.master).connect(m, 0, 0); mono(this.phones).connect(m, 0, 1); }
    else { const pair = (x, p) => { const s = c.createChannelSplitter(2); x.connect(s); s.connect(m, 0, p * 2); s.connect(m, 1, p * 2 + 1); }; pair(this.master, r); if (both) pair(this.phones, q); } m.connect(D);
  }
  // A device is opened by asking for it, never through the constructor: given a number that no longer exists, the
  // constructor quietly opens the normal output, while asking fails.
  async second(place) {
    const c = this.ctx; let s = this.pc; if (!s || s.id !== place.id) { this.dropSecond(); const x = new AudioContext({ sampleRate: c.sampleRate, latencyHint: 'interactive' }); s = this.pc = { x, id: place.id, feed: c.createMediaStreamDestination() }; s.src = x.createMediaStreamSource(s.feed.stream); const failed = new Promise((_, no) => { x.onerror = () => no(new Error('no-device')); }); 
      // Before the first click Chrome keeps every sound waiting, so there is nothing to wait for yet.
      const cold = navigator.userActivation && !navigator.userActivation.hasBeenActive, go = () => x.state !== 'closed' && x.resume().catch(() => {}); if (cold) for (const e of ['pointerup', 'keydown']) window.addEventListener(e, go, { once: true });
      const up = (place.id ? x.setSinkId(place.id) : Promise.resolve()).then(() => (cold ? void go() : x.resume())); failed.catch(() => {});
      try { await Promise.race([up, failed, new Promise((_, no) => setTimeout(() => no(new Error('no-device')), 4000))]); } catch (e) { if (this.pc === s) this.dropSecond(); throw e; } if (this.pc !== s) return;
      // Unplugged later on: say so. A context that lost its device may carry on over the normal output, and then the
      // whole room hears the next song.
      const gone = () => { if (this.pc !== s || (place.id && x.sinkId === place.id && x.state === 'running')) return; this.dropSecond(); this.outs.phones = null; this.onlost && this.onlost(); }; x.onerror = gone; x.onsinkchange = gone; }
    try { s.src.disconnect(); s.m && s.m.disconnect(); } catch { /* fresh */ } this.phones.connect(s.feed); const D = s.x.destination, p = place.pair && place.pair * 2 + 2 <= D.maxChannelCount ? place.pair : 0; D.channelCount = Math.min(D.maxChannelCount, p * 2 + 2); D.channelInterpretation = p ? 'discrete' : 'speakers'; this.outs.phones = { ...place, pair: p };
    // Some drivers report two channels for a moment after opening. Look once more before settling for the wrong sockets.
    if (!p && place.pair && !s.again) { s.again = true; setTimeout(() => this.pc === s && place.pair * 2 + 2 <= D.maxChannelCount && this.second(place).catch(() => {}), 800); }
    if (!p) { s.src.connect(D); return; } const m = (s.m = s.x.createChannelMerger(p * 2 + 2)), sp = s.x.createChannelSplitter(2); s.src.connect(sp); sp.connect(m, 0, p * 2); sp.connect(m, 1, p * 2 + 1); m.connect(D);
  }
  dropSecond() { const s = this.pc; this.pc = null; if (s) { try { this.phones.disconnect(s.feed); } catch { /* not wired */ } s.x.close().catch(() => {}); } }
  // Four channels on the output in use: a controller with its own speaker and headphone sockets.
  get four() { return !!this.ctx && !this.sink && this.ctx.destination.maxChannelCount >= 4; }
  // The computer's own choice of output can change while the page is open. A fresh context sees the new one.
  async probeFour() { let x; try { x = new AudioContext(); await Promise.race([x.resume(), new Promise(r => setTimeout(r, 700))]); return x.destination.maxChannelCount >= 4; } catch { return this.four; } finally { x && x.close().catch(() => {}); } }
  // Let go of the default output and take it again, so its channel count is up to date.
  async refreshDefault() { const c = this.ctx; if (!c.setSinkId || this.sink || (await this.probeFour()) === this.four) return; try { await c.setSinkId({ type: 'none' }); } catch { return; } await c.setSinkId('').catch(() => {}); }
  get hasPhones() { return !!(this.outs && this.outs.phones); }
  // How many sockets a device offers. Opens it for a moment to look.
  async channels(id) { if (!id || id === this.sink) return this.ctx.destination.maxChannelCount; if (this.pc && this.pc.id === id) return this.pc.x.destination.maxChannelCount; let x; try { x = new AudioContext({ sinkId: id }); await Promise.race([x.resume(), new Promise(r => setTimeout(r, 900))]); return x.destination.maxChannelCount; } catch { return 2; } finally { x && x.close().catch(() => {}); } }
  // Headphone balance: 0 is only the next song, 1 is only what the room hears.
  setCueMix(v) { this.cueMix = v = clamp(v); const t = this.ctx.currentTime; this.cueBus.gain.setTargetAtTime(0.9 * Math.cos(v * Math.PI / 2), t, 0.01); this.roomToPhones.gain.setTargetAtTime(Math.sin(v * Math.PI / 2), t, 0.01); }
  peak(which) { const a = which ? this.phoneMeter : this.roomMeter, b = (this.pb ||= new Float32Array(512)); a.getFloatTimeDomainData(b); let m = 0; for (const v of b) m = Math.max(m, Math.abs(v)); return m; }
  // A short two-note chime, to hear which speaker is which.
  chime(cue) { const c = this.ctx, t = c.currentTime + 0.03; [660, 880].forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t + i * 0.16); g.gain.linearRampToValueAtTime(0.4, t + i * 0.16 + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.16 + 0.5); o.connect(g); g.connect(cue ? this.phones : this.master); o.start(t + i * 0.16); o.stop(t + i * 0.16 + 0.55); }); }
  sfx(buffer, gain = 1, loop = false) { const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = buffer; s.loop = loop; g.gain.value = gain; s.connect(g); g.connect(this.crowdBus); s.start(); return { s, g }; }
}

// Keeps the last transition, and the whole set, so you can hear it back.
class Tape {
  constructor(eng) { this.eng = eng; }
  get ok() { return typeof MediaRecorder !== 'undefined' && !!this.eng.ctx.createMediaStreamDestination; }
  make() { if (!this.dest) { this.dest = this.eng.ctx.createMediaStreamDestination(); this.eng.limit.connect(this.dest); } const m = new MediaRecorder(this.dest.stream, { audioBitsPerSecond: 160000 }), parts = []; m.ondataavailable = e => e.data.size && parts.push(e.data); m.start(1000); return { stop: () => new Promise(ok => { if (m.state === 'inactive') return ok(null); m.onstop = () => ok(new Blob(parts, { type: m.mimeType })); m.stop(); }), at: this.eng.ctx.currentTime }; }
  startMix() { if (!this.ok || this.mix) return; try { this.mix = this.make(); } catch { this.mix = null; } }
  dropMix() { if (this.mix) this.mix.stop(); this.mix = null; }
  async endMix() { const m = this.mix; this.mix = null; if (!m) return null; const b = await m.stop(); return b && b.size > 800 ? b : null; }
  startSet() { if (!this.ok) return; this.dropSet(); try { this.set = this.make(); } catch { this.set = null; } }
  dropSet() { if (this.set) this.set.stop(); this.set = null; }
  async endSet() { const m = this.set; this.set = null; return m ? m.stop() : null; }
  // Plays a take over the room, with the live mix pushed down underneath.
  async play(blob, onend) { this.hush(); const c = this.eng.ctx, buf = await c.decodeAudioData(await blob.arrayBuffer()), s = c.createBufferSource(); s.buffer = buf; s.connect(this.eng.master); this.eng.limit.gainDown(true); s.onended = () => { if (this.src === s) this.hush(); onend && onend(); }; this.src = s; s.start(); return buf.duration; }
  hush() { if (this.src) { const s = this.src; this.src = null; s.onended = null; try { s.stop(); } catch { /* over */ } } this.eng.limit.gainDown(false); }
}
