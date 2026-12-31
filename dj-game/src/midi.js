// Controller input. Presets cover common beginner gear; "learn" covers the rest.
// Control numbers were checked against the mappings published by the Mixxx
// project (mixxx.org). Actions are "deck.control", with x as the mixer middle.

const hex = (s, d) => s.toString(16).padStart(2, '0') + ':' + d.toString(16).padStart(2, '0');
function buildMap(rows) { const m = {}; for (const [action, status, data, opt] of rows) m[hex(status, data)] = { a: action, ...(opt || {}) }; return m; }
const perDeck = fn => [0, 1].flatMap(d => fn(d).map(([a, ...r]) => [d + '.' + a, ...r]));
const pads = (st, n0) => [0, 1, 2, 3, 4, 5, 6, 7].map(i => ['pad' + (i + 1), st, n0 + i]);

// The full DDJ-FLX4. Numbers follow the Mixxx mapping; the two Pad FX banks follow its pattern.
const flx4 = () => ({ ...PRESETS[1].map(), ...buildMap([
  ['x.press', 0x96, 0x41], ['x.unload', 0x96, 0x42], ['x.zoom', 0xb6, 0x64, { rel: 'signed' }], ['x.fxsel', 0x94, 0x63], ['x.fxselb', 0x94, 0x64], ['x.fxl', 0x94, 0x4a], ['x.fxr', 0x94, 0x4b], ['x.fxlevel', 0xb4, 0x02, { lsb: 0x22 }], ['x.fxon', 0x94, 0x47], ['x.fxon', 0x95, 0x47], ['x.fxoff', 0x94, 0x43], ['x.fxoff', 0x95, 0x43], ['0.fxch', 0x94, 0x10], ['1.fxch', 0x95, 0x11],
  ...perDeck(d => [['shift', 0x90 + d, 0x3f], ['loopin', 0x90 + d, 0x10], ['loopout', 0x90 + d, 0x11], ['loopin', 0x90 + d, 0x4c], ['loopout', 0x90 + d, 0x4e], ['exit', 0x90 + d, 0x4d], ['exit', 0x90 + d, 0x50], ['callL', 0x90 + d, 0x51], ['callR', 0x90 + d, 0x53], ['back', 0x90 + d, 0x3e], ['fwd', 0x90 + d, 0x3d], ['rev', 0x90 + d, 0x0e], ['start', 0x90 + d, 0x48], ['range', 0x90 + d, 0x60], ['master', 0x90 + d, 0x5c], ['quant', 0x90 + d, 0x68], ['stouch', 0x90 + d, 0x67], ['search', 0xb0 + d, 0x29, { rel: 'centre', tick: 1.8 / 720 }],
    ...Object.entries(PAD_MODES).flatMap(([m, o]) => [['mode:' + m, 0x90 + d, o.note], ...[0, 1, 2, 3, 4, 5, 6, 7].flatMap(i => [[`${m}:${i}`, d ? 0x99 : 0x97, o.base + i], [`${m}x:${i}`, d ? 0x9a : 0x98, o.base + i]])])]),
]) });

const PRESETS = [
  { name: 'Pioneer DDJ-FLX4', match: /FLX4/i, lights: true, flx: true, map: () => flx4() },
  { name: 'Pioneer DDJ', match: /DDJ-?(400|200|SB3|SB2|FLX2|FLX6|RB)/i, checked: /400|200|SB3|SB2/i, lights: true, map: () => buildMap([
    ['x.fader', 0xb6, 0x1f, { lsb: 0x3f }], ['x.browse', 0xb6, 0x40, { rel: 'signed' }], ['x.press', 0x96, 0x41], ['x.cuemix', 0xb6, 0x0c, { lsb: 0x2c }], ['0.load', 0x96, 0x46], ['1.load', 0x96, 0x47], ['0.filter', 0xb6, 0x17, { lsb: 0x37 }], ['1.filter', 0xb6, 0x18, { lsb: 0x38 }],
    ...perDeck(d => [['play', 0x90 + d, 0x0b], ['cue', 0x90 + d, 0x0c], ['sync', 0x90 + d, 0x58], ['pfl', 0x90 + d, 0x54], ['touch', 0x90 + d, 0x36], ['turn', 0xb0 + d, 0x22, { rel: 'centre', tick: 1.8 / 720 }], ['bend', 0xb0 + d, 0x21, { rel: 'centre', tick: 1.8 / 720 }], ['bend', 0xb0 + d, 0x23, { rel: 'centre', tick: 1.8 / 720 }],
      ['tempo', 0xb0 + d, 0x00, { lsb: 0x20 }], ['vol', 0xb0 + d, 0x13, { lsb: 0x33 }], ['trim', 0xb0 + d, 0x04, { lsb: 0x24 }], ['high', 0xb0 + d, 0x07, { lsb: 0x27 }], ['mid', 0xb0 + d, 0x0b, { lsb: 0x2b }], ['low', 0xb0 + d, 0x0f, { lsb: 0x2f }], ...pads(d ? 0x99 : 0x97, 0)])]) },
  { name: 'Hercules Inpulse', match: /Inpulse ?(200|300|500)|Starlight/i, lights: true, map: () => buildMap([
    ['x.fader', 0xb0, 0x00, { lsb: 0x20 }], ['x.browse', 0xb0, 0x01, { rel: 'signed' }],
    ...perDeck(d => [['play', 0x91 + d, 0x07], ['cue', 0x91 + d, 0x06], ['sync', 0x91 + d, 0x05], ['pfl', 0x91 + d, 0x0c], ['load', 0x91 + d, 0x0d], ['touch', 0x91 + d, 0x08], ['turn', 0xb1 + d, 0x0a, { rel: 'signed', tick: 1.8 / 400 }], ['bend', 0xb1 + d, 0x09, { rel: 'signed', tick: 1.8 / 400 }],
      ['tempo', 0xb1 + d, 0x08, { lsb: 0x28 }], ['vol', 0xb1 + d, 0x00, { lsb: 0x20 }], ['trim', 0xb1 + d, 0x05, { lsb: 0x25 }], ['filter', 0xb1 + d, 0x01, { lsb: 0x21 }], ['low', 0xb1 + d, 0x02, { lsb: 0x22 }], ['mid', 0xb1 + d, 0x03, { lsb: 0x23 }], ['high', 0xb1 + d, 0x04, { lsb: 0x24 }], ...pads(0x96 + d, 0)])]) },
  { name: 'Numark Party Mix', match: /Party ?Mix/i, map: () => numark({ high: 0x18, trim: 0x17 }, false) },
  { name: 'Numark Mixtrack FX', match: /Mixtrack.*FX/i, map: () => numark({ high: 0x17, trim: 0x16 }, true) },
];
// What each family expects from the computer when it connects: a request to
// report where every knob and fader sits and, for the FLX4, the same message
// every 200 ms so it knows software is listening. Also from Mixxx's scripts.
const HELLO = [
  { match: /FLX4/i, send: [[0xf0, 0, 0x40, 5, 0, 0, 4, 5, 0, 0x50, 2, 0xf7]], every: 200 },
  { match: /DDJ-?400/i, send: [[0xf0, 0, 0x40, 5, 0, 0, 2, 6, 0, 3, 1, 0xf7]] },
  { match: /DDJ-?200/i, send: [[0xf0, 0, 0x40, 5, 0, 0, 2, 0x0a, 0, 3, 1, 0xf7]] },
  { match: /SB3/i, send: [[0xf0, 0, 0x20, 0x7f, 3, 1, 0xf7]] },
  { match: /Mixtrack.*FX/i, send: [[0xf0, 0x7e, 0, 6, 1, 0xf7], [0xf0, 0, 0x20, 0x7f, 3, 1, 0xf7]] },
  { match: /Party ?Mix/i, send: [[0xf0, 0, 1, 0x3f, 0x38, 0x48, 0xf7]] },
  { match: /Inpulse|Starlight/i, send: [[0xb0, 0x7f, 0x7f]] },
];
function numark(k, full) {
  return buildMap([['x.fader', 0xbf, 0x08], ['x.browse', 0xbf, 0x00, { rel: 'signed' }], ['0.load', 0x9f, 0x02], ['1.load', 0x9f, 0x03],
    ...perDeck(d => [['play', 0x90 + d, 0x00], ['cue', 0x90 + d, 0x01], ['sync', 0x90 + d, 0x02], ['pfl', 0x90 + d, 0x1b], ['touch', 0x90 + d, 0x06], ['turn', 0xb0 + d, 0x06, { rel: 'signed', tick: 1.8 / 1024 }], ['tempo', 0xb0 + d, 0x09, { lsb: 0x29 }], ['vol', 0xb0 + d, 0x1c], ['trim', 0xb0 + d, k.trim], ['high', 0xb0 + d, k.high], ['low', 0xb0 + d, 0x19], ...(full ? [['mid', 0xb0 + d, 0x18], ['filter', 0xb0 + d, 0x1a]] : []), ...pads(0x94 + d, 0x14)])]);
}

// What learn mode asks for, in order.
const LEARN = [['x.fader', 'Crossfader', 'Slide it side to side'], ...[0, 1].flatMap(d => { const n = 'Deck ' + (d + 1); return [[d + '.vol', n + ' volume fader', 'Push it all the way up'], [d + '.play', n + ' play', 'Press it'], [d + '.cue', n + ' cue', 'Press it'], [d + '.tempo', n + ' tempo slider', 'Slide it toward +'], [d + '.turn', n + ' jog wheel', 'Spin it clockwise'], [d + '.high', n + ' high EQ', 'Turn it'], [d + '.mid', n + ' mid EQ', 'Turn it'], [d + '.low', n + ' low EQ', 'Turn it'], [d + '.filter', n + ' filter', 'Turn it'], [d + '.pfl', n + ' headphone cue', 'Press it'], [d + '.sync', n + ' sync', 'Press it']]; }), ['x.browse', 'Browse knob', 'Turn it clockwise'], ['0.load', 'Load to deck 1', 'Press it'], ['1.load', 'Load to deck 2', 'Press it'], ...[0, 1].flatMap(d => [[d + '.pad6', `Deck ${d + 1} loop 8`, 'Pick any spare pad or button'], [d + '.pad8', `Deck ${d + 1} echo`, 'Pick any spare pad or button']])];

// Buttons whose number is not published anywhere. The controller page asks once which one was pressed.
const EXTRA = [['x.smart', 'Smart Fader button', 'Press it'], ['x.cfx', 'Smart CFX button', 'Press it'], ['x.mcue', 'Master Cue button', 'Press it']], TEACH = () => [...LEARN, ...EXTRA, ...FLX_CHECK.filter(a => !LEARN.some(l => l[0] === a) && !/\.p\d/.test(a)).map(a => [a, gearName(a), /fxlevel|trim|cuemix/.test(a) ? 'Turn it' : 'Press it'])];

class Midi {
  constructor(onAction) { this.act = onAction; this.map = {}; this.msb = {}; this.fine = {}; this.at = {}; this.asked = -1e9; this.device = null; this.log = []; this.learning = null; this.onstate = () => {}; this.flip = store.get('flipTempo', false); this.preset = null; this.seen = new Set(); }
  get supported() { return !!navigator.requestMIDIAccess; }
  async connect() {
    if (!this.supported) throw new Error('no-midi');
    if (!this.access) { try { this.access = await navigator.requestMIDIAccess({ sysex: true }); } catch { this.access = await navigator.requestMIDIAccess(); } this.access.onstatechange = () => this.scan(); } this.scan(); return this.device;
  }
  scan() {
    const ins = [...this.access.inputs.values()].filter(i => i.state !== 'disconnected' && !/through|IAC|loopback/i.test(i.name)); for (const i of ins) i.onmidimessage = e => this.receive(e.data, i.name);
    const pick = ins.find(i => PRESETS.some(p => p.match.test(i.name))) || ins[0], was = this.device; if (was && !pick) this.lost = was; this.device = pick ? pick.name : null; if (this.device !== was) this.use(this.device);
    this.out = pick ? [...this.access.outputs.values()].find(o => o.name === pick.name) || null : null; this.names = ins.map(i => i.name); if (this.out !== this.greeted) { this.greeted = this.out; this.lit = {}; clearInterval(this.beat); this.greet = HELLO.find(h => this.device && h.match.test(this.device)); this.hello(); if (this.out && this.greet && this.greet.every) this.beat = setInterval(() => this.hello(), this.greet.every); } this.onstate();
  }
  get flx() { return !!(this.preset && this.preset.flx); }
  // One light, sent only when it changes.
  lamp(st, n, on) { if (!this.out) return; const v = on === true ? 127 : on ? +on : 0, k = st << 8 | n; this.lit ||= {}; if (this.lit[k] === v) return; this.lit[k] = v; try { this.out.send([st, n, v]); } catch { /* unplugged */ } }
  // Give a button that had no job one.
  name(k, a) { for (const q in this.map) if (this.map[q].a === a) delete this.map[q]; this.map[k] = { a }; store.set('map:' + this.device, this.map); this.custom = true; this.seen.add(a); this.index(); this.onstate(); }
  hello() { if (!this.out || !this.greet) return; this.mute = false; for (const m of this.greet.send) try { this.out.send(m); } catch { this.mute = true; /* no system-exclusive permission, or unplugged */ } }
  // The page reset its own knobs. Put them back to where the real ones sit.
  resync() { this.asked = performance.now(); for (const k in this.at) if (this.map[k] && !this.map[k].a.endsWith('tempo')) this.abs(k, this.at[k]); if (this.greet && !this.greet.every) this.hello(); }
  use(name) { this.msb = {}; this.fine = {}; this.at = {}; this.asked = performance.now(); this.preset = name ? PRESETS.find(p => p.match.test(name)) || null : null; this.map = this.preset ? this.preset.map() : {}; const own = name && store.get('map:' + name, null); if (own) for (const k in own) if (!(this.flx && /\.pad\d/.test(own[k].a))) this.map[k] = own[k]; this.custom = !!own; this.index(); }
  index() { this.lsb = {}; for (const k in this.map) if (this.map[k].lsb != null) this.lsb[k.slice(0, 3) + this.map[k].lsb.toString(16).padStart(2, '0')] = k; this.light = {}; if (this.preset && this.preset.lights) for (const k in this.map) if (/^\d\.(play|cue|sync|pfl)$/.test(this.map[k].a)) this.light[this.map[k].a] = k.split(':').map(x => parseInt(x, 16)); }
  setLight(action, on) { const l = this.light && this.light[action]; if (!l || !this.out) return; this.lit = this.lit || {}; if (this.lit[action] === on) return; this.lit[action] = on; try { this.out.send([l[0], l[1], on ? 127 : 0]); } catch { /* unplugged */ } }
  receive([st, d1, d2 = 0], name) {
    if (st >= 0xf0) return; let type = st & 0xf0; if (type === 0x80) { st += 0x10; d2 = 0; type = 0x90; }
    const k = hex(st, d1), hit = this.map[k], back = this.lsb && this.lsb[k]; this.last = { k, v: d2, a: hit ? hit.a : back ? this.map[back].a : null, name, at: performance.now() }; 
    if (this.learning) return this.learn(k, st, d1, d2);
    if (back) { if (this.msb[back] == null || this.fine[back] === d2) return; this.fine[back] = d2; return this.abs(back, ((this.msb[back] << 7) | d2) / 16383); }
    if (!hit) return; this.seen.add(hit.a);
    if (type === 0x90) return this.act(hit.a, d2 > 0 ? 1 : 0, 'button'); if (type !== 0xb0) return;
    if (hit.rel) { const v = hit.rel === 'centre' ? d2 - 64 : d2 < 64 ? d2 : d2 - 128; if (v) this.act(hit.a, v * (hit.inv ? -1 : 1) * (hit.tick || 1), 'turn'); return; }
    if (hit.btn) return this.act(hit.a, d2 > 0 ? 1 : 0, 'button');
    if (this.msb[k] === d2) return; this.msb[k] = d2; this.fine[k] = null; this.abs(k, d2 / 127); // repeats carry no news
  }
  abs(k, v) { const m = this.map[k]; this.at[k] = v; if (m.inv) v = 1 - v; if (m.a.endsWith('tempo') && this.flip) v = 1 - v; this.act(m.a, v, 'abs'); }
  // Learn: watch one control until its behaviour is clear.
  startLearn(i = 0, single = false) { this.learning = { i, single, got: {}, mapped: {} }; this.onstate(); }
  learn(k, st, d1, d2) {
    const L = this.learning, [a] = TEACH()[L.i], turn = /turn|browse/.test(a), btn = !turn && !/fader|vol|tempo|high|mid|low$|filter|trim|cuemix|fxlevel/.test(a), now = performance.now(); if (L.wait && now < L.wait) return;
    if (btn) { if (d2 > 0) this.assign(k, { a, ...((st & 0xf0) === 0xb0 ? { btn: true } : {}) }); return; }
    if ((st & 0xf0) !== 0xb0 || (turn && (this.msb[k] != null || (this.lsb && this.lsb[k])))) return; const g = (L.got[k] = L.got[k] || []); g.push(d2); if (g.length < (turn ? 10 : 8)) return;
    if (turn) { const near = g.filter(v => Math.abs(v - 64) < 24).length > g.length * 0.8, up = g.filter(v => (near ? v > 64 : v < 64)).length > g.length / 2; this.assign(k, { a, rel: near ? 'centre' : 'signed', tick: a.includes('turn') ? 1.8 / 600 : 1, ...(up ? {} : { inv: true }) }); }
    else { const span = Math.max(...g) - Math.min(...g); if (span < 6) return; const lo = Object.keys(L.got).find(q => q !== k && q.slice(0, 2) === k.slice(0, 2) && Math.abs(parseInt(q.slice(3), 16) - d1) === 32); let key = k, o = { a }; if (lo) { const x = parseInt(lo.slice(3), 16); if (x < d1) { key = lo; o.lsb = d1; } else o.lsb = x; } const s = L.got[key]; if (/vol|tempo/.test(a) && s[s.length - 1] < s[0]) o.inv = true; this.assign(key, o); }
  }
  assign(k, o) { const L = this.learning; for (const q in L.mapped) if (q === k) { return; } L.mapped[k] = o; this.next(); }
  next() { const L = this.learning; L.got = {}; L.wait = performance.now() + 650; if (L.single || ++L.i >= LEARN.length) this.finishLearn(); this.onstate(); }
  finishLearn() { const L = this.learning; if (!L) return; this.learning = null; const names = new Set(Object.values(L.mapped).map(o => o.a)); for (const k in this.map) if (names.has(this.map[k].a)) delete this.map[k]; Object.assign(this.map, L.mapped); if (this.device && Object.keys(L.mapped).length) { store.set('map:' + this.device, this.map); this.custom = true; } this.index(); this.onstate(); }
  forget() { store.del('map:' + this.device); this.use(this.device); this.onstate(); }
}
