// The climb: 24 levels through eight rooms. Data and scoring only, no DOM.
//  lesson  a hands-on lesson from lessons.js
//  mix     one guided transition with a set technique
//  set     several transitions in a row
// help: full = moves, ghosts and count-in; light = moves only; none = alone.

const avgOf = (a, f) => (a.length ? a.reduce((s, x) => s + f(x), 0) / a.length : 0);
const GOAL = {
  finish: () => ({ text: 'Finish every step', ok: r => r.finished }),
  noskip: n => ({ text: n ? `Skip ${n} step at most` : 'Skip nothing', ok: r => r.finished && r.skips <= n }),
  score: n => ({ text: `Score ${n} or more`, ok: r => avgOf(r.mixes, m => m.score) >= n, now: r => Math.round(avgOf(r.mixes, m => m.score)) }),
  avg: n => ({ text: `Average ${n} or more`, ok: r => avgOf(r.mixes, m => m.score) >= n, now: r => Math.round(avgOf(r.mixes, m => m.score)) }),
  each: n => ({ text: `Every blend ${n} or more`, ok: r => r.mixes.every(m => m.score >= n), now: r => Math.min(...r.mixes.map(m => m.score)) }),
  part: (k, n, name) => ({ text: `${name} ${n} or more`, ok: r => avgOf(r.mixes, m => m.parts[k]) >= n, now: r => Math.round(avgOf(r.mixes, m => m.parts[k])) }),
  moves: n => ({ text: `${n}% of your moves on time`, ok: r => avgOf(r.mixes, m => m.moves ?? 0) >= n, now: r => Math.round(avgOf(r.mixes, m => m.moves ?? 0)) + '%' }),
  beats: n => ({ text: `Overlap for ${n} beats${n >= 60 ? ', twice as long as usual' : ''}`, ok: r => r.mixes.every(m => m.beats >= n), now: r => Math.min(...r.mixes.map(m => m.beats)) }),
  crowd: n => ({ text: `Finish with the crowd at ${n}`, ok: r => r.crowd >= n, now: r => Math.round(r.crowd) }),
  floor: n => ({ text: `Never let the crowd drop under ${n}`, ok: r => r.low >= n, now: r => 'lowest ' + Math.round(r.low) }),
  pick: n => ({ text: `Song choice ${n} or more`, ok: r => avgOf(r.mixes, m => (m.pick ? m.pick.score : 0)) >= n, now: r => Math.round(avgOf(r.mixes, m => (m.pick ? m.pick.score : 0))) }),
  techs: n => ({ text: `Use ${n} different techniques`, ok: r => new Set(r.mixes.map(m => m.tech)).size >= n, now: r => new Set(r.mixes.map(m => m.tech)).size }),
};

const LEVELS = [
  // 0 The bedroom
  { id: 'l1', room: 0, type: 'lesson', lesson: 'hands', name: 'Hands on the gear', brief: 'Touch every control once and hear what it does. Five small steps.', goals: [GOAL.finish(), GOAL.noskip(1), GOAL.noskip(0)] },
  { id: 'l2', room: 0, type: 'lesson', lesson: 'count', name: 'Find the 1', brief: 'House music comes in blocks of 32 beats. Learn to start a song on the first one.', goals: [GOAL.finish(), GOAL.noskip(1), GOAL.noskip(0)] },
  { id: 'l3', room: 0, type: 'mix', tech: 'swap', help: 'full', sync: true, decks: ['night-swim', 'desert-radio'], name: 'Your first blend', brief: 'One song into another. Sync does the tempo, the guide calls the moves, you do the rest.', goals: [GOAL.score(50), GOAL.score(70), GOAL.moves(75)] },
  // 1 House party
  { id: 'l4', room: 1, type: 'lesson', lesson: 'tempo', name: 'Match the tempo', brief: 'Sync is off. Bring two songs to the same speed with the slider.', goals: [GOAL.finish(), GOAL.noskip(1), GOAL.noskip(0)] },
  { id: 'l5', room: 1, type: 'lesson', lesson: 'nudge', name: 'Lock the beat', brief: 'Two kicks a hair apart sound like a galloping horse. Push the jog until they are one.', goals: [GOAL.finish(), GOAL.noskip(1), GOAL.noskip(0)] },
  { id: 'l6', room: 1, type: 'mix', tech: 'swap', help: 'full', sync: false, decks: ['salt-air', 'desert-radio'], name: 'All by hand', brief: 'The same blend with no sync. Match, start on the 1, lock it in, then bring it up.', goals: [GOAL.score(50), GOAL.part('beat', 75, 'Beatmatch'), GOAL.score(82)] },
  // 2 The back bar
  { id: 'l7', room: 2, type: 'lesson', lesson: 'bass', name: 'Trade the bass', brief: 'Two basslines at once turn to mud. Swap them in one move, right on the 1.', goals: [GOAL.finish(), GOAL.noskip(1), GOAL.noskip(0)] },
  { id: 'l8', room: 2, type: 'mix', tech: 'filter', help: 'full', sync: true, decks: ['last-light', 'low-tide'], name: 'Filter fade', brief: 'Thin the old song until only the fizz is left. Then drop the new one in.', goals: [GOAL.score(60), GOAL.moves(75), GOAL.score(84)] },
  { id: 'l9', room: 2, type: 'set', mixes: 2, tech: 'swap', help: 'light', sync: true, autoload: true, decks: ['low-tide', 'salt-air', 'desert-radio'], want: 0.52, name: 'Two for the regulars', brief: 'Two blends in a row. Keep them off their phones.', goals: [GOAL.avg(62), GOAL.crowd(60), GOAL.each(76)] },
  // 3 Rooftop
  { id: 'l10', room: 3, type: 'lesson', lesson: 'key', name: 'Songs that sing together', brief: 'Pick a song whose key fits and hold both melodies for 32 beats.', goals: [GOAL.finish(), GOAL.noskip(1), GOAL.noskip(0)] },
  { id: 'l11', room: 3, type: 'mix', tech: 'long', help: 'full', sync: true, decks: ['low-tide', 'salt-air'], name: 'Golden hour', brief: 'A blend so long nobody can say when the song changed.', goals: [GOAL.score(64), GOAL.beats(60), GOAL.score(86)] },
  { id: 'l12', room: 3, type: 'set', mixes: 3, tech: 'swap', help: 'light', sync: true, autoload: true, decks: ['last-light', 'low-tide', 'salt-air', 'desert-radio'], want: 0.5, name: 'Sunset set', brief: 'Three blends while the sun goes down. Warm, slow, no sharp edges.', goals: [GOAL.avg(66), GOAL.floor(35), GOAL.avg(80)] },
  // 4 Basement
  { id: 'l13', room: 4, type: 'mix', tech: 'echo', help: 'full', sync: true, decks: ['desert-radio', 'night-swim'], name: 'Echo out', brief: 'One button on the last beat, and the old song dissolves into the walls.', goals: [GOAL.score(66), GOAL.moves(80), GOAL.score(86)] },
  { id: 'l14', room: 4, type: 'mix', tech: 'cut', help: 'full', sync: true, decks: ['night-swim', 'glass-hour'], name: 'Cut on the drop', brief: 'No blend. One flick of the crossfader, dead on the 1.', goals: [GOAL.score(66), GOAL.part('phrase', 95, 'Phrasing'), GOAL.score(92)] },
  { id: 'l15', room: 4, type: 'set', mixes: 2, tech: 'swap', help: 'light', sync: false, autoload: true, decks: ['salt-air', 'desert-radio', 'night-swim'], want: 0.6, name: 'No sync downstairs', brief: 'The sync button is taped over. Two blends by hand.', goals: [GOAL.avg(64), GOAL.part('beat', 80, 'Beatmatch'), GOAL.each(80)] },
  // 5 Warehouse
  { id: 'l16', room: 5, type: 'mix', tech: 'loop', help: 'full', sync: true, decks: ['glass-hour', 'long-way-up'], name: 'Loop and layer', brief: 'Freeze eight beats of the old song and build the new one on top.', goals: [GOAL.score(68), GOAL.moves(80), GOAL.score(88)] },
  { id: 'l17', room: 5, type: 'mix', tech: 'swap', help: 'light', sync: false, ears: true, decks: ['desert-radio', 'night-swim'], name: 'Lights out', brief: 'The screens die. No waveforms, no beat meter. You have your ears.', goals: [GOAL.score(60), GOAL.score(75), GOAL.part('beat', 85, 'Beatmatch')] },
  { id: 'l18', room: 5, type: 'set', mixes: 4, tech: 'swap', help: 'light', sync: true, decks: ['desert-radio', 'night-swim'], want: [0.62, 0.7, 0.8, 0.9], name: 'Peak hour', brief: 'Four blends, and you choose every song from here on. Each one hotter than the last.', goals: [GOAL.avg(68), GOAL.pick(65), GOAL.crowd(80)] },
  // 6 Beach
  { id: 'l19', room: 6, type: 'set', mixes: 3, tech: 'swap', help: 'light', sync: true, decks: ['night-swim', 'desert-radio'], want: [0.55, 0.4, 0.75], ask: true, name: 'Read the crowd', brief: 'They will tell you what they want. Find the song that gives it to them.', goals: [GOAL.avg(68), GOAL.pick(75), GOAL.floor(45)] },
  { id: 'l20', room: 6, type: 'set', mixes: 2, tech: 'long', help: 'light', sync: false, decks: ['last-light', 'low-tide'], want: 0.48, name: 'The long sunrise', brief: 'Two long blends by hand, both songs singing the whole way.', goals: [GOAL.avg(68), GOAL.beats(60), GOAL.avg(84)] },
  { id: 'l21', room: 6, type: 'set', mixes: 4, tech: 'swap', help: 'none', sync: false, decks: ['salt-air', 'desert-radio'], want: [0.6, 0.65, 0.7, 0.75], name: 'Just you', brief: 'No sync and no guide. Four blends. This is DJing.', goals: [GOAL.avg(68), GOAL.floor(40), GOAL.avg(82)] },
  // 7 Main stage
  { id: 'l22', room: 7, type: 'set', mixes: 3, help: 'none', sync: true, decks: ['low-tide', 'salt-air'], want: [0.5, 0.6, 0.72], name: 'Warm up the field', brief: 'Gates are open. Build it slowly and leave room for the headliner. That is you, later.', goals: [GOAL.avg(70), GOAL.pick(72), GOAL.avg(85)] },
  { id: 'l23', room: 7, type: 'set', mixes: 4, help: 'none', sync: true, decks: ['desert-radio', 'night-swim'], want: [0.65, 0.7, 0.8, 0.85], name: 'Show them your range', brief: 'Swap, filter, echo, cut, loop, long blend. Use at least three of them.', goals: [GOAL.avg(68), GOAL.techs(3), GOAL.avg(84)] },
  { id: 'l24', room: 7, type: 'set', mixes: 6, help: 'none', sync: false, decks: ['salt-air', 'desert-radio'], want: [0.6, 0.68, 0.76, 0.85, 0.92, 0.7], name: 'Headline', brief: 'Six blends by hand in front of twenty thousand people. Hold the floor.', goals: [GOAL.avg(72), GOAL.floor(45), GOAL.avg(86)] },
];
const RANKS = [[0, 'Bedroom DJ'], [6, 'House party hero'], [15, 'Bar resident'], [24, 'Rooftop regular'], [33, 'Basement favourite'], [42, 'Warehouse headliner'], [51, 'Sunrise selector'], [60, 'Main stage act'], [72, 'Held the floor']];

// Goal one is the pass mark. The other two only count once it is met.
function gradeLevel(level, run) { const goals = level.goals.map(g => ({ text: g.text, ok: !run.failed && (run.mixes.length || run.finished) ? !!g.ok(run) : false, now: g.now && run.mixes.length ? g.now(run) : null })); const pass = goals[0].ok; return { goals, pass, stars: pass ? goals.filter(g => g.ok).length : 0 }; }

const career = {
  all: () => store.get('levels', {}),
  stars(i) { const r = this.all()[LEVELS[i].id]; return r ? r.s : 0; },
  best(i) { const r = this.all()[LEVELS[i].id]; return r ? r.b : 0; },
  open(i) { return store.get('unlock', false) || i === 0 || this.stars(i - 1) > 0 || this.stars(i) > 0; },
  roomOpen(r) { return LEVELS.some((l, i) => l.room === r && this.open(i)); },
  next() { const i = LEVELS.findIndex((l, i) => !this.stars(i)); return i < 0 ? LEVELS.length - 1 : i; },
  total() { return LEVELS.reduce((a, l, i) => a + this.stars(i), 0); },
  passed() { return LEVELS.filter((l, i) => this.stars(i)).length; },
  rank() { const n = this.total(); return RANKS.filter(r => n >= r[0]).at(-1)[1]; },
  save(i, stars, score) { const a = this.all(), id = LEVELS[i].id, was = a[id] || { s: 0, b: 0 }, first = !was.s && stars > 0; a[id] = { s: Math.max(was.s, stars), b: Math.max(was.b, score) }; store.set('levels', a); return { first, better: stars > was.s, newRoom: first && LEVELS[i + 1] && LEVELS[i + 1].room !== LEVELS[i].room ? LEVELS[i + 1].room : null }; },
};
