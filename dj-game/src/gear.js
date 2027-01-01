// Everything on the DDJ-FLX4 beyond faders and Play: pad modes, loop buttons, SHIFT,
// Beat FX, Smart Fader, Smart CFX and the lights. The same things work from the
// screen, so nobody needs the hardware to use them.

// Pad modes, with the button that picks each one and the first pad number it sends.
const PAD_MODES = {
  hot: { name: 'Hot cue', note: 0x1b, base: 0x00 }, fx1: { name: 'Pad FX 1', note: 0x1e, base: 0x10 }, jump: { name: 'Beat jump', note: 0x20, base: 0x20 }, smp: { name: 'Sampler', note: 0x22, base: 0x30 },
  keys: { name: 'Keyboard', note: 0x69, base: 0x40, shift: true }, fx2: { name: 'Pad FX 2', note: 0x6b, base: 0x50, shift: true }, bl: { name: 'Beat loop', note: 0x6d, base: 0x60, shift: true }, ks: { name: 'Key shift', note: 0x6f, base: 0x70, shift: true },
};
const LOOPS = [0.25, 0.5, 1, 2, 4, 8, 16, 32], JUMPS = [-1, 1, -2, 2, -4, 4, -8, 8], beatName = b => ({ 0.125: '1/8', 0.25: '1/4', 0.5: '1/2', 0.75: '3/4' }[b] || String(b));
const PAD_FX = { fx1: [['Roll 1/2', 'roll', 0.5], ['Roll 1/4', 'roll', 0.25], ['Roll 1/8', 'roll', 0.125], ['Echo', 'echo', 0.75], ['Reverb', 'reverb', 1], ['Flanger', 'flanger', 4], ['Gate', 'gate', 0.5], ['Brake', 'brake', 0]], fx2: [['Roll 1', 'roll', 1], ['Roll 3/4', 'roll', 0.75], ['Gate 1/4', 'gate', 0.25], ['Gate 1/8', 'gate', 0.125], ['Echo 1/2', 'echo', 0.5], ['Echo 1', 'echo', 1], ['Reverse', 'rev', 0], ['Brake', 'brake', 0]] };
const SHOTS = [['Horn', 'horn'], ['Siren', 'siren'], ['Riser', 'riser'], ['Boom', 'boom'], ['Hey!', 'hey'], ['Clap', 'clap'], ['Laser', 'laser'], ['Drop', 'drop']];
const FX_LIST = [['Echo', 'echo'], ['Reverb', 'reverb'], ['Flanger', 'flanger'], ['Gate', 'gate']], FX_BEATS = [0.125, 0.25, 0.5, 0.75, 1, 2, 4];

// One effects unit, fed from either deck after its fader, so an echo keeps ringing when the fader closes.
class BeatFx {
  constructor(eng) {
    const c = (this.c = eng.ctx), G = v => { const g = c.createGain(); g.gain.value = v; return g; }; this.eng = eng; this.type = 0; this.beats = 3; this.level = 0.6; this.on = false; this.ch = [true, true]; this.held = [null, null];
    this.in = { echo: G(1), reverb: G(1), flanger: G(1) }; this.wet = { echo: G(0.6), reverb: G(0.6), flanger: G(0.6) }; for (const k in this.wet) this.wet[k].connect(eng.mix);
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 240; this.dl = c.createDelay(4); this.fb = G(0.55); this.in.echo.connect(this.dl); this.dl.connect(hp); hp.connect(this.fb); this.fb.connect(this.dl); hp.connect(this.wet.echo);
    const n = Math.floor(c.sampleRate * 2.2), ir = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n; lp += (Math.random() * 2 - 1 - lp) * (0.75 - 0.55 * t); d[i] = lp * Math.pow(1 - t, 2.6) * Math.min(1, i / 400); } } const rv = c.createConvolver(); rv.buffer = ir; const rh = c.createBiquadFilter(); rh.type = 'highpass'; rh.frequency.value = 180; this.in.reverb.connect(rh); rh.connect(rv); rv.connect(this.wet.reverb);
    const fd = c.createDelay(0.05), ff = G(0.62); fd.delayTime.value = 0.0042; this.lfo = c.createOscillator(); this.lfoAmt = G(0.0034); this.lfo.frequency.value = 0.25; this.lfo.connect(this.lfoAmt); this.lfoAmt.connect(fd.delayTime); this.lfo.start(); this.in.flanger.connect(fd); fd.connect(ff); ff.connect(fd); fd.connect(this.wet.flanger);
  }
  get name() { return FX_LIST[this.type][0]; }
  // What deck i should be running now: a held pad wins over the Beat FX button.
  want(i) { return this.held[i] || (this.on && this.ch[i] ? { k: FX_LIST[this.type][1], beats: FX_BEATS[this.beats], amt: this.level } : null); }
  apply() {
    const t = this.c.currentTime; for (const d of this.eng.decks) { const w = this.want(d.id), spb = 60 / (d.bpm || 120); for (const k in d.fx) d.fx[k].gain.setTargetAtTime(w && w.k === k ? 1 : 0, t, 0.008); this.gate(d, w && w.k === 'gate' ? w : null);
      if (w && w.k === 'echo') this.dl.delayTime.setTargetAtTime(Math.min(3.9, spb * w.beats), t, 0.02); if (w && w.k === 'flanger') this.lfo.frequency.setTargetAtTime(1 / (spb * Math.max(1, w.beats) * 2), t, 0.05); if (w && this.wet[w.k]) this.wet[w.k].gain.setTargetAtTime(w.amt * (w.k === 'reverb' ? 1.1 : 0.95), t, 0.02); }
  }
  // Chop the song in time with its own beat.
  gate(d, w) {
    const c = this.c, t = c.currentTime, sig = w ? w.beats + '|' + w.amt.toFixed(2) + '|' + d.bpm.toFixed(1) : ''; if (d.gateSig === sig) return; d.gateSig = sig; if (d.gateOsc) { const o = d.gateOsc; d.gateOsc = null; try { o.o.stop(); } catch { /* not started */ } o.g.disconnect(); } d.gate.gain.cancelScheduledValues(t); if (!w) { d.gate.gain.setTargetAtTime(1, t, 0.004); return; }
    const spb = 60 / (d.bpm || 120), len = spb * w.beats, o = c.createOscillator(), sh = c.createWaveShaper(), g = c.createGain(); sh.curve = new Float32Array([-1, -1, -0.6, 0, 0.6, 1, 1]); o.frequency.value = 1 / len; const into = mod(d.beat(), w.beats) * spb, at = t + (len - into) % len; o.connect(sh); sh.connect(g); g.connect(d.gate.gain); g.gain.value = w.amt / 2; d.gate.gain.setTargetAtTime(1 - w.amt / 2, t, 0.004); o.start(at + 0.001); d.gateOsc = { o, g };
  }
}

const Gear = {
  shifted: [false, false], padModes: ['hot', 'hot'],
  // The names on the eight pads for whatever mode a deck is in.
  padNames(d) {
    const m = d.padMode; if (m === 'hot') { const five = store.get('pads58', 'tools') === 'cues'; return [0, 1, 2, 3].map(i => (d.track && d.names && d.names[i]) || ['Start', 'Drop', 'Break', 'Out'][i]).concat(five ? [5, 6, 7, 8].map(n => 'Cue ' + n) : ['Loop 4', 'Loop 8', '\u2212 16', 'Echo']); }
    if (m === 'jump') return JUMPS.map(j => (j < 0 ? '\u2212 ' : '+ ') + Math.abs(j)); if (m === 'bl') return LOOPS.map(b => 'Loop ' + beatName(b)); if (m === 'smp') return SHOTS.map(s => s[0]); if (m === 'keys') return d.info ? this.scaleOf(d).map(n => NOTE_NAMES[mod(n, 12)]) : Array(8).fill('Note'); if (m === 'ks') return Array(8).fill('\u2013'); return PAD_FX[m].map(f => f[0]);
  },
  scaleOf(d) { const k = d.info.key, root = 60 + k.pc - (k.pc > 6 ? 12 : 0); return (k.minor ? [0, 2, 3, 5, 7, 8, 10, 12] : [0, 2, 4, 5, 7, 9, 11, 12]).map(n => root + n); },
  setPadMode(d, m) { if (d.padMode === m) return; if (d.slip) d.slipOff(); this.holdFx(d, null); d.padMode = m; this.paintPads(d); if (m === 'smp') this.loadShots(); if (m === 'ks') this.toast('Key shift is not in this game. If two songs clash, pick a song whose key fits.'); },
  paintPads(d) { const r = this.roots && this.roots[d.id]; if (!r) return; const n = this.padNames(d); r.pads.forEach((b, i) => { if (b.textContent !== n[i]) b.textContent = n[i]; b.classList.toggle('sm', d.padMode !== 'hot'); }); r.mode.textContent = PAD_MODES[d.padMode].name; r.mode.classList.toggle('alt', d.padMode !== 'hot'); },
  holdFx(d, f) { const X = this.eng.fx; if (!f && !X.held[d.id]) return; X.held[d.id] = f; X.apply(); },
  // One pad, in one mode, pressed or let go.
  pad(d, m, i, on, clear) {
    if (on) this.lastPad = { d: d.id, m, i };
    const five = store.get('pads58', 'tools') === 'cues';
    if (m === 'hot') { if (!on) return; if (clear) return d.hotcue(i, true); if (i < 4 || five) return d.hotcue(i); return i === 4 ? d.setLoop(4) : i === 5 ? d.setLoop(8) : i === 6 ? d.jump(-16) : d.echoOut(); }
    if (m === 'jump') return on && d.jump(JUMPS[i]); if (m === 'bl') return on && d.setLoop(LOOPS[i]); if (m === 'smp') return on && (clear ? this.stopShots() : this.shot(i)); if (m === 'keys') return on && this.stab(d, i);
    const f = PAD_FX[m] && PAD_FX[m][i]; if (!f) return; if (['roll', 'rev', 'brake'].includes(f[1])) return on ? d.slipOn(f[1], f[2]) : d.slipOff(); this.holdFx(d, on ? { k: f[1], beats: f[2], amt: 0.75 } : null);
  },
  // Made once, as soon as a controller or the Sampler pads are in use, so the first press already sounds.
  loadShots() { return (this.shotsJob ||= this.jobs.run({ cmd: 'shots', sr: 44100 }).then(({ shots }) => { this.shots = shots.map(s => { const b = this.eng.ctx.createBuffer(2, s.L.length, 44100); b.copyToChannel(s.L, 0); b.copyToChannel(s.R, 1); return b; }); }).catch(e => { console.warn('shots', e.message); this.shotsJob = null; })); },
  // Sampler: eight sounds over the top of the mix. On the 1, the crowd answers.
  async shot(i) {
    if (!this.shots) { const asked = performance.now(); await this.loadShots(); if (!this.shots || performance.now() - asked > 250) return; } // a horn that comes late is worse than none
    const c = this.eng.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = this.shots[i]; g.gain.value = 0.55; s.connect(g); g.connect(this.eng.mix); s.start(); (this.playingShots ||= new Set()).add(s); s.onended = () => this.playingShots.delete(s);
    const l = this.lead(); if (l.playing && this.mode !== 'home' && performance.now() - (this.shotAt || 0) > 9000) { const off = Math.abs(wrap(l.beat(), 16)); if (off < 0.3) { this.shotAt = performance.now(); this.crowd.hype = Math.min(100, this.crowd.hype + 3); this.cheer('cheer', 0.5); } }
  },
  stopShots() { for (const s of this.playingShots || []) try { s.stop(); } catch { /* over */ } },
  // Keyboard: a chord stab from the scale of the song on the deck, so it cannot clash.
  stab(d, i) { if (!d.info) return; const c = this.eng.ctx, t = c.currentTime, S = this.scaleOf(d), notes = [S[i], S[(i + 2) % 7] + (i + 2 > 6 ? 12 : 0), S[(i + 4) % 7] + (i + 4 > 6 ? 12 : 0)], f = c.createBiquadFilter(), g = c.createGain(); f.type = 'lowpass'; f.Q.value = 3; f.frequency.setValueAtTime(5200, t); f.frequency.exponentialRampToValueAtTime(500, t + 0.4); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55); f.connect(g); g.connect(this.eng.mix); g.connect(this.eng.fx.in.echo); for (const n of notes) for (const cents of [-9, 8]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 440 * 2 ** ((n - 69) / 12); o.detune.value = cents; o.connect(f); o.start(t); o.stop(t + 0.6); } },
  // Beat FX. With Echo chosen, a level that asks for the echo-out move takes this button too.
  fxButton() {
    const X = this.eng.fx, G = this.guide, echo = G && G.phase === 'run' && FX_LIST[X.type][1] === 'echo' && !X.on && G.targets().find(t => t.c === 'echo'); if (echo) { const d = this.eng.decks[echo.who === 'A' ? this.gf : 1 - this.gf]; if (X.ch[d.id]) { if (this.drill && G.stamp) G.stamp(echo.who + 'echo', this.eng.decks[0].beat()); return d.echoOut(); } }
    X.on = !X.on; X.apply(); this.paintFx();
  },
  paintFx() {
    const X = this.eng.fx, b = $('#fxbar'); if (!X || !b) return; const sig = [X.type, X.beats, X.on, X.ch, this.eng.smart, this.eng.smartCfx, X.level.toFixed(2)].join(); if (b._s === sig) return; b._s = sig; $('[data-fx="sel"]', b).textContent = X.name; $('.fxb', b).textContent = beatName(FX_BEATS[X.beats]) + (FX_BEATS[X.beats] <= 1 ? ' beat' : ' beats'); $('[data-fx="ch"]', b).textContent = X.ch[0] && X.ch[1] ? 'Both decks' : X.ch[0] ? 'Deck 1' : 'Deck 2'; const o = $('[data-fx="on"]', b); o.textContent = X.on ? 'On' : 'Off'; o.classList.toggle('on', X.on); b.classList.toggle('live', X.on); o.setAttribute('aria-pressed', X.on); $('input', b).value = X.level; $('.smart', b).textContent = [this.eng.smart && 'Smart Fader on', this.eng.smartCfx && 'Smart CFX on'].filter(Boolean).join(', ');
  },
  teaching() { return !!(this.lv || this.drill || (this.les && this.les.def)); },
  fxCmd(c, v) {
    const X = this.eng.fx, on = v > 0; if (c === 'fxlevel') { X.level = clamp(v); X.apply(); } else if (!on) return; else if (c === 'fxon') return this.fxButton(); else if (c === 'fxoff') { X.on = false; X.held = [null, null]; X.apply(); } else if (c === 'fxsel' || c === 'fxselb') { X.type = mod(X.type + (c === 'fxsel' ? 1 : -1), FX_LIST.length); X.apply(); } else if (c === 'fxl' || c === 'fxr') { X.beats = clamp(X.beats + (c === 'fxr' ? 1 : -1), 0, FX_BEATS.length - 1); X.apply(); } else if (c === 'fxch') { const n = (X.ch[0] && X.ch[1] ? 0 : X.ch[0] ? 1 : 2); X.ch = [n !== 1, n !== 0]; X.apply(); }
    else if (c === 'smart') { if (this.teaching() && !this.eng.smart) return this.toast('Smart Fader swaps the bass for you. It stays off in levels, because that is the part you are learning.'); this.eng.setSmart(!this.eng.smart); this.toast(this.eng.smart ? 'Smart Fader on. The crossfader now swaps the bass by itself.' : 'Smart Fader off'); } else if (c === 'cfx') { this.eng.smartCfx = !this.eng.smartCfx; for (const d of this.eng.decks) d.setKnob('filter', d.k.filter); this.toast(this.eng.smartCfx ? 'Smart CFX on. The filter knobs now add echo as you turn them.' : 'Smart CFX off'); }
    else if (c === 'mcue') { const now = this.eng.cueMix; if (now > 0.02) { this.wasMix = now; this.eng.setCueMix(0); this.toast('Headphones: only the next song'); } else { this.eng.setCueMix(this.wasMix || 0.5); this.toast('Headphones: the next song and the room'); } }
    this.paintFx();
  },
  // Deck buttons that only this file knows. Returns true when it was one of them.
  deckCmd(d, c, v, src) {
    const on = v > 0, i = d.id, m = /^(hot|fx1|jump|smp|keys|fx2|bl|ks)(x?):(\d)$/.exec(c);
    if (m) { if (src === 'midi') this.setPadMode(d, m[1]); this.pad(d, m[1], +m[3], on, !!m[2]); this.lamps(true); return true; }
    if (c.startsWith('mode:')) { if (on) this.setPadMode(d, c.slice(5)); return true; }
    if (/^pad[1-8]$/.test(c)) { this.pad(d, src === 'midi' || src === 'keys' ? 'hot' : d.padMode, +c[3] - 1, on, this.shifted[i] && src !== 'midi'); return true; }
    switch (c) {
      case 'shift': this.shifted[i] = on; return true;
      // The button is IN and 4 BEAT in one: a tap marks the start, a hold loops four beats.
      case 'loopin': clearTimeout(d.inT); if (on) { d.loopIn(); d.inT = setTimeout(() => { if (d.inAt != null && !d.loop) { const b = d.inAt; d.inAt = null; d.putLoop(b, 4); } }, 450); } return true;
      case 'loopout': if (on) d.loopOut(); return true;
      case 'exit': if (on) d.reloop(); return true;
      case 'callL': case 'callR': if (on) { if (d.loop) d.scaleLoop(c === 'callL' ? 0.5 : 2); else d.callCue(c === 'callL' ? -1 : 1); } return true;
      case 'back': if (on) d.jump(-16); return true;
      case 'start': if (on && !(d.playing && audible(d.snap()) > AUDIBLE)) { d.seek(Math.max(0, d.grid ? d.grid.timeOf(0) : 0)); d.cue = d.position(); } else if (on) this.toast(`Deck ${i + 1} is on air, so it stays where it is`); return true;
      case 'rev': return on ? d.slipOn('rev') : d.slipOff(), true;
      case 'search': if (!(d.playing && audible(d.snap()) > AUDIBLE)) d.seek(d.position() + v * 26); return true;
      case 'stouch': case 'master': return true;
      case 'quant': if (on) this.toast('Quantize is always on here: loops and new cues land on the beat'); return true;
      case 'fxch': { const X = this.eng.fx, s = (this.chSw ||= [false, false]); s[i] = on; X.ch = s[0] || s[1] ? [...s] : [true, true]; X.apply(); this.paintFx(); return true; }
    }
    return false;
  },
  // Lights on the controller: they always say what a press would do.
  lamps(now) {
    const m = this.midi; if (!m.flx || !m.out || (!now && this.tick % 4)) return; const X = this.eng.fx, blink = performance.now() % 500 < 250;
    for (const d of this.eng.decks) {
      const s = 0x90 + d.id, ps = d.id ? 0x99 : 0x97, L = !!d.loop, tr = !!d.track; m.lamp(s, 0x10, L || (d.inAt != null && blink)); m.lamp(s, 0x11, L); m.lamp(s, 0x4d, L && blink); m.lamp(0xb0 + d.id, 0x02, Math.min(127, Math.round(d.level() * 118)));
      for (const k in PAD_MODES) m.lamp(s, PAD_MODES[k].note, d.padMode === k); const M = PAD_MODES[d.padMode], five = store.get('pads58', 'tools') === 'cues';
      for (let i = 0; i < 8; i++) { const lit = !tr ? false : d.padMode === 'hot' ? (i < 4 || five ? d.hot[i] != null : i === 4 ? !d.loop || d.loop.beats === 4 : i === 5 ? !d.loop || d.loop.beats === 8 : i === 7 ? !d.echo || blink : true) : d.padMode === 'bl' ? !d.loop || (d.loop.beats === LOOPS[i] && blink) : d.padMode !== 'ks'; m.lamp(ps, M.base + i, lit); }
    }
    m.lamp(0x94, 0x47, X.on ? blink : false);
  },
};
const NOTE_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

// What every control on the FLX4 is called and what it does here.
const FLX_NAMES = (() => {
  const N = { 'x.fader': ['Crossfader', 'slides between the decks'], 'x.browse': ['Browse knob', 'turns through your songs'], 'x.press': ['Browse knob, pressed', 'loads the chosen song'], 'x.cuemix': ['HEADPHONES MIX', 'next song on the left, the room on the right'], 'x.fxsel': ['BEAT FX SELECT', 'picks Echo, Reverb, Flanger or Gate'], 'x.fxl': ['BEAT \u25c4', 'shorter effect'], 'x.fxr': ['BEAT \u25ba', 'longer effect'], 'x.fxlevel': ['LEVEL/DEPTH', 'how strong the effect is'], 'x.fxon': ['BEAT FX ON/OFF', 'starts and stops the effect'], '0.fxch': ['CH SELECT', 'which deck gets the effect'], 'x.smart': ['SMART FADER', 'the crossfader swaps the bass for you, outside levels'], 'x.cfx': ['SMART CFX', 'the CFX knobs add echo as they turn'], 'x.mcue': ['MASTER CUE', 'the room in your headphones, on or off'] };
  for (const d of [0, 1]) Object.assign(N, { [d + '.load']: ['LOAD', 'puts the chosen song on the deck'], [d + '.turn']: ['Jog wheel', 'nudges the song, or scratches when you touch the top'], [d + '.tempo']: ['TEMPO slider', 'changes the speed'], [d + '.trim']: ['TRIM', 'sets the starting loudness'], [d + '.high']: ['HI', 'hats and sparkle'], [d + '.mid']: ['MID', 'vocals and chords'], [d + '.low']: ['LOW', 'kick and bass'], [d + '.filter']: ['CFX', 'the filter: left muffles, right thins'], [d + '.vol']: ['Channel fader', 'the song\u2019s volume'], [d + '.pfl']: ['CUE above the fader', 'sends the song to your headphones'], [d + '.play']: ['PLAY/PAUSE', 'starts and stops'], [d + '.cue']: ['CUE', 'goes back to the marked start'], [d + '.sync']: ['BEAT SYNC', 'matches the other song'], [d + '.shift']: ['SHIFT', 'hold it for the second job of a button'], [d + '.loopin']: ['IN / 4 BEAT', 'tap to mark a loop start, hold to loop 4 beats'], [d + '.loopout']: ['OUT', 'closes the loop'], [d + '.exit']: ['RELOOP/EXIT', 'leaves the loop, or brings it back'], [d + '.callL']: ['CUE/LOOP CALL \u25c4', 'previous marked place, or half the loop'], [d + '.callR']: ['CUE/LOOP CALL \u25ba', 'next marked place, or double the loop'], [d + '.mode:hot']: ['HOT CUE', 'pads jump to marked places'], [d + '.mode:fx1']: ['PAD FX', 'pads are effects while you hold them'], [d + '.mode:jump']: ['BEAT JUMP', 'pads skip back and forward'], [d + '.mode:smp']: ['SAMPLER', 'pads play horns, risers and drops'] });
  return N;
})();
const gearName = a => { const n = FLX_NAMES[a]; if (n) return (a[0] === 'x' || a.endsWith('fxch') ? '' : `Deck ${+a[0] + 1} `) + n[0]; const p = /^(\d)\.(hot|fx1|jump|smp|keys|fx2|bl|ks)x?:(\d)/.exec(a); return p ? `Deck ${+p[1] + 1} pad ${+p[3] + 1} in ${PAD_MODES[p[2]].name.toUpperCase()}` : a.replace(/^(\d)\./, (_, d) => `Deck ${+d + 1} `); };
const FLX_UNKNOWN = ['x.smart', 'x.cfx', 'x.mcue'], FLX_CHECK = Object.keys(FLX_NAMES).filter(a => !FLX_UNKNOWN.includes(a)).concat([0, 1].flatMap(d => [0, 1, 2, 3, 4, 5, 6, 7].map(i => `${d}.p${i}`)));
const SAME = { search: 'turn', stouch: 'turn', touch: 'turn', bend: 'turn', back: 'callL', fwd: 'callR', start: 'cue', rev: 'play', range: 'sync', master: 'sync', quant: 'pfl', 'mode:keys': 'mode:hot', 'mode:fx2': 'mode:fx1', 'mode:bl': 'mode:jump', 'mode:ks': 'mode:smp', fxselb: 'fxsel', fxoff: 'fxon', unload: 'press' };
// The part of the picture a signal belongs to.
const gearPart = a => { if (!a) return null; if (a === '1.fxch') return '0.fxch'; const [q, c] = a.split('.'), p = /^(?:hot|fx1|jump|smp|keys|fx2|bl|ks)x?:(\d)$/.exec(c) || /^pad([1-8])$/.exec(c); return p ? `${q}.p${/^pad/.test(c) ? +p[1] - 1 : p[1]}` : `${q}.${SAME[c] || c}`; };

function flx4Map(has) {
  const el = (id, cls, x, y, w, h, label = '') => `<button class="cc ${cls}${has(id) ? '' : ' none'}" data-chk="${id}" style="left:${x}%;top:${y}%;width:${w}%;${h ? `height:${h}%` : ''}" title="${esc(gearName(id))}: ${esc((FLX_NAMES[id] || ['', ''])[1])}">${label ? `<span>${label}</span>` : ''}<i></i></button>`;
  const deck = d => { const o = d ? 65 : 0; return el(d + '.loopin', 'btn', o + 1.5, 3, 5.4, 8, 'IN<br>4 BEAT') + el(d + '.loopout', 'btn', o + 7.4, 3, 4.6, 8, 'OUT') + el(d + '.exit', 'btn', o + 12.5, 3, 5.4, 8, 'RELOOP<br>EXIT') + el(d + '.callL', 'btn', o + 19.4, 3, 4, 8, '\u25c4') + el(d + '.callR', 'btn', o + 23.9, 3, 4, 8, '\u25ba') + el(d + '.sync', 'btn', o + 29.4, 3, 5, 8, 'BEAT<br>SYNC')
    + el(d + '.turn', 'jogc', o + 8.6, 14, 18.6, 0) + el(d + '.tempo', 'fad', o + 30.3, 15, 3.4, 38) + el(d + '.shift', 'btn', o + 1.5, 47, 5.6, 6.5, 'SHIFT') + el(d + '.cue', 'btn rnd', o + 1.5, 58, 5.6, 0, 'CUE') + el(d + '.play', 'btn rnd', o + 1.5, 77, 5.6, 0, 'PLAY')
    + ['hot', 'fx1', 'jump', 'smp'].map((m, i) => el(`${d}.mode:${m}`, 'btn md', o + 8.7 + i * 6.45, 57, 6, 5.5, ['HOT CUE', 'PAD FX', 'BEAT JUMP', 'SAMPLER'][i])).join('') + `<div class="cpads" data-pads="${d}" style="left:${o + 8.7}%;top:65%;width:25.4%;height:31%">${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<span data-pad="${d}.p${i}"></span>`).join('')}</div>`; };
  const ch = d => { const x = d ? 50.4 : 39.2; return ['trim', 'high', 'mid', 'low', 'filter'].map((k, i) => el(`${d}.${k}`, `kno s${d}`, x, 12 + i * 10.6, 3.9, 0, ['TRIM', 'HI', 'MID', 'LOW', 'CFX'][i])).join('') + el(d + '.pfl', 'btn', x - 0.5, 66, 4.9, 5.5, 'CUE') + el(d + '.vol', 'fad', x + 0.5, 73.5, 2.9, 14); };
  return `<div class="ctlmap flx">${deck(0)}${ch(0)}${el('0.load', 'btn', 37.6, 2.5, 5, 6, 'LOAD')}${el('x.browse', 'kno', 44.7, 1, 4.2, 0)}${el('1.load', 'btn', 51, 2.5, 5, 6, 'LOAD')}${ch(1)}${el('x.cuemix', 'kno mid', 45, 17, 3.6, 0, 'PHONES MIX')}${el('x.mcue', 'btn', 44.3, 31, 5, 7, 'MASTER<br>CUE')}${el('x.cfx', 'btn', 44.3, 45, 5, 7, 'SMART<br>CFX')}${el('x.smart', 'btn', 44.3, 54, 5, 7, 'SMART<br>FADER')}${el('x.fader', 'fad hz', 39.5, 90, 14.6, 6)}
    <em class="lbl" style="left:57.6%;top:3%;width:6%">BEAT FX</em>${el('x.fxsel', 'btn', 58, 8, 5.2, 7, 'SELECT')}${el('x.fxl', 'btn', 58, 18, 2.5, 6, '\u25c4')}${el('x.fxr', 'btn', 60.7, 18, 2.5, 6, '\u25ba')}${el('0.fxch', 'btn', 58, 27, 5.2, 7, 'CH<br>SELECT')}${el('x.fxlevel', 'kno mid', 58.7, 38, 3.8, 0, 'LEVEL')}${el('x.fxon', 'btn', 58, 53, 5.2, 9, 'ON<br>OFF')}${deck(1)}</div>`;
}
