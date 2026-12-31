import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './load.mjs';
const X = load(['util.js', 'analysis.js', 'synth.js', 'rekordbox.js'], ['parseRekordbox', 'rbPath', 'rbGrid', 'rbFolders', 'rbMatch', 'Grid', 'STARTERS', 'renderStarter', 'analyseTrack', 'wrap', 'mod']);
const track = (id, name, loc, extra = '', kids = '') => `<TRACK TrackID="${id}" Name="${name}" Artist="A &amp; B" Genre="House" Size="10${id}" TotalTime="300" AverageBpm="122.00" Rating="204" Comments="Energy 7" Location="${loc}" Tonality="Am" ${extra}>${kids}</TRACK>`;
const file = body => `<?xml version="1.0" encoding="UTF-8"?>\n<DJ_PLAYLISTS Version="1.0.0">\n<PRODUCT Name="rekordbox" Version="7.1.4" Company="AlphaTheta"/>\n${body}</DJ_PLAYLISTS>`;

test('reads tracks, folders of playlists, both key types, and skips what cannot play', () => {
  const xml = file(`<COLLECTION Entries="5">
    ${track(1, 'One &quot;Club&quot; Mix &gt; 5', 'file://localhost/C:/Music/A%20%26%20B/One.mp3', '', '<TEMPO Inizio="0.300" Bpm="122.00" Metro="4/4" Battito="3"/><POSITION_MARK Name="Drop" Type="0" Start="60.5" Num="0"/><POSITION_MARK Name="" Type="4" Start="90" End="92" Num="-1"/>')}
    ${track(2, 'Two', 'file://localhost/C:/Music/Caf%C3%A9/Two.flac')}
    ${track(3, 'Stream', 'file://localhostspotify:track:4uLU6hMCjMI75M1A2tKUQC')}
    ${track(5, 'Tidal', 'file://localhosttidal:tracks:123')}
    <TRACK TrackID="4" Name="HORN" TotalTime="7" Location="file://localhost/C:/Music/HORN.wav"/>
    </COLLECTION><PLAYLISTS><NODE Type="0" Name="ROOT" Count="2"><NODE Type="0" Name="Summer" Count="1"><NODE Name="Sunset" Type="1" KeyType="0" Entries="3"><TRACK Key="2"/><TRACK Key="1"/><TRACK Key="3"/></NODE></NODE><NODE Name="By file" Type="1" KeyType="1" Entries="1"><TRACK Key="file://localhost/C:/Music/Caf%C3%A9/Two.flac"/></NODE><NODE Name="Empty" Type="1" KeyType="0" Entries="0"/></NODE></PLAYLISTS>`);
  const r = X.parseRekordbox(xml);
  assert.equal(r.version, '7.1.4'); assert.deepEqual(r.tracks.map(t => t.rid), ['1', '2']); assert.deepEqual(r.skipped, { streaming: 2, samples: 1 });
  const t = r.tracks[0]; assert.equal(t.title, 'One "Club" Mix > 5'); assert.equal(t.artist, 'A & B'); assert.equal(t.path, 'C:/Music/A & B/One.mp3'); assert.equal(t.stars, 4); assert.equal(t.energy, 0.7); assert.equal(t.cues.length, 2); assert.equal(t.cues[0].name, 'Drop');
  assert.ok(Math.abs(t.grid.first - (0.3 - 2 * 60 / 122)) < 1e-9, 'marker on beat 3 puts the 1 two beats earlier');
  assert.deepEqual(r.playlists.map(p => [p.path.join('/'), p.name, p.keys.join()]), [['Summer', 'Sunset', '2,1'], ['', 'By file', '2']]);
  assert.deepEqual(r.locked.map(l => [l.name, l.ready, l.out, l.songs.map(s => s.title).join()]), [['Sunset', 2, 1, 'Stream']]);
  assert.throws(() => X.parseRekordbox('<plist></plist>'), /not-rekordbox/);
});
test('a playlist made only of streams is reported, not dropped', () => {
  const r = X.parseRekordbox(file(`<COLLECTION>${track(1, 'One', 'file://localhostspotify:track:aaa')}${track(2, 'Two', 'file://localhostspotify:track:bbb')}<TRACK TrackID="4" Name="HORN" TotalTime="7" Location="file://localhost/C:/Music/HORN.wav"/></COLLECTION><PLAYLISTS><NODE Type="0" Name="ROOT"><NODE Name="Liked Songs" Type="1" KeyType="0"><TRACK Key="1"/><TRACK Key="2"/><TRACK Key="4"/></NODE><NODE Name="By place" Type="1" KeyType="1"><TRACK Key="file://localhostspotify:track:bbb"/></NODE></NODE></PLAYLISTS>`));
  assert.equal(r.tracks.length, 0); assert.equal(r.playlists.length, 0);
  assert.deepEqual(r.locked, [{ name: 'Liked Songs', ready: 0, out: 2, songs: [{ title: 'One', artist: 'A & B', bpm: 122, key: 'Am' }, { title: 'Two', artist: 'A & B', bpm: 122, key: 'Am' }] }, { name: 'By place', ready: 0, out: 1, songs: [{ title: 'Two', artist: 'A & B', bpm: 122, key: 'Am' }] }]);
});
test('many markers on a steady song become one grid; real drift stays bent', () => {
  const steady = X.rbGrid([0.025, 48.026, 48.525, 49.026, 49.525, 50.026].map((at, i) => ({ at, bpm: 120, beat: i < 2 ? 1 : ((i - 1) % 4) + 1 })));
  assert.equal(steady.anchors, null); assert.ok(Math.abs(steady.first - 0.025) < 1e-9);
  const live = X.rbGrid([{ at: 1, bpm: 120, beat: 1 }, { at: 9, bpm: 123, beat: 1 }, { at: 9 + 16 * 60 / 123, bpm: 118, beat: 1 }]); assert.ok(live.anchors);
  const g = new X.Grid(live); assert.ok(Math.abs(g.beatAt(1)) < 1e-9 && Math.abs(g.beatAt(9) - 16) < 1e-9 && Math.abs(g.beatAt(9 + 16 * 60 / 123) - 32) < 1e-6);
});
test('says which folder to open, on Mac and Windows', () => {
  const f = X.rbFolders(['/Users/ro/Music/House/a.mp3', '/Users/ro/Music/House/x/b.mp3', '/Users/ro/Music/c.mp3', '/Users/ro/Downloads/d.mp3', '/Volumes/SSD/Tunes/e.mp3']);
  assert.deepEqual(f, [{ folder: '/Users/ro/Music', count: 3 }, { folder: '/Users/ro/Downloads', count: 1 }, { folder: '/Volumes/SSD/Tunes', count: 1 }]);
  assert.deepEqual(X.rbFolders(['C:/Users/ro/Music/a/1.mp3', 'C:/Users/ro/Music/b/2.mp3']), [{ folder: 'C:/Users/ro/Music', count: 2 }]);
  assert.equal(X.rbFolders(['D:/Music/a.mp3'])[0].folder, 'D:/Music');
});
test('finds files after a move, by the longest matching path, any case or accent form', () => {
  const T = [{ rid: '1', path: 'C:/Music/Artist/Album/01.mp3', size: 5 }, { rid: '2', path: 'C:/Music/Other/Album/01.mp3', size: 9 }, { rid: '3', path: 'C:/Music/Café.mp3' }, { rid: '4', path: 'C:/Music/gone.mp3' }];
  const m = X.rbMatch(T, [{ rel: 'artist/Album/01.mp3', size: 1 }, { rel: 'Other/Album/01.mp3', size: 9 }, { rel: 'Cafe\u0301.mp3', size: 2 }]);
  assert.equal(m.get('1').rel, 'artist/Album/01.mp3'); assert.equal(m.get('2').rel, 'Other/Album/01.mp3'); assert.ok(m.get('3')); assert.ok(!m.has('4'));
});
test('a big library parses quickly', () => {
  const n = 12000, xml = file('<COLLECTION>' + Array.from({ length: n }, (_, i) => track(i, 'Song ' + i, `file://localhost/Users/me/Music/${i % 300}/${i}.mp3`, '', '<TEMPO Inizio="0.1" Bpm="122.00" Metro="4/4" Battito="1"/>'.repeat(6))).join('\n') + '</COLLECTION><PLAYLISTS></PLAYLISTS>');
  const t = performance.now(), r = X.parseRekordbox(xml); assert.equal(r.tracks.length, n); const ms = performance.now() - t; console.log(`${n} tracks, ${(xml.length / 1e6).toFixed(0)} MB, ${ms.toFixed(0)} ms`); assert.ok(ms < 4000);
});
test('rekordbox grid that is 26 ms off is pulled onto the kicks, and the phrase is found', () => {
  const s = X.STARTERS[3], { L, R } = X.renderStarter(s, 44100), spb = 60 / s.bpm, off = 0.026;
  const a = X.analyseTrack(L, R, 44100, { grid: { bpm: s.bpm, first: s.first + 4 * 5 * spb + off, anchors: null }, key: { pc: s.pc, minor: s.minor, confidence: 1 } });
  const d = a.grid.first - s.first; console.log('grid error', (X.wrap(d, spb) * 1000).toFixed(1), 'ms, bars', X.mod(Math.round(d / spb), 4), 'phrase', X.mod(Math.round(d / spb), 32)); assert.ok(Math.abs(X.wrap(d, spb)) < 0.005); assert.equal(X.mod(Math.round(d / spb), 32), 0);
});
