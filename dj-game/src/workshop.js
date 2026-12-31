// The workshop: one move at a time, on a loop, with a score for every take.
// The top half is data and scoring with no DOM. The bottom half is the screen.
//
// start: where the hands have to be before a take, [who, control, value]
// moves: the same shape as in guide.js, timed in beats of deck 1
// race:  no score sheet; the clock runs until the decks agree
const STARS_AT = [70, 85, 95]; // pass, good, perfect
const DRILLS = [
  { id: 'cross', group: 'Fades', skill: 'level', name: 'Smooth crossfade', line: 'Slide from one song to the other at one steady speed, and back.', ear: 'Listen for the moment both songs are equally loud. It should come exactly halfway.', decks: ['night-swim', 'red-eye'], both: true, len: 68,
    start: [['A', 'vol', 1], ['B', 'vol', 1], ['X', 'x', 0]], moves: [[0, 16, 'X', 'x', [0, 1], 'Across to deck 2', 'Crossfader across to {B}, four bars, one speed'], [24, 16, 'X', 'x', [1, 0], 'Back to deck 1', 'And all the way back to {A}'], [48, 8, 'X', 'x', [0, 1], 'Twice as fast', 'Again in two bars'], [60, 8, 'X', 'x', [1, 0], 'Back', 'And back in two bars']] },
  { id: 'ride', group: 'Fades', skill: 'level', name: 'Ride the fader', line: 'Bring deck 2 in so slowly that nobody can say when it arrived.', ear: 'If you can hear a step, your hand stopped. Keep it moving.', decks: ['night-swim', 'red-eye'], both: true, len: 72,
    start: [['A', 'vol', 1], ['X', 'x', 0.5], ['B', 'vol', 0]], moves: [[0, 24, 'B', 'vol', [0, 1], 'Fader up', 'Ride {B}\u2019s fader up over six bars'], [32, 16, 'B', 'vol', [1, 0], 'Fader down', 'Take it out again over four bars'], [56, 16, 'B', 'vol', [0, 1], 'Fader up', 'And up once more, four bars']] },
  { id: 'bass', group: 'Bass', skill: 'bass', name: 'Bass trade', line: 'Swap the bass between the decks on the 1, four times in a row.', ear: 'The kick should never double and never vanish.', decks: ['night-swim', 'red-eye'], both: true, len: 50,
    start: [['X', 'x', 0.5], ['A', 'vol', 1], ['B', 'vol', 1], ['A', 'low', 0.5], ['B', 'low', 0]], moves: [0, 16, 32, 48].flatMap((at, i) => (i % 2 ? [[at, 0, 'A', 'low', 0.5, 'Low in', 'Trade it back: {A} low up, {B} low down'], [at, 0, 'B', 'low', 0, 'Low out', 'Trade it back: {A} low up, {B} low down']] : [[at, 0, 'A', 'low', 0, 'Low out', 'Trade: {A} low down, {B} low to the middle'], [at, 0, 'B', 'low', 0.5, 'Low in', 'Trade: {A} low down, {B} low to the middle']])) },
  { id: 'one', group: 'Timing', skill: 'phrase', name: 'Start on the 1', line: 'Press play on deck 2 exactly as the count reaches 1. Four starts.', ear: 'Count out loud. Press as you say 1, not after you hear it.', decks: ['night-swim', 'red-eye'], len: 52,
    start: [['X', 'x', 0.5], ['A', 'vol', 1], ['B', 'vol', 1]], moves: [0, 16, 32, 48].map(at => [at, 0, 'B', 'play', 1, 'Play', 'Press play on {B}']) },
  { id: 'cuts', group: 'Timing', skill: 'phrase', name: 'Cuts on the beat', line: 'Flick the crossfader hard, right on the beat. It gets faster.', ear: 'Throw it. A slow flick smears both songs together.', decks: ['glass-hour', 'concrete-disco'], both: true, len: 42,
    start: [['A', 'vol', 1], ['B', 'vol', 1], ['X', 'x', 0]], moves: [0, 8, 16, 24, 28, 32, 36, 40].map((at, i) => [at, 0, 'X', 'x', i % 2 ? 0 : 1, i % 2 ? 'To deck 1' : 'To deck 2', i % 2 ? 'Flick back to {A}' : 'Flick to {B}']) },
  { id: 'tempo', group: 'Beatmatching', skill: 'beat', name: 'Match the tempo', line: 'Deck 1 changes speed. Catch it with deck 2\u2019s tempo slider. Four rounds, against the clock.', ear: 'Get close fast, then let go and make one small move at a time.', decks: ['night-swim', 'glass-hour'], race: 'tempo', noSync: true, rounds: 4, start: [['A', 'vol', 1]] },
  { id: 'lock', group: 'Beatmatching', skill: 'beat', name: 'Lock the beat', line: 'The kicks have slipped apart. Push or drag the jog wheel until you hear one kick. Four rounds.', ear: 'Two kicks close together sound like a horse. Make a small push. Worse? Go the other way.', decks: ['night-swim', 'red-eye'], both: true, race: 'jog', noSync: true, rounds: 4, start: [['X', 'x', 0.5], ['A', 'vol', 1], ['B', 'vol', 1]] },
  { id: 'filter', group: 'Effects', skill: 'filter', name: 'Filter sweep', line: 'Thin the song out bit by bit, then snap the knob back so the whole room lands.', ear: 'The snap is the drop. Late by a beat and it dies.', decks: ['glass-hour', 'concrete-disco'], len: 58,
    start: [['X', 'x', 0.5], ['A', 'vol', 1], ['A', 'filter', 0.5]], moves: [[0, 20, 'A', 'filter', [0.5, 0.9], 'Filter right', 'Turn {A}\u2019s filter right, five bars'], [24, 0, 'A', 'filter', 0.5, 'Snap back', 'Snap the filter to the middle'], [32, 20, 'A', 'filter', [0.5, 0.12], 'Filter left', 'Now to the left, five bars'], [56, 0, 'A', 'filter', 0.5, 'Snap back', 'Snap the filter to the middle']] },
  { id: 'echo', group: 'Effects', skill: 'echo', name: 'Echo out', line: 'Press Echo one beat before the 1 and let the song dissolve. Four times.', ear: 'The last beat is the one that rings. Pick the beat, not the button.', decks: ['glass-hour', 'concrete-disco'], len: 66,
    start: [['X', 'x', 0.5], ['A', 'vol', 1]], moves: [15, 31, 47, 63].map(at => [at, 0, 'A', 'echo', 1, 'Echo', 'Press Echo on {A}']) },
  { id: 'loop', group: 'Effects', skill: 'loop', name: 'Catch the loop', line: 'Loop 8 on the 1, let it circle, and let go on the 1. Twice.', ear: 'A loop caught late limps. Press right as the kick lands.', decks: ['glass-hour', 'concrete-disco'], both: true, len: 50,
    start: [['X', 'x', 0.5], ['B', 'vol', 1]], moves: [[0, 0, 'B', 'loop', 1, 'Loop 8', 'Press Loop 8 on {B}'], [16, 0, 'B', 'loop', 0, 'Let go', 'Press Loop 8 again to let go'], [32, 0, 'B', 'loop', 1, 'Loop 8', 'Press Loop 8 on {B}'], [48, 0, 'B', 'loop', 0, 'Let go', 'Press Loop 8 again to let go']] },
];
// Whole transitions, one technique each, with the guide on.
const BLENDS = [
  ['swap', ['night-swim', 'red-eye']], ['xfade', ['kite-season', 'salt-air']], ['long', ['low-tide', 'salt-air']], ['filter', ['bonfire', 'low-tide']], ['echo', ['desert-radio', 'night-swim']], ['loop', ['glass-hour', 'long-way-up']], ['cut', ['northbound', 'bad-weather']],
].map(([tech, decks]) => ({ id: 'b-' + tech, practice: true, room: 4, type: 'mix', tech, help: 'full', sync: true, decks, name: TECHS[tech].name, brief: TECHS[tech].line, goals: [GOAL.score(70), GOAL.score(85), GOAL.score(95)] }));
// What to practise for each part of a score.
const PRACTISE = { beat: 'lock', phrase: 'one', bass: 'bass', level: 'cross', key: null };
const PRESSES = { play: 1, echo: 1 };
// Smooth points, so a take that got better shows it. lim: perfect, good, ok
const fine = (x, [a, b, c]) => (x <= a / 2 ? 100 : x <= a ? lerp(100, 92, x / a * 2 - 1) : x <= b ? lerp(92, 75, (x - a) / (b - a)) : x <= c ? lerp(75, 48, (x - b) / (c - b)) : lerp(48, 0, clamp((x - c) / c)));

class Drill extends Guide {
  constructor(def) { super(def, { sync: true }); }
  reset() { super.reset(); this.rest = 0; this.at = {}; this.moves.forEach(m => { if (m.c === 'loop') m.kind = 'set'; m.fine = null; m.sum = 0; }); }
  cueBeat(drop) { return drop ?? 0; }
  // The moment a control was touched, so timing does not depend on how fast the screen draws.
  stamp(key, beat) { (this.at ??= {})[key] = beat - this.b0; }
  checks(s) {
    const L = [], say = { vol: v => (v ? 'fader all the way up' : 'fader all the way down'), low: v => (v ? 'low in the middle' : 'low all the way down'), filter: () => 'filter in the middle' };
    L.push({ id: 'A.play', ok: s.A.playing, text: 'Press play on {A}', who: 'A', c: 'play' });
    for (const [who, c, v] of this.def.start) { const now = who === 'X' ? s.x : s[who][c]; L.push({ id: who + '.' + c, ok: Math.abs(now - v) <= (c === 'x' ? (v === 0.5 ? 0.12 : 0.05) : c === 'vol' ? (v ? 0.14 : 0.06) : c === 'filter' ? 0.05 : v ? 0.13 : 0.1), text: who === 'X' ? (v === 0.5 ? 'Crossfader in the middle' : `Crossfader all the way to {${v ? 'B' : 'A'}}`) : `{${who}} ${say[c](v)}`, who, c, v }); }
    return L;
  }
  tick(dt, s) {
    const ev = [], { A } = s; this.last = s; if (this.phase === 'done') { this.rest += dt; if (this.rest > 5) this.reset(); return ev; }
    if (this.phase !== 'run') {
      this.list = this.checks(s); this.todo = this.list.find(c => !c.ok) || null; if (this.todo) { this.phase = 'prep'; this.anchor = null; this.t = -99; return ev; }
      if (this.anchor == null || this.anchor - A.beat > 24 || A.beat > this.anchor) this.anchor = Math.ceil((A.beat + 5) / 16) * 16;
      this.phase = 'count'; this.t = A.beat - this.anchor; if (this.t < -2) return ev; this.phase = 'run'; this.b0 = this.anchor;
    }
    this.t = A.beat - this.b0; this.track(dt, s, ev); if (this.moves.every(m => m.pts != null)) this.finish(ev); return ev;
  }
  track(dt, s, ev) {
    const seen = {}, lag = s.lag || 0;
    for (const m of this.moves) {
      const key = m.who + m.c; if (m.pts != null || seen[key]) continue; seen[key] = 1; // one move at a time on each control
      const e = this.t - lag - m.at, v = m.who === 'X' ? s.x : s[m.who][m.c];
      if (m.kind === 'ride') {
        if (e >= 0 && e <= m.len) { m.state = 'now'; const want = this.ideal(m, this.t - lag), off = v - want; m.w += dt; m.err += dt * Math.abs(off); m.sum += dt * off * Math.sign(m.to - m.from); if (!m.trail.length || e - m.trail[m.trail.length - 1][0] > 0.25) m.trail.push([e, v]); }
        if (e > m.len + 1) { if (Math.abs(v - m.to) > 0.25) m.err += m.w * 0.12; this.close(m, m.w ? m.err / m.w : 1, [0.09, 0.18, 0.32], ev); } continue;
      }
      const next = this.moves.find(q => q.i > m.i && q.who === m.who && q.c === m.c), late = Math.min(6, next ? (next.at - m.at) * 0.6 : 6), hit = m.kind === 'press' ? !!v : Math.abs(v - m.to) < 0.13;
      if (!hit) m.ready = true; if (hit && m.ready && e > -8) { const at = this.at && this.at[key]; this.mark(m, at != null && Math.abs(at - this.t) < 1.5 ? at - lag - m.at : e, ev); } else if (e > late) this.mark(m, 99, ev);
    }
  }
  close(m, x, lim, ev, signed) { super.close(m, x, lim, ev, signed); m.x = x; m.fine = x > 90 ? 0 : fine(x, lim); }
  get soFar() { const d = this.moves.filter(m => m.fine != null); return d.length ? Math.round(d.reduce((a, m) => a + m.fine, 0) / d.length) : null; }
  finish(ev = []) { if (this.phase !== 'run') return ev; this.accuracy = this.soFar ?? 0; this.phase = 'done'; this.rest = 0; ev.push({ type: 'done', accuracy: this.accuracy }); return ev; }
  targets() {
    if (this.phase === 'prep') return this.todo ? [{ who: this.todo.who, c: this.todo.c, v: this.todo.v, now: true }] : []; if (this.phase === 'done') return this.rest > 2.2 ? this.def.start.map(([who, c, v]) => ({ who, c, v })) : [];
    const out = [], seen = {}; for (const m of this.moves) { const key = m.who + m.c; if (m.pts != null || seen[key]) continue; seen[key] = 1; const d = m.at - this.t; if (m.kind === 'ride') { if (d < 3) out.push({ who: m.who, c: m.c, v: this.ideal(m), now: d <= 0 }); } else if (d < 6) out.push({ who: m.who, c: m.c, v: m.to, wait: d, now: d < 0.5 }); } return out;
  }
  line() {
    if (this.phase === 'prep') return { now: this.todo ? this.todo.text : 'Setting up', next: this.todo ? 'Hands to the start position' : '' }; if (this.phase === 'done') return { now: 'Hands back to the start for another take', next: '' };
    const open = this.moves.filter(m => m.pts == null), cur = open.find(m => m.kind === 'ride' && m.at <= this.t), nx = open.find(m => m.at > this.t), d = nx ? nx.at - this.t : 0; if (cur) return { now: cur.say, next: nx ? `Then: ${nx.label.toLowerCase()}` : '' };
    return nx ? { now: nx.say, next: d > 4.05 ? `In ${Math.ceil(d / 4)} bars` : '', big: d <= 4.05 ? Math.max(1, Math.ceil(d)) : 0 } : { now: 'Hold it there', next: '' };
  }
  // One sentence about what to change.
  tip() {
    const bad = [...this.moves].sort((a, b) => a.fine - b.fine)[0]; if (!bad || bad.fine >= 92) return 'Nothing to fix.'; const rides = this.moves.filter(m => m.kind === 'ride');
    if (bad.kind === 'ride') { const s = bad.sum / (bad.w || 1); return Math.abs(s) > 0.05 ? (s > 0 ? 'You ran ahead of the line. Slow your hand down.' : 'You were behind the line. Start moving on the 1.') : rides.length > 1 ? 'Uneven in the middle. One speed, all the way.' : 'Uneven. One speed, all the way.'; }
    const hit = this.moves.filter(m => m.off != null && Math.abs(m.off) < 90), miss = this.moves.length - hit.length - rides.length; if (miss > 0 && miss >= hit.length / 2) return `${miss} of ${this.moves.length} moves never came. Watch the lane and count.`;
    const mean = hit.reduce((a, m) => a + m.off, 0) / Math.max(1, hit.length), beats = Math.abs(mean); return beats < 0.06 ? 'Some early, some late. Count out loud.' : `You were ${beats < 0.3 ? 'a hair' : beats < 0.8 ? 'about half a beat' : `about ${Math.round(beats)} beat${beats >= 1.5 ? 's' : ''}`} ${mean > 0 ? 'late. Start the move before you hear the 1.' : 'early. Wait for the 1.'}`;
  }
}

// Rounds against the clock: match the tempo, or lock the beat with the jog.
class Race {
  constructor(def) { this.def = def; this.tech = def.id; this.help = 'full'; this.race = true; this.reach = 0.5; this.reset(); }
  reset() { this.phase = 'prep'; this.t = -99; this.n = -1; this.rest = 0; this.todo = null; this.moves = Array.from({ length: this.def.rounds }, (_, i) => ({ i, label: 'Round ' + (i + 1), secs: null, fine: null, pts: null, trail: [] })); this.held = 0; this.clock = 0; this.accuracy = null; }
  get blind() { return this.def.race === 'jog' && this.n >= this.def.rounds / 2 && this.phase === 'run'; }
  get soFar() { const d = this.moves.filter(m => m.fine != null); return d.length ? Math.round(d.reduce((a, m) => a + m.fine, 0) / d.length) : null; }
  cueBeat(drop) { return drop ?? 0; }
  checks(s) { return Drill.prototype.checks.call(this, s); }
  tick(dt, s) {
    const ev = [], { A, B } = s; this.last = s; if (this.phase === 'done') { this.rest += dt; if (this.rest > 6) this.reset(); return ev; }
    if (this.phase === 'prep') { this.todo = this.checks(s).find(c => !c.ok) || null; if (this.todo) return ev; this.phase = 'run'; this.n = 0; this.wait = 1.2; this.clock = 0; this.held = 0; ev.push({ type: 'arm', n: 0 }); return ev; }
    if (this.wait > 0) { this.wait -= dt; return ev; }
    this.clock += dt; const tempo = this.def.race === 'tempo', off = tempo ? A.bpm - B.bpm : s.ms, ok = off != null && Math.abs(off) < (tempo ? 0.1 : 15); this.off = off; this.held = ok ? this.held + dt : 0; const need = tempo ? 1.2 : 2.5, m = this.moves[this.n];
    if (this.held >= need || this.clock > 60) { m.secs = Math.max(0, this.clock - (this.held >= need ? need : 0)); m.pts = m.fine = this.held >= need ? Math.round(m.secs <= 6 ? 100 : m.secs <= 15 ? lerp(100, 75, (m.secs - 6) / 9) : m.secs <= 30 ? lerp(75, 45, (m.secs - 15) / 15) : lerp(45, 15, clamp((m.secs - 30) / 30))) : 0; ev.push({ type: 'round', n: this.n, secs: m.secs, pts: m.pts }); this.n++; this.clock = 0; this.held = 0; this.wait = 1.6; if (this.n >= this.def.rounds) { this.accuracy = this.soFar; this.phase = 'done'; this.rest = 0; ev.push({ type: 'done', accuracy: this.accuracy }); } else ev.push({ type: 'arm', n: this.n }); }
    return ev;
  }
  targets() { if (this.phase === 'prep') return this.todo ? [{ who: this.todo.who, c: this.todo.c, v: this.todo.v, now: true }] : []; if (this.phase !== 'run' || this.wait > 0) return []; return this.def.race === 'tempo' ? [{ who: 'B', c: 'tempo', v: this.last.B.tempoWant, now: true }] : [{ who: 'B', c: 'jog', now: true }]; }
  line() {
    if (this.phase === 'prep') return { now: this.todo ? this.todo.text : 'Setting up', next: '' }; if (this.phase === 'done') return { now: 'The next take starts by itself', next: '' }; if (this.wait > 0) return { now: this.n ? 'Next round' : 'Get ready', next: '' }; const o = this.off; if (this.held > 0.25) return { now: 'That is it. Hands off, let it run', next: '' };
    if (this.def.race === 'tempo') return { now: `{B} is ${Math.abs(o).toFixed(1)} BPM too ${o > 0 ? 'slow. Slide toward +' : 'fast. Slide toward \u2212'}`, next: `Round ${this.n + 1} of ${this.def.rounds}, ${Math.floor(this.clock)} s` };
    return { now: this.blind ? 'Ears only. Make the two kicks one' : o == null ? 'Listen' : `{B} is ${o > 0 ? 'late. Push the edge of its jog forward' : 'early. Drag the edge of its jog back'}`, next: `Round ${this.n + 1} of ${this.def.rounds}, ${Math.floor(this.clock)} s` };
  }
  tip() { const slow = [...this.moves].sort((a, b) => b.secs - a.secs)[0], avg = this.moves.reduce((a, m) => a + m.secs, 0) / this.moves.length; return `${avg.toFixed(1)} seconds a round, slowest ${slow.secs.toFixed(1)}.${avg > 6 ? ' Under 6 is full marks.' : ''}`; }
}
const drillStars = n => STARS_AT.filter(s => n >= s).length;

const Shop = {
  bestOf(id) { return store.get('drills', {})[id] || 0; },
  keepBest(id, n) { const a = store.get('drills', {}), was = a[id] || 0; if (n > was) { a[id] = n; store.set('drills', a); } return n > was; },
  async startDrill(id, lv = null) {
    const def = DRILLS.find(d => d.id === id); if (!def) return; if (!lv) { this.endPlay(); this.club.setRoom(4); } this.mode = 'drill'; this.closePanels(); this.crowd = new Crowd(); this.gf = 0; const D2 = this.eng.decks, dr = (this.drill = { def, id, busy: true, takes: [], best: this.bestOf(id) }); this.guide = def.race ? new Race(def) : new Drill(def); this.blind = this.ears; const x = def.start.find(s => s[0] === 'X'); this.resetDecks(x ? x[2] * 2 - 1 : 0); this.renderDrill(); await this.loadPair(def.decks); if (this.drill !== dr) return; dr.busy = false; this.tidy(true); this.renderDrill(); if (!lv) this.call(def.name, def.line);
  },
  // Put both songs back in order between takes: no loops, no echo, in time with each other.
  tidy(first) {
    const [a, b] = this.eng.decks, dr = this.drill; if (!a.track || !b.track) return; for (const d of [a, b]) { if (d.loop) { d.loop = null; d.post({ t: 'loop' }); } if (d.echo) d.clearEcho(); if (first) { d.cue = d.grid.timeOf(d.dropBeat); d.hot[0] = d.cue; d.seek(d.cue); } }
    if (first) a.play(true); if (dr.def.race === 'tempo') { a.pick = true; return; } if (dr.def.both && !b.playing) { b.seek(b.grid.timeOf(b.dropBeat + mod(a.beat() - a.dropBeat, 32))); b.play(true); } if (!dr.def.both && b.playing) { b.play(false); b.seek(b.cue); } b.sync(a, 0); b.pick = true; if (!dr.def.both || dr.def.noSync) b.synced = false;
    // Deck 1 may only just have started. Line them up again once both are really running.
    else { const line = () => { if (this.drill !== dr || !a.playing || !b.playing) return; if (!(a.rep.rate > 0)) return setTimeout(line, 60); b.sync(a, 0); }; setTimeout(line, 140); }
  },
  drillTick(dt) {
    const dr = this.drill, G = this.guide, [a, b] = this.eng.decks; if (dr.busy || dr.over) return;
    // Stay in the part of the song with drums, whole phrases at a time.
    const roll = a.track && a.beat() >= a.dropBeat + (G.phase === 'run' && !G.race ? 999 : 32); if (roll && a.playing) { a.jump(-32); if (b.playing) b.jump(-32); if (G.anchor != null) G.anchor -= 32; if (dr.def.both && !G.race) b.sync(a, 0); }
    for (const e of G.tick(dt, this.guideState())) {
      if (e.type === 'move') { this.pops = this.pops.slice(-5); this.pops.push({ row: e.move.who === 'A' ? 0 : 1, text: e.text, verdict: e.verdict, at: performance.now() }); if (e.move.c === 'play' || e.move.c === 'echo') dr.undo = { c: e.move.c, at: a.beat() + (e.move.c === 'play' ? 5 : 7) }; this.renderDrill(); }
      else if (e.type === 'arm') this.arm(e.n);
      else if (e.type === 'round') { this.call(`${e.secs.toFixed(1)} s`, e.pts >= 90 ? 'Fast' : e.pts >= 70 ? 'Good' : 'You got there'); this.renderDrill(); }
      else if (e.type === 'done') this.takeDone(e.accuracy);
    }
    if (dr.undo && a.beat() > dr.undo.at) { if (dr.undo.c === 'play') { b.play(false); b.seek(b.cue); } else a.clearEcho(); dr.undo = null; }
    if (dr.def.id === 'one' && b.playing && !dr.undo && G.phase !== 'run') { b.play(false); b.seek(b.cue); } this.blind = this.ears || !!G.blind; if (G.phase !== dr.phase) { if (G.phase === 'prep' && dr.phase === 'done') { this.tidy(); } dr.phase = G.phase; this.renderDrill(); }
    this.paintGhosts(G.race && G.def.race === 'tempo' && G.n > 0 ? [] : G.targets());
  },
  arm(n) {
    const [a, b] = this.eng.decks; if (this.drill.def.race === 'tempo') { const was = a.tempo, to = [0.3, -0.35, 0.55, -0.12][n % 4] + (Math.random() - 0.5) * 0.12; a.setTempo(Math.abs(to - was) < 0.2 ? to + 0.3 : to); a.pick = true; return; }
    if (!b.playing) b.play(true); b.sync(a, 0); b.synced = false; const ms = [70, -80, 60, -65][n % 4] * (Math.random() < 0.5 ? 1 : -1) * (0.85 + Math.random() * 0.4); setTimeout(() => this.drill && b.seek(b.position() + ms / 1000), 90);
  },
  takeDone(n) {
    const dr = this.drill, G = this.guide, tip = G.tip(), better = this.keepBest(dr.id, n), v = this.lv; dr.takes.push({ n, tip }); dr.best = this.bestOf(dr.id); const s = drillStars(n); this.call(String(n), `${s === 3 ? 'Perfect.' : s ? (better ? 'Passed, and your best yet.' : 'Passed.') : `You need ${STARS_AT[0]}.`} ${tip}`, !s); if (s) this.cheer(s === 3 ? 'big' : 'cheer', 0.5); if (s === 3) { this.club.confetti(); this.club.fire(); }
    if (v) { v.run.takes = dr.takes.map(t => t.n); v.run.finished = true; v.run.tip = tip; if (n >= STARS_AT[2] || dr.takes.length >= v.L.takes) { dr.over = true; this.endT = setTimeout(() => this.lv === v && this.endLevel(), 2600); } } this.renderDrill();
  },
  nextDrill() { const i = DRILLS.findIndex(d => d.id === this.drill.id); return DRILLS[(i + 1) % DRILLS.length]; },
  renderDrill() {
    const dr = this.drill, el = $('#lesson'); if (!dr) return; el.hidden = false; const G = this.guide, v = this.lv, n = G ? G.soFar : null, live = G && (G.phase === 'run' || G.phase === 'done') ? n : null, best = v ? Math.max(0, ...dr.takes.map(t => t.n)) : dr.best, last = dr.takes.at(-1), passed = best >= STARS_AT[0];
    el.innerHTML = `<h2>${v ? `Level ${v.i + 1}. ${esc(v.L.name)}` : esc(dr.def.name)}</h2>${dr.busy ? '<p class="say">Setting up the decks\u2026</p>' : `<p class="say">${esc(dr.takes.length ? last.tip : dr.def.ear)}</p>`}
      ${this.meterBar({ label: 'This take', val: live, marks: STARS_AT, note: `Pass at ${STARS_AT[0]}` })}
      <div class="takes">${dr.takes.slice(-6).map(t => `<b class="${t.n >= STARS_AT[0] ? 'ok' : ''}">${t.n}</b>`).join('')}<span>${v ? `Take ${Math.min(dr.takes.length + 1, v.L.takes)} of ${v.L.takes}. The best one counts${best ? `: ${best}` : ''}.` : best ? `Best ${best}` : 'No take yet'}</span></div>
      <div class="btns">${v ? `${passed && !dr.over ? `<button class="go" data-enough>Finish with ${best}</button>` : ''}<button data-level="${v.i}">Start over</button>` : `<button class="${passed ? 'go' : ''}" data-drill="${this.nextDrill().id}">${passed ? 'Next: ' + esc(this.nextDrill().name) : 'Next drill'}</button><button data-panel="shop">Workshop</button>`}<button id="leave">Leave</button></div>`;
  },

  // The hub. Every card shows the move as a shape, your best, and what a pass takes.
  shape(def) {
    if (def.race) return `<svg viewBox="0 0 120 34" aria-hidden="true">${def.race === 'tempo' ? '<path d="M4 26C30 26 30 8 56 8S82 18 116 18" stroke="var(--a)"/><path d="M4 9C34 9 34 20 62 14S90 18 116 18" stroke="var(--b)"/>' : [8, 34, 60, 86, 112].map((x, i) => `<path d="M${x} 4v12" stroke="var(--a)"/><path d="M${x - [9, 7, 4, 1.5, 0][i]} 18v12" stroke="var(--b)"/>`).join('')}</svg>`;
    const end = def.len + 4, X = t => 3 + t / end * 114, M = def.moves, both = M.some(m => m[2] === 'A') && M.some(m => m[2] === 'B'), out = [], norm = (c, v) => (c === 'low' ? v * 2 : c === 'filter' ? clamp((v - 0.1) / 0.8) : v), first = (who, c) => { const s = (def.start || []).find(q => q[0] === who && q[1] === c); return norm(c, s ? s[2] : c === 'filter' ? 0.5 : c === 'low' ? (who === 'A' ? 0.5 : 0) : who === 'A' ? 1 : 0); };
    for (const key of new Set(M.map(m => m[2] + m[3]))) {
      const who = key[0], c = key.slice(1), own = M.filter(m => m[2] + m[3] === key), [y0, y1] = both && who !== 'X' ? (who === 'A' ? [4, 14] : [20, 30]) : [5, 29], Y = v => y1 - v * (y1 - y0), col = who === 'A' ? 'var(--a)' : who === 'B' ? 'var(--b)' : 'var(--ink)';
      if (PRESSES[c] || (c === 'loop' && own.length < 2)) { for (const m of own) out.push(`<circle cx="${X(m[0])}" cy="${(y0 + y1) / 2}" r="4" fill="${col}" stroke="none"/>`); continue; } if (c === 'low' && M.some(m => m[2] === who && m[1])) { for (const m of own) out.push(`<path d="M${X(m[0])} ${y0}V${y1}" stroke="var(--ok)"/>`); continue; }
      let cur = first(who, c), d = `M0 ${Y(cur)}`; for (const [t, len, , , to] of own) { if (len) d += `L${X(t)} ${Y(norm(c, to[0]))}L${X(t + len)} ${Y((cur = norm(c, to[1])))}`; else { d += `H${X(t)}V${Y(norm(c, to))}`; cur = norm(c, to); } } out.push(`<path d="${d}H120" stroke="${col}"/>`);
    }
    return `<svg viewBox="0 0 120 34" aria-hidden="true">${out.join('')}</svg>`;
  },
  renderShop() {
    const card = (def, attr, best, shape) => `<button class="dcard" ${attr}>${shape}<b>${esc(def.name)}</b><small>${esc(def.line || def.brief)}</small><span class="dfoot">${stars(drillStars(best))}<i>${best ? `Best ${best}${best < STARS_AT[0] ? `, needs ${STARS_AT[0]}` : ''}` : 'Not tried'}</i></span></button>`, groups = [...new Set(DRILLS.map(d => d.group))], weak = this.weakest(), done = DRILLS.filter(d => this.bestOf(d.id) >= STARS_AT[0]).length + BLENDS.filter(b => this.bestOf(b.id) >= STARS_AT[0]).length;
    $('#p-shop').innerHTML = `<header><h2>Workshop</h2><button data-close>Close</button></header><p class="lede">One move at a time, on a loop. Each take is scored out of 100. <b>70 passes</b>, 85 is good, 95 is perfect. ${done} of ${DRILLS.length + BLENDS.length} passed.</p>
      ${weak ? `<div class="askbar"><div><b>Start here: ${esc(weak.def.name)}</b><p>${esc(PART_NAMES[weak.k])} is what costs you the most points. It averaged ${weak.avg} over your last ${weak.n} blends.</p></div><button class="go" data-drill="${weak.def.id}">Start</button></div>` : ''}
      <div class="dgroups">${groups.map(g => `<section style="--n:${DRILLS.filter(d => d.group === g).length}"><h3>${g}</h3><div class="dgrid">${DRILLS.filter(d => d.group === g).map(d => card(d, `data-drill="${d.id}"`, this.bestOf(d.id), this.shape(d))).join('')}</div></section>`).join('')}</div>
      <section><h3>Whole blends</h3><p class="lede">Put the moves together. One song into another with the guide calling every move.</p><div class="dgrid">${BLENDS.map(b => card(b, `data-blend="${b.tech}"`, this.bestOf(b.id), this.shape(TECHS[b.tech]))).join('')}</div></section>`;
  },
  // The part of the score that has cost the most lately.
  weakest() { const H = store.get('history', []).slice(-10); if (H.length < 2) return null; const cost = Object.keys(WEIGHTS).filter(k => PRACTISE[k]).map(k => ({ k, avg: Math.round(H.reduce((a, m) => a + m.p[k], 0) / H.length), n: H.length })).sort((a, b) => (100 - b.avg) * WEIGHTS[b.k] - (100 - a.avg) * WEIGHTS[a.k])[0]; return cost && cost.avg < 85 ? { ...cost, def: DRILLS.find(d => d.id === PRACTISE[cost.k]) } : null; },
};
