// The climb: forty-eight levels through eight rooms. Data and scoring only, no DOM.
//  lesson  a hands-on lesson from lessons.js
//  drill   a workshop drill, three takes, the best one counts
//  mix     one guided transition with a set technique
//  set     several transitions in a row
// help: full = moves, ghosts and count-in; light = moves only; none = alone.
// techs: a different technique for each blend of the set.

const avgOf = (a, f) => (a.length ? a.reduce((s, x) => s + f(x), 0) / a.length : 0), meanOf = f => r => (r.mixes.length ? Math.round(avgOf(r.mixes, f)) : null), minOf = f => r => (r.mixes.length ? Math.min(...r.mixes.map(f)) : null);
// A goal is a number to reach. `val` reads it from the run so far, `need` is the mark, `of` is full scale.
//  less   the number has to stay under the mark
//  once   a miss cannot be made good later
const num = (text, need, val, o = {}) => ({ text, need, val, of: 100, unit: '', ...o, ok: r => { const v = val(r); return v != null && (o.less ? v <= need : v >= need); } });
const secs = n => `${Math.floor(n / 60)}:${String(Math.round(n % 60)).padStart(2, '0')}`;
const GOAL = {
  finish: () => ({ text: 'Finish every step', ok: r => !!r.finished }),
  noskip: n => ({ text: n ? `Skip ${n} step at most` : 'Skip nothing', ok: r => !!r.finished && r.skips <= n }),
  take: n => num(`Score ${n} or more in one take`, n, r => (r.takes && r.takes.length ? Math.max(...r.takes) : null)),
  score: n => num(`Score ${n} or more`, n, meanOf(m => m.score)),
  avg: n => num(`Average ${n} or more`, n, meanOf(m => m.score), { avg: true }),
  each: n => num(`Every blend ${n} or more`, n, minOf(m => m.score), { once: true, say: 'lowest' }),
  part: (k, n, name) => num(`${name} ${n} or more`, n, meanOf(m => m.parts[k])),
  moves: n => num(`${n}% of your moves on time`, n, meanOf(m => m.moves ?? 0), { unit: '%' }),
  beats: n => num(`Overlap for ${n} beats or more`, n, minOf(m => m.beats), { of: 96, once: true, unit: ' beats' }),
  crowd: n => num(`Finish with the crowd at ${n} or more`, n, r => (r.crowd == null ? null : Math.round(r.crowd)), { live: 'crowd' }),
  floor: n => num(`Never let the crowd drop under ${n}`, n, r => (r.low == null || r.low > 99 ? null : Math.round(r.low)), { once: true, live: 'crowd', say: 'lowest' }),
  pick: n => num(`Song choice ${n} or more`, n, meanOf(m => (m.pick ? m.pick.score : 0))),
  techs: n => num(`Use ${n} different techniques`, n, r => (r.mixes.length ? new Set(r.mixes.map(m => m.tech)).size : null), { of: n }),
  time: n => num(`Done inside ${secs(n)}`, n, r => (r.secs ? Math.round(r.secs) : null), { less: true, once: true, of: n * 1.3, fmt: secs }),
};
const DRILL = () => [GOAL.take(70), GOAL.take(85), GOAL.take(95)], LESSON = () => [GOAL.finish(), GOAL.noskip(1), GOAL.noskip(0)];

const LEVELS = [
  // 0 The bedroom
  { id: 'l1', room: 0, type: 'lesson', lesson: 'hands', name: 'Hands on the gear', brief: 'Touch every control once and hear what it does. Five small steps.', goals: LESSON() },
  { id: 'l25', room: 0, type: 'drill', drill: 'cross', takes: 3, name: 'Smooth crossfade', brief: 'Slide from one song to the other at one steady speed, and back. Three takes.', goals: DRILL() },
  { id: 'l2', room: 0, type: 'lesson', lesson: 'count', name: 'Find the 1', brief: 'House music comes in blocks of 32 beats. Learn to start a song on the first one.', goals: LESSON() },
  { id: 'l3', room: 0, type: 'mix', tech: 'swap', help: 'full', sync: true, decks: ['night-swim', 'desert-radio'], name: 'Your first blend', brief: 'One song into another. Sync does the tempo, the guide calls the moves, you do the rest.', goals: [GOAL.score(50), GOAL.score(70), GOAL.moves(75)] },
  { id: 'l26', room: 0, type: 'mix', tech: 'xfade', help: 'full', sync: true, decks: ['salt-air', 'kite-season'], name: 'One hand, one fader', brief: 'Leave both faders up and do the whole blend on the crossfader.', goals: [GOAL.score(52), GOAL.score(72), GOAL.moves(78)] },
  { id: 'l41', room: 0, type: 'mix', tech: 'swap', help: 'full', sync: true, decks: ['porch-light', 'calle-larga'], name: 'Half the rush', brief: 'Downtempo into reggaeton, around 90 BPM. The same blend with far more time to think.', goals: [GOAL.score(52), GOAL.score(72), GOAL.moves(80)] },
  // 1 House party
  { id: 'l27', room: 1, type: 'drill', drill: 'one', takes: 3, name: 'On the 1, every time', brief: 'Four starts, each one exactly on the count. Three takes.', goals: DRILL() },
  { id: 'l4', room: 1, type: 'lesson', lesson: 'tempo', name: 'Match the tempo', brief: 'Sync is off. Bring two songs to the same speed with the slider.', goals: LESSON() },
  { id: 'l5', room: 1, type: 'lesson', lesson: 'nudge', name: 'Lock the beat', brief: 'Two kicks a hair apart sound like a galloping horse. Push the jog until they are one.', goals: LESSON() },
  { id: 'l6', room: 1, type: 'mix', tech: 'swap', help: 'full', sync: false, decks: ['salt-air', 'desert-radio'], name: 'All by hand', brief: 'The same blend with no sync. Match, start on the 1, lock it in, then bring it up.', goals: [GOAL.score(50), GOAL.part('beat', 75, 'Beatmatch'), GOAL.score(82)] },
  { id: 'l28', room: 1, type: 'set', mixes: 2, tech: 'swap', help: 'light', sync: true, autoload: true, decks: ['bonfire', 'kite-season', 'salt-air'], want: 0.56, name: 'Kitchen takeover', brief: 'Two blends in a row. The next song loads by itself, so keep your eyes on the hands.', goals: [GOAL.avg(58), GOAL.crowd(58), GOAL.each(74)] },
  { id: 'l42', room: 1, type: 'set', mixes: 2, tech: 'swap', help: 'light', sync: true, autoload: true, decks: ['calle-larga', 'second-sunrise', 'heat-haze'], want: 0.56, name: 'Block party', brief: 'Reggaeton, tropical pop, moombahton. Each song is a little faster and nobody should notice.', goals: [GOAL.avg(58), GOAL.crowd(58), GOAL.each(74)] },
  // 2 The back bar
  { id: 'l7', room: 2, type: 'lesson', lesson: 'bass', name: 'Trade the bass', brief: 'Two basslines at once turn to mud. Swap them in one move, right on the 1.', goals: LESSON() },
  { id: 'l29', room: 2, type: 'drill', drill: 'bass', takes: 3, name: 'Bass, four times over', brief: 'Trade the bass between the decks four times without a double kick. Three takes.', goals: DRILL() },
  { id: 'l8', room: 2, type: 'mix', tech: 'filter', help: 'full', sync: true, decks: ['last-light', 'low-tide'], name: 'Filter fade', brief: 'Thin the old song until only the fizz is left. Then drop the new one in.', goals: [GOAL.score(60), GOAL.moves(75), GOAL.score(84)] },
  { id: 'l9', room: 2, type: 'set', mixes: 2, tech: 'swap', help: 'light', sync: true, autoload: true, decks: ['low-tide', 'salt-air', 'desert-radio'], want: 0.52, name: 'Two for the regulars', brief: 'Two blends in a row. Keep them off their phones.', goals: [GOAL.avg(62), GOAL.crowd(60), GOAL.each(76)] },
  { id: 'l30', room: 2, type: 'set', mixes: 3, techs: ['swap', 'filter', 'xfade'], tech: 'swap', help: 'light', sync: true, autoload: true, decks: ['last-light', 'bonfire', 'low-tide', 'salt-air'], want: 0.48, name: 'Happy hour', brief: 'Three blends, three ways: bass swap, filter fade, crossfader.', goals: [GOAL.avg(62), GOAL.moves(75), GOAL.avg(80)] },
  { id: 'l43', room: 2, type: 'set', mixes: 2, techs: ['swap', 'filter'], tech: 'swap', help: 'light', sync: true, autoload: true, decks: ['heat-haze', 'roller-queen', 'dust-and-gold'], want: 0.6, name: 'Disco detour', brief: 'From 102 BPM through disco to Afro house. A bass swap, then a filter fade.', goals: [GOAL.avg(62), GOAL.moves(75), GOAL.each(76)] },
  // 3 Rooftop
  { id: 'l10', room: 3, type: 'lesson', lesson: 'key', name: 'Songs that sing together', brief: 'Pick a song whose key fits and hold both melodies for 32 beats.', goals: LESSON() },
  { id: 'l11', room: 3, type: 'mix', tech: 'long', help: 'full', sync: true, decks: ['low-tide', 'salt-air'], name: 'Golden hour', brief: 'A blend so long nobody can say when the song changed.', goals: [GOAL.score(64), GOAL.beats(60), GOAL.score(86)] },
  { id: 'l12', room: 3, type: 'set', mixes: 3, tech: 'swap', help: 'light', sync: true, autoload: true, decks: ['last-light', 'low-tide', 'salt-air', 'desert-radio'], want: 0.5, name: 'Sunset set', brief: 'Three blends while the sun goes down. Warm, slow, no sharp edges.', goals: [GOAL.avg(66), GOAL.floor(35), GOAL.avg(80)] },
  { id: 'l31', room: 3, type: 'set', mixes: 2, tech: 'long', help: 'light', sync: true, autoload: true, decks: ['bonfire', 'kite-season', 'salt-air'], want: 0.57, name: 'Tan lines', brief: 'Two long tropical blends back to back. Let both songs sing.', goals: [GOAL.avg(66), GOAL.beats(56), GOAL.avg(84)] },
  { id: 'l32', room: 3, type: 'set', mixes: 3, tech: 'swap', help: 'light', sync: true, decks: ['low-tide', 'salt-air'], want: [0.52, 0.58, 0.64], name: 'You pick the songs', brief: 'From here on you choose. Watch the energy they want and find a key that fits.', goals: [GOAL.avg(66), GOAL.pick(65), GOAL.avg(82)] },
  { id: 'l44', room: 3, type: 'mix', tech: 'long', help: 'light', sync: true, decks: ['dust-and-gold', 'low-tide'], name: 'Slow sun', brief: 'Afro house at 113 into tropical house at 118. One long blend while the light goes gold.', goals: [GOAL.score(66), GOAL.beats(60), GOAL.score(86)] },
  // 4 Basement
  { id: 'l33', room: 4, type: 'drill', drill: 'cuts', takes: 3, name: 'Fast hands', brief: 'Eight cuts on the beat, and they get closer together. Three takes.', goals: DRILL() },
  { id: 'l13', room: 4, type: 'mix', tech: 'echo', help: 'full', sync: true, decks: ['desert-radio', 'night-swim'], name: 'Echo out', brief: 'One button on the last beat, and the old song dissolves into the walls.', goals: [GOAL.score(66), GOAL.moves(80), GOAL.score(86)] },
  { id: 'l14', room: 4, type: 'mix', tech: 'cut', help: 'full', sync: true, decks: ['night-swim', 'northbound'], name: 'Cut on the drop', brief: 'No blend. One flick of the crossfader, dead on the 1.', goals: [GOAL.score(66), GOAL.part('phrase', 95, 'Phrasing'), GOAL.score(92)] },
  { id: 'l15', room: 4, type: 'set', mixes: 2, tech: 'swap', help: 'light', sync: false, autoload: true, decks: ['salt-air', 'desert-radio', 'night-swim'], want: 0.6, name: 'No sync downstairs', brief: 'The sync button is taped over. Two blends by hand.', goals: [GOAL.avg(64), GOAL.part('beat', 80, 'Beatmatch'), GOAL.each(80)] },
  { id: 'l34', room: 4, type: 'set', mixes: 3, techs: ['echo', 'cut', 'echo'], tech: 'echo', help: 'light', sync: true, autoload: true, decks: ['desert-radio', 'night-swim', 'red-eye', 'northbound'], want: 0.68, name: 'In and out', brief: 'Echo, cut, echo. Three quick changes before anyone gets comfortable.', goals: [GOAL.avg(66), GOAL.time(240), GOAL.avg(86)] },
  { id: 'l45', room: 4, type: 'set', mixes: 2, techs: ['swap', 'echo'], tech: 'swap', help: 'light', sync: true, autoload: true, decks: ['glass-hour', 'side-street', 'polar-morning'], want: 0.84, name: 'Two-step', brief: 'House into UK garage into trance. The garage kick skips, so follow the snare on 2 and 4.', goals: [GOAL.avg(66), GOAL.part('phrase', 90, 'Phrasing'), GOAL.each(80)] },
  // 5 Warehouse
  { id: 'l35', room: 5, type: 'drill', drill: 'loop', takes: 3, name: 'Catch the loop', brief: 'In on the 1, out on the 1. A loop caught late limps. Three takes.', goals: DRILL() },
  { id: 'l16', room: 5, type: 'mix', tech: 'loop', help: 'full', sync: true, decks: ['glass-hour', 'long-way-up'], name: 'Loop and layer', brief: 'Freeze eight beats of the old song and build the new one on top.', goals: [GOAL.score(68), GOAL.moves(80), GOAL.score(88)] },
  { id: 'l17', room: 5, type: 'mix', tech: 'swap', help: 'light', sync: false, ears: true, decks: ['desert-radio', 'night-swim'], name: 'Lights out', brief: 'The screens die. No waveforms, no beat meter. You have your ears.', goals: [GOAL.score(60), GOAL.score(75), GOAL.part('beat', 85, 'Beatmatch')] },
  { id: 'l36', room: 5, type: 'set', mixes: 3, techs: ['swap', 'filter', 'loop'], tech: 'swap', help: 'light', sync: true, autoload: true, decks: ['front-left', 'northbound', 'glass-hour', 'concrete-disco'], want: 0.79, name: 'Full toolbox', brief: 'Bass swap, filter fade, loop. Three tools, one after another.', goals: [GOAL.avg(68), GOAL.crowd(74), GOAL.avg(86)] },
  { id: 'l18', room: 5, type: 'set', mixes: 4, tech: 'swap', help: 'light', sync: true, decks: ['desert-radio', 'night-swim'], want: [0.62, 0.7, 0.8, 0.9], name: 'Peak hour', brief: 'Four blends, your songs. Each one hotter than the last.', goals: [GOAL.avg(68), GOAL.pick(65), GOAL.crowd(80)] },
  { id: 'l46', room: 5, type: 'set', mixes: 2, techs: ['cut', 'swap'], tech: 'cut', help: 'light', sync: true, autoload: true, decks: ['polar-morning', 'iron-garden', 'redline'], want: 0.97, name: 'Into the red', brief: '138, 144, 150 BPM. Everything comes sooner than you think, so move early.', goals: [GOAL.avg(66), GOAL.moves(80), GOAL.avg(85)] },
  // 6 Beach
  { id: 'l19', room: 6, type: 'set', mixes: 3, tech: 'swap', help: 'light', sync: true, decks: ['night-swim', 'desert-radio'], want: [0.55, 0.4, 0.75], ask: true, name: 'Read the crowd', brief: 'They will tell you what they want. Find the song that gives it to them.', goals: [GOAL.avg(68), GOAL.pick(75), GOAL.floor(45)] },
  { id: 'l37', room: 6, type: 'set', mixes: 2, tech: 'long', help: 'light', sync: true, autoload: true, decks: ['glass-hour', 'long-way-up', 'thousand-lamps'], want: 0.86, name: 'Hands to the sky', brief: 'Big melodic trance, two long blends. The drop lands on your bass swap.', goals: [GOAL.avg(68), GOAL.crowd(76), GOAL.avg(86)] },
  { id: 'l20', room: 6, type: 'set', mixes: 2, tech: 'long', help: 'light', sync: false, decks: ['last-light', 'low-tide'], want: 0.48, name: 'The long sunrise', brief: 'Two long blends by hand, both songs singing the whole way.', goals: [GOAL.avg(68), GOAL.beats(60), GOAL.avg(84)] },
  { id: 'l38', room: 6, type: 'set', mixes: 2, tech: 'swap', help: 'light', sync: true, ears: true, autoload: true, decks: ['kite-season', 'night-swim', 'red-eye'], want: 0.66, name: 'Eyes closed', brief: 'No waveforms for two whole blends. Count, listen, move.', goals: [GOAL.avg(66), GOAL.moves(78), GOAL.avg(84)] },
  { id: 'l21', room: 6, type: 'set', mixes: 4, tech: 'swap', help: 'none', sync: false, decks: ['salt-air', 'desert-radio'], want: [0.6, 0.65, 0.7, 0.75], name: 'Just you', brief: 'No sync and no guide. Four blends. This is DJing.', goals: [GOAL.avg(68), GOAL.floor(40), GOAL.avg(82)] },
  { id: 'l47', room: 6, type: 'mix', tech: 'swap', help: 'light', sync: true, decks: ['rain-on-glass', 'falling-upwards'], name: 'Rolling in', brief: 'Drum and bass at 174. The beats fly by. Count the snares, two to a bar, and stay calm.', goals: [GOAL.score(66), GOAL.moves(80), GOAL.score(88)] },
  // 7 Main stage
  { id: 'l22', room: 7, type: 'set', mixes: 3, help: 'none', sync: true, decks: ['low-tide', 'salt-air'], want: [0.5, 0.6, 0.72], name: 'Warm up the field', brief: 'Gates are open. Build it slowly and leave room for the headliner. That is you, later.', goals: [GOAL.avg(70), GOAL.pick(72), GOAL.avg(85)] },
  { id: 'l39', room: 7, type: 'set', mixes: 4, techs: ['cut', 'echo', 'loop', 'cut'], tech: 'cut', help: 'light', sync: true, autoload: true, decks: ['red-eye', 'northbound', 'concrete-disco', 'switchback', 'overtime'], want: 0.88, name: 'Festival slot', brief: 'Four quick changes and the clock is running. Cut, echo, loop, cut.', goals: [GOAL.avg(70), GOAL.time(330), GOAL.avg(88)] },
  { id: 'l23', room: 7, type: 'set', mixes: 4, help: 'none', sync: true, decks: ['desert-radio', 'night-swim'], want: [0.65, 0.7, 0.8, 0.85], name: 'Show them your range', brief: 'Swap, filter, echo, cut, loop, crossfader, long blend. Use at least three of them.', goals: [GOAL.avg(68), GOAL.techs(3), GOAL.avg(84)] },
  { id: 'l40', room: 7, type: 'set', mixes: 5, help: 'none', sync: true, decks: ['night-swim', 'red-eye'], want: [0.78, 0.6, 0.82, 0.92, 0.98], ask: true, name: 'Twenty thousand opinions', brief: 'They change their mind after every song. Keep up with them for five blends.', goals: [GOAL.avg(70), GOAL.pick(72), GOAL.floor(48)] },
  { id: 'l24', room: 7, type: 'set', mixes: 6, help: 'none', sync: false, decks: ['salt-air', 'desert-radio'], want: [0.6, 0.68, 0.76, 0.85, 0.92, 0.7], name: 'Headline', brief: 'Six blends by hand in front of twenty thousand people. Hold the floor.', goals: [GOAL.avg(72), GOAL.floor(45), GOAL.avg(86)] },
  { id: 'l48', room: 7, type: 'set', mixes: 2, tech: 'swap', help: 'light', sync: true, autoload: true, decks: ['porch-light', 'rain-on-glass', 'falling-upwards'], want: 0.8, name: 'Double time', brief: 'The oldest trick there is: one slow beat is two fast ones. Take 88 BPM straight into 176.', goals: [GOAL.avg(70), GOAL.crowd(80), GOAL.avg(86)] },
];
const RANKS = [[0, 'Bedroom DJ'], [9, 'House party hero'], [26, 'Bar resident'], [44, 'Rooftop regular'], [62, 'Basement favourite'], [80, 'Warehouse headliner'], [98, 'Sunrise selector'], [118, 'Main stage act'], [144, 'Held the floor']];
const TO_OPEN = 3; // levels to pass in a room before the next one opens
const kindOf = L => (L.type === 'lesson' ? 'Lesson' : L.type === 'drill' ? 'Drill' : `${L.mixes || 1} blend${(L.mixes || 1) > 1 ? 's' : ''}`);

// Goal one is the pass mark. The other two only count once it is met.
function gradeLevel(level, run) { const played = run.mixes.length || run.finished; const goals = level.goals.map(g => ({ text: g.text, goal: g, ok: !run.failed && played ? !!g.ok(run) : false, val: g.val && played ? g.val(run) : null })); const pass = goals[0].ok; return { goals, pass, stars: pass ? goals.filter(g => g.ok).length : 0 }; }
// How a goal stands in the middle of a level: on (met so far), off (not yet), lost (cannot be met any more), open (nothing to go by).
function goalNow(g, run, left) { const v = g.val ? g.val(run) : null; if (v == null) return { state: 'open', v }; if (g.ok({ ...run, finished: true })) return { state: 'on', v }; return { state: g.once ? 'lost' : 'off', v }; }
// What the blends still to come have to average for the pass mark.
function needFrom(g, run, total) { const n = run.mixes.length, left = total - n; if (!g.need || g.live || !left) return null; if (!g.avg) return g.need; return Math.max(0, Math.ceil((g.need * total - total / 2 - run.mixes.reduce((a, m) => a + m.score, 0)) / left)); }

const career = {
  all: () => store.get('levels', {}),
  stars(i) { const r = LEVELS[i] && this.all()[LEVELS[i].id]; return r ? r.s : 0; },
  best(i) { const r = LEVELS[i] && this.all()[LEVELS[i].id]; return r ? r.b : 0; },
  inRoom: r => LEVELS.map((l, i) => i).filter(i => LEVELS[i].room === r),
  passedIn(r) { return this.inRoom(r).filter(i => this.stars(i)).length; },
  // Three passes open the next room. Inside a room the levels open one after another.
  roomOpen(r) { return store.get('unlock', false) || r === 0 || this.passedIn(r - 1) >= TO_OPEN || this.passedIn(r) > 0; },
  open(i) { return store.get('unlock', false) || this.stars(i) > 0 || (i > 0 && LEVELS[i - 1].room === LEVELS[i].room ? this.stars(i - 1) > 0 : this.roomOpen(LEVELS[i].room)); },
  next() { const i = LEVELS.findIndex((l, i) => !this.stars(i) && this.open(i)); return i < 0 ? LEVELS.length - 1 : i; },
  // Where to go after level i: the next one that is open.
  after(i) { for (let k = i + 1; k < LEVELS.length; k++) if (this.open(k)) return k; return null; },
  total() { return LEVELS.reduce((a, l, i) => a + this.stars(i), 0); },
  passed() { return LEVELS.filter((l, i) => this.stars(i)).length; },
  rank() { const n = this.total(); return RANKS.filter(r => n >= r[0]).at(-1)[1]; },
  save(i, stars, score) { const a = this.all(), id = LEVELS[i].id, was = a[id] || { s: 0, b: 0 }, first = !was.s && stars > 0, nr = LEVELS[i].room + 1, shut = nr < 8 && !this.roomOpen(nr); a[id] = { s: Math.max(was.s, stars), b: Math.max(was.b, score) }; store.set('levels', a); return { first, better: stars > was.s, was: was.b, newRoom: shut && this.roomOpen(nr) ? nr : null }; },
};
