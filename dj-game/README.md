# Hold the Floor

A DJ trainer that you play with a real controller. You start in a bedroom with
three friends and work up to a main stage. Every blend gets a grade with the
reason behind it, and the crowd decides whether you keep the room.

Everything is in one file: `hold-the-floor.html`. There is nothing to install.

## Start

1. Plug the controller in by USB. Close rekordbox, Serato and any other DJ app.
2. Open `hold-the-floor.html` in Chrome or Edge on a computer.
3. Press **Connect your controller** and choose **Allow** when the browser asks
   about MIDI devices.
4. Move each control once. It lights up in the picture when the page hears it.
5. Press **Play level 1**.

It also works with a mouse and keyboard. The keys are listed under **Controller**.
On a small laptop, press **Full screen** for more room.

### Controllers

| Works from a preset | Notes |
| --- | --- |
| Pioneer DDJ-FLX4, DDJ-400, DDJ-SB3 | All controls |
| Pioneer DDJ-200, DDJ-SB2 | No loop or jump pads on the SB2 |
| Hercules DJControl Inpulse 200, 300, 500, Starlight | Only the knobs the model has |
| Numark Mixtrack Pro FX, Mixtrack Platinum FX, Party Mix | |

For anything else, press **Teach it my way** and move each control once when asked.
The mapping is saved for next time. To fix a single control, click it in the picture.

The presets were checked against the mapping files of the
[Mixxx](https://mixxx.org) project and tested with a simulated controller. The
DDJ-FLX4 has also been played for real. The others have not. If the tempo slider
works backwards, press **Tempo direction** under **Controller**.

### Every control on the DDJ-FLX4

| Control | In the game |
| --- | --- |
| HOT CUE pads | 1 to 4 jump to Start, Drop, Break, Out. 5 and 6 loop 4 and 8 beats, 7 skips back 16, 8 is the echo. A button under **Controller** turns 5 to 8 into plain hot cues. SHIFT + pad clears a cue |
| PAD FX pads | Rolls, echo, reverb, flanger, gate and brake, for as long as you hold the pad. The song comes back where it would have been |
| BEAT JUMP pads | Skip 1, 2, 4 or 8 beats back or forward |
| SAMPLER pads | Horn, siren, riser, boom, hey, clap, laser, drop. SHIFT + pad stops them |
| SHIFT + a pad mode | Keyboard (chords in the song's key), more pad effects, Beat Loop from 1/4 to 32 beats. Key Shift is not in the game |
| IN / 4 BEAT, OUT, RELOOP/EXIT | Tap IN and OUT to mark a loop, or hold IN for four beats. EXIT leaves it and brings it back |
| CUE/LOOP CALL | Halves or doubles a loop. Without one, jumps to the next or previous cue. With SHIFT, 16 beats back or forward |
| BEAT FX | SELECT, BEAT, CH SELECT, LEVEL/DEPTH and ON/OFF, with echo, reverb, flanger and gate |
| SHIFT + CUE, + BEAT SYNC, + PLAY | Back to the start, tempo range, play backwards |
| SMART FADER, SMART CFX, MASTER CUE | Their numbers are not published. Press each one once on the **Controller** page and say which it was |
| MASTER LEVEL, HEADPHONES LEVEL, MIC LEVEL | Handled inside the controller |

The **Controller** page draws the FLX4. Every control lights up when you touch it and
says what it does. The lesson **The other buttons** walks through the extras.

### Sound

The first time, the game asks where your speaker is plugged in, plays a sound, and
asks if you heard it. It never asks for the microphone to play through speakers.

- **Speaker in the back of the FLX4** is the easiest: speaker and headphones both work
  with no permission. Choose the FLX4 as the computer's sound output.
- **Speaker in the computer, headphones in the FLX4** uses two outputs. Chrome only
  lets a page use a second output after the microphone is allowed, so **Connect my
  headphones** asks for that once. Nothing is recorded.

## Levels

48 levels in eight rooms, six in each: the bedroom, house party, back bar, rooftop,
basement, warehouse, beach and main stage. Levels in a room open one after another.
Pass three of them and the next room opens.

Every level has one goal marked **To pass** and two bonus stars. The pass mark is on
the home screen before you play, on a bar while you play, and on the results page
with how far off you were and which drill would help.

- While both songs play, **This blend** shows the five parts of your score live.
- On a set, the card works out what the blends you have left need to score.
- **How scoring works** on the home screen explains every part.

Early levels run the **guide**: the moves scroll toward a line, a count brings you
in, and ghost markers on the faders and knobs show where your hands should be. It
teaches seven transitions: bass swap, crossfader blend, long blend, filter fade,
echo out, loop and layer, and the cut. The guide fades out as the rooms get bigger.
With Sync on, a start within a beat of the 1 is pulled onto it.

## Workshop

One move at a time, on a loop, scored out of 100. 70 passes, 85 and 95 earn the
other two stars.

| Drill | What you practise |
| --- | --- |
| Smooth crossfade, Ride the fader | Steady hands, no sudden arrivals |
| Bass trade | Swapping the low EQs on the 1 |
| Start on the 1, Cuts on the beat | Timing |
| Match the tempo, Lock the beat | Tempo slider and jog wheel, against the clock |
| Filter sweep, Echo out, Catch the loop | Effects in time |

Below the drills are seven whole blends, one for each transition. On a controller,
push the browse knob for the next drill.

In **Free play** you can turn the guide on for any two songs. After a blend, press
**Listen back** to hear it, or **Try that blend again** to rewind and repeat it.
To open every level at once, use the switch under
**Controller**.

## Music

30 original tracks are built in, made by the page itself: downtempo, reggaeton and
tropical pop from 88 to 102 BPM, disco and Afro house from 108 to 113, house, tropical,
melodic and trance from 118 to 128, garage, trance, techno and hard dance from 132 to 150,
and drum and bass at 174 and 176. An 88 BPM song also mixes into 176: one slow beat is
two fast ones.

Press the arrow next to a song under **Music** to hear the drop. **Skip** keeps a song out
of your levels, which then play the closest match in speed and key. If music is already
playing, the preview goes to your headphones only.

There is no key lock, so speeding a song up raises its pitch, like vinyl. The **Fit**
column under **Music** counts that in. After a blend with Sync, the new song eases back to
its own speed, so a set can climb.

### From rekordbox

1. In rekordbox, choose **File > Export Collection in xml format**.
2. In the game, open **Music > Add music, or rekordbox** and choose that file.
3. Open the folder where the songs live. The page asks to read it, nothing else.

Playlists, beat grids, keys, ratings and hot cues come across. Press **Use in my
levels** on a playlist and the levels are played with those songs. The export is a
snapshot: export again after you change your library. Streamed songs
(Spotify, TIDAL and the like) are locked, so they cannot play here. Playlists that hold
some are listed with how many can play, and a button copies the names of the rest.

Nothing is uploaded. The songs are read from your disk while you play.

### Loose files

Drop in MP3, M4A (AAC), WAV, FLAC or AIFF files. Apple Lossless will not open. Songs from Spotify, Apple Music and
other streaming services will not open; bought or downloaded files will.

For these, the page finds the tempo, the beat grid, the first beat of each phrase
and the key by listening. That works best on music with a steady kick. On garage and
swung hip-hop the speed is right but the beat can land half a beat off.

- If a track says **Beat grid unsure**, or the beat lines sit off the kicks, use
  **Grid** on the deck.
- The detected key can be a step out. Change it under **Music** if you know better.

## How a transition is graded

| Part | Weight | What it measures |
| --- | --- | --- |
| Beat | 32 | How far apart the kicks landed, in milliseconds |
| Phrase | 20 | Whether the tracks' 32-beat blocks lined up |
| Bass | 20 | Whether two basslines played at once, and where you swapped |
| Key | 16 | Whether the two tracks fit in harmony |
| Level | 12 | Whether the volume jumped or sagged |

A quarter of the score comes from the weakest part, so one serious mistake cannot
hide behind four good ones. Song choice is judged separately: the crowd wants a
different energy at each point of the night.

## Change it

```
node build.mjs                      # src/ -> hold-the-floor.html
node test/judge.test.mjs            # grading rules
node test/analysis.test.mjs         # tempo, beat, phrase and key detection
node test/guide.test.mjs            # timing of the guided moves
node test/career.test.mjs           # levels, stars, unlocks and drills
node test/core.test.mjs             # jumps and Sync landing on time
node test/rekordbox.test.mjs        # reading a rekordbox export
node test/e2e.cjs level:4           # a robot DJ plays a whole level
node test/e2e.cjs drill:cross       # one take of a Workshop drill
node test/e2e.cjs blend:5:true      # plays the page through a simulated DDJ-FLX4
```

The last one needs Playwright. The scenario names are in `test/e2e.cjs`.

## Credits

- Controller control numbers and connect messages: Mixxx's published mappings.
- Typeface: Archivo, SIL Open Font License (`assets/archivo-OFL.txt`).
