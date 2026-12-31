// Starter tracks: thirty original tunes from 88 to 176 BPM, mostly house, tropical, melodic and trance,
// rendered on the fly so there is something loud to mix before any music is imported.

const CH = { m: [0, 3, 7], M: [0, 4, 7], m7: [0, 3, 7, 10], M7: [0, 4, 7, 11], s2: [0, 2, 7], a9: [0, 4, 7, 14], m9: [0, 3, 7, 14] };

// A song is a list of sections, eight bars each, so every change lands on a phrase.
// Layers: k kick  c clap  h hats  o open hat  y ride  p percussion  b bass  s chords  u big chords
//         d pad  a arp  l hook  v vocal chops  m chords and arp muffled  R build  w impact (a drop starts here)
const FORMS = {
  beach: ['khp', 'khpcb', 'khpcobsm', 'khpcobsa', 'dalvR', 'kchopbslw', 'kchopbslva', 'kchpbv', 'dlsR', 'kchopbsluvw', 'kchoypbsluva', 'khpcobs', 'khpcb', 'khp'],
  club: ['khp', 'khpb', 'khpcobsm', 'khpcobav', 'dlasvR', 'kchopbsvw', 'kchoypbslva', 'kchpba', 'dlasR', 'kchopbslvuw', 'kchoypbslvua', 'khpcoba', 'khpcb', 'khp'],
  peak: ['khp', 'khpcb', 'khpcobsm', 'khpcoba', 'dlasuR', 'kchobsulw', 'kchoypbsula', 'khcpba', 'dlasuR', 'kchobsulvw', 'kchoypbsulva', 'khpcoba', 'khpcb', 'khp'],
  slow: ['khp', 'khpcb', 'khpcbsm', 'dalvR', 'kchopbslw', 'kchopbslva', 'dlsvR', 'kchopbsluvw', 'kchopbsluva', 'khpcobs', 'khpcb', 'khp'],
  mid: ['khp', 'khpb', 'khpcobsm', 'khpcobav', 'dlasvR', 'kchopbslvw', 'kchoypbsva', 'dlasR', 'kchopbslvuw', 'kchoypbslvua', 'khpcoba', 'khpcb', 'khp'],
  fast: ['kh', 'khp', 'khpcb', 'khpcobsm', 'khpcobav', 'dlas', 'dlasvR', 'kchobslvw', 'kchoybslva', 'kchobsv', 'kchoybsa', 'dlas', 'dlasuR', 'kchobslvuw', 'kchoybslvua', 'khpcobsa', 'khpcb', 'kh'],
  tool: ['khp', 'khpb', 'khpcobv', 'khpcobsm', 'psalvR', 'kchopbsvw', 'kchoypbslv', 'khpcob', 'psalvR', 'kchoypbslvw', 'kchoypbslvua', 'khpcob', 'khpb', 'khp'],
};
// Drum patterns that are not a plain four to the floor. x full, digits softer, g a ghost note.
const GROOVES = {
  boom: { k: ['x.....x...x.....', 'x..x..x...x....7'], c: ['....x.......x...', '....x.......x..g'], h: 'x3x5x3x5x3x5x3x6', o: '..............x.', snare: 'snap', pump: 0.55, half: true },
  dembow: { k: ['x...x...x...x...'], c: ['...x..x....x..x.', '...x..x....x..xg'], h: '5.5.x.5.5.5.x.5.', o: '..x.......x.....', snare: 'slap' },
  trop: { k: ['x..x....x..x....', 'x..x....x.x..x..'], c: ['....x.......x...', '....x..g....x.g.'], h: 'x.5.x.5.x.5.x.55', o: '..x...x...x...x.', snare: 'snap', pump: 0.4 },
  disco: { k: ['x...x...x...x...'], c: ['....x.......x...', '....x..g....x..g'], h: 'x5x5x5x5x5x5x5x5', o: '..x...x...x...x.', snare: 'fat' },
  afro: { k: ['x...x...x...x...', 'x...x...x..5x...'], c: ['....g..g....g..x', '....g..g..g.x...'], h: '3.x43.x43.x43.x5', o: '..x.......x.....', snare: 'rim', drums: true },
  twostep: { k: ['x.........x.....', 'x......7..x..6..'], c: ['....x..g....x...', '....x..g.g..x..g'], h: '5.x35.x45.x35.x5', o: '..x.......x...x.', snare: 'slap', pump: 0.5 },
  dnb: { k: ['x.........x.....', 'x.........x..6..'], c: ['....x..g.g..x...', '....x..g.g..x..g'], h: 'x.7.x.7.x.7.x.75', o: '..x.......x.....', snare: 'fat', pump: 0.5, half: true },
};
// chop: vocal notes over two bars as [step, note, length, vowel]. hook: over four bars as [step, note, length].
// bassline, 16 steps: 0 root, 7 fifth, o octave, 3 minor third, t flat seventh, - hold.
const STARTERS = [
  { id: 'low-tide', title: 'Low Tide', genre: 'Tropical house', bpm: 118, pc: 0, minor: false, energy: 0.42, seed: 3, swing: 0.1, form: 'beach', kick: 'deep',
    prog: [[0, 'M7'], [9, 'm7'], [5, 'M7'], [7, 'M']], arp: 'marimba', arpPat: '0..2.1..3..2.1..', lead: 'steel', dub: 'flute', chord: 'pluck', riff: 'x..x..x...x.x...', bass: 'sub', line: '0-....0-..7-0-o.',
    hook: [[0, 16, 2], [3, 19, 2], [6, 21, 2], [8, 19, 4], [12, 16, 2], [14, 14, 2], [16, 12, 3], [19, 16, 3], [22, 19, 6], [32, 21, 2], [35, 19, 2], [38, 17, 2], [40, 21, 4], [44, 19, 4], [48, 19, 3], [51, 23, 3], [54, 26, 4], [58, 23, 6]], chop: [[2, 7, 1, 'a'], [5, 9, 2, 'o'], [12, 12, 2, 'a'], [18, 7, 1, 'a'], [21, 4, 2, 'o'], [26, 7, 3, 'a']] },
  { id: 'last-light', title: 'Last Light', genre: 'Deep house', bpm: 119, pc: 2, minor: true, energy: 0.38, seed: 9, swing: 0.14, form: 'beach', kick: 'deep',
    prog: [[0, 'm9'], [8, 'M7'], [3, 'M7'], [10, 'a9']], arp: 'keys', arpPat: '0..1..2...1.3...', lead: 'keys', dub: 'vox', chord: 'keys', riff: 'x..x......x..x..', bass: 'sub', line: '0-..0-.7..0-..t-',
    hook: [[0, 14, 3], [3, 12, 3], [6, 7, 6], [16, 12, 3], [19, 10, 3], [22, 8, 6], [32, 10, 3], [35, 7, 3], [38, 3, 6], [48, 5, 3], [51, 7, 3], [54, 10, 8]], chop: [[4, 7, 3, 'o'], [14, 10, 2, 'a'], [20, 7, 3, 'o'], [28, 0, 3, 'o']] },
  { id: 'salt-air', title: 'Salt Air', genre: 'Tropical house', bpm: 120, pc: 7, minor: false, energy: 0.52, seed: 5, swing: 0.08, form: 'beach', kick: 'punch',
    prog: [[5, 'M7'], [7, 'M'], [9, 'm7'], [0, 'M']], arp: 'pluck', arpPat: '0.2.1.3.0.2.3.1.', lead: 'steel', dub: 'pluck', chord: 'super', riff: 'x..x..x.x..x..x.', bass: 'sub', line: '..0-..0-..0-.o7.',
    hook: [[0, 12, 2], [2, 16, 2], [4, 19, 4], [10, 16, 2], [12, 14, 4], [16, 14, 2], [18, 19, 2], [20, 21, 4], [26, 19, 2], [28, 14, 4], [32, 19, 2], [34, 16, 2], [36, 12, 4], [42, 14, 2], [44, 16, 4], [48, 19, 3], [51, 16, 3], [54, 12, 6], [60, 14, 4]], chop: [[0, 12, 1, 'a'], [3, 12, 1, 'a'], [6, 16, 2, 'e'], [14, 14, 2, 'o'], [19, 12, 1, 'a'], [22, 11, 3, 'o']] },
  { id: 'desert-radio', title: 'Desert Radio', genre: 'Melodic house', bpm: 121, pc: 4, minor: true, energy: 0.6, seed: 12, swing: 0.05, form: 'club', kick: 'punch',
    prog: [[0, 'm7'], [0, 'm7'], [8, 'M7'], [10, 's2']], arp: 'pluck', arpPat: '0.0.2.0.3.0.2.1.', lead: 'vox', dub: 'saw', chord: 'super', riff: '..x..x....x..x..', bass: 'saw', line: '..0-..00..0-..0o',
    hook: [[4, 7, 4], [10, 10, 2], [12, 12, 6], [20, 10, 4], [26, 7, 2], [28, 10, 4], [36, 12, 4], [42, 15, 2], [44, 12, 6], [52, 10, 4], [58, 7, 4]], chop: [[3, 7, 1, 'e'], [6, 7, 1, 'a'], [11, 10, 2, 'o'], [19, 7, 1, 'e'], [22, 12, 2, 'a'], [27, 10, 3, 'o']] },
  { id: 'night-swim', title: 'Night Swim', genre: 'Melodic house', bpm: 122, pc: 9, minor: true, energy: 0.66, seed: 7, swing: 0.03, form: 'club', kick: 'punch',
    prog: [[0, 'm9'], [8, 'M7'], [3, 'a9'], [10, 's2']], arp: 'pluck', arpPat: '0.1.2.3.2.1.2.3.', lead: 'lead', dub: 'bell', chord: 'super', riff: 'x..x..x..x..x.x.', bass: 'saw', line: '..0-..0-..0-..7o',
    hook: [[0, 12, 6], [6, 15, 6], [12, 14, 4], [16, 12, 6], [22, 8, 6], [28, 7, 4], [32, 7, 6], [38, 10, 6], [44, 12, 4], [48, 14, 8], [56, 10, 8]], chop: [[2, 12, 2, 'a'], [8, 15, 1, 'e'], [11, 14, 2, 'a'], [18, 12, 2, 'a'], [24, 10, 1, 'e'], [27, 7, 3, 'o']] },
  { id: 'glass-hour', title: 'Glass Hour', genre: 'Progressive house', bpm: 124, pc: 11, minor: true, energy: 0.76, seed: 21, swing: 0, form: 'peak', kick: 'punch',
    prog: [[0, 'm7'], [3, 'M'], [8, 'M7'], [10, 'M']], arp: 'pluck', arpPat: '0123120321302132', lead: 'lead', dub: 'bell', chord: 'super', riff: 'x..x..x..x..x.x.', bass: 'saw', line: '.000.000.000.00o',
    hook: [[0, 19, 3], [3, 17, 3], [6, 15, 4], [12, 14, 4], [16, 15, 6], [24, 10, 6], [32, 12, 3], [35, 14, 3], [38, 15, 6], [48, 17, 6], [54, 14, 6], [60, 10, 4]], chop: [[0, 7, 2, 'a'], [6, 10, 2, 'a'], [14, 12, 2, 'e'], [22, 10, 2, 'a'], [28, 7, 3, 'o']] },
  { id: 'long-way-up', title: 'Long Way Up', genre: 'Progressive house', bpm: 126, pc: 2, minor: false, energy: 0.88, seed: 33, swing: 0, form: 'peak', kick: 'hard',
    prog: [[9, 'm7'], [5, 'M7'], [0, 'M'], [7, 'M']], arp: 'saw', arpPat: '0213021302130213', lead: 'lead', dub: 'pluck', chord: 'super', riff: 'x.xx.xx.x.xx.xx.', bass: 'saw', line: '.000.000.000.0o0',
    hook: [[0, 16, 6], [6, 19, 6], [12, 21, 4], [16, 21, 8], [24, 19, 4], [28, 17, 4], [32, 16, 6], [38, 19, 6], [44, 24, 4], [48, 23, 8], [56, 19, 8]], chop: [[4, 12, 2, 'a'], [12, 16, 3, 'a'], [20, 14, 2, 'e'], [28, 7, 3, 'o']] },
  { id: 'switchback', title: 'Switchback', genre: 'Tech house', bpm: 126, pc: 6, minor: true, energy: 0.92, seed: 41, swing: 0.12, form: 'tool', kick: 'hard',
    prog: [[0, 'm7'], [0, 'm7'], [0, 'm7'], [10, 's2']], arp: 'acid', arpPat: '0..0..2..0..3.0.', lead: 'stab', dub: 'vox', chord: 'stab', riff: '...x..x....x.x..', bass: 'growl', line: '0.0..0.o..3.0.t.',
    hook: [[4, 7, 1], [7, 7, 1], [10, 10, 2], [20, 7, 1], [23, 12, 1], [26, 10, 2], [36, 7, 1], [39, 7, 1], [42, 10, 2], [52, 15, 1], [55, 12, 1], [58, 10, 3]], chop: [[2, 7, 1, 'e'], [4, 7, 2, 'a'], [14, 10, 1, 'e'], [18, 7, 1, 'e'], [20, 7, 2, 'a'], [29, 3, 2, 'o']] },
  // ten more
  { id: 'bonfire', title: 'Bonfire', genre: 'Tropical house', bpm: 120, pc: 5, minor: false, energy: 0.56, seed: 14, swing: 0.08, form: 'beach', kick: 'punch',
    prog: [[9, 'm7'], [5, 'M7'], [0, 'M'], [7, 'M']], arp: 'marimba', arpPat: '0.1.2..0.1.3..2.', lead: 'steel', dub: 'vox', chord: 'piano', riff: 'x..x..x.....x.x.', bass: 'sub', line: '0-.0..0-..0-.7o.',
    hook: [[0, 9, 2], [2, 12, 2], [4, 16, 3], [8, 14, 2], [10, 12, 2], [12, 9, 4], [16, 9, 2], [18, 12, 2], [20, 17, 3], [24, 16, 2], [26, 14, 2], [28, 12, 4], [32, 12, 2], [34, 16, 2], [36, 19, 3], [40, 21, 2], [42, 19, 2], [44, 16, 4], [48, 14, 3], [51, 11, 3], [54, 14, 6]], chop: [[0, 9, 1, 'a'], [3, 12, 2, 'o'], [8, 9, 1, 'a'], [11, 12, 2, 'e'], [16, 12, 1, 'a'], [19, 16, 2, 'o'], [26, 14, 3, 'a']] },
  { id: 'kite-season', title: 'Kite Season', genre: 'Tropical house', bpm: 122, pc: 0, minor: false, energy: 0.62, seed: 17, swing: 0.06, form: 'beach', kick: 'punch',
    prog: [[0, 'M'], [7, 'M'], [9, 'm7'], [5, 'M7']], arp: 'pluck', arpPat: '0.3.2.1.0.3.2.3.', lead: 'whistle', dub: 'steel', chord: 'super', riff: 'x..x..x..x..x...', bass: 'saw', line: '..0-..0-..0-.07o',
    hook: [[0, 19, 4], [4, 16, 2], [6, 19, 2], [8, 24, 6], [16, 23, 4], [20, 19, 2], [22, 14, 6], [32, 21, 4], [36, 16, 2], [38, 21, 2], [40, 24, 6], [48, 21, 3], [51, 19, 3], [54, 17, 4], [58, 19, 6]], chop: [[2, 12, 2, 'e'], [6, 16, 2, 'a'], [12, 19, 3, 'o'], [18, 14, 2, 'e'], [22, 12, 2, 'a'], [28, 7, 3, 'o']] },
  { id: 'red-eye', title: 'Red Eye', genre: 'Melodic techno', bpm: 123, pc: 9, minor: true, energy: 0.71, seed: 19, swing: 0, form: 'club', kick: 'hard',
    prog: [[0, 'm7'], [0, 'm7'], [8, 'M7'], [7, 'm7']], arp: 'acid', arpPat: '0.30.20.30.20.32', lead: 'saw', dub: 'lead', chord: 'super', riff: 'x.....x...x.....', bass: 'reese', line: '.0-0.0-0.0-0.0-7',
    hook: [[0, 12, 10], [12, 14, 4], [16, 15, 10], [28, 14, 4], [32, 12, 10], [44, 8, 4], [48, 7, 14]], chop: [[6, 0, 3, 'o'], [14, 3, 2, 'a'], [22, 0, 3, 'o']] },
  { id: 'front-left', title: 'Front Left', genre: 'Piano house', bpm: 124, pc: 7, minor: false, energy: 0.74, seed: 23, swing: 0.1, form: 'club', kick: 'punch',
    prog: [[9, 'm7'], [5, 'M7'], [0, 'M'], [7, 'M']], arp: 'organ', arpPat: '0..2..1..3..2.1.', lead: 'vox', dub: 'organ', chord: 'piano', riff: 'x..x..x...x..x.x', bass: 'pick', line: '0..0..o0..0.7.o.',
    hook: [[4, 16, 2], [7, 19, 3], [12, 21, 4], [20, 19, 2], [23, 16, 3], [36, 14, 2], [39, 16, 3], [44, 19, 4], [52, 23, 2], [55, 21, 3], [60, 19, 4]], chop: [[0, 12, 1, 'e'], [2, 12, 1, 'a'], [6, 16, 2, 'a'], [14, 14, 1, 'e'], [18, 12, 1, 'a'], [22, 9, 2, 'o'], [28, 7, 3, 'a']] },
  { id: 'northbound', title: 'Northbound', genre: 'Progressive house', bpm: 124, pc: 4, minor: true, energy: 0.8, seed: 27, swing: 0, form: 'peak', kick: 'punch',
    prog: [[0, 'm'], [3, 'M'], [10, 'M'], [8, 'M7']], arp: 'pluck', arpPat: '0.120.210.120.23', lead: 'lead', dub: 'vox', chord: 'super', riff: 'x..x..x..x..x.xx', bass: 'saw', line: '.0.0.0.0.0.0.0.o',
    hook: [[0, 7, 3], [3, 10, 3], [6, 12, 6], [14, 14, 2], [16, 15, 6], [24, 14, 4], [28, 10, 4], [32, 14, 6], [40, 10, 4], [44, 12, 4], [48, 12, 3], [51, 10, 3], [54, 8, 8]], chop: [[0, 12, 2, 'a'], [10, 10, 2, 'e'], [16, 7, 3, 'o'], [26, 10, 3, 'a']] },
  { id: 'concrete-disco', title: 'Concrete Disco', genre: 'Disco house', bpm: 125, pc: 11, minor: true, energy: 0.83, seed: 29, swing: 0.08, form: 'club', kick: 'punch',
    prog: [[0, 'm7'], [5, 'm7'], [10, 'M'], [3, 'M7']], arp: 'keys', arpPat: '..0..2..1..3..2.', lead: 'strings', dub: 'brass', chord: 'stab', riff: '..x..x....x..xx.', bass: 'pick', line: '0.o.0.o.0.o.7.ot',
    hook: [[0, 14, 2], [2, 15, 2], [4, 19, 6], [12, 17, 4], [16, 15, 2], [18, 17, 2], [20, 20, 6], [28, 19, 4], [32, 17, 2], [34, 15, 2], [36, 14, 6], [44, 10, 4], [48, 14, 3], [51, 15, 3], [54, 19, 8]], chop: [[4, 7, 1, 'a'], [7, 10, 1, 'e'], [10, 7, 2, 'a'], [20, 7, 1, 'a'], [23, 12, 1, 'e'], [26, 10, 3, 'o']] },
  { id: 'bad-weather', title: 'Bad Weather', genre: 'Bass house', bpm: 126, pc: 4, minor: true, energy: 0.86, seed: 31, swing: 0.1, form: 'tool', kick: 'hard',
    prog: [[0, 'm'], [0, 'm'], [3, 'M'], [10, 'M']], arp: 'acid', arpPat: '0.0..3.0..2.0.3.', lead: 'brass', dub: 'stab', chord: 'stab', riff: 'x..x....x..x..x.', bass: 'growl', line: '0..0.0..o.0.3.t.',
    hook: [[0, 12, 2], [3, 12, 2], [6, 15, 3], [10, 12, 2], [14, 10, 2], [16, 12, 3], [32, 12, 2], [35, 12, 2], [38, 17, 3], [42, 15, 2], [46, 14, 2], [48, 10, 5]], chop: [[0, 0, 2, 'o'], [6, 3, 1, 'e'], [8, 0, 2, 'a'], [22, 3, 1, 'e'], [24, -2, 3, 'o']] },
  { id: 'sun-up', title: 'Sun Up', genre: 'Trance', bpm: 127, pc: 9, minor: true, energy: 0.9, seed: 35, swing: 0, form: 'peak', kick: 'hard',
    prog: [[8, 'M7'], [10, 'M'], [0, 'm7'], [3, 'M']], arp: 'saw', arpPat: '0210321032103210', lead: 'lead', dub: 'vox', chord: 'super', riff: 'x.xx.xx.x.xx.xxx', bass: 'saw', line: '.000.000.000.000',
    hook: [[0, 15, 4], [4, 14, 4], [8, 12, 6], [16, 14, 4], [20, 17, 4], [24, 14, 6], [32, 12, 4], [36, 15, 4], [40, 19, 8], [50, 17, 2], [52, 15, 4], [56, 14, 8]], chop: [[0, 12, 3, 'a'], [8, 15, 3, 'a'], [16, 14, 3, 'e'], [24, 10, 4, 'o']] },
  { id: 'thousand-lamps', title: 'A Thousand Lamps', genre: 'Trance', bpm: 128, pc: 2, minor: false, energy: 0.95, seed: 37, swing: 0, form: 'peak', kick: 'hard',
    prog: [[0, 'M'], [7, 'M'], [9, 'm7'], [5, 'M7']], arp: 'saw', arpPat: '0132013201320132', lead: 'lead', dub: 'bell', chord: 'super', riff: 'x.xxx.xxx.xxx.xx', bass: 'saw', line: '.000.000.000.00o',
    hook: [[0, 24, 3], [3, 23, 3], [6, 19, 4], [10, 16, 2], [12, 19, 4], [16, 23, 6], [22, 21, 2], [24, 19, 8], [32, 21, 3], [35, 19, 3], [38, 16, 4], [42, 14, 2], [44, 16, 4], [48, 17, 6], [54, 21, 4], [58, 19, 6]], chop: [[0, 12, 4, 'a'], [8, 16, 4, 'a'], [16, 14, 4, 'o'], [24, 11, 4, 'a']] },
  { id: 'overtime', title: 'Overtime', genre: 'Peak time techno', bpm: 128, pc: 6, minor: true, energy: 0.98, seed: 43, swing: 0, form: 'tool', kick: 'hard',
    prog: [[0, 'm'], [0, 'm'], [8, 'M'], [10, 'M']], arp: 'acid', arpPat: '0.03.02.0.30.320', lead: 'brass', dub: 'saw', chord: 'super', riff: 'x..x..x.........', bass: 'reese', line: '.000.000.000.000',
    hook: [[0, 12, 1], [3, 12, 1], [6, 15, 2], [8, 12, 1], [11, 10, 1], [14, 12, 2], [32, 12, 1], [35, 12, 1], [38, 17, 2], [40, 15, 1], [43, 14, 1], [46, 10, 2], [48, 12, 6]], chop: [[4, 0, 1, 'e'], [12, 0, 1, 'e'], [20, 0, 1, 'e'], [28, 5, 3, 'a']] },
  // Twelve more, from 88 to 176 BPM. Matching tempo moves pitch, about a semitone between
  // neighbours in this list, so each key is chosen to fit the next one after that shift.
  { id: 'porch-light', title: 'Porch Light', genre: 'Downtempo', bpm: 88, pc: 1, minor: true, energy: 0.36, seed: 45, swing: 0.17, form: 'slow', groove: 'boom', kick: 'deep',
    prog: [[0, 'm9'], [5, 'm7'], [8, 'M7'], [10, 'M']], arp: 'guitar', arpPat: '0...2...3.2.1...', lead: 'keys', dub: 'guitar', chord: 'keys', riff: 'x.....x...x.....', bass: 'sub', line: '0-----..0-..7-..', line2: '0-----..0-.7o-7.',
    hook: [[0, 7, 4], [6, 10, 2], [8, 12, 6], [16, 15, 4], [22, 14, 2], [24, 12, 6], [32, 8, 4], [38, 12, 2], [40, 15, 6], [48, 14, 4], [54, 12, 2], [56, 10, 8]], chop: [[2, 12, 2, 'o'], [6, 10, 2, 'a'], [14, 7, 2, 'o'], [20, 12, 2, 'o'], [24, 15, 2, 'a'], [28, 12, 3, 'o']] },
  { id: 'calle-larga', title: 'Calle Larga', genre: 'Reggaeton', bpm: 92, pc: 9, minor: true, energy: 0.52, seed: 47, swing: 0.03, form: 'slow', groove: 'dembow', kick: 'punch',
    prog: [[0, 'm7'], [8, 'M7'], [3, 'M'], [10, 'M']], arp: 'pluck', arpPat: '..0..2..1..3..2.', lead: 'whistle', dub: 'guitar', chord: 'guitar', riff: 'x..x..x.x..x..x.', bass: 'sub', line: '0--.0-..0--.7-..', line2: '0--.0-..0--.7-o.',
    hook: [[0, 12, 2], [3, 15, 2], [6, 14, 2], [8, 12, 3], [12, 10, 3], [16, 12, 2], [19, 8, 2], [22, 10, 2], [24, 12, 6], [32, 15, 2], [35, 19, 2], [38, 17, 2], [40, 15, 3], [44, 14, 3], [48, 14, 2], [51, 10, 2], [54, 12, 2], [56, 14, 6]], chop: [[0, 7, 1, 'a'], [3, 7, 1, 'e'], [6, 10, 2, 'a'], [11, 7, 1, 'e'], [14, 5, 2, 'o'], [19, 3, 1, 'a'], [22, 7, 2, 'o'], [27, 10, 1, 'e'], [30, 7, 2, 'a']] },
  { id: 'second-sunrise', title: 'Second Sunrise', genre: 'Tropical pop', bpm: 96, pc: 1, minor: false, energy: 0.47, seed: 49, swing: 0.06, form: 'slow', groove: 'trop', kick: 'deep',
    prog: [[0, 'M'], [9, 'm7'], [5, 'M7'], [7, 'M']], arp: 'marimba', arpPat: '0.2..1.3..2.1.2.', lead: 'steel', dub: 'guitar', chord: 'pluck', riff: 'x..x..x...x..x..', bass: 'sub', line: '0-.0-...0-.0-.7.', line2: '0-.0-...0-.0-7o.',
    hook: [[0, 16, 3], [3, 14, 3], [6, 12, 4], [12, 7, 2], [14, 9, 2], [16, 12, 3], [19, 16, 3], [22, 14, 2], [24, 12, 6], [32, 17, 3], [35, 16, 3], [38, 12, 4], [44, 9, 2], [46, 12, 2], [48, 14, 3], [51, 11, 3], [54, 7, 2], [56, 14, 8]], chop: [[2, 7, 1, 'a'], [4, 9, 2, 'o'], [8, 12, 3, 'a'], [18, 9, 1, 'a'], [20, 7, 2, 'o'], [24, 4, 3, 'a'], [29, 7, 2, 'e']] },
  { id: 'heat-haze', title: 'Heat Haze', genre: 'Moombahton', bpm: 102, pc: 11, minor: true, energy: 0.69, seed: 51, swing: 0.02, form: 'mid', groove: 'dembow', kick: 'hard',
    prog: [[0, 'm'], [0, 'm'], [8, 'M'], [10, 'M']], arp: 'acid', arpPat: '0..0..2..0..1.2.', lead: 'brass', dub: 'stab', chord: 'stab', riff: 'x..x..x...x..x..', bass: 'growl', line: '0--0--0-..0-7-o-',
    hook: [[0, 12, 2], [3, 12, 2], [6, 15, 2], [8, 12, 2], [11, 10, 2], [14, 7, 2], [16, 12, 2], [19, 12, 2], [22, 17, 2], [24, 15, 3], [28, 14, 3], [32, 12, 2], [35, 12, 2], [38, 15, 2], [40, 20, 3], [44, 19, 3], [48, 17, 2], [51, 14, 2], [54, 10, 2], [56, 14, 6]], chop: [[2, 0, 1, 'e'], [6, 3, 1, 'e'], [8, 0, 2, 'a'], [18, 0, 1, 'e'], [22, 3, 1, 'e'], [24, 7, 3, 'o']] },
  { id: 'roller-queen', title: 'Roller Queen', genre: 'Disco', bpm: 108, pc: 0, minor: true, energy: 0.63, seed: 53, swing: 0.07, form: 'mid', groove: 'disco', kick: 'punch',
    prog: [[8, 'M7'], [7, 'm7'], [0, 'm7'], [0, 'm7']], arp: 'funk', arpPat: '0.22.023.0.22.12', lead: 'strings', dub: 'brass', chord: 'piano', riff: 'x.....x.....x.x.', bass: 'pick', line: '0-o.0.o.0-o.7.o.', line2: '0-o.0.o.0.7.o.7.',
    hook: [[0, 19, 3], [3, 17, 1], [4, 15, 6], [12, 12, 4], [16, 14, 3], [19, 12, 1], [20, 10, 6], [28, 7, 4], [32, 12, 3], [35, 14, 1], [36, 15, 4], [42, 14, 2], [44, 12, 4], [48, 10, 3], [51, 7, 1], [52, 12, 8]], chop: [[4, 7, 1, 'a'], [7, 10, 1, 'a'], [10, 12, 2, 'e'], [20, 7, 1, 'a'], [23, 10, 1, 'a'], [26, 7, 3, 'o']] },
  { id: 'dust-and-gold', title: 'Dust and Gold', genre: 'Afro house', bpm: 113, pc: 8, minor: true, energy: 0.51, seed: 55, swing: 0.09, form: 'club', groove: 'afro', kick: 'deep',
    prog: [[0, 'm9'], [0, 'm9'], [5, 'm7'], [10, 's2']], arp: 'kalimba', arpPat: '0..3.1..2.0.3.1.', lead: 'flute', dub: 'kalimba', chord: 'keys', riff: '..x..x....x.....', bass: 'sub', line: '0-..0-..0..07-o.', line2: '0-..0-..0-.7o-7.',
    hook: [[2, 7, 4], [8, 10, 3], [12, 12, 4], [18, 15, 3], [22, 14, 2], [24, 12, 6], [34, 12, 4], [40, 15, 3], [44, 17, 4], [50, 14, 4], [56, 10, 6]], chop: [[0, 0, 2, 'o'], [6, 3, 2, 'a'], [12, 7, 3, 'o'], [22, 5, 2, 'a'], [27, 3, 3, 'o']] },
  { id: 'side-street', title: 'Side Street', genre: 'UK garage', bpm: 132, pc: 0, minor: true, energy: 0.77, seed: 57, swing: 0.27, form: 'club', groove: 'twostep', kick: 'punch',
    prog: [[0, 'm9'], [5, 'm7'], [8, 'M7'], [7, 'm7']], arp: 'organ', arpPat: '..0..2....1..3..', lead: 'vox', dub: 'organ', chord: 'organ', riff: '..x..x.....x..x.', bass: 'pick', line: '0--...0-..0-..7.', line2: '0--...0-..7-o-..',
    hook: [[4, 14, 2], [7, 15, 3], [12, 19, 3], [20, 17, 2], [23, 15, 3], [28, 12, 3], [36, 15, 2], [39, 14, 3], [44, 12, 3], [52, 10, 2], [55, 14, 3], [60, 10, 3]], chop: [[1, 12, 1, 'a'], [3, 15, 1, 'a'], [6, 12, 2, 'e'], [13, 10, 1, 'a'], [17, 12, 1, 'a'], [19, 15, 1, 'e'], [22, 12, 2, 'o'], [27, 7, 2, 'a']] },
  { id: 'polar-morning', title: 'Polar Morning', genre: 'Uplifting trance', bpm: 138, pc: 6, minor: true, energy: 0.93, seed: 59, swing: 0, form: 'peak', kick: 'hard',
    prog: [[0, 'm'], [8, 'M'], [3, 'M'], [10, 'M']], arp: 'saw', arpPat: '0120123021032123', lead: 'lead', dub: 'pluck', chord: 'super', riff: 'x..x..x.x..x..x.', bass: 'saw', line: '..0-..0-..0-..0-',
    hook: [[0, 12, 4], [4, 14, 2], [6, 15, 6], [12, 19, 4], [16, 20, 4], [20, 19, 2], [22, 15, 6], [28, 12, 4], [32, 19, 4], [36, 17, 2], [38, 15, 6], [44, 14, 4], [48, 17, 4], [52, 14, 4], [56, 10, 4], [60, 14, 4]], chop: [[0, 12, 3, 'a'], [8, 7, 3, 'a'], [16, 12, 3, 'e'], [24, 10, 4, 'o']] },
  { id: 'iron-garden', title: 'Iron Garden', genre: 'Hard techno', bpm: 144, pc: 7, minor: true, energy: 0.96, seed: 61, swing: 0, form: 'tool', kick: 'hard',
    prog: [[0, 'm'], [0, 'm'], [0, 'm'], [1, 'M']], arp: 'acid', arpPat: '0.00.20.02.0.01.', lead: 'stab', dub: 'saw', chord: 'stab', riff: 'x.....x.....x...', bass: 'reese', line: '.00..00..00..00.',
    hook: [[0, 12, 2], [3, 12, 1], [5, 13, 2], [8, 12, 2], [11, 8, 1], [14, 7, 2], [16, 12, 2], [19, 12, 1], [21, 15, 2], [24, 13, 2], [27, 12, 1], [30, 8, 2], [32, 12, 2], [35, 12, 1], [37, 13, 2], [40, 15, 2], [43, 17, 1], [46, 15, 2], [48, 13, 4], [54, 17, 2], [56, 13, 6]], chop: [[4, 0, 1, 'e'], [10, 0, 1, 'e'], [12, 0, 2, 'a'], [26, 5, 1, 'e'], [28, 1, 3, 'a']] },
  { id: 'redline', title: 'Redline', genre: 'Hard dance', bpm: 150, pc: 8, minor: true, energy: 0.99, seed: 63, swing: 0, form: 'peak', kick: 'gab',
    prog: [[0, 'm'], [8, 'M'], [10, 'M'], [7, 'm']], arp: 'saw', arpPat: '0202120210202212', lead: 'lead', dub: 'stab', chord: 'super', riff: 'x..x..x.x..x.xx.', bass: 'growl', line: '..0-..0-..0-..0o',
    hook: [[0, 19, 3], [3, 19, 1], [4, 17, 2], [6, 19, 4], [12, 15, 4], [16, 20, 3], [19, 20, 1], [20, 19, 2], [22, 15, 4], [28, 12, 4], [32, 17, 3], [35, 17, 1], [36, 14, 2], [38, 17, 4], [44, 22, 4], [48, 19, 3], [51, 19, 1], [52, 17, 2], [54, 14, 4], [60, 10, 4]], chop: [[0, 7, 1, 'e'], [2, 7, 1, 'e'], [4, 7, 2, 'a'], [16, 8, 1, 'e'], [18, 8, 1, 'e'], [20, 7, 3, 'a']] },
  { id: 'rain-on-glass', title: 'Rain on Glass', genre: 'Liquid drum and bass', bpm: 174, pc: 1, minor: true, energy: 0.73, seed: 65, swing: 0, form: 'fast', groove: 'dnb', kick: 'snap',
    prog: [[0, 'm9'], [8, 'M7'], [3, 'M7'], [10, 's2']], arp: 'keys', arpPat: '0..2...3..1...2.', lead: 'vox', dub: 'bell', chord: 'keys', riff: 'x.....x.....x...', bass: 'reese', line: '0-----..0---7-..', line2: '0---..0-..o-7-..',
    hook: [[0, 12, 6], [8, 14, 3], [12, 15, 4], [16, 19, 10], [28, 15, 4], [32, 14, 6], [40, 15, 3], [44, 10, 4], [48, 12, 10], [60, 10, 4]], chop: [[0, 12, 3, 'a'], [6, 10, 2, 'o'], [12, 7, 4, 'a'], [22, 15, 3, 'e'], [28, 12, 4, 'o']] },
  { id: 'falling-upwards', title: 'Falling Upwards', genre: 'Drum and bass', bpm: 176, pc: 4, minor: false, energy: 0.91, seed: 67, swing: 0, form: 'fast', groove: 'dnb', kick: 'snap',
    prog: [[9, 'm7'], [5, 'M7'], [0, 'M'], [7, 'M']], arp: 'pluck', arpPat: '0.2.1.3.2.0.3.1.', lead: 'lead', dub: 'vox', chord: 'super', riff: 'x.....x...x.....', bass: 'growl', line: '0---..0-..0-7-..', line2: '0---..0-..o-7-..',
    hook: [[0, 21, 6], [6, 19, 4], [10, 16, 6], [16, 17, 4], [20, 16, 4], [24, 12, 8], [32, 16, 6], [38, 19, 4], [42, 24, 6], [48, 23, 6], [54, 21, 4], [58, 19, 6]], chop: [[0, 12, 2, 'a'], [6, 9, 2, 'o'], [12, 16, 3, 'a'], [18, 12, 2, 'e'], [24, 9, 4, 'o']] },
];
for (const s of STARTERS) { s.artist = 'House originals'; s.form = FORMS[s.form].map(l => [8, l]); s.bars = s.form.length * 8; s.first = 0.06; s.duration = s.first + s.bars * 240 / s.bpm + 2.5; const at = f => s.form.findIndex(f) * 32, drops = s.form.map((f, i) => (f[1].includes('w') ? i : -1)).filter(i => i >= 0); s.marks = [0, drops[0] * 32, at((f, i) => i > drops[0] && !f[1].includes('k')), (drops.at(-1) + 2) * 32]; }

function rng(seed) { let s = seed * 7919 + 1; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
const hz = m => 440 * Math.pow(2, (m - 69) / 12);

function svf(sr) { let l = 0, b = 0; return (x, fc, q) => { const f = 2 * Math.sin(Math.PI * Math.min(fc, sr / 6.5) / sr); l += f * b; const h = x - l - q * b; b += f * h; return { l, b, h }; }; }
// A filter that stays true right up to the top. Coefficients are refreshed every 32 samples.
class Tone {
  constructor(sr) { this.sr = sr; this.a = this.b = 0; this.set(1000, 1); }
  set(fc, q = 0.7) { const g = Math.tan(Math.PI * Math.min(fc, this.sr * 0.45) / this.sr); this.k = 1 / q; this.c = 1 / (1 + g * (g + this.k)); this.d = g * this.c; this.e = g * this.d; }
  run(x) { const v = x - this.b, m = this.c * this.a + this.d * v, l = this.b + this.d * this.a + this.e * v; this.a = 2 * m - this.a; this.b = 2 * l - this.b; this.bp = m; return l; }
  high(x) { const l = this.run(x); return x - this.k * this.bp - l; }
  band(x) { this.run(x); return this.bp * this.k; }
}
// Sawtooth without the harsh digital fizz.
const saw = (p, dt) => { let v = 2 * p - 1; if (p < dt) { p /= dt; v -= p + p - p * p - 1; } else if (p > 1 - dt) { p = (p - 1) / dt; v -= p * p + p + p + 1; } return v; };

const MUSIC = 2.6;
function renderStarter(spec, sr) {
  const rnd = rng(spec.seed), noise = () => rnd() * 2 - 1, spb = 60 / spec.bpm, st = spb / 4, N = Math.ceil(spec.duration * sr), A = () => new Float32Array(N);
  const L = A(), R = A(), dL = A(), dR = A(), send = A(), bs = A(), buf = sec => new Float32Array(Math.ceil(sec * sr)), env = (t, a, d) => (t < a ? t / a : Math.exp(-(t - a) / d)), hot = clamp((spec.energy - 0.35) / 0.6);
  const two = fn => ({ l: fn(0), r: fn(1) }), each = (sec, fn) => { const o = buf(sec); for (let i = 0; i < o.length; i++) o[i] = fn(i / sr, i); return o; }, tail = (t, end, len) => (t > end - len ? Math.max(0, (end - t) / len) : 1);

  // ---- drums
  const K = { deep: [46, 105, 0.03, 0.16, 1.7, 0.3], punch: [49, 165, 0.026, 0.15, 2.4, 0.5], hard: [50, 215, 0.022, 0.17, 3.4, 0.7], snap: [54, 230, 0.018, 0.1, 2.8, 0.85], gab: [52, 260, 0.02, 0.2, 6.5, 0.9] }[spec.kick], kick = (() => { let p = 0; const f = new Tone(sr); f.set(3200, 0.8); return each(0.44, t => { p += (K[0] + K[1] * Math.exp(-t / K[2]) + 34 * Math.exp(-t / 0.075)) / sr; const body = Math.tanh(K[4] * Math.sin(TAU * p)) * (t < 0.06 ? 1 : Math.exp(-(t - 0.06) / K[3])); return body * tail(t, 0.44, 0.08) + f.band(t < 0.009 ? noise() : 0) * K[5] * 1.6 + Math.sin(TAU * 2600 * t) * Math.exp(-t / 0.0022) * K[5] * 0.4; }); })();
  const clap = two(() => { const f = new Tone(sr), g = new Tone(sr); f.set(1650, 0.9); g.set(650, 0.7); return each(0.4, t => { let e = 0; for (const d of [0, 0.009, 0.019, 0.028]) if (t >= d) e = Math.max(e, Math.exp(-(t - d) / 0.005)); if (t > 0.03) e = Math.max(e, 0.7 * Math.exp(-(t - 0.03) / 0.085)); const n = noise(); return Math.tanh((f.band(n) * 1.5 + g.high(n) * 0.35) * e * 1.7) * tail(t, 0.4, 0.05); }); });
  const snare = (() => { const f = new Tone(sr); f.set(1800, 0.7); let p = 0; return each(0.2, t => { p += (185 + 120 * Math.exp(-t / 0.012)) / sr; return Math.tanh(Math.sin(TAU * p) * Math.exp(-t / 0.045) * 0.9 + f.high(noise()) * Math.exp(-t / 0.06) * 0.75) * tail(t, 0.2, 0.03); }); })();
  // More snares: finger snap, a dry slap, a big studio snare.
  const snap = two(k => { const f = new Tone(sr), g = new Tone(sr); f.set(1900 + 60 * k, 3.2); g.set(5200, 0.8); return each(0.26, t => { let e = 0; for (const d of [0, 0.007, 0.013]) if (t >= d) e = Math.max(e, Math.exp(-(t - d) / 0.004)); if (t > 0.013) e = Math.max(e, 0.5 * Math.exp(-(t - 0.013) / 0.04)); const n = noise(); return Math.tanh((f.band(n) * 1.5 + g.high(n) * 0.18) * e * 2) * tail(t, 0.26, 0.04); }); });
  const slap = two(k => { const f = new Tone(sr), g = new Tone(sr); let p = 0; f.set(1450 + 90 * k, 1.1); g.set(4200, 0.7); return each(0.22, t => { p += (330 + 260 * Math.exp(-t / 0.008)) / sr; const n = noise(); return Math.tanh((Math.sin(TAU * p) * Math.exp(-t / 0.028) * 0.8 + f.band(n) * Math.exp(-t / 0.045) * 1.2 + g.high(n) * Math.exp(-t / 0.03) * 0.5) * 1.6) * tail(t, 0.22, 0.03); }); });
  const fat = two(k => { const f = new Tone(sr), g = new Tone(sr); let p = 0; f.set(1100 + 70 * k, 0.6); g.set(3800, 0.7); return each(0.34, t => { p += (188 + 150 * Math.exp(-t / 0.011)) / sr; const n = noise(); return Math.tanh((Math.sin(TAU * p) * Math.exp(-t / 0.075) + f.band(n) * Math.exp(-t / 0.07) * 0.85 + g.high(n) * (Math.exp(-t / 0.012) * 0.7 + Math.exp(-t / 0.1) * 0.42)) * 1.7) * tail(t, 0.34, 0.06); }); });
  const metal = (d, g, fc) => two(k => { const f = new Tone(sr); f.set(fc, 0.8); return each(d * 5, t => { let m = 0; for (const q of [5230, 6110, 7450, 8390, 9630]) m += Math.sin(TAU * q * (1 + k * 0.004) * t) > 0 ? 1 : -1; return f.high(noise() * 0.75 + m * 0.13) * Math.exp(-t / d) * Math.min(1, t / 0.0005) * g; }); });
  const hat = metal(0.022, 0.7, 7600), open = metal(0.1, 0.62, 6900), shake = metal(0.036, 0.42, 6200), ride = metal(0.19, 0.3, 5600);
  const drum = (f0, d) => { let p = 0; return each(d * 5, t => { p += f0 * (1 + 0.7 * Math.exp(-t / 0.012)) / sr; return (Math.sin(TAU * p) + 0.3 * Math.sin(TAU * p * 1.51)) * env(t, 0.001, d) * 0.7 + (t < 0.004 ? noise() * 0.25 : 0); }); };
  const cHi = drum(345, 0.055), cLo = drum(220, 0.09), rim = drum(910, 0.015), tom = [drum(180, 0.12), drum(140, 0.13), drum(105, 0.15)];
  const crash = two(() => { const f = new Tone(sr); f.set(4200, 0.7); return each(2.8, t => f.high(noise()) * (Math.exp(-t / 0.7) * 0.42 + Math.exp(-t / 0.05) * 0.3) * tail(t, 2.8, 0.5)); });
  const boom = (() => { let p = 0; return each(1.6, t => { p += (34 + 60 * Math.exp(-t / 0.12)) / sr; return Math.tanh(1.6 * Math.sin(TAU * p)) * Math.exp(-t / 0.42) * tail(t, 1.6, 0.3); }); })(), back = { l: crash.l.slice(0, Math.floor(sr * 1.4)).reverse(), r: crash.r.slice(0, Math.floor(sr * 1.4)).reverse() };

  // ---- instruments. Each returns one note, in stereo where width matters.
  const cache = new Map(), memo = (k, fn) => { let v = cache.get(k); if (!v) cache.set(k, (v = fn())); return v; };
  // A stack of detuned saws. bright: where the filter opens to and settles.
  const stack = (m, d, { n = 7, wide = 0.011, lo = 1400, hi = 9000, fall = 0.18, a = 0.004, rel = 0.09, hold = 0.72, sub = 0 }) => two(side => { const f = new Tone(sr), w = hz(m) / sr, V = Array.from({ length: n }, (_, i) => { const x = n > 1 ? i / (n - 1) * 2 - 1 : 0; return { p: rnd(), dt: w * (1 + wide * x * (1 + 0.12 * (side ? 1 : -1) * Math.abs(x))), g: 1 - 0.35 * Math.abs(x) }; }), G = 1 / Math.sqrt(n), len = d + rel * 4; let q = 0; return each(len, (t, i) => { if (!(i & 31)) f.set(lo + (hi - lo) * Math.exp(-t / fall), 0.75); let x = 0; for (const v of V) { x += saw(v.p, v.dt) * v.g; v.p += v.dt; if (v.p >= 1) v.p--; } if (sub) { q += w / 2; x += Math.sin(TAU * q) * sub * n * 0.4; } const e = t < a ? t / a : t < d ? hold + (1 - hold) * Math.exp(-(t - a) / 0.12) : (hold + (1 - hold) * Math.exp(-(d - a) / 0.12)) * Math.exp(-(t - d) / rel); return f.run(x * G) * e * 0.5 * tail(t, len, 0.02); }); });
  // Every note comes out equally loud, whatever makes it, so the balance below is a real balance.
  const level = v => { const l = v.l || v, r = v.r || v, W = Math.floor(sr * 0.04); let top = 1e-6; for (let i = 0; i + W <= l.length; i += W) { let e = 0; for (let j = i; j < i + W; j += 2) e += l[j] * l[j] + r[j] * r[j]; if (e > top) top = e; } const g = 0.22 / Math.sqrt(top / W); for (let i = 0; i < l.length; i++) l[i] *= g; if (r !== l) for (let i = 0; i < r.length; i++) r[i] *= g; return v; }, note = (k, fn) => memo(k, () => level(fn()));
  const string = (m, d, keep, len, bite) => two(k => { const P = sr / hz(m) * (k ? 1.0012 : 0.9988) - 0.5, n = Math.floor(P), fr = P - n, b = new Float32Array(n + 1), pick = Math.max(1, Math.floor(n * 0.18)), body = new Tone(sr), top = new Tone(sr); let lp = 0; for (let i = 0; i <= n; i++) { lp += (noise() - lp) * bite; b[i] = lp; } for (let i = n; i >= pick; i--) b[i] -= b[i - pick] * 0.8; body.set(230, 1.2); top.set(5200, 0.7); let i = 0, z = 0; const L = Math.min(len, d + 0.4); return each(L, t => { const j = i + 1 > n ? 0 : i + 1, y = b[i] * (1 - fr) + b[j] * fr; b[i] = (y + z) * 0.5 * (t < d ? keep : keep * 0.982); z = y; i = j; return Math.tanh((top.run(y) + body.band(y) * 0.5) * 2.2) * Math.min(1, t / 0.0008) * tail(t, L, 0.05) * 0.7; }); });
  const VOW = { a: [800, 1250, 2700], o: [480, 850, 2500], e: [520, 1800, 2550] };
  const voice = {
    super: (m, d) => stack(m, d, { hi: 6500 + 6500 * hot, lo: 1500 + 2600 * hot, wide: 0.012, fall: 0.3 }), saw: (m, d) => stack(m, d, { n: 3, wide: 0.007, hi: 7000, lo: 1500, fall: 0.12, rel: 0.05 }), pluck: (m, d) => stack(m, 0.05, { n: 5, wide: 0.009, hi: 9500, lo: 500, fall: 0.065, rel: 0.13, hold: 0.8 }),
    lead: (m, d) => stack(m, d, { n: 7, wide: 0.009, hi: 11000, lo: 5200, fall: 0.35, a: 0.008, rel: 0.08, hold: 0.85, sub: 0.25 }), strings: (m, d) => stack(m, d, { n: 6, wide: 0.01, hi: 6500, lo: 5200, a: 0.045, rel: 0.12, hold: 0.95 }), brass: (m, d) => stack(m, d, { n: 5, wide: 0.014, hi: 8500, lo: 1100, fall: 0.11, a: 0.006, rel: 0.05, sub: 0.35 }), stab: (m, d) => stack(m, 0.07, { n: 5, wide: 0.016, hi: 6500, lo: 700, fall: 0.06, rel: 0.045, hold: 0.7 }),
    piano: (m, d) => two(k => { const w = hz(m) * (k ? 1.0012 : 0.9988), P = [1, 2, 3, 4, 5, 6, 7].map(n => [TAU * w * n * Math.sqrt(1 + 0.0004 * n * n), 0.62 / Math.pow(n, 0.75), 0.55 / (0.6 + n * 0.5)]), len = Math.min(1.3, d + 0.3); return each(len, t => { let x = 0; for (const [a, g, q] of P) x += Math.sin(a * t) * g * Math.exp(-t / q); return Math.tanh((x + (t < 0.006 ? noise() * 0.5 : 0)) * 0.85) * Math.min(1, t / 0.0015) * (t > d + 0.12 ? Math.exp(-(t - d - 0.12) / 0.07) : 1) * tail(t, len, 0.03) * 0.75; }); }),
    organ: (m, d) => { const w = TAU * hz(m), len = d + 0.12; return each(len, t => Math.tanh(Math.sin(w * t) + 0.75 * Math.sin(w * 2 * t) * Math.exp(-t / 0.4) + 0.5 * Math.sin(w * 3 * t) * Math.exp(-t / 0.09) + 0.35 * Math.sin(w * 6 * t) * Math.exp(-t / 0.03)) * Math.min(1, t / 0.002) * (t < d ? 1 : Math.exp(-(t - d) / 0.025)) * 0.55); },
    keys: (m, d) => { const w = TAU * hz(m); return each(1.1, t => Math.sin(w * t + 1.8 * Math.exp(-t / 0.18) * Math.sin(w * 2 * t) + 0.5 * Math.exp(-t / 0.03) * Math.sin(w * 9 * t)) * env(t, 0.003, 0.36) * 0.62 * tail(t, 1.1, 0.1)); },
    // A plucked string: a burst of noise going round a loop the length of the note.
    guitar: (m, d) => string(m, d, 0.9965, 1.3, 0.5), funk: (m, d) => string(m, Math.min(d, 0.07), 0.985, 0.34, 0.8),
    kalimba: (m, d) => { const w = TAU * hz(m); return each(0.9, t => (Math.sin(w * t) * Math.exp(-t / 0.28) + 0.35 * Math.sin(w * 2.02 * t) * Math.exp(-t / 0.12) + 0.3 * Math.sin(w * 5.42 * t) * Math.exp(-t / 0.035) + 0.12 * Math.sin(w * 12.1 * t) * Math.exp(-t / 0.012)) * Math.min(1, t / 0.0015) * 0.8 * tail(t, 0.9, 0.1)); },
    marimba: (m, d) => { const w = TAU * hz(m); return each(0.7, t => (Math.sin(w * t) * Math.exp(-t / 0.2) + 0.5 * Math.sin(w * 3.93 * t) * Math.exp(-t / 0.05) + 0.25 * Math.sin(w * 9.2 * t) * Math.exp(-t / 0.02)) * Math.min(1, t / 0.0012) * 0.85); },
    steel: (m, d) => two(k => { const w = TAU * hz(m) * (k ? 1.003 : 0.997); return each(0.95, t => Math.tanh((Math.sin(w * t + 1.1 * Math.exp(-t / 0.09) * Math.sin(w * 2 * t)) * Math.exp(-t / 0.3) + 0.5 * Math.sin(w * 2.005 * t) * Math.exp(-t / 0.2) + 0.3 * Math.sin(w * 3.01 * t) * Math.exp(-t / 0.1) + 0.18 * Math.sin(w * 4.1 * t) * Math.exp(-t / 0.05)) * 1.2) * Math.min(1, t / 0.002) * 0.6 * tail(t, 0.95, 0.1)); }),
    bell: (m, d) => { const w = TAU * hz(m); return each(1.5, t => Math.sin(w * t + 1.2 * Math.exp(-t / 0.3) * Math.sin(w * 3.5 * t)) * env(t, 0.002, 0.42) * 0.5 * tail(t, 1.5, 0.2)); },
    flute: (m, d) => { const f = new Tone(sr); f.set(3000, 1); let p = 0; const len = d + 0.2; return each(len, t => { p += hz(m) * (1 + 0.005 * Math.sin(TAU * 5.2 * t) * Math.min(1, t / 0.3)) / sr; return (Math.sin(TAU * p) + 0.25 * Math.sin(2 * TAU * p) + 0.12 * Math.sin(3 * TAU * p) + f.band(noise()) * 0.1) * Math.min(1, t / 0.035) * (t < d ? 1 : Math.exp(-(t - d) / 0.05)) * 0.5; }); },
    whistle: (m, d) => { let p = 0; const len = d + 0.18; return each(len, t => { p += hz(m) * (1 - 0.05 * Math.exp(-t / 0.025) + 0.007 * Math.sin(TAU * 5.6 * t) * Math.min(1, t / 0.2)) / sr; return Math.tanh(1.4 * Math.sin(TAU * p) + 0.2 * Math.sin(TAU * 2 * p)) * Math.min(1, t / 0.018) * (t < d ? 1 : Math.exp(-(t - d) / 0.045)) * 0.5; }); },
    acid: (m, d) => { const f = new Tone(sr), w = hz(m - 12) / sr; let p = 0; return each(0.2, (t, i) => { if (!(i & 15)) f.set(320 + 3800 * Math.exp(-t / 0.05), 5); p += w; if (p >= 1) p--; return Math.tanh(f.run(saw(p, w)) * 1.5) * env(t, 0.002, 0.075) * 0.7 * tail(t, 0.2, 0.03); }); },
    vox: (m, d, v = 'a') => two(k => { const F = [0, 1, 2].map(() => new Tone(sr)), V = VOW[v], V0 = VOW[v === 'a' ? 'o' : 'a'], P = [0, 1, 2].map(i => ({ p: rnd(), g: 1 + (i - 1) * 0.0065 * (k ? 1 : -1) })), len = d + 0.22, br = new Tone(sr); br.set(6000, 0.7); return each(len, (t, i) => { const g = smooth(0, Math.max(0.05, Math.min(0.12, d * 0.5)), t); if (!(i & 31)) F.forEach((f, j) => f.set(lerp(V0[j], V[j], g), [7, 9, 10][j])); const f0 = hz(m) * (1 - 0.06 * Math.exp(-t / 0.022) + 0.008 * Math.sin(TAU * 5.6 * t) * smooth(0.12, 0.35, t)) / sr; let x = 0; for (const q of P) { q.p += f0 * q.g; if (q.p >= 1) q.p--; x += saw(q.p, f0); } x *= 0.4; const e = Math.min(1, t / 0.012) * (t < d ? 1 : Math.exp(-(t - d) / 0.055)); return Math.tanh((F[0].band(x) * 1.5 + F[1].band(x) * 1.1 + F[2].band(x) * 0.7 + br.high(noise()) * 0.05) * 1.5) * e * tail(t, len, 0.03) * 0.8; }); }),
    pad: (m, d) => stack(m, d, { n: 5, wide: 0.008, hi: 1500, lo: 1500, a: 0.25, rel: 0.16, hold: 1 }),
  };
  // Bass: a clean sub in the middle and a dirty layer above it, so it still speaks on small speakers.
  const bassNote = (m, d, type) => memo(`b${type}${m}|${d.toFixed(3)}`, () => { const f = new Tone(sr), w = hz(m) / sr, len = d + 0.05; let p = 0, q = 0, s = 0; const deep = m > 40 ? 0.5 : 1; return each(len, (t, i) => {
    p += w; if (p >= 1) p--; q += w * 1.007; if (q >= 1) q--; s += w; const e = Math.min(1, t / 0.003) * (t < d ? 1 : Math.exp(-(t - d) / 0.012)) * tail(t, len, 0.01), sub = Math.sin(TAU * s), low = Math.sin(TAU * s * deep), set = (fc, r) => { if (!(i & 15)) f.set(fc, r); };
    if (type === 'sub') { set(500 + 900 * Math.exp(-t / 0.06), 0.9); return (Math.tanh(1.8 * (sub + 0.4 * Math.sin(2 * TAU * s))) * 0.8 + f.run(saw(p, w)) * 0.28) * e; }
    if (type === 'pick') { set(500 + 3200 * Math.exp(-t / 0.045), 1.6); return (sub * 0.6 + Math.tanh(f.run(saw(p, w) + (p < 0.4 ? 0.7 : -0.7)) * 1.2) * 0.6) * e * (0.55 + 0.45 * Math.exp(-t / 0.1)); }
    if (type === 'growl') { set(260 + 1900 * (0.5 + 0.5 * Math.cos(TAU * t / (st * 2))) * Math.exp(-t / 0.25), 2.6); return (Math.tanh(1.5 * low) * 0.62 + Math.tanh(f.run(saw(p, w) + 0.8 * Math.sign(Math.sin(TAU * s + 2.2 * sub))) * 2) * 0.46) * e; }
    if (type === 'reese') { set(420 + 900 * Math.exp(-t / 0.09), 1.3); return (low * 0.68 + Math.tanh(f.run(saw(p, w) - saw(q, w * 1.007)) * 1.4) * 0.5) * e; }
    set(300 + 2100 * Math.exp(-t / 0.055), 1.3); return (sub * 0.62 + Math.tanh(f.run(saw(p, w) + saw(q, w * 1.007)) * 1.1) * 0.46) * e;
  }); });

  const add = (b, at, s, g) => { const i0 = Math.round(at * sr); if (i0 < 0) return; const n = Math.min(s.length, N - i0); for (let i = 0; i < n; i++) b[i0 + i] += s[i] * g; };
  const put = (l, r, t, s, g, pan, wet) => { const a = s.l || s, b = s.r || s; add(l, t, a, g * Math.min(1, 1 - pan)); add(r, t, b, g * Math.min(1, 1 + pan)); if (wet) { add(send, t, a, g * wet * 0.5); add(send, t, b, g * wet * 0.5); } };
  const hit = (t, s, g, pan = 0, wet = 0) => put(dL, dR, t, s, g, pan, wet), mus = (t, s, g, pan = 0, wet = 0.25) => put(L, R, t, s, g, pan, wet);

  // ---- arrange
  const kicks = [], gaps = [], cuts = [], base = 33 + mod(spec.pc - 9, 12), fold = (n, lo) => { while (n < lo) n += 12; while (n >= lo + 12) n -= 12; return n; }, chordAt = b => { const [o, q] = spec.prog[b % 4]; return { o, notes: CH[q].map(n => n + o) }; }, tonic = 60 + spec.pc - (spec.pc > 6 ? 12 : 0);
  // How long each hit of a 16-step pattern lasts.
  const runs = pat => { const out = []; for (let s = 0; s < 16; s++) if (pat[s] !== '.' && pat[s] !== '-') { let n = 1; while (s + n < 16 && pat[s + n] === '-') n++; out.push([s, pat[s], n]); } return out; }, riff = runs(spec.riff).map(([s], i, a) => [s, Math.min(4, (a[i + 1] ? a[i + 1][0] : 16) - s)]), line = runs(spec.line), lines = [line, spec.line2 ? runs(spec.line2) : line], G = GROOVES[spec.groove], soft = c => (c === 'x' ? 1 : +c / 9 || 0), snr = G && { snap, slap, fat, rim }[G.snare];
  const pianoish = /piano|keys|stab/.test(spec.chord); let bar = 0;
  for (const [i, [bars, lay]] of spec.form.entries()) {
    const has = c => lay.includes(c), t0 = spec.first + bar * 4 * spb, end = t0 + bars * 4 * spb, build = has('R'), nextDrop = spec.form[i + 1] && spec.form[i + 1][1].includes('w'), big = has('w') || (spec.form[i - 1] || [0, ''])[1].includes('w');
    if (has('w')) { hit(t0, crash, 0.95, 0, 0.25); hit(t0, boom, 0.55); } else if (has('k') && i) hit(t0, crash, 0.4, 0.1, 0.2); if (nextDrop || (!has('k') && spec.form[i + 1] && spec.form[i + 1][1].includes('k'))) hit(end - 1.4, back, 0.5);
    if (has('m')) cuts.push([t0, 480, end, 950]); else if (build) cuts.push([t0, 420, end - spb, 15000]); else if (!has('k')) cuts.push([t0, 1100, end, 3600]);
    if (build) { // noise and a siren climbing, a roll that doubles twice, then a hole before the drop
      const d = end - t0, n = Math.floor((d - spb) * sr), i0 = Math.floor(t0 * sr), f = new Tone(sr), g = new Tone(sr); let p = 0; for (let j = 0; j < n; j++) { const u = j / n; if (!(j & 63)) { f.set(300 * Math.pow(30, u), 1.4); g.set(300 * Math.pow(30, u) * 1.06, 1.4); } const w = hz(tonic + 12 * u * (1 + hot)) / sr; p += w; if (p >= 1) p--; const v = u * u, s = saw(p, w) * 0.05 * v * hot; dL[i0 + j] += f.band(noise()) * v * 0.24 + s; dR[i0 + j] += g.band(noise()) * v * 0.24 + s; }
      const roll = b => (b < bars / 2 ? 4 : b < bars * 0.75 ? 2 : 1); for (let b = 0; b < bars; b++) for (let s = 0; s < 16; s += roll(b)) { const u = (b * 16 + s) / (bars * 16), t = t0 + (b * 16 + s) * st; if (t >= end - spb - 0.01) break; hit(t, snare, 0.1 + 0.36 * u * u, s % 4 ? 0.12 : -0.05, 0.12 + 0.2 * u); if (b === bars - 1 && hot > 0.4) hit(t + st / 2, snare, 0.2, -0.15, 0.2); if (roll(b) === 4 || s % 8 === 4) hit(t, G && G.half ? snap : clap, 0.1 + 0.4 * u, 0, 0.25); }
      gaps.push([end - spb, end]);
    }
    for (let b = 0; b < bars; b++, bar++) {
      const tb = spec.first + bar * 4 * spb, ch = chordAt(bar), last = b === bars - 1, half = b === bars / 2 - 1, at = s => tb + s * st + (s % 2 ? spec.swing * st : 0), hole = s => build && last && s >= 12;
      for (let s = 0; s < 16; s++) {
        const t = at(s); if (hole(s)) continue;
        if (G) {
          const hush = last && s >= 12 && bars >= 8 && has('c'); if (has('k') && !hush && soft(G.k[b % G.k.length][s])) { hit(t, kick, 0.6 * soft(G.k[b % G.k.length][s])); kicks.push(t); }
          const c = G.c[b % G.c.length][s]; if (has('c') && c !== '.' && !hush) { const g = c === 'g' ? 0.13 : 0.66; hit(t, snr, G.snare === 'rim' ? g * 1.1 : g, 0, 0.16); if (c === 'x' && hot > 0.35 && !G.half) hit(t, clap, 0.24, 0, 0.2); }
          if (has('h')) { hit(t, hat, 0.78 * soft(G.h[s]) * (0.88 + 0.24 * rnd()), 0.12); if (s % 2 || G.drums) hit(t, shake, (0.34 + 0.2 * rnd()) * (0.8 + 0.3 * hot), -0.25); } if (has('o') && G.o[s] === 'x') hit(t, open, 0.52 + 0.16 * hot, -0.05, 0.06); if (has('y') && s % 4 === 0) hit(t, ride, 0.42, 0.15, 0.05);
          if (has('p')) { const two2 = (b % 2) * 16 + s; if ('..x..x....x..x....x..x..x...x.x.'[two2] === 'x') hit(t, cHi, 0.34, -0.4, 0.14); if ('......x.......x.......x.....xx..'[two2] === 'x') hit(t, cLo, 0.44, 0.35, 0.14); if (G.drums) { if ('x..x..x...x..x..x..x..x...x.x.x.'[two2] === 'x') hit(t, rim, 0.24, 0.5, 0.18); if ('.......x..x.........x..x..x.....'[two2] === 'x') hit(t, tom[1 + (s % 2)], 0.3, -0.3, 0.16); } }
        } else {
        if (has('k') && s % 4 === 0 && !(last && s === 12 && bars >= 8 && has('c'))) { hit(t, kick, 0.6); kicks.push(t); }
        if (has('c') && s % 8 === 4) hit(t, clap, 0.62, 0, 0.2); if (has('c') && half && s === 15) hit(t, clap, 0.3, 0, 0.3);
        if (has('h')) { if (s % 4 === 2) hit(t, hat, 0.62, 0.1); hit(t, shake, [0.3, 0.42, 0.5, 0.46][s % 4] * (0.85 + 0.3 * rnd()) * (0.75 + 0.35 * hot), s % 2 ? -0.25 : 0.2); }
        if (has('o') && s % 4 === 2) hit(t, open, 0.5 + 0.16 * hot, 0, 0.06); if (has('y') && (s % 4 === 0 || (hot > 0.6 && s % 2 === 0))) hit(t, ride, 0.5, 0.15, 0.05);
        if (has('p')) { if ('0010010000100100'[s] === '1') hit(t, cHi, 0.42, -0.4, 0.12); if ('0000001000000011'[s] === '1') hit(t, cLo, 0.5, 0.35, 0.12); if (spec.seed % 2 && '1001001000101000'[s] === '1') hit(t, rim, 0.3, 0.45, 0.15); if (spec.swing > 0.06 && '0100100101001001'[s] === '1') hit(t, cHi, 0.18, 0.4, 0.1); }
        }
        if (last && has('k') && has('c') && s >= 10 && !build) hit(t, s % 2 ? tom[(s - 10) >> 1] || tom[2] : snare, 0.22 + 0.05 * (s - 10), (s - 13) * 0.12, 0.18);
        if (has('a')) { const c = spec.arpPat[s]; if (c !== '.') { const ns = ch.notes, k = +c, m = fold(spec.pc + ns[k % ns.length], 64) + (k >= ns.length ? 12 : 0); mus(t, note('a' + m, () => voice[spec.arp](m, st * 1.4)), (spec.arp === 'acid' ? 0.24 : 0.2) * (s % 4 === 0 ? 1 : 0.8), s % 2 ? 0.4 : -0.4, 0.4); } }
      }
      if (has('b')) for (const [s, c, n] of lines[bar % 2]) { const m = fold(base + ch.o, 33) + ({ 7: 7, o: 12, 3: 3, t: 10 }[c] || 0); add(bs, at(s), bassNote(m, Math.min(n, 6) * st * (n > 1 ? 0.95 : 0.82), spec.bass), 0.5 * (s % 4 === 3 ? 1 : s % 4 === 0 ? 0.9 : 0.86)); }
      if (has('s') || has('u')) for (const [s, n] of riff) { if (hole(s)) continue; const d = n * st * (pianoish ? 0.9 : 0.8), g = (pianoish ? 0.19 : 0.17) * (s % 8 === 0 ? 1.08 : 0.95); ch.notes.forEach((q, j) => { const m = fold(spec.pc + q, 58), pan = (j % 2 ? 0.2 : -0.2); if (has('s')) mus(at(s), note(`s${m}|${n}`, () => voice[spec.chord](m, d)), g, pan, 0.22); if (has('u')) { mus(at(s), note(`u${m + 12}|${n}`, () => voice.super(m + 12, d)), 0.11, -pan * 2, 0.25); if (j === 0) mus(at(s), note(`u${m - 12}|${n}`, () => voice.super(m - 12, d)), 0.14, 0, 0.1); } }); }
      if (has('d')) for (const [j, q] of ch.notes.entries()) { const m = fold(spec.pc + q, 55); mus(tb, note('d' + m, () => voice.pad(m, (4 - (build && last ? 1.4 : 0.05)) * spb)), 0.1, j % 2 ? 0.4 : -0.4, 0.3); }
      if (has('l') && bar % 4 === 0) for (const [s, n, d] of spec.hook) { const t = tb + s * st, m = tonic + n; if (t >= end - 0.01 || (build && t >= end - spb * 1.1)) continue; const v = spec.lead; mus(t, note(`l${m}|${d}`, () => voice[v](m, d * st * 0.92)), { lead: 0.4, vox: 0.4, steel: 0.3, whistle: 0.27, keys: 0.3, strings: 0.36, brass: 0.4, stab: 0.4, saw: 0.38 }[v] || 0.32, 0, has('k') ? 0.32 : 0.55); if (big) mus(t, note(`L${m}|${d}`, () => voice[spec.dub](m + (/lead|saw|brass|stab|vox/.test(spec.dub) ? 0 : 12), d * st * 0.9)), 0.16, 0.15, 0.4); }
      if (has('v') && bar % 2 === 0) for (const [s, n, d, w] of spec.chop) { const t = tb + s * st, m = tonic + n; if (t >= end - 0.01) continue; mus(t, note(`v${m}|${d}${w}`, () => voice.vox(m, d * st * 0.85, w)), has('k') ? 0.3 : 0.26, s % 3 ? 0.18 : -0.18, 0.45); }
      if (build && last) mus(end - spb * 0.98, note('hey', () => voice.vox(tonic + 7, st * 2.4, 'e')), 0.45, 0, 0.7);
    }
  }

  // ---- mix: pump the music and bass under each kick, open the filter in builds, add room and echo
  const comb = (ms, fb) => { const b = new Float32Array(Math.round(ms * sr / 2000)); let i = 0, z = 0; return x => { const y = b[i]; z += (y - z) * 0.6; b[i] = x + z * fb; if (++i === b.length) i = 0; return y; }; }, ap = ms => { const b = new Float32Array(Math.round(ms * sr / 2000)); let i = 0; return x => { const y = b[i], o = y - 0.6 * x; b[i] = x + 0.6 * o; if (++i === b.length) i = 0; return o; }; };
  const [cl0, cl1, cl2, cl3] = [29.7, 37.1, 41.1, 43.7].map(m => comb(m, 0.82)), [cr0, cr1, cr2, cr3] = [30.9, 35.6, 40.2, 45.1].map(m => comb(m, 0.82)), al = [ap(5), ap(1.7)], ar = [ap(5.3), ap(1.9)], D = Math.round(st * 3 * sr), eb = new Float32Array(D), fl = new Tone(sr), fr = new Tone(sr), cutAt = t => { for (const [a, x, b, y] of cuts) if (t >= a && t < b) return x * Math.pow(y / x, (t - a) / (b - a)); return 0; };
  const dl = Math.floor(Math.min(0.34, spb * 0.72) * sr), deep = G && G.pump ? G.pump : 0.3 - 0.2 * hot; const sec = Math.round(32 * spb * sr), s0 = Math.round(spec.first * sr), E = new Float64Array(spec.form.length + 1); let w0 = 0, a0 = 0, a1 = 0, b0 = 0, b1 = 0, ei = 0, hp = 0, ki = -1, gi = 0, g = 1, fc = 0, wet = 0, sum = 0, cnt = 0; const K0 = kicks.map(t => Math.round(t * sr)), G0 = gaps.map(q => q.map(t => Math.round(t * sr))), d0 = Math.round((spec.first + spec.marks[1] * spb) * sr), d1 = d0 + Math.round(16 * spb * sr);
  for (let i = 0; i < N; i++) {
    while (ki + 1 < K0.length && K0[ki + 1] <= i) ki++; const q = ki < 0 ? 1 : (i - K0[ki]) / dl, u = (q - 0.06) / 0.94, duck = q >= 1 ? 1 : u <= 0 ? deep : deep + (1 - deep) * u * u * (3 - 2 * u);
    if (!(i & 63)) { fc = cutAt(i / sr); if (fc) { fl.set(fc, 0.9); fr.set(fc, 0.9); } } const flt = fc > 0 && fc < 14000; wet += ((flt ? 1 : 0) - wet) * 0.002;
    const s = send[i], e = eb[ei]; eb[ei] = s * 0.6 + e * 0.36; if (++ei === D) ei = 0; hp += (s - hp) * 0.045; const w = s - hp + e * 0.3;
    // The room runs at half speed: nobody hears the top octave of a reverb.
    if (i & 1) { const v = (w + w0) * 0.5; a0 = a1; b0 = b1; a1 = al[1](al[0](cl0(v) + cl1(v) + cl2(v) + cl3(v))); b1 = ar[1](ar[0](cr0(v) + cr1(v) + cr2(v) + cr3(v))); } else w0 = w; const a = i & 1 ? (a0 + a1) * 0.5 : a1, b = i & 1 ? (b0 + b1) * 0.5 : b1;
    let ml = L[i], mr = R[i]; if (wet > 0.001) { const x = fl.run(ml), y = fr.run(mr); ml += (x - ml) * wet; mr += (y - mr) * wet; } ml += a * 0.075 + e * 0.3; mr += b * 0.075 + e * 0.14;
    while (gi < G0.length && i >= G0[gi][1]) gi++; const hole = gi < G0.length && i >= G0[gi][0] ? 0 : 1; g += (hole - g) * 0.004; const low = bs[i] * (0.12 + 0.88 * duck) * 0.86;
    L[i] = (ml * MUSIC * duck + low) + dL[i] * (0.12 + 0.88 * g); R[i] = (mr * MUSIC * duck + low) + dR[i] * (0.12 + 0.88 * g); const pw = (L[i] * L[i] + R[i] * R[i]) / 2; if (i >= s0) E[Math.min(spec.form.length, ((i - s0) / sec) | 0)] += pw; if (i >= d0 && i < d1) { sum += pw; cnt++; }
  }
  // Breaks sit well under the drop and builds climb toward it. That gap is what makes a drop hit.
  const trim = spec.form.map(([, l], i) => (l.includes('k') ? 1 : Math.min(1.25, (l.includes('R') ? 0.56 : 0.46) * Math.sqrt(sum / Math.max(1, cnt)) / Math.sqrt(E[i] / sec + 1e-12)))); let tg = 1;
  // Loud, like a finished record: every drop is brought to the same level and the peaks are rounded off.
  const gain = (0.27 + 0.07 * hot) / Math.sqrt(sum / Math.max(1, cnt)), fade = Math.floor(1.5 * sr), clip = x => (x > 0.55 ? 0.55 + 0.45 * Math.tanh((x - 0.55) / 0.45) : x < -0.55 ? -0.55 + 0.45 * Math.tanh((x + 0.55) / 0.45) : x); for (let i = 0; i < N; i++) { tg += ((trim[Math.max(0, ((i - s0) / sec) | 0)] ?? 1) - tg) * 0.003; const f = (i > N - fade ? (N - i) / fade : 1) * 0.97, a = gain * tg; L[i] = clip(L[i] * a) * f; R[i] = clip(R[i] * a) * f; }
  return { L, R };
}

// Crowd noises built from many small synthetic voices: cheer, boo, murmur.
function renderCrowd(sr) {
  const rnd = rng(77), out = {};
  const make = (sec, voices, fn, stereo = true) => {
    const n = Math.floor(sec * sr), L = new Float32Array(n), R = new Float32Array(n);
    for (let v = 0; v < voices; v++) { const p = fn(v), A = svf(sr), B = svf(sr), pan = rnd(), i0 = Math.floor(p.at * sr), len = Math.min(n - i0, Math.floor(p.len * sr)); let ph = rnd(); for (let i = 0; i < len; i++) { const t = i / len, f = p.f0 * p.bend(t) * (1 + 0.012 * Math.sin(TAU * 6 * i / sr + v)); ph += f / sr; const x = ((ph % 1) * 2 - 1) * (1 - p.air) + (rnd() * 2 - 1) * p.air, e = Math.min(1, t / p.a) * Math.min(1, (1 - t) / p.r) * p.g, y = (A(x, p.F1, 0.16).b + 0.6 * B(x, p.F2, 0.14).b) * e; L[i0 + i] += y * (1 - pan * 0.8); R[i0 + i] += y * (0.2 + pan * 0.8); } }
    let m = 1e-6; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(L[i]), Math.abs(R[i])); for (let i = 0; i < n; i++) { L[i] *= 0.85 / m; R[i] *= 0.85 / m; } return { L, R };
  };
  const cheer = up => () => ({ at: rnd() * 0.5, len: 0.9 + rnd() * 1.5, f0: 190 + rnd() * 260, bend: t => 1 + up * Math.sin(Math.PI * Math.min(1, t * 1.3)) * 0.6, air: 0.25 + rnd() * 0.4, F1: 600 + rnd() * 350, F2: 1300 + rnd() * 900, a: 0.08, r: 0.5, g: 0.4 + rnd() * 0.6 });
  out.cheer = make(2.8, 34, cheer(1)); out.big = make(3.6, 60, cheer(1.4));
  out.boo = make(2.6, 26, () => ({ at: rnd() * 0.4, len: 1.4 + rnd() * 0.7, f0: 105 + rnd() * 75, bend: t => 1.06 - 0.2 * t, air: 0.12, F1: 330, F2: 780, a: 0.2, r: 0.4, g: 0.5 + rnd() * 0.5 }));
  out.murmur = make(6, 70, () => ({ at: rnd() * 5, len: 0.3 + rnd() * 0.7, f0: 95 + rnd() * 140, bend: t => 1 + 0.12 * Math.sin(9 * t), air: 0.3, F1: 350 + rnd() * 400, F2: 1000 + rnd() * 800, a: 0.2, r: 0.4, g: 0.2 + rnd() * 0.5 }));
  return out;
}

// Eight one-shots for the sampler pads, in the order of SHOTS: horn, siren, riser, boom, hey, clap, laser, sub drop.
function renderShots(sr) {
  const rnd = rng(4242), mk = (sec, f, wide = 0) => { const n = Math.floor(sec * sr), L = new Float32Array(n), R = new Float32Array(n); f(L, R, n); let m = 1e-6; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(L[i]), Math.abs(R[i])); const d = Math.floor(wide * sr); if (d) for (let i = n - 1; i >= d; i--) R[i] = R[i] * 0.75 + L[i - d] * 0.25; for (let i = 0; i < n; i++) { const e = Math.min(1, (n - i) / (0.01 * sr)); L[i] *= 0.9 / m * e; R[i] *= 0.9 / m * e; } return { L, R }; }, noise = () => rnd() * 2 - 1;
  const saws = (out, i, ph, f, det) => { let s = 0; for (let v = 0; v < det.length; v++) { ph[v] += f * det[v] / sr; s += (ph[v] % 1) * 2 - 1; } return s / det.length; };
  const echo = (B, beat, fb) => { const d = Math.floor(beat * sr); for (const b of B) for (let i = d; i < b.length; i++) b[i] += b[i - d] * fb; };
  return [
    mk(1.9, (L, R, n) => { const ph = [0.1, 0.5, 0.8, 0.3, 0.6], det = [1, 1.007, 1.26, 1.496, 0.5], hits = [[0, 0.13], [0.19, 0.13], [0.38, 1.1]], A = svf(sr); for (let i = 0; i < n; i++) { const t = i / sr, h = hits.findLast(x => t >= x[0]), u = t - h[0], on = u < h[1] ? Math.min(1, u / 0.012) * (1 - 0.25 * u) : Math.exp(-(u - h[1]) * 26), f = 415 * (1 - 0.09 * Math.exp(-u * 38)) * (1 - 0.03 * Math.max(0, u - 0.5)), x = Math.tanh(saws(null, i, ph, f, det) * 3.4) * on, y = A(x, 2600, 0.5); L[i] = R[i] = y.l + 0.5 * y.b; } echo([L, R], 0.13, 0.18); }, 0.011),
    mk(2.8, (L, R, n) => { let p = 0; for (let i = 0; i < n; i++) { const t = i / sr, f = 620 + 420 * Math.sin(TAU * 1.9 * t - Math.PI / 2); p += f / sr; const e = Math.min(1, t / 0.02) * (t < 1.35 ? 1 : Math.exp(-(t - 1.35) * 14)); L[i] = R[i] = Math.tanh(Math.sin(TAU * p) * 2.2) * e; } echo([L, R], 0.28, 0.48); }, 0.017),
    mk(3.9, (L, R, n) => { const A = svf(sr), B = svf(sr), ph = [0, 0.3, 0.6], det = [0.994, 1, 1.006]; for (let i = 0; i < n; i++) { const t = i / n, f = 300 * 2 ** (t * t * 5), w = 0.12 + 0.88 * t * t, chop = 1 - 0.55 * t * ((i / sr * (4 + 12 * t)) % 1), nz = A(noise(), 400 + 9000 * t * t, 0.55).b, nz2 = B(noise(), 500 + 9500 * t * t, 0.55).b, s = saws(null, i, ph, f, det) * 0.35; L[i] = (nz + s) * w * chop; R[i] = (nz2 + s) * w * chop; } }),
    mk(3.2, (L, R, n) => { let p = 0; const A = svf(sr), B = svf(sr); for (let i = 0; i < n; i++) { const t = i / sr, f = 36 + 120 * Math.exp(-t * 16); p += f / sr; const s = Math.tanh(Math.sin(TAU * p) * 2.4) * Math.exp(-t * 2.1), e = Math.exp(-t * 2.4); L[i] = s + A(noise(), 5200 * Math.exp(-t * 1.6) + 300, 0.9).l * e * 0.75; R[i] = s + B(noise(), 5200 * Math.exp(-t * 1.6) + 300, 0.9).l * e * 0.75; } }),
    mk(0.95, (L, R, n) => { for (let v = 0; v < 26; v++) { const A = svf(sr), B = svf(sr), f0 = 135 + rnd() * 190, at = Math.floor(rnd() * 0.035 * sr), len = (0.3 + rnd() * 0.12) * sr, pan = rnd(); let ph = rnd(); for (let i = 0; i < len && i + at < n; i++) { const t = i / len, f = f0 * (1.18 - 0.34 * t); ph += f / sr; const x = ((ph % 1) * 2 - 1) * 0.75 + noise() * 0.3, e = Math.min(1, t / 0.05) * Math.min(1, (1 - t) / 0.35), y = (A(x, 640 - 260 * t, 0.13).b + 0.75 * B(x, 1750 + 450 * t, 0.12).b) * e; L[i + at] += y * (1 - pan * 0.7); R[i + at] += y * (0.3 + pan * 0.7); } } echo([L, R], 0.09, 0.14); }),
    mk(0.7, (L, R, n) => { const A = svf(sr), B = svf(sr); for (let i = 0; i < n; i++) { const t = i / sr; let e = 0; for (const h of [0, 0.011, 0.021, 0.034]) if (t >= h) e = Math.max(e, Math.exp(-(t - h) * (h > 0.03 ? 15 : 190))); L[i] = A(noise(), 1500, 0.55).b * e; R[i] = B(noise(), 1620, 0.55).b * e; } }),
    mk(1.4, (L, R, n) => { let p = 0; for (let i = 0; i < n; i++) { const t = (i / sr) % 0.17, k = Math.floor(i / sr / 0.17), f = 220 + 3400 * Math.exp(-t * 26); p += f / sr; L[i] = R[i] = k < 4 ? Math.tanh(((p % 1) * 2 - 1) * 1.6) * Math.exp(-t * 12) * (1 - k * 0.16) : 0; } echo([L, R], 0.21, 0.4); }, 0.013),
    mk(2.6, (L, R, n) => { let p = 0; for (let i = 0; i < n; i++) { const t = i / sr, f = 30 + 95 * Math.exp(-t * 1.5); p += f / sr; L[i] = R[i] = Math.tanh(Math.sin(TAU * p) * 2.8) * Math.min(1, t / 0.004) * Math.exp(-t * 0.95); } }),
  ];
}
