// SNK Neo Geo YM2610 / Metal Slug Inspired Multi-Channel Arcade Synthesizer
// Features:
//   - Precision Web Audio lookahead 16th-note sequencer (zero timing jitter)
//   - Master DynamicsCompressor + Warm Stereo Echo Send + Overdriven Guitar Drive
//   - 6-channel band: Overdriven Lead Guitar, FM Brass Stabs, Funky Slap/Rock Bass,
//     Jazz-Rock Chord Comping, Full Military/Rock Drum Kit (Kick/Snare/Rolls/Hats/Toms/Crash),
//     plus Biome Signature Instruments
//   - 10 full 64-step (4-bar A+B) compositions for all 8 Biomes + Boss + Final Boss

import { IS_TOUCH_DEV } from './touchDetect.js';

// iPhone / iPad (iPadOS 13+ reports a Macintosh UA but has multi-touch).
const _nav = typeof navigator !== 'undefined' ? navigator : {};
const _ua = _nav.userAgent || '';
export const IS_IOS = /iPad|iPhone|iPod/.test(_ua) || (/Macintosh/.test(_ua) && (_nav.maxTouchPoints || 0) > 1);
// Touch / iOS devices get the mobile audio profile: larger output buffer (latencyHint 'playback'),
// deeper BGM lookahead, SFX polyphony cap, gesture unlock + interruption recovery, mp3 announcer.
// Desktop behaviour is unchanged.
export const MOBILE_AUDIO = IS_TOUCH_DEV || IS_IOS;
// iOS only grants audio activation on these (touchstart / pointerdown are not reliable there).
const UNLOCK_EVENTS = ['touchend', 'pointerup', 'click', 'keydown'];

function canPlayOggOpus() {
  try {
    const a = document.createElement('audio');
    return !!(a.canPlayType && a.canPlayType('audio/ogg; codecs="opus"'));
  } catch (e) { return false; }
}

const NOTE_FREQ = {
  A1: 55.00, Bb1: 58.27, B1: 61.74,
  C2: 65.41, Cs2: 69.30, D2: 73.42, Eb2: 77.78, E2: 82.41, F2: 87.31, Fs2: 92.50, G2: 98.00, Ab2: 103.83, A2: 110.00, Bb2: 116.54, B2: 123.47,
  C3: 130.81, Cs3: 138.59, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, Fs3: 185.00, G3: 196.00, Ab3: 207.65, A3: 220.00, Bb3: 233.08, B3: 246.94,
  C4: 261.63, Cs4: 277.18, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.00, Ab4: 415.30, A4: 440.00, Bb4: 466.16, B4: 493.88,
  C5: 523.25, Cs5: 554.37, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, Ab5: 830.61, A5: 880.00, Bb5: 932.33, B5: 987.77,
  C6: 1046.50, Cs6: 1108.73, D6: 1174.66, Eb6: 1244.51, E6: 1318.51, F6: 1396.91, G6: 1567.98,
};

function nf(n) {
  return n ? (NOTE_FREQ[n] || 0) : 0;
}

// Compact event helper: [step (0..63), note, durationIn16ths, velocity?]
// Chords: [step, [n1, n2, n3], durationIn16ths]
// Drums: 64-char pattern string (K=kick, S=snare, H=openhat, h=closedhat, C=crash, T=hi-tom, t=lo-tom, r=snare-roll, B=kick+crash, X=kick+hat, Y=snare+hat)

const SONGS = {
  // STAGE 1: VALLEY — "Main Theme from Frog Slug" (134 BPM heroic military funk-rock march!)
  valley: {
    bpm: 134,
    leadPatch: 'guitar',
    arpPatch: 'brass',
    bassPatch: 'rock',
    steps: 64,
    drums:
      'B.h.Y.h.K.h.Y.h.X.h.Y.h.K.H.Y.r.' +
      'X.h.Y.h.K.K.Y.h.X.h.Y.h.K.T.S.t.' +
      'B.h.Y.h.K.h.Y.h.X.K.Y.h.K.H.Y.h.' +
      'X.h.Y.h.K.K.Y.h.K.T.T.t.S.r.S.S.',
    bass: [
      [0,'A2',2],[2,'A2',1],[3,'A3',1],[4,'A2',2],[6,'G2',2],[8,'A2',2],[10,'C3',2],[12,'D3',2],[14,'C3',2],
      [16,'F2',2],[18,'F2',1],[19,'F3',1],[20,'F2',2],[22,'G2',2],[24,'G2',2],[26,'G3',2],[28,'E2',2],[30,'G2',2],
      [32,'A2',2],[34,'A2',1],[35,'A3',1],[36,'A2',2],[38,'G2',2],[40,'D2',2],[42,'D3',2],[44,'F2',2],[46,'G2',2],
      [48,'F2',2],[50,'F3',2],[52,'G2',2],[54,'G3',2],[56,'E2',2],[58,'Ab2',2],[60,'B2',2],[62,'E3',2],
    ],
    chords: [
      [0,['A3','C4','E4'],3],[6,['G3','B3','D4'],2],[12,['A3','D4','E4'],3],
      [16,['F3','A3','C4'],3],[24,['G3','B3','D4'],3],[28,['E3','Ab3','B3'],3],
      [32,['A3','C4','E4'],3],[40,['D3','F3','A3'],3],[48,['F3','A3','C4'],3],
      [52,['G3','B3','D4'],3],[56,['E3','Ab3','B3','D4'],6],
    ],
    lead: [
      // Bar 1-2: Iconic Metal Slug heroic syncopated horn/guitar hook!
      [0,'A4',2],[2,'C5',1],[3,'D5',3],[6,'E5',2],[8,'E5',2],[10,'G5',2],[12,'E5',2],[14,'D5',2],
      [16,'C5',3],[19,'A4',1],[20,'C5',2],[22,'D5',2],[24,'B4',4],[28,'G4',2],[30,'Ab4',2],
      // Bar 3-4: Soaring B-phrase climax with bluesy bend feel!
      [32,'A4',2],[34,'C5',1],[35,'E5',3],[38,'G5',2],[40,'A5',3],[43,'G5',1],[44,'F5',2],[46,'E5',2],
      [48,'F5',3],[51,'E5',1],[52,'D5',2],[54,'G5',2],[56,'E5',6],[62,'D5',2],
    ],
    brass: [
      [0,'E5',2],[6,'D5',2],[12,'C5',2],[16,'A4',2],[24,'D5',2],[28,'B4',3],
      [32,'E5',2],[40,'F5',2],[48,'A5',2],[52,'B5',2],[56,'Ab5',4],[60,'B5',3],
    ],
  },

  // STAGE 2: DESERT — "Judgement / Sandstorm Hijaz" (138 BPM Metal Slug 2 Arabian action rock!)
  desert: {
    bpm: 138,
    leadPatch: 'oud',
    arpPatch: 'brass',
    bassPatch: 'rock',
    steps: 64,
    drums:
      'B.h.S.K.h.K.S.h.X.h.S.K.h.H.S.r.' +
      'X.h.S.K.h.K.S.h.K.h.S.K.T.t.S.h.' +
      'B.h.S.K.h.K.S.h.X.K.S.K.h.H.S.h.' +
      'X.h.S.K.K.K.S.h.T.t.S.r.S.S.K.S.',
    bass: [
      [0,'E2',2],[2,'E2',1],[3,'E3',1],[4,'F2',2],[6,'E2',2],[8,'E2',2],[10,'G2',2],[12,'F2',2],[14,'E2',2],
      [16,'D2',2],[18,'D3',2],[20,'F2',2],[22,'D2',2],[24,'E2',2],[26,'Ab2',2],[28,'B2',2],[30,'E2',2],
      [32,'E2',2],[34,'E3',2],[36,'F2',2],[38,'Ab2',2],[40,'A2',2],[42,'G2',2],[44,'F2',2],[46,'E2',2],
      [48,'F2',2],[50,'F3',2],[52,'D2',2],[54,'F2',2],[56,'E2',2],[58,'E2',2],[60,'B1',2],[62,'E2',2],
    ],
    chords: [
      [0,['E3','Ab3','B3'],3],[6,['F3','A3','C4'],2],[12,['E3','Ab3','B3'],3],
      [16,['D3','F3','A3'],4],[24,['E3','Ab3','B3'],4],
      [32,['E3','Ab3','B3'],3],[40,['A3','C4','E4'],4],[48,['F3','A3','C4'],3],[56,['E3','Ab3','B3'],6],
    ],
    lead: [
      // Exotic Hijaz / Phrygian Dominant Metal Slug 2 Mission 1 vibe!
      [0,'E5',2],[2,'F5',1],[3,'Ab5',3],[6,'F5',2],[8,'E5',2],[10,'F5',1],[11,'Ab5',1],[12,'B5',2],[14,'Ab5',2],
      [16,'F5',3],[19,'E5',1],[20,'D5',2],[22,'F5',2],[24,'E5',5],[29,'D5',1],[30,'E5',2],
      [32,'Ab5',2],[34,'B5',1],[35,'C6',3],[38,'B5',2],[40,'A5',2],[42,'G5',2],[44,'F5',2],[46,'E5',2],
      [48,'F5',2],[50,'Ab5',2],[52,'F5',2],[54,'D5',2],[56,'E5',6],[62,'B4',2],
    ],
    brass: [
      [0,'B4',2],[4,'C5',2],[8,'B4',2],[16,'A4',3],[24,'Ab4',3],
      [32,'E5',2],[36,'F5',2],[40,'E5',2],[48,'C5',2],[56,'B4',5],
    ],
  },

  // STAGE 3: OASIS — "Emerald Jazz-Funk Adventure" (132 BPM upbeat Neo Geo brass-funk groove!)
  oasis: {
    bpm: 132,
    leadPatch: 'marimba',
    arpPatch: 'brass',
    bassPatch: 'slap',
    steps: 64,
    drums:
      'B.h.Y.h.h.K.Y.h.X.h.Y.K.h.H.Y.h.' +
      'X.h.Y.h.K.h.Y.K.X.h.Y.h.T.t.S.r.' +
      'B.h.Y.h.h.K.Y.h.X.K.Y.h.h.H.Y.h.' +
      'X.h.Y.K.K.h.Y.h.K.T.S.t.S.r.S.S.',
    bass: [
      [0,'C3',2],[3,'G2',1],[4,'C3',2],[6,'E3',2],[8,'F2',2],[11,'C3',1],[12,'F2',2],[14,'A2',2],
      [16,'G2',2],[19,'D3',1],[20,'G2',2],[22,'B2',2],[24,'A2',2],[26,'G2',2],[28,'E2',2],[30,'G2',2],
      [32,'C3',2],[35,'E3',1],[36,'G3',2],[38,'E3',2],[40,'F2',2],[42,'A2',2],[44,'C3',2],[46,'A2',2],
      [48,'D2',2],[50,'F2',2],[52,'G2',2],[54,'B2',2],[56,'C3',2],[58,'G2',2],[60,'E2',2],[62,'G2',2],
    ],
    chords: [
      [0,['C4','E4','G4'],2],[6,['C4','E4','G4'],2],[8,['F3','A3','C4'],3],[16,['G3','B3','D4'],3],[24,['A3','C4','E4'],3],
      [32,['C4','E4','G4'],3],[40,['F3','A3','C4'],3],[48,['D3','F3','A3'],3],[52,['G3','B3','D4'],3],[56,['C4','E4','G4'],5],
    ],
    lead: [
      [0,'E5',2],[2,'G5',1],[3,'A5',3],[6,'G5',2],[8,'F5',2],[10,'A5',2],[12,'G5',2],[14,'E5',2],
      [16,'D5',2],[18,'E5',1],[19,'G5',3],[22,'A5',2],[24,'C6',4],[28,'A5',2],[30,'G5',2],
      [32,'E5',2],[34,'G5',1],[35,'C6',3],[38,'B5',2],[40,'A5',2],[42,'G5',2],[44,'F5',2],[46,'A5',2],
      [48,'G5',2],[50,'F5',2],[52,'E5',2],[54,'D5',2],[56,'C5',6],[62,'G4',2],
    ],
    brass: [
      [0,'C5',2],[6,'E5',2],[8,'C5',2],[16,'B4',2],[24,'E5',3],
      [32,'G5',2],[40,'C6',2],[48,'A5',2],[52,'B5',2],[56,'C6',4],
    ],
  },

  // STAGE 4: CAVE — "Midnight Crystal Cavern" (136 BPM driving moody synth-rock + crystal bells!)
  cave: {
    bpm: 136,
    leadPatch: 'guitar',
    arpPatch: 'crystal',
    bassPatch: 'rock',
    steps: 64,
    drums:
      'B.h.Y.h.K.K.Y.h.X.h.Y.h.K.H.Y.h.' +
      'X.K.Y.h.K.K.Y.h.X.h.Y.h.K.T.S.t.' +
      'B.h.Y.h.K.K.Y.h.X.h.Y.K.K.H.Y.r.' +
      'X.K.Y.h.K.K.Y.h.T.T.t.t.S.r.S.S.',
    bass: [
      [0,'D2',2],[2,'D2',1],[3,'D3',1],[4,'D2',2],[6,'C2',2],[8,'Bb1',2],[10,'Bb2',2],[12,'C2',2],[14,'C3',2],
      [16,'D2',2],[18,'D3',2],[20,'F2',2],[22,'G2',2],[24,'A2',2],[26,'G2',2],[28,'F2',2],[30,'E2',2],
      [32,'D2',2],[34,'D3',2],[36,'F2',2],[38,'D2',2],[40,'G2',2],[42,'Bb2',2],[44,'G2',2],[46,'F2',2],
      [48,'Bb1',2],[50,'Bb2',2],[52,'C2',2],[54,'C3',2],[56,'A1',2],[58,'Cs2',2],[60,'E2',2],[62,'A2',2],
    ],
    chords: [
      [0,['D3','F3','A3'],3],[8,['Bb2','D3','F3'],3],[12,['C3','E3','G3'],3],
      [16,['D3','F3','A3'],4],[24,['A2','Cs3','E3'],4],
      [32,['D3','F3','A3'],4],[40,['G3','Bb3','D4'],4],[48,['Bb2','D3','F3'],3],[56,['A2','Cs3','E3'],6],
    ],
    lead: [
      [0,'D5',3],[3,'F5',1],[4,'A5',2],[6,'G5',2],[8,'F5',3],[11,'E5',1],[12,'D5',2],[14,'C5',2],
      [16,'D5',2],[18,'F5',2],[20,'A5',2],[22,'C6',2],[24,'A5',6],[30,'G5',2],
      [32,'A5',2],[34,'Bb5',1],[35,'A5',1],[36,'G5',2],[38,'F5',2],[40,'G5',3],[43,'A5',1],[44,'Bb5',2],[46,'G5',2],
      [48,'F5',2],[50,'G5',2],[52,'E5',2],[54,'F5',2],[56,'E5',4],[60,'Cs5',4],
    ],
    brass: [
      [0,'A5',1],[2,'F5',1],[4,'D5',1],[6,'A5',1],[8,'Bb5',1],[10,'F5',1],[12,'G5',1],[14,'E5',1],
      [32,'D6',1],[34,'A5',1],[36,'F5',1],[38,'D5',1],[40,'Bb5',1],[42,'G5',1],[48,'F5',2],[56,'A5',4],
    ],
  },

  // STAGE 5: OCEAN — "Assault Battleship March" (140 BPM sweeping heroic naval brass & rock!)
  ocean: {
    bpm: 140,
    leadPatch: 'brass',
    arpPatch: 'guitar',
    bassPatch: 'rock',
    steps: 64,
    drums:
      'B.r.Y.h.K.K.Y.h.X.h.Y.h.K.K.Y.r.' +
      'X.h.Y.h.K.K.Y.K.X.h.Y.h.K.T.S.t.' +
      'B.r.Y.h.K.K.Y.h.X.K.Y.h.K.H.Y.r.' +
      'X.h.Y.K.K.K.Y.h.K.T.T.t.S.r.S.S.',
    bass: [
      [0,'G2',2],[2,'G2',1],[3,'B2',1],[4,'D3',2],[6,'G2',2],[8,'C3',2],[10,'C3',1],[11,'E3',1],[12,'G2',2],[14,'E2',2],
      [16,'D2',2],[18,'Fs2',2],[20,'A2',2],[22,'D3',2],[24,'G2',2],[26,'B2',2],[28,'D3',2],[30,'D2',2],
      [32,'E2',2],[34,'G2',2],[36,'B2',2],[38,'E3',2],[40,'C2',2],[42,'E2',2],[44,'G2',2],[46,'C3',2],
      [48,'A2',2],[50,'C3',2],[52,'D2',2],[54,'Fs2',2],[56,'G2',2],[58,'G2',2],[60,'D2',2],[62,'Fs2',2],
    ],
    chords: [
      [0,['G3','B3','D4'],4],[8,['C3','E3','G3'],4],[16,['D3','Fs3','A3'],4],[24,['G3','B3','D4'],4],
      [32,['E3','G3','B3'],4],[40,['C3','E3','G3'],4],[48,['A3','C4','E4'],3],[52,['D3','Fs3','A3'],3],[56,['G3','B3','D4'],6],
    ],
    lead: [
      [0,'G4',2],[2,'B4',1],[3,'D5',3],[6,'G5',2],[8,'E5',3],[11,'D5',1],[12,'C5',2],[14,'B4',2],
      [16,'A4',2],[18,'B4',1],[19,'C5',1],[20,'D5',2],[22,'Fs5',2],[24,'G5',5],[29,'Fs5',1],[30,'D5',2],
      [32,'E5',3],[35,'G5',1],[36,'B5',2],[38,'A5',2],[40,'G5',3],[43,'E5',1],[44,'C5',2],[46,'E5',2],
      [48,'A5',2],[50,'G5',2],[52,'Fs5',2],[54,'D5',2],[56,'G5',6],[62,'D5',2],
    ],
    brass: [
      [0,'D5',3],[8,'G5',3],[16,'Fs5',3],[24,'B5',3],
      [32,'B5',3],[40,'C6',3],[48,'C6',2],[52,'A5',2],[56,'B5',5],
    ],
  },

  // STAGE 6: DEEP SEA — "Abyssal Aqua Groove" (116 BPM lush Metal Slug 3 underwater fusion!)
  deepsea: {
    bpm: 116,
    leadPatch: 'aqua',
    arpPatch: 'crystal',
    bassPatch: 'slap',
    steps: 64,
    drums:
      'B...h.h.Y...h.K.X...h.H.Y...h...' +
      'X...h.K.Y...h.h.K...h.H.Y.h.T.t.' +
      'B...h.h.Y...h.K.X.K.h.H.Y...h...' +
      'X...h.K.Y...h.h.K.h.T.t.Y...S...',
    bass: [
      [0,'C2',3],[4,'G2',2],[6,'C3',2],[8,'A2',3],[12,'E2',2],[14,'A2',2],
      [16,'F2',3],[20,'C3',2],[22,'F2',2],[24,'G2',3],[28,'D2',2],[30,'G2',2],
      [32,'E2',3],[36,'B2',2],[38,'E3',2],[40,'A2',3],[44,'E2',2],[46,'G2',2],
      [48,'F2',3],[52,'G2',3],[56,'C2',4],[60,'G2',4],
    ],
    chords: [
      [0,['C4','E4','G4','B4'],6],[8,['A3','C4','E4','G4'],6],
      [16,['F3','A3','C4','E4'],6],[24,['G3','B3','D4','F4'],6],
      [32,['E3','G3','B3','D4'],6],[40,['A3','C4','E4','G4'],6],
      [48,['F3','A3','C4','E4'],4],[52,['G3','B3','D4','F4'],4],[56,['C4','E4','G4','B4'],6],
    ],
    lead: [
      [0,'G5',3],[3,'E5',1],[4,'D5',2],[6,'C5',2],[8,'E5',3],[11,'G5',1],[12,'A5',4],
      [16,'F5',3],[19,'A5',1],[20,'G5',2],[22,'E5',2],[24,'D5',6],[30,'E5',2],
      [32,'G5',3],[35,'B5',1],[36,'A5',2],[38,'G5',2],[40,'E5',3],[43,'D5',1],[44,'C5',4],
      [48,'F5',2],[50,'A5',2],[52,'G5',2],[54,'D5',2],[56,'E5',4],[60,'C5',4],
    ],
    brass: [
      [2,'E5',1],[6,'B5',1],[10,'C5',1],[14,'G5',1],[18,'A5',1],[22,'E5',1],[26,'B5',1],[30,'D5',1],
      [34,'B5',1],[38,'G5',1],[42,'C6',1],[46,'G5',1],[50,'A5',1],[54,'B5',1],[58,'G5',2],
    ],
  },

  // STAGE 7: SKY — "Cloud Ace Afterburner" (150 BPM blazing aerial guitar & brass anthem!)
  sky: {
    bpm: 150,
    leadPatch: 'guitar',
    arpPatch: 'brass',
    bassPatch: 'rock',
    steps: 64,
    drums:
      'B.h.Y.h.K.K.Y.h.X.K.Y.h.K.H.Y.h.' +
      'X.K.Y.h.K.K.Y.K.X.h.Y.h.K.T.S.t.' +
      'B.h.Y.h.K.K.Y.h.X.K.Y.K.K.H.Y.r.' +
      'X.K.Y.h.K.K.Y.h.T.T.t.t.S.r.S.S.',
    bass: [
      [0,'F2',2],[2,'F2',1],[3,'F3',1],[4,'F2',2],[6,'C3',2],[8,'G2',2],[10,'G2',1],[11,'G3',1],[12,'G2',2],[14,'D3',2],
      [16,'A2',2],[18,'A2',1],[19,'A3',1],[20,'A2',2],[22,'E3',2],[24,'G2',2],[26,'A2',2],[28,'C3',2],[30,'G2',2],
      [32,'F2',2],[34,'F3',2],[36,'C3',2],[38,'F2',2],[40,'G2',2],[42,'G3',2],[44,'D3',2],[46,'G2',2],
      [48,'E2',2],[50,'E3',2],[52,'A2',2],[54,'G2',2],[56,'F2',2],[58,'G2',2],[60,'A2',2],[62,'G2',2],
    ],
    chords: [
      [0,['F3','A3','C4'],4],[8,['G3','B3','D4'],4],[16,['A3','C4','E4'],4],[24,['G3','B3','D4'],4],
      [32,['F3','A3','C4'],4],[40,['G3','B3','D4'],4],[48,['E3','G3','B3'],3],[52,['A3','C4','E4'],3],[56,['G3','C4','D4'],6],
    ],
    lead: [
      [0,'C5',2],[2,'D5',1],[3,'E5',1],[4,'G5',2],[6,'A5',2],[8,'B5',3],[11,'A5',1],[12,'G5',2],[14,'D5',2],
      [16,'E5',2],[18,'G5',1],[19,'A5',1],[20,'C6',3],[23,'B5',1],[24,'A5',2],[26,'G5',2],[28,'E5',2],[30,'D5',2],
      [32,'C5',2],[34,'F5',2],[36,'A5',2],[38,'C6',2],[40,'D6',3],[43,'C6',1],[44,'B5',2],[46,'G5',2],
      [48,'B5',2],[50,'A5',2],[52,'G5',2],[54,'E5',2],[56,'A5',4],[60,'G5',4],
    ],
    brass: [
      [0,'A5',2],[8,'B5',2],[16,'C6',2],[24,'B5',2],
      [32,'C6',2],[40,'D6',2],[48,'B5',2],[52,'C6',2],[56,'D6',5],
    ],
  },

  // STAGE 8: SPACE — "Final Attack: Cosmic Goat Citadel" (154 BPM Metal Slug 3 Final Mission!)
  space: {
    bpm: 154,
    leadPatch: 'guitar',
    arpPatch: 'crystal',
    bassPatch: 'metal',
    steps: 64,
    drums:
      'B.K.Y.K.K.K.Y.K.X.K.Y.K.K.H.Y.r.' +
      'X.K.Y.K.K.K.Y.K.X.K.Y.K.T.T.S.t.' +
      'B.K.Y.K.K.K.Y.K.X.K.Y.K.K.H.Y.K.' +
      'X.K.Y.K.K.K.Y.K.T.t.T.t.S.r.S.S.',
    bass: [
      [0,'E2',2],[2,'E2',1],[3,'E2',1],[4,'E3',2],[6,'G2',2],[8,'A2',2],[10,'A2',1],[11,'A2',1],[12,'G2',2],[14,'Fs2',2],
      [16,'C2',2],[18,'C2',1],[19,'C3',1],[20,'D2',2],[22,'D3',2],[24,'E2',2],[26,'E2',1],[27,'G2',1],[28,'B2',2],[30,'G2',2],
      [32,'E2',2],[34,'E3',2],[36,'D2',2],[38,'D3',2],[40,'C2',2],[42,'C3',2],[44,'B1',2],[46,'B2',2],
      [48,'C2',2],[50,'D2',2],[52,'E2',2],[54,'G2',2],[56,'B1',2],[58,'B1',2],[60,'Eb2',2],[62,'Fs2',2],
    ],
    chords: [
      [0,['E3','G3','B3'],4],[8,['A3','C4','E4'],4],[16,['C3','E3','G3'],3],[20,['D3','Fs3','A3'],3],[24,['E3','G3','B3'],6],
      [32,['E3','G3','B3'],4],[40,['C3','E3','G3'],4],[48,['A3','C4','E4'],3],[56,['B2','Eb3','Fs3'],6],
    ],
    lead: [
      [0,'E5',2],[2,'G5',1],[3,'Fs5',1],[4,'E5',2],[6,'B4',2],[8,'E5',2],[10,'G5',1],[11,'A5',1],[12,'B5',4],
      [16,'C6',2],[18,'B5',2],[20,'A5',2],[22,'Fs5',2],[24,'G5',4],[28,'E5',4],
      [32,'B5',3],[35,'A5',1],[36,'G5',2],[38,'Fs5',2],[40,'E5',2],[42,'G5',2],[44,'B5',2],[46,'E6',2],
      [48,'C6',2],[50,'B5',2],[52,'A5',2],[54,'G5',2],[56,'Fs5',4],[60,'B5',4],
    ],
    brass: [
      [0,'E5',1],[2,'B5',1],[4,'G5',1],[6,'E6',1],[8,'A5',1],[10,'E5',1],[12,'C6',1],[14,'A5',1],
      [32,'E6',1],[34,'B5',1],[36,'G5',1],[38,'E5',1],[48,'C6',2],[52,'A5',2],[56,'B5',6],
    ],
  },

  // BOSS BATTLE — "Steel Beast 7 Beats" (152 BPM ferocious Neo Geo Metal Slug Boss Rock!)
  boss: {
    bpm: 152,
    leadPatch: 'guitar',
    arpPatch: 'brass',
    bassPatch: 'metal',
    steps: 64,
    drums:
      'B.K.Y.K.K.K.Y.K.X.K.Y.K.K.H.Y.r.' +
      'X.K.Y.K.K.K.Y.K.K.K.Y.K.T.T.S.t.' +
      'B.K.Y.K.K.K.Y.K.X.K.Y.K.K.H.Y.K.' +
      'K.K.Y.K.K.K.Y.K.T.T.t.t.S.r.S.S.',
    bass: [
      [0,'Fs2',2],[2,'Fs2',1],[3,'Fs2',1],[4,'A2',2],[6,'Fs2',2],[8,'B2',2],[10,'A2',2],[12,'Fs2',2],[14,'E2',2],
      [16,'D2',2],[18,'D2',1],[19,'D2',1],[20,'E2',2],[22,'Fs2',2],[24,'A2',2],[26,'G2',2],[28,'Fs2',2],[30,'E2',2],
      [32,'Fs2',2],[34,'Fs2',2],[36,'Cs3',2],[38,'B2',2],[40,'A2',2],[42,'Ab2',2],[44,'Fs2',2],[46,'E2',2],
      [48,'D2',2],[50,'D2',2],[52,'E2',2],[54,'E2',2],[56,'Fs2',2],[58,'Fs2',1],[59,'A2',1],[60,'Cs3',2],[62,'B2',2],
    ],
    chords: [
      [0,['Fs3','A3','Cs4'],3],[6,['E3','Ab3','B3'],2],[8,['B3','D4','Fs4'],3],
      [16,['D3','Fs3','A3'],3],[20,['E3','Ab3','B3'],3],[24,['Fs3','A3','Cs4'],4],
      [32,['Fs3','A3','Cs4'],4],[40,['A3','Cs4','E4'],4],[48,['D3','Fs3','A3'],3],[52,['E3','Ab3','B3'],3],[56,['Fs3','A3','Cs4'],6],
    ],
    lead: [
      [0,'Fs5',2],[2,'Fs5',1],[3,'Ab5',1],[4,'A5',3],[7,'Fs5',1],[8,'B5',2],[10,'A5',2],[12,'Ab5',2],[14,'Fs5',2],
      [16,'A5',2],[18,'Ab5',1],[19,'Fs5',1],[20,'E5',2],[22,'Fs5',2],[24,'Cs5',4],[28,'E5',2],[30,'Fs5',2],
      [32,'Cs6',3],[35,'B5',1],[36,'A5',2],[38,'Ab5',2],[40,'A5',2],[42,'B5',2],[44,'Cs6',2],[46,'A5',2],
      [48,'D6',2],[50,'Cs6',2],[52,'B5',2],[54,'Ab5',2],[56,'Fs5',6],[62,'E5',2],
    ],
    brass: [
      [0,'Fs5',2],[4,'A5',2],[8,'B5',2],[16,'D5',2],[20,'E5',2],[24,'Fs5',3],
      [32,'Cs6',2],[40,'E6',2],[48,'D6',2],[52,'E6',2],[56,'Fs5',5],
    ],
  },

  // FINAL BOSS (STAGE 8) — "Galactic Emperor Apocalypse" (162 BPM ultra-intense shred finale!)
  final_boss: {
    bpm: 162,
    leadPatch: 'guitar',
    arpPatch: 'brass',
    bassPatch: 'metal',
    steps: 64,
    drums:
      'B.K.Y.K.K.K.Y.K.X.K.Y.K.K.H.Y.r.' +
      'K.K.Y.K.K.K.Y.K.X.K.Y.K.T.T.S.t.' +
      'B.K.Y.K.K.K.Y.K.K.K.Y.K.K.H.Y.r.' +
      'K.K.Y.K.K.K.Y.K.T.t.T.t.S.r.S.S.',
    bass: [
      [0,'D2',2],[2,'D2',1],[3,'D2',1],[4,'F2',2],[6,'D2',2],[8,'G2',2],[10,'F2',2],[12,'E2',2],[14,'Cs2',2],
      [16,'D2',2],[18,'D2',1],[19,'D2',1],[20,'A2',2],[22,'G2',2],[24,'F2',2],[26,'E2',2],[28,'D2',2],[30,'A1',2],
      [32,'Bb1',2],[34,'Bb2',2],[36,'C2',2],[38,'C3',2],[40,'D2',2],[42,'D3',2],[44,'F2',2],[46,'G2',2],
      [48,'A2',2],[50,'G2',2],[52,'F2',2],[54,'E2',2],[56,'D2',2],[58,'A1',2],[60,'Cs2',2],[62,'E2',2],
    ],
    chords: [
      [0,['D3','F3','A3'],3],[8,['G3','Bb3','D4'],3],[12,['A2','Cs3','E3'],3],
      [16,['D3','F3','A3'],4],[24,['F3','A3','C4'],3],[28,['A2','Cs3','E3'],3],
      [32,['Bb2','D3','F3'],4],[36,['C3','E3','G3'],4],[40,['D3','F3','A3'],6],
      [48,['A3','Cs4','E4'],4],[56,['D3','F3','A3'],6],
    ],
    lead: [
      [0,'D5',2],[2,'E5',1],[3,'F5',1],[4,'A5',2],[6,'G5',2],[8,'Bb5',2],[10,'A5',2],[12,'G5',2],[14,'E5',2],
      [16,'F5',2],[18,'G5',1],[19,'A5',1],[20,'D6',3],[23,'Cs6',1],[24,'A5',2],[26,'G5',2],[28,'F5',2],[30,'E5',2],
      [32,'D6',2],[34,'C6',2],[36,'Bb5',2],[38,'A5',2],[40,'G5',2],[42,'A5',2],[44,'Bb5',2],[46,'D6',2],
      [48,'Cs6',3],[51,'A5',1],[52,'E6',2],[54,'Cs6',2],[56,'D6',6],[62,'A5',2],
    ],
    brass: [
      [0,'A5',2],[4,'D6',2],[8,'Bb5',2],[12,'Cs6',2],[16,'D6',3],[28,'Cs6',3],
      [32,'F6',2],[36,'E6',2],[40,'D6',3],[48,'E6',3],[56,'D6',6],
    ],
  },
};

export const ANNOUNCER_PRIORITY = {
  boss: 2, final_phase: 2, clear: 2, victory: 2, gameover: 2, continue: 2,
};

export const ANNOUNCER_LINES = {
  weapon_H: 'Tadpole Gatling',
  weapon_S: 'Reed Scatter',
  weapon_R: 'Lily Missile',
  weapon_L: 'Firefly Beam',
  weapon_F: 'Chili Blaze',
  weapon_C: 'Thunder Croak',
  weapon_G: 'Gnat Swarm',
  fusion: 'Fusion!',
  fusion_new: 'New fusion!',
  route_A: 'Main road!',
  route_B: 'Secret route!',
  boss: 'Warning! Big boss incoming!',
  final_phase: 'Final phase!',
  clear: 'Mission complete!',
  victory: 'Galactic victory!',
  continue: 'Continue?',
  gameover: 'Game over!',
};

export class ArcadeAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.masterGain = null;
    this.bgmComp = null;
    this.bgmGain = null;
    this.echoIn = null;
    this.sfxGain = null;
    this.driveCurve = null;
    this.noiseBuffer = null;

    // Lookahead sequencer state
    this.bgmMode = 'none';
    this.seqTimer = null;
    this.nextStepTime = 0;
    this.currentStep = 0;
    this._songIndex = null;
    this.bgmTracks = null;
    this.bgmIntensity = 0;
    this._stepSec = 0;
    this._bgmBaseStep = 0;

    // W6-M10: announcer
    this.voiceGain = null;
    this.voiceLog = [];
    this._voiceManifest = null;
    this._voiceManifestLoading = false;
    this._voiceBuffers = {};
    this._voiceBad = {};
    this._voiceSrc = null;
    this._voiceLastAt = -1e9;
    this._voiceLastPrio = 0;
    this._voiceLoadedFrom = {};

    // iPad audio fix: mobile profile
    this.mobileProfile = MOBILE_AUDIO;
    this.ctxOptions = null;
    this.bgmLookahead = MOBILE_AUDIO ? 0.35 : 0.14; // s; survives >200 ms main-thread stalls on mobile
    this.sfxMaxVoices = MOBILE_AUDIO ? 12 : Infinity;
    this._sfxVoices = [];
    this.sfxPeak = 0;
    this.sfxStolen = 0;
    this.unlockCount = 0;
    this._unlockOn = false;
    this._unlockFn = null;
    this._voiceFormat = (MOBILE_AUDIO || (typeof document !== 'undefined' && !canPlayOggOpus())) ? 'mp3' : 'ogg';
    if (MOBILE_AUDIO && typeof document !== 'undefined') this.installUnlock();
  }

  // ---------- iOS / touch unlock ----------
  // Listeners stay on (capture phase) until the context is really 'running'; re-armed after
  // iOS suspends / interrupts the context (backgrounding, calls, Siri, other apps' audio).
  installUnlock() {
    if (typeof document === 'undefined') return;
    if (!this._unlockFn) {
      this._unlockFn = () => this._unlockFromGesture();
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState !== 'visible' || !this.ctx) return;
        this._tryResume();
        if (this.ctx.state !== 'running') this.installUnlock();
      });
    }
    if (this._unlockOn) return;
    this._unlockOn = true;
    this.unlockArms = (this.unlockArms || 0) + 1;
    for (const ev of UNLOCK_EVENTS) document.addEventListener(ev, this._unlockFn, { capture: true, passive: true });
  }

  _removeUnlock() {
    if (!this._unlockOn || typeof document === 'undefined') return;
    this._unlockOn = false;
    for (const ev of UNLOCK_EVENTS) document.removeEventListener(ev, this._unlockFn, { capture: true, passive: true });
  }

  _tryResume() {
    const ctx = this.ctx;
    if (!ctx || ctx.state === 'running' || ctx.state === 'closed') return;
    try {
      const pr = ctx.resume();
      if (pr && pr.then) pr.then(() => { if (ctx.state === 'running') this._removeUnlock(); }, () => {});
    } catch (e) { /* ignore */ }
  }

  // Must run synchronously inside the gesture handler.
  _unlockFromGesture() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.unlockCount += 1;
    this._tryResume();
    try { // a 1-sample silent buffer is what actually opens the iOS output
      const b = ctx.createBuffer(1, 1, ctx.sampleRate);
      const src = ctx.createBufferSource();
      src.buffer = b;
      src.connect(ctx.destination);
      src.start(0);
    } catch (e) { /* ignore */ }
    if (ctx.state === 'running') this._removeUnlock();
  }

  _onCtxState() {
    const st = this.ctx && this.ctx.state;
    if (st === 'running') this._removeUnlock();
    else if (st && st !== 'closed') this.installUnlock(); // 'suspended' or iOS 'interrupted'
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (MOBILE_AUDIO) {
        // iOS 17+: 'playback' session plays through the silent switch / Control Center silent mode
        try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* ignore */ }
        this.ctxOptions = { latencyHint: 'playback' };
      }
      try {
        this.ctx = this.ctxOptions ? new AudioCtx(this.ctxOptions) : new AudioCtx();
      } catch (e) {
        this.ctxOptions = null;
        this.ctx = new AudioCtx();
      }
      if (MOBILE_AUDIO) {
        try { this.ctx.addEventListener('statechange', () => this._onCtxState()); } catch (e) { /* ignore */ }
      }

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.68;
      this.masterGain.connect(this.ctx.destination);

      // Punchy Neo Geo Arcade Master Compressor for BGM bus
      this.bgmComp = this.ctx.createDynamicsCompressor();
      this.bgmComp.threshold.value = -16;
      this.bgmComp.knee.value = 18;
      this.bgmComp.ratio.value = 5;
      this.bgmComp.attack.value = 0.004;
      this.bgmComp.release.value = 0.14;

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = 0.34;
      this.bgmComp.connect(this.bgmGain);
      this.bgmGain.connect(this.masterGain);
      this.bgmTracks = {};
      for (const k of ['drums', 'bass', 'chords', 'lead', 'brass', 'layer']) {
        const tg = this.ctx.createGain();
        tg.gain.value = 1;
        tg.connect(this.bgmComp);
        this.bgmTracks[k] = tg;
      }

      // Warm Stereo Slapback / Arcade Hall Echo Send
      this.echoIn = this.ctx.createGain();
      this.echoIn.gain.value = 0.24;
      const delay = this.ctx.createDelay(0.5);
      delay.delayTime.value = 0.175;
      const echoFilter = this.ctx.createBiquadFilter();
      echoFilter.type = 'lowpass';
      echoFilter.frequency.value = 2400;
      const fb = this.ctx.createGain();
      fb.gain.value = 0.24;
      this.echoIn.connect(delay);
      delay.connect(echoFilter);
      echoFilter.connect(fb);
      fb.connect(delay);
      echoFilter.connect(this.bgmComp);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.72;
      this.sfxGain.connect(this.masterGain);

      this.voiceGain = this.ctx.createGain();
      this.voiceGain.gain.value = 1.0;
      this.voiceGain.connect(this.masterGain);

      this.noiseBuffer = this._createNoiseBuffer(1.2);
      this.driveCurve = this._createDriveCurve(28);
      this._preloadVoices();
      // mobile: fetch + decode the announcer as soon as audio is unlocked, so the first line is a
      // recording rather than the TTS fallback (manifest was otherwise only loaded on first announce())
      if (MOBILE_AUDIO) this._loadVoiceManifest();
    }
    if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') {
      this._tryResume();
    }
    return this.ctx;
  }

  _createDriveCurve(amount = 28) {
    const n = 256;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = ((3 + amount) * x * 20 * (Math.PI / 180)) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

  _createNoiseBuffer(durationSec) {
    const sampleRate = this.ctx.sampleRate;
    const len = Math.floor(sampleRate * durationSec);
    const buffer = this.ctx.createBuffer(1, len, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.68, this.ctx.currentTime, 0.02);
    }
    if (muted) this._stopVoice();
  }

  // ==================== W6-M10: ANNOUNCER ====================
  _stopVoice() {
    try { if (typeof speechSynthesis !== 'undefined') speechSynthesis?.cancel(); } catch (e) { /* ignore */ }
    try { if (this._voiceSrc) this._voiceSrc.stop(); } catch (e) { /* ignore */ }
    this._voiceSrc = null;
  }

  _loadVoiceManifest() {
    if (this._voiceManifest || this._voiceManifestLoading) return;
    this._voiceManifestLoading = true;
    try {
      fetch('./assets/voice/manifest.json')
        .then((r) => (r.ok ? r.json() : {}))
        .then((j) => { this._voiceManifest = (j && typeof j === 'object') ? j : {}; this._preloadVoices(); })
        .catch(() => { this._voiceManifest = {}; });
    } catch (e) {
      this._voiceManifest = {};
    }
  }

  // Fetch + decode every recording once manifest and AudioContext both exist
  // (called again from ensureContext if the context came later).
  _preloadVoices() {
    const ctx = this.ctx;
    const man = this._voiceManifest;
    if (!ctx || !man) return;
    for (const key of Object.keys(man)) this._loadVoice(key);
  }

  // Candidate URLs for a line: manifest lists .ogg (Opus); every .ogg has an .mp3 twin
  // (scripts/convert_voice_mp3.py). Mobile / no-Ogg browsers try mp3 first; either way a
  // failed decode falls through to the other format before giving up (-> TTS / synth).
  _voiceUrls(key) {
    const url = this._voiceManifest && this._voiceManifest[key];
    if (!url) return [];
    if (!/\.ogg$/i.test(url)) return [url];
    const alt = url.replace(/\.ogg$/i, '.mp3');
    return this._voiceFormat === 'mp3' ? [alt, url] : [url, alt];
  }

  _decodeUrl(url) {
    const ctx = this.ctx;
    return fetch(url).then((r) => { if (!r.ok) throw new Error('http ' + r.status); return r.arrayBuffer(); })
      .then((ab) => new Promise((res, rej) => {
        // callback form too: old webkitAudioContext has no promise-returning decodeAudioData
        const pr = ctx.decodeAudioData(ab, res, rej);
        if (pr && pr.then) pr.then(res, rej);
      }));
  }

  _loadVoice(key) {
    if (!this.ctx || this._voiceBuffers[key] || this._voiceBuffers['_loading_' + key] || this._voiceBad[key]) return;
    const urls = this._voiceUrls(key);
    if (!urls.length) return;
    this._voiceBuffers['_loading_' + key] = true;
    const tryAt = (i) => {
      if (i >= urls.length) { this._voiceBad[key] = true; return; }
      let pr;
      try { pr = this._decodeUrl(urls[i]); } catch (e) { tryAt(i + 1); return; }
      pr.then((buf) => { this._voiceBuffers[key] = buf; this._voiceLoadedFrom[key] = urls[i]; }, () => tryAt(i + 1));
    };
    tryAt(0);
  }

  _playVoiceFile(key) {
    const ctx = this.ctx;
    const url = this._voiceManifest && this._voiceManifest[key];
    if (!ctx || !this.voiceGain || !url || this._voiceBad[key]) return false;
    const play = (buf) => {
      if (this.muted) return;
      try {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(this.voiceGain);
        src.onended = () => { if (this._voiceSrc === src) this._voiceSrc = null; };
        this._voiceSrc = src;
        src.start();
      } catch (e) { this._voiceBad[key] = true; }
    };
    if (this._voiceBuffers[key]) { play(this._voiceBuffers[key]); return true; }
    // Not cached yet: fetch in the background, fall back for this call.
    this._loadVoice(key);
    return false;
  }

  _speakTTS(text) {
    try {
      if (typeof speechSynthesis === 'undefined' || !speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') return false;
      const voices = speechSynthesis.getVoices ? speechSynthesis.getVoices() : [];
      const v = (voices || []).find((x) => x.localService && /^en/i.test(x.lang || ''));
      if (!v) return false;
      const u = new SpeechSynthesisUtterance(text);
      u.voice = v;
      u.lang = v.lang;
      u.pitch = 0.55;
      u.rate = 0.92;
      u.volume = this.muted ? 0 : 0.68;
      speechSynthesis.speak(u);
      return true;
    } catch (e) { return false; }
  }

  _announceSynth() {
    const ctx = this.ensureContext();
    if (!ctx || !this.voiceGain) return false;
    try {
      const t = ctx.currentTime;
      [[880, 0], [587, 0.13]].forEach(([f, d]) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'square';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t + d);
        g.gain.linearRampToValueAtTime(0.18, t + d + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.12);
        o.connect(g); g.connect(this.voiceGain);
        o.start(t + d); o.stop(t + d + 0.13);
      });
      return true;
    } catch (e) { return false; }
  }

  announce(key, opts = {}) {
    try {
      const priority = opts.priority ?? (ANNOUNCER_PRIORITY[key] || 1);
      const text = ANNOUNCER_LINES[key];
      if (!text || this.muted) return null;
      const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      if (priority < 2 && now - this._voiceLastAt < 900) return null;
      if (!this._throttle('announce_' + key, 3000)) return null;
      this._loadVoiceManifest();
      this.ensureContext();
      if (priority >= 2 && this._voiceLastPrio < priority) this._stopVoice();
      let via = null;
      if (this._voiceManifest && this._playVoiceFile(key)) via = 'file';
      else if (this._speakTTS(text)) via = 'tts';
      else if (this._announceSynth()) via = 'synth';
      if (!via) return null;
      this._voiceLastAt = now;
      this._voiceLastPrio = priority;
      this.voiceLog.push({ key, via, t: now });
      if (this.voiceLog.length > 50) this.voiceLog.shift();
      this._mark('announce');
      return via;
    } catch (e) { return null; }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  // ==================== NEO GEO BAND INSTRUMENTS ====================

  _playLead(freq, t, dur, patch = 'guitar', out = null) {
    const dest = out || this.bgmComp;
    if (!freq || !this.ctx) return;
    const ctx = this.ctx;
    const g = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';

    if (patch === 'guitar') {
      // Overdriven Neo Geo Rock Lead Guitar (dual detuned saw/square + drive + vibrato!)
      const shaper = ctx.createWaveShaper();
      shaper.curve = this.driveCurve;
      shaper.oversample = '2x';

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc2.type = 'square';
      osc1.frequency.setValueAtTime(freq, t);
      osc2.frequency.setValueAtTime(freq * 1.0035, t);

      // Expressive guitar vibrato on held notes
      if (dur >= 0.22) {
        const lfo = ctx.createOscillator();
        const lfoG = ctx.createGain();
        lfo.frequency.value = 5.8;
        lfoG.gain.value = freq * 0.0085;
        lfo.connect(lfoG);
        lfoG.connect(osc1.frequency);
        lfoG.connect(osc2.frequency);
        lfo.start(t + 0.07);
        lfo.stop(t + dur + 0.05);
      }

      filter.frequency.setValueAtTime(3600, t);
      filter.frequency.exponentialRampToValueAtTime(1650, t + dur);
      filter.Q.value = 2.2;

      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.01);
      g.gain.setValueAtTime(0.14, t + Math.max(0.02, dur - 0.04));
      g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.04);

      osc1.connect(shaper);
      osc2.connect(shaper);
      shaper.connect(filter);
      filter.connect(g);
      g.connect(dest);
      g.connect(this.echoIn);

      osc1.start(t); osc2.start(t);
      osc1.stop(t + dur + 0.05); osc2.stop(t + dur + 0.05);
    } else if (patch === 'brass') {
      // Iconic SNK Metal Slug Brass Horn Lead!
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc2.type = 'sawtooth';
      osc1.frequency.setValueAtTime(freq, t);
      osc2.frequency.setValueAtTime(freq * 0.996, t);

      filter.frequency.setValueAtTime(750, t);
      filter.frequency.exponentialRampToValueAtTime(3200, t + 0.045);
      filter.frequency.exponentialRampToValueAtTime(1800, t + dur);
      filter.Q.value = 1.6;

      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.22, t + 0.024);
      g.gain.setValueAtTime(0.18, t + Math.max(0.03, dur - 0.04));
      g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.04);

      osc1.connect(filter); osc2.connect(filter);
      filter.connect(g);
      g.connect(dest);
      g.connect(this.echoIn);
      osc1.start(t); osc2.start(t);
      osc1.stop(t + dur + 0.05); osc2.stop(t + dur + 0.05);
    } else if (patch === 'oud') {
      // Crisp plucked desert Hijaz string / Arabian synth lead
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, t);
      osc2.frequency.setValueAtTime(freq * 2, t);

      filter.frequency.setValueAtTime(4200, t);
      filter.frequency.exponentialRampToValueAtTime(950, t + dur);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.21, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.04);

      osc1.connect(filter); osc2.connect(filter);
      filter.connect(g);
      g.connect(dest);
      g.connect(this.echoIn);
      osc1.start(t); osc2.start(t);
      osc1.stop(t + dur + 0.05); osc2.stop(t + dur + 0.05);
    } else if (patch === 'marimba' || patch === 'aqua') {
      // Bright tropical marimba / lush aquatic Rhodes lead
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = patch === 'marimba' ? 'triangle' : 'sine';
      osc2.type = 'sine';
      osc1.frequency.setValueAtTime(freq, t);
      osc2.frequency.setValueAtTime(freq * (patch === 'marimba' ? 4 : 2), t);

      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.11, t);
      g2.gain.exponentialRampToValueAtTime(0.001, t + Math.min(dur, 0.14));

      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.24, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.08);

      osc1.connect(g);
      osc2.connect(g2); g2.connect(g);
      g.connect(dest);
      g.connect(this.echoIn);
      osc1.start(t); osc2.start(t);
      osc1.stop(t + dur + 0.1); osc2.stop(t + dur + 0.1);
    }
  }

  _playBrassHit(freq, t, dur, patch = 'brass', out = null) {
    const dest = out || this.bgmComp;
    if (!freq || !this.ctx) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();

    if (patch === 'crystal') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.12);
      osc.connect(g);
      g.connect(dest);
      g.connect(this.echoIn);
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2400, t);
      filter.frequency.exponentialRampToValueAtTime(1000, t + dur);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.03);
      osc.connect(filter);
      filter.connect(g);
      g.connect(dest);
      g.connect(this.echoIn);
    }
    osc.start(t);
    osc.stop(t + dur + 0.15);
  }

  _playBass(freq, t, dur, patch = 'rock', out = null) {
    const dest = out || this.bgmComp;
    if (!freq || !this.ctx) return;
    const ctx = this.ctx;
    // Fat sub-layer + punchy pick/slap harmonic layer
    const sub = ctx.createOscillator();
    const grit = ctx.createOscillator();
    sub.type = 'triangle';
    grit.type = 'sawtooth';
    sub.frequency.setValueAtTime(freq, t);
    grit.frequency.setValueAtTime(freq, t);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    const peakCut = patch === 'slap' ? 1750 : patch === 'metal' ? 1400 : 1050;
    filter.frequency.setValueAtTime(peakCut, t);
    filter.frequency.exponentialRampToValueAtTime(320, t + dur);
    filter.Q.value = patch === 'slap' ? 3.5 : 1.5;

    const gSub = ctx.createGain();
    const gGrit = ctx.createGain();
    gSub.gain.setValueAtTime(0.001, t);
    gSub.gain.linearRampToValueAtTime(0.32, t + 0.006);
    gSub.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.02);

    gGrit.gain.setValueAtTime(0.001, t);
    gGrit.gain.linearRampToValueAtTime(patch === 'metal' ? 0.22 : 0.16, t + 0.005);
    gGrit.gain.exponentialRampToValueAtTime(0.001, t + dur);

    sub.connect(gSub); gSub.connect(dest);
    grit.connect(filter); filter.connect(gGrit); gGrit.connect(dest);
    sub.start(t); grit.start(t);
    sub.stop(t + dur + 0.04); grit.stop(t + dur + 0.04);
  }

  _playChord(notes, t, dur, out = null) {
    const dest = out || this.bgmComp;
    if (!notes || !this.ctx) return;
    const ctx = this.ctx;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1900, t);
    filter.frequency.exponentialRampToValueAtTime(850, t + dur);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.085, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.03);

    filter.connect(g);
    g.connect(dest);

    for (const n of notes) {
      const f = nf(n);
      if (!f) continue;
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, t);
      osc.connect(filter);
      osc.start(t);
      osc.stop(t + dur + 0.04);
    }
  }

  _playDrum(ch, t, out = null) {
    const dest = out || this.bgmComp;
    if (!this.ctx || !this.noiseBuffer) return;
    const ctx = this.ctx;

    const playKick = () => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(155, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.11);
      g.gain.setValueAtTime(0.55, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      osc.connect(g); g.connect(dest);
      osc.start(t); osc.stop(t + 0.16);
      // Punchy beater click
      this._scheduleNoise(t, 0.018, 2200, 'bandpass', 0.18, 1.2, dest);
    };

    const playSnare = (gainScale = 1.0) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(215, t);
      osc.frequency.exponentialRampToValueAtTime(112, t + 0.09);
      g.gain.setValueAtTime(0.28 * gainScale, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(g); g.connect(dest);
      osc.start(t); osc.stop(t + 0.13);
      this._scheduleNoise(t, 0.14, 1850, 'highpass', 0.28 * gainScale, 0.8, dest);
    };

    const playHat = (open = false) => {
      this._scheduleNoise(t, open ? 0.18 : 0.038, 7200, 'highpass', open ? 0.13 : 0.095, 1.0, dest);
    };

    const playCrash = () => {
      this._scheduleNoise(t, 0.52, 4600, 'highpass', 0.18, 0.7, dest);
    };

    const playTom = (hi = true) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(hi ? 210 : 145, t);
      osc.frequency.exponentialRampToValueAtTime(hi ? 95 : 64, t + 0.14);
      g.gain.setValueAtTime(0.36, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(g); g.connect(dest);
      osc.start(t); osc.stop(t + 0.17);
    };

    if (ch === 'K') playKick();
    else if (ch === 'S') playSnare(1.0);
    else if (ch === 'h') playHat(false);
    else if (ch === 'H') playHat(true);
    else if (ch === 'C') playCrash();
    else if (ch === 'B') { playKick(); playCrash(); }
    else if (ch === 'X') { playKick(); playHat(false); }
    else if (ch === 'Y') { playSnare(1.0); playHat(false); }
    else if (ch === 'T') playTom(true);
    else if (ch === 't') playTom(false);
    else if (ch === 'r') {
      // Crisp 2-stroke military snare roll!
      playSnare(0.62);
      this._scheduleNoise(t + 0.055, 0.07, 2100, 'highpass', 0.18, 1.0, dest);
    }
  }

  _scheduleNoise(t, dur, filterFreq, filterType, gainVal, q, dest) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, t);
    filter.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainVal, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter); filter.connect(g); g.connect(dest);
    src.start(t); src.stop(t + dur + 0.02);
    return { g, src, end: t + dur + 0.02 };
  }

  // SFX polyphony: every SFX voice registers here. Over the cap (mobile: 12) the oldest voice is
  // stolen with a 10 ms fade, so bursts never pile up dozens of live sources on the audio thread.
  _sfxTrack(end, g, srcs) {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    const v = this._sfxVoices;
    let w = 0;
    for (let i = 0; i < v.length; i++) if (v[i].end > now) v[w++] = v[i];
    v.length = w;
    while (v.length >= this.sfxMaxVoices) {
      const old = v.shift();
      this.sfxStolen += 1;
      try {
        old.g.gain.cancelScheduledValues(now);
        old.g.gain.setValueAtTime(old.g.gain.value, now);
        old.g.gain.linearRampToValueAtTime(0, now + 0.01);
      } catch (e) { /* ignore */ }
      for (const s of old.srcs) { try { s.stop(now + 0.012); } catch (e) { /* ignore */ } }
    }
    v.push({ end, g, srcs });
    if (v.length > this.sfxPeak) this.sfxPeak = v.length;
  }

  sfxLive() {
    if (!this.ctx) return 0;
    const now = this.ctx.currentTime;
    return this._sfxVoices.filter((x) => x.end > now).length;
  }

  // ==================== PRECISION LOOKAHEAD BGM SEQUENCER ====================

  _buildSongIndex(song) {
    const map = { bass: {}, chords: {}, lead: {}, brass: {} };
    for (const [st, n, d] of song.bass) (map.bass[st] = map.bass[st] || []).push([n, d]);
    for (const [st, ns, d] of song.chords) (map.chords[st] = map.chords[st] || []).push([ns, d]);
    for (const [st, n, d] of song.lead) (map.lead[st] = map.lead[st] || []).push([n, d]);
    for (const [st, n, d] of (song.brass || [])) (map.brass[st] = map.brass[st] || []).push([n, d]);
    return map;
  }

  startBgm(mode = 'valley') {
    const key = mode === 'stage' ? 'valley' : mode;
    if (this.bgmMode === key && this.seqTimer) return;
    this.stopBgm();
    this.bgmMode = key;
    if (key === 'none') return;

    const song = SONGS[key] || SONGS.valley;
    this._song = song;
    this._songIndex = this._buildSongIndex(song);
    this.currentStep = 0;

    const ctx = this.ensureContext();
    this.nextStepTime = ctx ? ctx.currentTime + 0.05 : 0;

    this._bgmBaseStep = 60 / song.bpm / 4; // 16th-note duration
    this._stepSec = this._bgmBaseStep;
    this.bgmIntensity = 0;

    this.seqTimer = setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') {
        if (this.ctx) this.nextStepTime = this.ctx.currentTime + 0.05;
        return;
      }
      if (this.nextStepTime < this.ctx.currentTime - 0.2) {
        this.nextStepTime = this.ctx.currentTime + 0.04;
      }

      const lookahead = this.ctx.currentTime + this.bgmLookahead;
      while (this.nextStepTime < lookahead) {
        const st = this.currentStep % song.steps;
        const t = this.nextStepTime;
        const stepSec = this._stepSec;
        const tr = this.bgmTracks || {};

        // Drums
        const dCh = song.drums[st];
        if (dCh && dCh !== '.') this._playDrum(dCh, t, tr.drums);

        // Bass
        const bList = this._songIndex.bass[st];
        if (bList) {
          for (const [n, d] of bList) this._playBass(nf(n), t, d * stepSec * 0.92, song.bassPatch, tr.bass);
        }

        // Harmony Chords
        const cList = this._songIndex.chords[st];
        if (cList) {
          for (const [ns, d] of cList) this._playChord(ns, t, d * stepSec * 0.88, tr.chords);
        }

        // Main Lead Melody
        const lList = this._songIndex.lead[st];
        if (lList) {
          for (const [n, d] of lList) this._playLead(nf(n), t, d * stepSec * 0.94, song.leadPatch, tr.lead);
        }

        // Brass / Counter-Melody
        const brList = this._songIndex.brass[st];
        if (brList) {
          for (const [n, d] of brList) this._playBrassHit(nf(n), t, d * stepSec * 0.85, song.arpPatch, tr.brass);
        }

        // Intensity layer (Boss P3): 8th-note closed hat + octave-down bass 16th pulse
        if (this.bgmIntensity >= 1 && tr.layer) {
          if (st % 2 === 0) this._playDrum('h', t, tr.layer);
          let pn = null;
          if (bList && bList.length) pn = bList[0][0];
          else {
            for (let k = 1; k <= song.steps; k++) {
              const pl = this._songIndex.bass[((st - k) % song.steps + song.steps) % song.steps];
              if (pl && pl.length) { pn = pl[0][0]; break; }
            }
          }
          const pf = pn ? nf(pn) : 0;
          if (pf) this._playBass(pf / 2, t, stepSec * 0.8, song.bassPatch, tr.layer);
          this._mark('bgmLayer');
        }

        this.nextStepTime += stepSec;
        this.currentStep += 1;
      }
    }, 25);
  }

  stopBgm() {
    if (this.seqTimer) {
      clearInterval(this.seqTimer);
      this.seqTimer = null;
    }
    this.bgmMode = 'none';
    this.bgmIntensity = 0;
    if (this._bgmBaseStep) this._stepSec = this._bgmBaseStep;
  }

  // 0 = normal; 1 = Boss P3 (tempo x1.12 + extra layer track). Does not reset currentStep.
  setBgmIntensity(level = 0) {
    const lv = level >= 1 ? 1 : 0;
    this.bgmIntensity = lv;
    if (this._bgmBaseStep) this._stepSec = lv ? this._bgmBaseStep / 1.12 : this._bgmBaseStep;
  }

  // ==================== JUICY METAL SLUG ARCADE SFX ====================

  _playTone(freq, endFreq, dur, type = 'square', gainVal = 0.25, dest = null, delay = 0, filterFreq = 0) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted || !freq) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), t);
    if (endFreq !== null && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
    }
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(gainVal, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);

    if (filterFreq > 0) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(filterFreq, t);
      osc.connect(f); f.connect(g);
    } else {
      osc.connect(g);
    }
    g.connect(dest || this.sfxGain);
    osc.start(t); osc.stop(t + dur + 0.025);
    if (!dest || dest === this.sfxGain) this._sfxTrack(t + dur + 0.025, g, [osc]);
  }

  _playNoise(dur, filterFreq = 1200, filterType = 'bandpass', gainVal = 0.35, delay = 0, q = 1.0, dest = null) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted || !this.noiseBuffer) return;
    const n = this._scheduleNoise(ctx.currentTime + delay, dur, filterFreq, filterType, gainVal, q, dest || this.sfxGain);
    if (!dest || dest === this.sfxGain) this._sfxTrack(n.end, n.g, [n.src]);
  }

  // ==================== W4-M2: ARCADE WEIGHT LAYER ====================
  _mark(name) {
    if (!this.sfxStats) this.sfxStats = {};
    this.sfxStats[name] = (this.sfxStats[name] || 0) + 1;
  }

  _throttle(key, ms) {
    const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    if (!this._thr) this._thr = {};
    if (now - (this._thr[key] ?? -1e9) < ms) return false;
    this._thr[key] = now;
    return true;
  }

  // 15ms bright transient click
  _click(gainVal = 0.35, delay = 0) {
    this._playNoise(0.015, 4200, 'highpass', gainVal, delay, 0.8);
  }

  // Independent sub-bass thump
  _sub(freq = 55, dur = 0.18, gainVal = 0.45, delay = 0) {
    this._playTone(freq, freq * 0.62, dur, 'sine', gainVal, null, delay);
  }

  playHitImpact(material = 'flesh', combo = 0) {
    this._mark('playHitImpact');
    if (!this._throttle(`hit_${material}`, 45)) return;
    if (material === 'metal') {
      this._playTone(1200, 1150, 0.06, 'square', 0.1);
      this._playTone(2350, 2280, 0.12, 'sine', 0.1);
      this._playTone(1760, 1200, 0.05, 'triangle', 0.08, null, 0.004);
      this._playNoise(0.035, 3000, 'highpass', 0.16);
    } else {
      this._playTone(140, 45, 0.09, 'sine', 0.42);
      this._playNoise(0.03, 900, 'bandpass', 0.24, 0, 1.2);
      if (combo >= 2) {
        const step = Math.min(combo, 12);
        const f = 880 * Math.pow(2, step / 12);
        this._playTone(f, f, 0.05, 'triangle', 0.08, null, 0.012);
      }
    }
  }

  playEnemyTelegraph(type = 'rifle') {
    this._mark('playEnemyTelegraph');
    if (!this._throttle(`tel_${type}`, 70)) return;
    if (type === 'astro' || type === 'jet' || type === 'ufo') {
      this._playTone(300, 900, 0.2, 'sine', 0.12);
    } else if (type === 'bazooka' || type === 'mech' || type === 'bunker') {
      this._playTone(1500, 1100, 0.03, 'square', 0.1);
      this._playTone(900, 700, 0.04, 'square', 0.1, null, 0.07);
      this._playTone(180, 360, 0.22, 'sawtooth', 0.08, null, 0.05, 900);
    } else {
      this._playTone(1800, 1200, 0.025, 'square', 0.09);
      this._playTone(2600, 2100, 0.02, 'square', 0.07, null, 0.05);
    }
  }

  playEnemyShot(type = 'rifle', dx = 0) {
    this._mark('playEnemyShot');
    if (!this._throttle(`es_${type}`, 55)) return;
    const vol = Math.max(0.25, Math.min(1, 1 - Math.abs(dx) / 900));
    if (type === 'bazooka') {
      this._playNoise(0.2, 420, 'lowpass', 0.4 * vol);
      this._playTone(120, 40, 0.18, 'sawtooth', 0.22 * vol, null, 0, 700);
    } else if (type === 'pyro') {
      this._playNoise(0.18, 520, 'bandpass', 0.34 * vol, 0, 0.7);
    } else if (type === 'astro' || type === 'jet' || type === 'ufo') {
      this._playTone(520, 180, 0.1, 'sine', 0.2 * vol);
    } else if (type === 'bunker' || type === 'turret' || type === 'mech') {
      this._playNoise(0.07, 650, 'lowpass', 0.34 * vol);
      this._playTone(190, 60, 0.07, 'square', 0.16 * vol, null, 0, 900);
      this._playNoise(0.07, 650, 'lowpass', 0.3 * vol, 0.09);
    } else {
      this._playNoise(0.06, 700, 'lowpass', 0.3 * vol);
      this._playTone(210, 70, 0.06, 'square', 0.15 * vol, null, 0, 900);
    }
  }

  playLockTick() {
    this._mark('playLockTick');
    if (!this._throttle('lock', 140)) return;
    this._playTone(2200, 2600, 0.025, 'square', 0.05);
  }

  playBounce() {
    this._mark('playBounce');
    if (!this._throttle('bounce', 120)) return;
    this._playTone(150, 520, 0.16, 'sine', 0.36);
    this._playTone(300, 780, 0.12, 'triangle', 0.16, null, 0.03);
    this._sub(60, 0.12, 0.3);
  }

  playSplash(big = false) {
    this._mark('playSplash');
    if (!this._throttle('splash', 140)) return;
    this._playNoise(big ? 0.26 : 0.14, 700, 'lowpass', big ? 0.4 : 0.22, 0, 0.8);
    this._playTone(240, 90, 0.1, 'sine', 0.12);
  }

  playTimber() {
    this._mark('playTimber');
    this._playNoise(0.5, 420, 'lowpass', 0.55);
    this._playTone(160, 40, 0.45, 'sawtooth', 0.32, null, 0, 600);
    this._sub(48, 0.4, 0.55, 0.05);
    for (let i = 0; i < 4; i++) this._playNoise(0.06, 1400, 'bandpass', 0.22, 0.08 + i * 0.09, 1.5);
  }

  playFootstep() {
    this._mark('playFootstep');
    if (!this._throttle('step', 90)) return;
    this._playNoise(0.05, 380, 'lowpass', 0.14);
    this._playTone(95, 60, 0.05, 'sine', 0.1);
  }

  playLand(heavy = false) {
    this._mark('playLand');
    if (!this._throttle('land', 80)) return;
    this._playNoise(0.09, 300, 'lowpass', heavy ? 0.4 : 0.22);
    this._playTone(110, 40, 0.12, 'sine', heavy ? 0.4 : 0.2);
  }

  playVehicleCrush() {
    this._mark('playVehicleCrush');
    if (!this._throttle('crush', 60)) return;
    this._click(0.4);
    this._playNoise(0.22, 500, 'lowpass', 0.6);
    this._playTone(90, 30, 0.25, 'sawtooth', 0.4, null, 0, 700);
    this._sub(55, 0.22, 0.5);
    // Comic bleat
    this._playTone(560, 320, 0.24, 'sawtooth', 0.16, null, 0.07);
    this._playTone(640, 360, 0.2, 'square', 0.08, null, 0.1);
  }

  // Arcade brass stinger: 'weapon' | 'fusion' | 'rescue' | 'crack' | 'streak'
  playFanfare(kind = 'weapon') {
    this._mark('playFanfare');
    if (!this._throttle('fanfare', 250)) return;
    const seqs = {
      weapon: [[523, 0.07], [659, 0.07], [784, 0.07], [1046, 0.2]],
      fusion: [[587, 0.07], [740, 0.07], [880, 0.07], [1175, 0.08], [1480, 0.26]],
      rescue: [[523, 0.08], [659, 0.08], [784, 0.08], [659, 0.06], [1046, 0.24]],
      crack: [[392, 0.08], [523, 0.08], [659, 0.08], [880, 0.24]],
      streak: [[659, 0.06], [784, 0.06], [988, 0.06], [1318, 0.22]],
    };
    const seq = seqs[kind] || seqs.weapon;
    let t = 0;
    seq.forEach(([f, d]) => {
      this._playTone(f, f, d, 'sawtooth', 0.18, null, t, 2600);
      this._playTone(f * 1.005, f * 1.005, d, 'sawtooth', 0.12, null, t, 2600);
      this._playTone(f * 0.5, f * 0.5, d, 'triangle', 0.16, null, t);
      t += d * 0.92;
    });
  }

  playShot(weapon = 'P') {
    if (weapon === 'S' || weapon === 'R' || weapon === 'CANNON') {
      // W4-M2: punchy transient + sub-bass layer to kill the cheap pure-saw feel
      this._click(0.38);
      this._sub(55, weapon === 'CANNON' ? 0.26 : 0.18, weapon === 'S' ? 0.42 : 0.48);
    }
    if (weapon === 'P') {
      this._playNoise(0.065, 1900, 'highpass', 0.3);
      this._playTone(480, 115, 0.068, 'square', 0.22);
    } else if (weapon === 'H') {
      this._playNoise(0.06, 1300, 'bandpass', 0.38);
      this._playTone(300, 78, 0.062, 'sawtooth', 0.28);
    } else if (weapon === 'S') {
      this._playNoise(0.28, 480, 'lowpass', 0.72);
      this._playTone(165, 34, 0.24, 'sawtooth', 0.44);
    } else if (weapon === 'R' || weapon === 'TORPEDO') {
      this._playNoise(0.24, 880, 'bandpass', 0.42);
      this._playTone(230, 560, 0.18, 'sawtooth', 0.24);
    } else if (weapon === 'L') {
      this._playTone(1580, 390, 0.16, 'sawtooth', 0.24, null, 0, 3800);
      this._playTone(1020, 1960, 0.12, 'sine', 0.2);
      this._playNoise(0.08, 3400, 'highpass', 0.16);
    } else if (weapon === 'F') {
      this._playNoise(0.24, 620, 'bandpass', 0.5, 0, 0.7);
      this._playTone(165, 62, 0.19, 'sawtooth', 0.22, null, 0, 520);
    } else if (weapon === 'C') {
      this._playTone(1180, 220, 0.09, 'square', 0.22);
      this._playTone(760, 1740, 0.09, 'sawtooth', 0.18, null, 0.03);
      this._playNoise(0.11, 2800, 'bandpass', 0.3, 0, 2.5);
    } else if (weapon === 'G') {
      this._playTone(380, 960, 0.14, 'triangle', 0.24);
      this._playNoise(0.14, 1600, 'bandpass', 0.25);
    } else if (weapon === 'PLASMA') {
      this._playTone(900, 250, 0.12, 'sawtooth', 0.24);
      this._playTone(460, 1140, 0.08, 'square', 0.14, null, 0.02);
    } else if (weapon === 'CANNON') {
      this._playNoise(0.36, 320, 'lowpass', 0.78);
      this._playTone(135, 32, 0.32, 'triangle', 0.54);
    }
  }

  playTongueSlash() {
    this._playTone(340, 860, 0.06, 'triangle', 0.26);
    this._playTone(860, 240, 0.08, 'sine', 0.22, null, 0.05);
    this._playNoise(0.07, 2400, 'bandpass', 0.2, 0.02);
  }

  playJump(underwater = false) {
    if (underwater) {
      this._playTone(260, 620, 0.14, 'sine', 0.22);
      this._playTone(420, 780, 0.09, 'sine', 0.12, null, 0.05);
    } else {
      this._playTone(190, 480, 0.11, 'triangle', 0.24);
      this._playTone(320, 620, 0.07, 'square', 0.12, null, 0.04);
    }
  }

  playJetpack() {
    this._playNoise(0.09, 1100, 'bandpass', 0.22);
    this._playTone(210, 390, 0.08, 'sawtooth', 0.12, null, 0, 900);
  }

  playGrenadeThrow() {
    this._playTone(540, 240, 0.11, 'sine', 0.18);
  }

  playExplosion(big = false) {
    const dur = big ? 0.64 : 0.36;
    this._click(big ? 0.45 : 0.32);
    this._sub(big ? 50 : 58, big ? 0.34 : 0.2, big ? 0.6 : 0.42);
    this._playNoise(dur, big ? 260 : 460, 'lowpass', big ? 0.82 : 0.56);
    this._playTone(big ? 115 : 165, 24, dur * 0.9, 'sawtooth', big ? 0.48 : 0.32);
    if (big) {
      this._playNoise(0.38, 950, 'bandpass', 0.36, 0.05);
      this._playTone(68, 22, 0.5, 'sine', 0.5, null, 0.02);
    }
  }

  playShieldHit() {
    this._playTone(720, 1280, 0.1, 'sine', 0.28);
    this._playTone(1040, 520, 0.12, 'triangle', 0.2, null, 0.03);
  }

  playShieldBreak() {
    this._playTone(960, 180, 0.28, 'sawtooth', 0.3);
    this._playNoise(0.24, 2400, 'highpass', 0.35);
  }

  playOverdrive() {
    [440, 554, 659, 880, 1108, 1318].forEach((n, i) => {
      this._playTone(n, n * 1.02, 0.11, 'sawtooth', 0.2, null, i * 0.045, 2800);
    });
  }

  playBossLaser() {
    this._playTone(240, 980, 0.26, 'sawtooth', 0.28);
    this._playNoise(0.38, 1400, 'bandpass', 0.36, 0.08);
  }

  // W6-M10 S3: goat bleat variants. kind: 'hit' | 'death' | 'surrender' (boolean = legacy: true->death)
  playGoatBleat(kind = 'hit', rnd = 0) {
    if (kind === true) kind = 'death';
    else if (kind === false) kind = 'hit';
    if (kind !== 'hit' && kind !== 'death' && kind !== 'surrender') kind = 'hit';
    const ctx = this.ensureContext();
    if (!ctx || this.muted || !this.sfxGain) return false;
    const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    if (kind === 'hit') {
      if (!this._throttle('bleat_hit', 90)) return false;
      // sliding 1s window: at most 6
      if (!this._bleatHitTimes) this._bleatHitTimes = [];
      this._bleatHitTimes = this._bleatHitTimes.filter(t => now - t < 1000);
      if (this._bleatHitTimes.length >= 6) return false;
      this._bleatHitTimes.push(now);
    } else if (kind === 'death') {
      if (!this._throttle('bleat_death', 140)) return false;
    } else if (!this._throttle('bleat_surrender', 400)) {
      return false;
    }
    const r = Number.isFinite(rnd) ? Math.min(0.999999, Math.max(0, rnd)) : 0;
    const v = Math.floor(r * 4);
    // per-variant: base pitch, vibrato rate, formant 1/2
    const VARS = {
      hit: [[360, 6.5, 700, 1800], [410, 7.0, 760, 1900], [320, 7.5, 660, 1700], [450, 8.0, 800, 2000]],
      death: [[330, 6.0, 680, 1750], [380, 6.5, 720, 1850], [290, 7.0, 640, 1650], [420, 7.5, 780, 1950]],
      surrender: [[400, 6.5, 720, 1800], [460, 7.0, 780, 1900], [350, 7.5, 680, 1700], [500, 8.0, 820, 2000]],
    };
    const [base, vib, f1, f2] = VARS[kind][v];
    const pulses = kind === 'surrender' ? [0, 0.17, 0.34] : [0];
    const dur = kind === 'death' ? 0.6 : kind === 'hit' ? 0.15 : 0.11;
    const t0 = ctx.currentTime;
    pulses.forEach((off, i) => {
      const t = t0 + off;
      const b = base * (1 + (i === 1 ? 0.06 : i === 2 ? -0.04 : 0));
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(b, t);
      osc.frequency.exponentialRampToValueAtTime(b * (kind === 'death' ? 0.6 : 0.85), t + dur);
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.setValueAtTime(vib, t);
      lfoGain.gain.setValueAtTime(b * 0.05, t);
      lfo.connect(lfoGain); lfoGain.connect(osc.frequency);
      const out = ctx.createGain();
      out.gain.setValueAtTime(0.0001, t);
      out.gain.linearRampToValueAtTime(0.18, t + 0.015);
      out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      [[f1, 5, 1.0], [f2, 6, 0.6]].forEach(([ff, q, gv]) => {
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(ff, t);
        bp.Q.setValueAtTime(q, t);
        const fg = ctx.createGain();
        fg.gain.setValueAtTime(gv, t);
        osc.connect(bp); bp.connect(fg); fg.connect(out);
      });
      out.connect(this.sfxGain);
      osc.start(t); lfo.start(t);
      osc.stop(t + dur + 0.03); lfo.stop(t + dur + 0.03);
      this._sfxTrack(t + dur + 0.03, out, [osc, lfo]);
    });
    this._mark('bleat_' + kind);
    if (!this.bleatLog) this.bleatLog = [];
    this.bleatLog.push({ kind, v });
    if (this.bleatLog.length > 50) this.bleatLog.shift();
    return true;
  }

  playChew() {
    this._playTone(190, 120, 0.06, 'square', 0.07);
    this._playNoise(0.05, 900, 'bandpass', 0.06);
  }

  playBurp() {
    this._playTone(120, 70, 0.28, 'sawtooth', 0.12, null, 0, 600);
    this._playTone(95, 60, 0.22, 'square', 0.06, null, 0.04);
  }

  playFrogHurt() {
    this._playTone(360, 120, 0.18, 'sawtooth', 0.3);
    this._playNoise(0.14, 700, 'bandpass', 0.3);
  }

  playCrateSmash() {
    this._playNoise(0.16, 850, 'bandpass', 0.38);
    this._playTone(210, 75, 0.12, 'square', 0.2);
  }

  playPickup(isWeapon = false) {
    const notes = isWeapon ? [523, 659, 784, 1046] : [659, 880, 1175];
    notes.forEach((n, i) => this._playTone(n, n, 0.08, 'square', 0.22, null, i * 0.055));
  }

  playPowRescue() {
    [523, 659, 784, 659, 1046].forEach((n, i) => this._playTone(n, n, 0.09, 'triangle', 0.28, null, i * 0.065));
  }

  playSlugEnter() {
    this._playTone(160, 420, 0.14, 'sawtooth', 0.26);
    this._playTone(240, 620, 0.16, 'square', 0.2, null, 0.1);
  }

  playStageSelect() {
    this._playTone(660, 880, 0.06, 'square', 0.18);
  }

  playBossWarning() {
    for (let i = 0; i < 3; i++) this._playTone(620, 420, 0.22, 'sawtooth', 0.28, null, i * 0.34);
  }

  playStartCoin() {
    this._playTone(988, 988, 0.08, 'square', 0.26, null, 0);
    this._playTone(1319, 1319, 0.28, 'square', 0.28, null, 0.085);
  }

  playMissionComplete(isGrandVictory = false) {
    // Classic Neo Geo Brass Fanfare ("MISSION COMPLETE!")
    const fanfare = isGrandVictory
      ? [
          [523, 0.12, 0.0], [659, 0.12, 0.12], [784, 0.12, 0.24], [1046, 0.24, 0.36],
          [880, 0.12, 0.62], [988, 0.12, 0.74], [1046, 0.18, 0.86], [1318, 0.58, 1.06],
        ]
      : [
          [523, 0.11, 0.0], [659, 0.11, 0.12], [784, 0.11, 0.24],
          [1046, 0.28, 0.36], [880, 0.12, 0.68], [1046, 0.48, 0.82],
        ];
    fanfare.forEach(([f, d, dl]) => {
      this._playTone(f, f, d, 'sawtooth', 0.22, null, dl, 2800);
      this._playTone(f * 1.004, f * 1.004, d, 'sawtooth', 0.16, null, dl, 2800);
      this._playTone(f * 0.5, f * 0.5, d, 'triangle', 0.22, null, dl);
      this._playTone(f * 1.25, f * 1.25, d * 0.85, 'sine', 0.12, null, dl);
    });
  }
}
