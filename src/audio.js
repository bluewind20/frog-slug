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
const HIT_IMPACT_THROTTLE_MS = 45;  // 普通命中音效节流间隔(ms)
const KILL_IMPACT_THROTTLE_MS = 25; // 击杀命中音效独立节流间隔(ms)
const EMPTY_CLICK_THROTTLE_MS = 180; // 空弹/弹药耗尽金属咔哒声节流间隔(ms)
// P4: BGM 立体声母带混音台与空间感参数
const BGM_PAN_MAP = Object.freeze({
  drums: 0.0,
  bass: 0.0,
  chords: -0.18,
  lead: -0.22,
  brass: 0.26,
  layer: 0.14,
});
const BGM_REVERB_SEC = 0.42;        // 程序生成街机房混响尾音时长(s)
const BGM_REVERB_WET = 0.15;        // 混响干湿比（克制防浑浊）
const BGM_SIDECHAIN_DEPTH = 0.82;   // 底鼓触发时贝斯/和弦瞬时闪避到的增益（0.82 = 下压 18%）
const BGM_SIDECHAIN_REL_SEC = 0.12; // 侧链回弹时长(s)
const SHOT_PITCH_JITTER = 0.04;     // 枪声随机音高微抖动幅度(±4%)，消除连射机械感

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
    this.sfxMaxVoices = MOBILE_AUDIO ? 12 : 20;
    this._sfxVoices = [];
    this.sfxPeak = 0;
    this.sfxStolen = 0;
    this.nodesDisconnected = 0;
    this.unlockCount = 0;
    this._unlockOn = false;
    this._unlockFn = null;
    this._voiceFormat = (MOBILE_AUDIO || (typeof document !== 'undefined' && !canPlayOggOpus())) ? 'mp3' : 'ogg';
    this._voiceQueue = [];
    this._voiceInFlight = 0;
    // Mobile pre-rendered BGM loop buffer state (eliminates ~110 live WebAudio nodes/sec on WebKit)
    this.bgmBackend = MOBILE_AUDIO ? 'buffer' : 'sequencer';
    this._bgmBufCache = new Map();
    this._bgmBufSrc = null;
    this._bgmBufGain = null;
    this._bgmToken = 0;
    this._bgmPendingBuf = null;
    this._liveBgmBusReady = false;
    this._bgSuspended = false;
    if (MOBILE_AUDIO && typeof document !== 'undefined') this.installUnlock();
    // Eagerly fetch announcer manifest on all platforms so the very first announce() uses recordings
    if (typeof fetch === 'function' && typeof document !== 'undefined') this._loadVoiceManifest();
  }

  _autoDisconnect(endSrc, nodes) {
    if (!endSrc) return;
    const prev = endSrc.onended;
    endSrc.onended = () => {
      if (prev) try { prev(); } catch (e) { /* ignore */ }
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (!n) continue;
        try { n.disconnect(); } catch (e) { /* ignore */ }
      }
      this.nodesDisconnected += nodes.length;
    };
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
      this._autoDisconnect(src, [src]);
      src.start(0);
    } catch (e) { /* ignore */ }
    if (ctx.state === 'running') {
      this._removeUnlock();
      this._flushPendingBgm();
    }
  }

  _onCtxState() {
    const st = this.ctx && this.ctx.state;
    if (st === 'running') {
      this._removeUnlock();
      this._flushPendingBgm();
    } else if (st && st !== 'closed') {
      this.installUnlock(); // 'suspended' or iOS 'interrupted'
    }
  }

  _ensureLiveBgmBus() {
    if (this._liveBgmBusReady || !this.ctx || !this.bgmGain) return;
    this._liveBgmBusReady = true;
    // Punchy Neo Geo Arcade Master Compressor for live BGM bus
    this.bgmComp = this.ctx.createDynamicsCompressor();
    this.bgmComp.threshold.value = -16;
    this.bgmComp.knee.value = 18;
    this.bgmComp.ratio.value = 5;
    this.bgmComp.attack.value = 0.004;
    this.bgmComp.release.value = 0.14;
    // P4: 母带温暖 EQ（低频微抬 + 高频柔化），串在 bgmComp 与 bgmGain 之间
    const warmLow = this.ctx.createBiquadFilter();
    warmLow.type = 'lowshelf';
    warmLow.frequency.value = 110;
    warmLow.gain.value = 2.5;
    const softHigh = this.ctx.createBiquadFilter();
    softHigh.type = 'highshelf';
    softHigh.frequency.value = 5200;
    softHigh.gain.value = -2.0;
    this.bgmComp.connect(warmLow);
    warmLow.connect(softHigh);
    softHigh.connect(this.bgmGain);
    this._bgmBusNodes = [warmLow, softHigh];
    // P4: 底鼓侧链闪避增益（bass / chords 汇入）
    this.bgmSidechainGain = this.ctx.createGain();
    this.bgmSidechainGain.gain.value = 1.0;
    this.bgmSidechainGain.connect(this.bgmComp);
    this.sidechainGain = this.bgmSidechainGain;
    // P4: 立体声声像 — 每个轨道串联 StereoPanner（底鼓/贝斯居中，主音偏左，铜管偏右）
    for (const k of Object.keys(this.bgmTracks || {})) {
      const trk = this.bgmTracks[k];
      try { trk.disconnect(); } catch (e) { /* ignore */ }
      let node = trk;
      if (typeof this.ctx.createStereoPanner === 'function') {
        const pan = this.ctx.createStereoPanner();
        pan.pan.value = BGM_PAN_MAP[k] ?? 0;
        trk.connect(pan);
        node = pan;
        this._bgmBusNodes.push(pan);
      }
      node.connect((k === 'bass' || k === 'chords') ? this.bgmSidechainGain : this.bgmComp);
    }
    // P4: 程序生成街机房混响（ConvolverNode），仅桌面实时总线创建
    this.reverbIn = this.ctx.createGain();
    this.reverbIn.gain.value = 1.0;
    const conv = this.ctx.createConvolver();
    conv.buffer = this._createReverbIR(this.ctx);
    const revHp = this.ctx.createBiquadFilter();
    revHp.type = 'highpass';
    revHp.frequency.value = 260;
    const revWet = this.ctx.createGain();
    revWet.gain.value = BGM_REVERB_WET;
    this.reverbIn.connect(conv);
    conv.connect(revHp);
    revHp.connect(revWet);
    revWet.connect(this.bgmComp);
    this._bgmBusNodes.push(conv, revHp, revWet);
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

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = 0.34;
      this.bgmGain.connect(this.masterGain);
      this.bgmTracks = {};
      for (const k of ['drums', 'bass', 'chords', 'lead', 'brass', 'layer']) {
        const tg = this.ctx.createGain();
        tg.gain.value = 1;
        tg.connect(this.bgmGain);
        this.bgmTracks[k] = tg;
      }

      // Desktop uses the live BGM bus (compressor + feedback echo) directly;
      // Mobile pre-renders BGM (with compressor + echo baked in) into a single looping AudioBuffer,
      // keeping the live CoreAudio graph free of permanent feedback-delay cycles and compressors.
      if (!MOBILE_AUDIO) this._ensureLiveBgmBus();

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = MOBILE_AUDIO ? 0.56 : 0.72;
      this.sfxGain.connect(this.masterGain);

      this.voiceGain = this.ctx.createGain();
      this.voiceGain.gain.value = 1.0;
      this.voiceGain.connect(this.masterGain);

      this.noiseBuffer = this._createNoiseBuffer(1.2);
      this.driveCurve = this._createDriveCurve(28);
      this._preloadVoices();
      // Fetch + decode announcer recordings on all platforms as soon as audio context is created
      this._loadVoiceManifest();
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

  _createNoiseBuffer(durationSec, targetCtx = null) {
    const ctx = targetCtx || this.ctx;
    const sampleRate = ctx.sampleRate;
    const len = Math.floor(sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, len, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  // P4: 程序生成立体声街机房混响脉冲响应（零外部文件；实时/Offline ctx 通用）
  _createReverbIR(ctx, dur = BGM_REVERB_SEC) {
    const sr = ctx.sampleRate;
    const len = Math.max(1, Math.floor(sr * dur));
    const buf = ctx.createBuffer(2, len, sr);
    const preDelay = Math.floor(sr * 0.006);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let y = 0;
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, 2.6);
        const raw = (Math.random() * 2 - 1) * env;
        y = y * 0.65 + raw * 0.35; // 一阶低通平滑，去高频毛刺
        // 前 6ms 极短预延迟淡入，防冲刷瞬态
        data[i] = i < preDelay ? y * (i / preDelay) * 0.25 : y;
      }
    }
    return buf;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.68, this.ctx.currentTime, 0.02);
    }
    if (muted) this._stopVoice();
    else this._flushPendingBgm();
  }

  // ==================== W6-M10: ANNOUNCER ====================
  _stopVoice() {
    try { if (typeof speechSynthesis !== 'undefined') speechSynthesis?.cancel(); } catch (e) { /* ignore */ }
    const src = this._voiceSrc;
    const vg = this._voiceLineGain;
    this._voiceSrc = null;
    this._voiceLineGain = null;
    if (src) {
      try {
        if (vg && this.ctx) {
          const t = this.ctx.currentTime;
          vg.gain.cancelScheduledValues(t);
          vg.gain.setValueAtTime(vg.gain.value, t);
          vg.gain.linearRampToValueAtTime(0.0001, t + 0.012);
          src.stop(t + 0.015);
        } else {
          src.stop();
        }
      } catch (e) { /* ignore */ }
    }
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
  // On mobile, stagger decodes (max 3 concurrent) instead of spawning 17 parallel CoreAudio decoders at once.
  _preloadVoices() {
    const ctx = this.ctx;
    const man = this._voiceManifest;
    if (!ctx || !man) return;
    if (!MOBILE_AUDIO) {
      for (const key of Object.keys(man)) this._loadVoice(key);
      return;
    }
    for (const key of Object.keys(man)) {
      if (this._voiceBuffers[key] || this._voiceBuffers['_loading_' + key] || this._voiceBad[key]) continue;
      if (!this._voiceQueue.includes(key)) this._voiceQueue.push(key);
    }
    this._pumpVoiceQueue();
  }

  _pumpVoiceQueue() {
    const maxConc = 3;
    while (this._voiceInFlight < maxConc && this._voiceQueue.length > 0 && this.ctx) {
      const key = this._voiceQueue.shift();
      if (this._voiceBuffers[key] || this._voiceBuffers['_loading_' + key] || this._voiceBad[key]) continue;
      this._voiceInFlight += 1;
      this._loadVoice(key, () => {
        this._voiceInFlight = Math.max(0, this._voiceInFlight - 1);
        this._pumpVoiceQueue();
      });
    }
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

  _loadVoice(key, onDone = null) {
    if (!this.ctx || this._voiceBuffers[key] || this._voiceBuffers['_loading_' + key] || this._voiceBad[key]) {
      if (onDone) onDone();
      return;
    }
    const urls = this._voiceUrls(key);
    if (!urls.length) { if (onDone) onDone(); return; }
    this._voiceBuffers['_loading_' + key] = true;
    const finish = () => { if (onDone) onDone(); };
    const tryAt = (i) => {
      if (i >= urls.length) { this._voiceBad[key] = true; finish(); return; }
      let pr;
      try { pr = this._decodeUrl(urls[i]); } catch (e) { tryAt(i + 1); return; }
      pr.then((buf) => { this._voiceBuffers[key] = buf; this._voiceLoadedFrom[key] = urls[i]; finish(); }, () => tryAt(i + 1));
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
        const vg = ctx.createGain();
        vg.gain.value = 1.0;
        src.buffer = buf;
        src.connect(vg);
        vg.connect(this.voiceGain);
        src.onended = () => {
          if (this._voiceSrc === src) { this._voiceSrc = null; this._voiceLineGain = null; }
          try { src.disconnect(); } catch (e) { /* ignore */ }
          try { vg.disconnect(); } catch (e) { /* ignore */ }
          this.nodesDisconnected += 1;
        };
        this._voiceSrc = src;
        this._voiceLineGain = vg;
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
        this._autoDisconnect(o, [o, g]);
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
      // On iOS/mobile, speechSynthesis hijacks AVAudioSession and causes Web Audio to duck/stutter;
      // fall back cleanly to pure Web Audio synth chime while the mp3 finishes decoding.
      else if (!MOBILE_AUDIO && this._speakTTS(text)) via = 'tts';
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

  _playLead(freq, t, dur, patch = 'guitar', out = null, env = null) {
    const e = env || this;
    const ctx = e.ctx;
    const dest = out || e.bgmComp;
    if (!freq || !ctx || !dest) return;
    const g = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    const echoIn = e.echoIn;
    const reverbIn = e.reverbIn; // P4: 混响送入点（仅桌面实时总线 / 离线渲染图存在）
    const live = !e.offline;

    if (patch === 'guitar') {
      // Overdriven Neo Geo Rock Lead Guitar (dual detuned saw/square + drive + vibrato!)
      // Reuse shared shaper in offline render / mobile to avoid allocating 30+ WaveShapers per loop
      const shaper = e.sharedShaper || (() => {
        const s = ctx.createWaveShaper();
        s.curve = e.driveCurve;
        s.oversample = MOBILE_AUDIO ? 'none' : '2x';
        return s;
      })();

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc2.type = 'square';
      osc1.frequency.setValueAtTime(freq, t);
      osc2.frequency.setValueAtTime(freq * 1.0035, t);

      let lfo = null, lfoG = null;
      // Expressive guitar vibrato on held notes
      if (dur >= 0.22) {
        lfo = ctx.createOscillator();
        lfoG = ctx.createGain();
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

      if (e.sharedShaper) {
        // Shared shaper sits downstream of per-note filter+gain on offline render (monophonic lead)
        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(g);
        g.connect(shaper);
      } else {
        osc1.connect(shaper);
        osc2.connect(shaper);
        shaper.connect(filter);
        filter.connect(g);
        g.connect(dest);
        if (echoIn) g.connect(echoIn);
        if (reverbIn) g.connect(reverbIn);
      }

      if (live) this._autoDisconnect(osc1, [osc1, osc2, lfo, lfoG, e.sharedShaper ? null : shaper, filter, g]);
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
      if (echoIn) g.connect(echoIn);
      if (reverbIn) g.connect(reverbIn);
      if (live) this._autoDisconnect(osc1, [osc1, osc2, filter, g]);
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
      if (echoIn) g.connect(echoIn);
      if (reverbIn) g.connect(reverbIn);
      if (live) this._autoDisconnect(osc1, [osc1, osc2, filter, g]);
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
      if (echoIn) g.connect(echoIn);
      if (reverbIn) g.connect(reverbIn);
      if (live) this._autoDisconnect(osc1, [osc1, osc2, g2, g]);
      osc1.start(t); osc2.start(t);
      osc1.stop(t + dur + 0.1); osc2.stop(t + dur + 0.1);
    }
  }

  _playBrassHit(freq, t, dur, patch = 'brass', out = null, env = null) {
    const e = env || this;
    const ctx = e.ctx;
    const dest = out || e.bgmComp;
    if (!freq || !ctx || !dest) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const echoIn = e.echoIn;
    const reverbIn = e.reverbIn; // P4
    const live = !e.offline;
    let filter = null;
    let osc2 = null; // P4: 非 crystal 音色的微失谐第二振子

    if (patch === 'crystal') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.12);
      osc.connect(g);
      g.connect(dest);
      if (echoIn) g.connect(echoIn);
      if (reverbIn) g.connect(reverbIn);
    } else {
      filter = ctx.createBiquadFilter();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      osc2 = ctx.createOscillator();
      osc2.type = 'sawtooth';
      osc2.frequency.setValueAtTime(freq, t);
      osc2.detune.value = 7; // +7 cents 微失谐叠厚
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2400, t);
      filter.frequency.exponentialRampToValueAtTime(1000, t + dur);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.09, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.03);
      osc.connect(filter);
      osc2.connect(filter);
      filter.connect(g);
      g.connect(dest);
      if (echoIn) g.connect(echoIn);
      if (reverbIn) g.connect(reverbIn);
    }
    if (live) this._autoDisconnect(osc, [osc, osc2, filter, g]);
    osc.start(t);
    osc.stop(t + dur + 0.15);
    if (osc2) { osc2.start(t); osc2.stop(t + dur + 0.15); }
  }

  _playBass(freq, t, dur, patch = 'rock', out = null, env = null) {
    const e = env || this;
    const ctx = e.ctx;
    const dest = out || e.bgmComp;
    if (!freq || !ctx || !dest) return;
    const live = !e.offline;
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
    if (live) this._autoDisconnect(sub, [sub, grit, filter, gSub, gGrit]);
    sub.start(t); grit.start(t);
    sub.stop(t + dur + 0.04); grit.stop(t + dur + 0.04);
  }

  _playChord(notes, t, dur, out = null, env = null) {
    const e = env || this;
    const ctx = e.ctx;
    const dest = out || e.bgmComp;
    if (!notes || !ctx || !dest) return;
    const live = !e.offline;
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

    const oscs = [];
    for (const n of notes) {
      const f = nf(n);
      if (!f) continue;
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, t);
      osc.connect(filter);
      osc.start(t);
      osc.stop(t + dur + 0.04);
      oscs.push(osc);
    }
    if (live && oscs.length) this._autoDisconnect(oscs[0], [...oscs, filter, g]);
  }

  _playDrum(ch, t, out = null, env = null) {
    const e = env || this;
    const ctx = e.ctx;
    const dest = out || e.bgmComp;
    if (!ctx || !e.noiseBuffer || !dest) return;
    const live = !e.offline;

    const playKick = () => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(155, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.11);
      g.gain.setValueAtTime(0.55, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      osc.connect(g); g.connect(dest);
      if (live) this._autoDisconnect(osc, [osc, g]);
      osc.start(t); osc.stop(t + 0.16);
      // P4: 短促 triangle 胸腔体（110→52Hz），小喇叭也能听出鼓点
      const thump = ctx.createOscillator();
      const gT = ctx.createGain();
      thump.type = 'triangle';
      thump.frequency.setValueAtTime(110, t);
      thump.frequency.exponentialRampToValueAtTime(52, t + 0.06);
      gT.gain.setValueAtTime(0.28, t);
      gT.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      thump.connect(gT); gT.connect(dest);
      if (live) this._autoDisconnect(thump, [thump, gT]);
      thump.start(t); thump.stop(t + 0.07);
      // Punchy beater click
      this._scheduleNoise(t, 0.018, 2200, 'bandpass', 0.18, 1.2, dest, e);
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
      if (e.reverbIn) g.connect(e.reverbIn); // P4: 军鼓送混响
      if (live) this._autoDisconnect(osc, [osc, g]);
      osc.start(t); osc.stop(t + 0.13);
      const sn = this._scheduleNoise(t, 0.14, 1850, 'highpass', 0.28 * gainScale, 0.8, dest, e);
      if (e.reverbIn) sn.g.connect(e.reverbIn);
    };

    // P4: 失谐高频方波金属泛音（5230Hz + 7140Hz，高通 4800Hz），给 Crash/Open Hat 增加金属质感
    const metalOvertones = (dur, gainVal) => {
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 4800;
      const gM = ctx.createGain();
      gM.gain.setValueAtTime(gainVal, t);
      gM.gain.exponentialRampToValueAtTime(0.001, t + dur);
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      o1.type = 'square'; o2.type = 'square';
      o1.frequency.value = 5230; o2.frequency.value = 7140;
      o1.connect(hp); o2.connect(hp); hp.connect(gM); gM.connect(dest);
      if (live) this._autoDisconnect(o1, [o1, o2, hp, gM]);
      o1.start(t); o2.start(t);
      o1.stop(t + dur + 0.02); o2.stop(t + dur + 0.02);
    };

    const playHat = (open = false) => {
      this._scheduleNoise(t, open ? 0.18 : 0.038, 7200, 'highpass', open ? 0.13 : 0.095, 1.0, dest, e);
      if (open) metalOvertones(0.16, 0.022);
    };

    const playCrash = () => {
      this._scheduleNoise(t, 0.52, 4600, 'highpass', 0.18, 0.7, dest, e);
      metalOvertones(0.45, 0.032);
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
      if (live) this._autoDisconnect(osc, [osc, g]);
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
      this._scheduleNoise(t + 0.055, 0.07, 2100, 'highpass', 0.18, 1.0, dest, e);
    }
  }

  _scheduleNoise(t, dur, filterFreq, filterType, gainVal, q, dest, env = null) {
    const e = env || this;
    const ctx = e.ctx;
    const src = ctx.createBufferSource();
    src.buffer = e.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, t);
    filter.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gainVal, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter); filter.connect(g); g.connect(dest);
    if (!e.offline) this._autoDisconnect(src, [src, filter, g]);
    src.start(t); src.stop(t + dur + 0.02);
    return { g, src, end: t + dur + 0.02 };
  }

  // SFX polyphony: every SFX voice registers here. Over the cap (mobile: 12) the oldest voice is
  // stolen with a smooth click-free decay (setTargetAtTime never reads WebKit's intrinsic gain=1.0).
  _sfxTrack(end, g, srcs, start = 0) {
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
        if (typeof old.g.gain.cancelAndHoldAtTime === 'function') {
          old.g.gain.cancelAndHoldAtTime(now);
        } else {
          old.g.gain.cancelScheduledValues(now);
        }
        old.g.gain.setTargetAtTime(0, now, 0.004);
      } catch (e) { /* ignore */ }
      const stopAt = Math.max(now + 0.02, (old.start || 0) + 0.002);
      for (const s of old.srcs) {
        try { s.stop(stopAt); } catch (e) { try { old.g.disconnect(); } catch (_) { /* ignore */ } }
      }
    }
    v.push({ end, g, srcs, start: start || now });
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

  _scheduleBgmStep(song, songIndex, st, t, stepSec, intensity, tracks, env) {
    const tr = tracks || {};
    const dCh = song.drums[st];
    if (dCh && dCh !== '.') {
      this._playDrum(dCh, t, tr.drums, env);
      // P4: 底鼓触发侧链闪避（贝斯/和弦瞬时下压 18%，回弹时长钳在 stepSec 内防高速曲重叠）
      const sgNode = (env || this).sidechainGain;
      if (sgNode && (dCh === 'K' || dCh === 'B' || dCh === 'X')) {
        const sg = sgNode.gain;
        const rel = Math.min(BGM_SIDECHAIN_REL_SEC, Math.max(0.03, stepSec * 0.92));
        sg.cancelScheduledValues(t);
        sg.setValueAtTime(1.0, t);
        sg.linearRampToValueAtTime(BGM_SIDECHAIN_DEPTH, t + 0.008);
        sg.exponentialRampToValueAtTime(1.0, t + rel);
      }
    }

    const bList = songIndex.bass[st];
    if (bList) {
      for (const [n, d] of bList) this._playBass(nf(n), t, d * stepSec * 0.92, song.bassPatch, tr.bass, env);
    }

    const cList = songIndex.chords[st];
    if (cList) {
      for (const [ns, d] of cList) this._playChord(ns, t, d * stepSec * 0.88, tr.chords, env);
    }

    const lList = songIndex.lead[st];
    if (lList) {
      for (const [n, d] of lList) this._playLead(nf(n), t, d * stepSec * 0.94, song.leadPatch, tr.lead, env);
    }

    const brList = songIndex.brass[st];
    if (brList) {
      for (const [n, d] of brList) this._playBrassHit(nf(n), t, d * stepSec * 0.85, song.arpPatch, tr.brass, env);
    }

    // Intensity layer (Boss P3): 8th-note closed hat + octave-down bass 16th pulse
    if (intensity >= 1 && tr.layer) {
      if (st % 2 === 0) this._playDrum('h', t, tr.layer, env);
      let pn = null;
      if (bList && bList.length) pn = bList[0][0];
      else {
        for (let k = 1; k <= song.steps; k++) {
          const pl = songIndex.bass[((st - k) % song.steps + song.steps) % song.steps];
          if (pl && pl.length) { pn = pl[0][0]; break; }
        }
      }
      const pf = pn ? nf(pn) : 0;
      if (pf) this._playBass(pf / 2, t, stepSec * 0.8, song.bassPatch, tr.layer, env);
      this._mark('bgmLayer');
    }
  }

  // Mobile BGM: pre-render the 64-step composition once via OfflineAudioContext (including compressor + echo)
  // and play it with ONE looping AudioBufferSourceNode -> zero live nodes/sec, zero timer jitter on iPad WebKit.
  _renderBgmBuffer(key, intensity = 0) {
    const cacheKey = `${key}:${intensity}`;
    const hit = this._bgmBufCache.get(cacheKey);
    if (hit) {
      // LRU refresh
      this._bgmBufCache.delete(cacheKey);
      this._bgmBufCache.set(cacheKey, hit);
      return Promise.resolve(hit);
    }
    const OfflineCtx = typeof window !== 'undefined' && (window.OfflineAudioContext || window.webkitOfflineAudioContext);
    const liveCtx = this.ctx;
    if (!OfflineCtx || !liveCtx) return Promise.reject(new Error('no offline ctx'));

    const song = SONGS[key] || SONGS.valley;
    const songIndex = this._buildSongIndex(song);
    // 24 kHz (exact half of 48 kHz) covers the entire retro synth bandwidth (all lowpass filters <= 4.2 kHz)
    // while cutting offline render CPU and RAM in half.
    const sr = 24000;
    const baseStep = 60 / song.bpm / 4;
    const stepSec = intensity >= 1 ? baseStep / 1.12 : baseStep;
    const loopDur = song.steps * stepSec;
    const loopSamples = Math.max(1, Math.round(loopDur * sr));
    const tailSec = 0.55;
    const tailSamples = Math.min(loopSamples, Math.ceil(sr * tailSec));
    const totalSamples = loopSamples + tailSamples;

    const offline = new OfflineCtx(2, totalSamples, sr); // P4: 立体声离线渲染
    const comp = offline.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 18;
    comp.ratio.value = 5;
    comp.attack.value = 0.004;
    comp.release.value = 0.14;
    // P4: 温暖 EQ（低频微抬 + 高频柔化）串在压缩器与 destination 之间
    const warmLow = offline.createBiquadFilter();
    warmLow.type = 'lowshelf';
    warmLow.frequency.value = 110;
    warmLow.gain.value = 2.5;
    const softHigh = offline.createBiquadFilter();
    softHigh.type = 'highshelf';
    softHigh.frequency.value = 5200;
    softHigh.gain.value = -2.0;
    comp.connect(warmLow);
    warmLow.connect(softHigh);
    softHigh.connect(offline.destination);

    // P4: 侧链闪避增益（bass / chords 汇入）
    const sidechainGain = offline.createGain();
    sidechainGain.gain.value = 1.0;
    sidechainGain.connect(comp);
    // P4: 程序混响总线
    const reverbIn = offline.createGain();
    reverbIn.gain.value = 1.0;
    const conv = offline.createConvolver();
    conv.buffer = this._createReverbIR(offline);
    const revHp = offline.createBiquadFilter();
    revHp.type = 'highpass';
    revHp.frequency.value = 260;
    const revWet = offline.createGain();
    revWet.gain.value = BGM_REVERB_WET;
    reverbIn.connect(conv);
    conv.connect(revHp);
    revHp.connect(revWet);
    revWet.connect(comp);

    // P4: 每轨独立声像（居中轨道直接路由，不建 panner）
    const tracks = {};
    for (const k of ['drums', 'bass', 'chords', 'lead', 'brass', 'layer']) {
      const target = (k === 'bass' || k === 'chords') ? sidechainGain : comp;
      const pv = BGM_PAN_MAP[k] ?? 0;
      if (pv !== 0 && typeof offline.createStereoPanner === 'function') {
        const pan = offline.createStereoPanner();
        pan.pan.value = pv;
        pan.connect(target);
        tracks[k] = pan;
      } else {
        tracks[k] = target;
      }
    }

    const echoIn = offline.createGain();
    echoIn.gain.value = 0.24;
    const delay = offline.createDelay(0.5);
    delay.delayTime.value = 0.175;
    const echoFilter = offline.createBiquadFilter();
    echoFilter.type = 'lowpass';
    echoFilter.frequency.value = 2400;
    const fb = offline.createGain();
    fb.gain.value = 0.24;
    echoIn.connect(delay);
    delay.connect(echoFilter);
    echoFilter.connect(fb);
    fb.connect(delay);
    echoFilter.connect(comp);

    const sharedShaper = offline.createWaveShaper();
    sharedShaper.curve = this.driveCurve || this._createDriveCurve(28);
    sharedShaper.oversample = 'none';
    sharedShaper.connect(tracks.lead); // P4: 主音吉他走偏左声像轨
    sharedShaper.connect(echoIn);
    sharedShaper.connect(reverbIn);

    const env = {
      ctx: offline,
      bgmComp: comp,
      echoIn,
      reverbIn,
      sidechainGain,
      sharedShaper,
      noiseBuffer: this._createNoiseBuffer(1.2, offline),
      driveCurve: sharedShaper.curve,
      offline: true,
    };

    // Render 1 full loop + 0.55s tail; fold the tail additively onto the loop start for a seamless wrap.
    for (let st = 0; st < song.steps; st++) {
      this._scheduleBgmStep(song, songIndex, st, st * stepSec, stepSec, intensity, tracks, env);
    }

    return new Promise((resolve, reject) => {
      let settled = false;
      const done = (rendered) => {
        if (settled) return;
        settled = true;
        try {
          const out = liveCtx.createBuffer(2, loopSamples, sr);
          // P4: 左右声道分别做 overlap-add 尾音无缝折叠
          const nCh = Math.min(2, rendered.numberOfChannels || 1);
          for (let ch = 0; ch < 2; ch++) {
            const raw = rendered.getChannelData(Math.min(ch, nCh - 1));
            const dst = out.getChannelData(ch);
            dst.set(raw.subarray(0, loopSamples));
            // Overlap-add echo/cymbal/release tail onto the beginning of the loop for seamless wrap
            const nTail = Math.min(tailSamples, raw.length - loopSamples);
            for (let i = 0; i < nTail; i++) {
              const s = dst[i] + raw[loopSamples + i];
              dst[i] = s > 0.98 ? 0.98 : s < -0.98 ? -0.98 : s;
            }
          }
          // LRU cap of 3 rendered loops (~1 MB max RAM)
          if (this._bgmBufCache.size >= 3) {
            const oldest = this._bgmBufCache.keys().next().value;
            this._bgmBufCache.delete(oldest);
          }
          this._bgmBufCache.set(cacheKey, out);
          resolve(out);
        } catch (err) {
          reject(err);
        }
      };
      const fail = (err) => { if (!settled) { settled = true; reject(err); } };
      offline.oncomplete = (ev) => done(ev && ev.renderedBuffer);
      try {
        const pr = offline.startRendering();
        if (pr && typeof pr.then === 'function') pr.then(done, fail);
      } catch (err) {
        fail(err);
      }
    });
  }

  _stopBufferedBgmSource() {
    const oldSrc = this._bgmBufSrc;
    const oldGain = this._bgmBufGain;
    this._bgmBufSrc = null;
    this._bgmBufGain = null;
    if (oldSrc) {
      try {
        if (oldGain && this.ctx) {
          const now = this.ctx.currentTime;
          oldGain.gain.cancelScheduledValues(now);
          oldGain.gain.setTargetAtTime(0, now, 0.008);
          oldSrc.stop(now + 0.03);
        } else {
          oldSrc.stop();
        }
      } catch (e) {
        try { oldSrc.disconnect(); } catch (_) { /* ignore */ }
        if (oldGain) try { oldGain.disconnect(); } catch (_) { /* ignore */ }
      }
    }
  }

  _playBgmBuffer(buf) {
    const ctx = this.ctx;
    if (!ctx || !this.bgmGain || !buf) return;
    if (ctx.state !== 'running') {
      this._bgmPendingBuf = buf;
      return;
    }
    this._bgmPendingBuf = null;
    this._stopBufferedBgmSource();
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.loopStart = 0;
    src.loopEnd = buf.duration;
    const g = ctx.createGain();
    const now = ctx.currentTime;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(1.0, now + 0.025);
    src.connect(g);
    g.connect(this.bgmGain);
    this._autoDisconnect(src, [src, g]);
    src.start(now);
    this._bgmBufSrc = src;
    this._bgmBufGain = g;
    this.bgmBackend = 'buffer';
  }

  _flushPendingBgm() {
    if (!MOBILE_AUDIO || this.bgmMode === 'none' || !this.ctx || this.ctx.state !== 'running') return;
    if (this._bgmPendingBuf && !this._bgmBufSrc) {
      this._playBgmBuffer(this._bgmPendingBuf);
    }
  }

  _startBufferedBgm(key, intensity = 0) {
    const token = ++this._bgmToken;
    this._renderBgmBuffer(key, intensity).then(
      (buf) => {
        if (token !== this._bgmToken || this.bgmMode !== key) return;
        this._playBgmBuffer(buf);
      },
      () => {
        // Fallback to live sequencer if OfflineAudioContext is unavailable or fails
        if (token !== this._bgmToken || this.bgmMode !== key) return;
        this._startLiveSequencer(SONGS[key] || SONGS.valley);
      }
    );
  }

  _startLiveSequencer(song) {
    this._ensureLiveBgmBus();
    this.bgmBackend = 'sequencer';
    const ctx = this.ctx;
    this.nextStepTime = ctx ? ctx.currentTime + 0.05 : 0;
    this.seqTimer = setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') {
        if (this.ctx) this.nextStepTime = this.ctx.currentTime + 0.05;
        return;
      }
      if (this.nextStepTime < this.ctx.currentTime - 0.02) {
        this.nextStepTime = this.ctx.currentTime + 0.04;
      }

      const lookahead = this.ctx.currentTime + this.bgmLookahead;
      while (this.nextStepTime < lookahead) {
        const st = this.currentStep % song.steps;
        this._scheduleBgmStep(song, this._songIndex, st, this.nextStepTime, this._stepSec, this.bgmIntensity, this.bgmTracks, this);
        this.nextStepTime += this._stepSec;
        this.currentStep += 1;
      }
    }, MOBILE_AUDIO ? 50 : 25);
  }

  startBgm(mode = 'valley') {
    const key = mode === 'stage' ? 'valley' : mode;
    if (this.bgmMode === key && (this.seqTimer || this._bgmBufSrc || this._bgmPendingBuf)) return;
    this.stopBgm();
    this.bgmMode = key;
    if (key === 'none') return;

    const song = SONGS[key] || SONGS.valley;
    this._song = song;
    this._songIndex = this._buildSongIndex(song);
    this.currentStep = 0;

    const ctx = this.ensureContext();
    this._bgmBaseStep = 60 / song.bpm / 4; // 16th-note duration
    this._stepSec = this._bgmBaseStep;
    this.bgmIntensity = 0;

    if (MOBILE_AUDIO && ctx && (typeof window !== 'undefined' && (window.OfflineAudioContext || window.webkitOfflineAudioContext))) {
      this._startBufferedBgm(key, 0);
      return;
    }
    this._startLiveSequencer(song);
  }

  stopBgm() {
    this._bgmToken += 1;
    this._bgmPendingBuf = null;
    this._bgSuspended = false;
    this._stopBufferedBgmSource();
    if (this.seqTimer) {
      clearInterval(this.seqTimer);
      this.seqTimer = null;
    }
    if (this.bgmSidechainGain && this.ctx) {
      try {
        const now = this.ctx.currentTime;
        this.bgmSidechainGain.gain.cancelScheduledValues(now);
        this.bgmSidechainGain.gain.setValueAtTime(1.0, now);
      } catch (e) { /* ignore */ }
    }
    this.bgmMode = 'none';
    this.bgmIntensity = 0;
    if (this._bgmBaseStep) this._stepSec = this._bgmBaseStep;
  }

  suspendForBackground() {
    this._bgSuspended = true;
    if (this.seqTimer) {
      clearInterval(this.seqTimer);
      this.seqTimer = null;
    }
    if (this.bgmSidechainGain && this.ctx) {
      try {
        const now = this.ctx.currentTime;
        this.bgmSidechainGain.gain.cancelScheduledValues(now);
        this.bgmSidechainGain.gain.setValueAtTime(1.0, now);
      } catch (e) { /* ignore */ }
    }
    if (this.ctx && this.ctx.state === 'running' && typeof this.ctx.suspend === 'function') {
      try {
        const p = this.ctx.suspend();
        if (p && p.catch) p.catch(() => {});
      } catch (e) { /* ignore */ }
    }
  }

  resumeFromBackground() {
    if (!this._bgSuspended) return;
    this._bgSuspended = false;
    if (this.ctx && (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted')) {
      this._tryResume();
    }
    if (this.bgmMode !== 'none' && !this.seqTimer && !this._bgmBufSrc && !this._bgmPendingBuf && this._song) {
      if (this.bgmBackend === 'sequencer') this._startLiveSequencer(this._song);
    }
  }

  // 0 = normal; 1 = Boss P3 (tempo x1.12 + extra layer track). Does not reset currentStep.
  setBgmIntensity(level = 0) {
    const lv = level >= 1 ? 1 : 0;
    const changed = lv !== this.bgmIntensity;
    this.bgmIntensity = lv;
    if (this._bgmBaseStep) this._stepSec = lv ? this._bgmBaseStep / 1.12 : this._bgmBaseStep;
    if (changed && MOBILE_AUDIO && this.bgmMode !== 'none' && !this.seqTimer) {
      // Immediate tempo response while the intensity-matched loop renders (~30-60ms)
      if (this._bgmBufSrc && this.ctx) {
        try { this._bgmBufSrc.playbackRate.setTargetAtTime(lv ? 1.12 : 1.0, this.ctx.currentTime, 0.04); } catch (e) { /* ignore */ }
      }
      this._startBufferedBgm(this.bgmMode, lv);
    }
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

    let f = null;
    if (filterFreq > 0) {
      f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(filterFreq, t);
      osc.connect(f); f.connect(g);
    } else {
      osc.connect(g);
    }
    g.connect(dest || this.sfxGain);
    this._autoDisconnect(osc, [osc, f, g]);
    osc.start(t); osc.stop(t + dur + 0.025);
    if (!dest || dest === this.sfxGain) this._sfxTrack(t + dur + 0.025, g, [osc], t);
  }

  _playNoise(dur, filterFreq = 1200, filterType = 'bandpass', gainVal = 0.35, delay = 0, q = 1.0, dest = null) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted || !this.noiseBuffer) return;
    const t = ctx.currentTime + delay;
    const n = this._scheduleNoise(t, dur, filterFreq, filterType, gainVal, q, dest || this.sfxGain);
    if (!dest || dest === this.sfxGain) this._sfxTrack(n.end, n.g, [n.src], t);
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

  playHitImpact(material = 'flesh', combo = 0, isKill = false, rapidKills = 1) {
    this._mark('playHitImpact');
    const thrKey = isKill ? `kill_${material}` : `hit_${material}`;
    const thrMs = isKill ? KILL_IMPACT_THROTTLE_MS : HIT_IMPACT_THROTTLE_MS;
    if (!this._throttle(thrKey, thrMs)) return;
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
    if (isKill) {
      // P2: 短时连杀音高微升（每级 +5%，封顶 +20%）
      const pitchMult = 1 + Math.min(4, Math.max(0, rapidKills - 1)) * 0.05;
      this._playTone((material === 'metal' ? 2800 : 1900) * pitchMult, (material === 'metal' ? 1400 : 880) * pitchMult, 0.055, 'triangle', 0.16);
      this._sub(65, 0.11, 0.32);
    }
  }

  playEmptyClick() {
    this._mark('playEmptyClick');
    if (!this._throttle('empty_click', EMPTY_CLICK_THROTTLE_MS)) return;
    this._playTone(1350, 760, 0.028, 'square', 0.11);
    this._playNoise(0.02, 2600, 'highpass', 0.12);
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
    if (!this._throttle(`shot_${weapon}`, MOBILE_AUDIO ? 55 : 28)) return;
    if (weapon === 'S' || weapon === 'R' || weapon === 'CANNON') {
      // W4-M2: punchy transient + sub-bass layer to kill the cheap pure-saw feel
      this._click(0.38);
      this._sub(55, weapon === 'CANNON' ? 0.26 : 0.18, weapon === 'S' ? 0.42 : 0.48);
    }
    if (weapon === 'P') {
      // P4: 步枪/机枪/散弹随机音高微抖动（±4%），消除连射电报机感
      const j = 1 + (Math.random() * 2 - 1) * SHOT_PITCH_JITTER;
      this._playNoise(0.065, 1900, 'highpass', 0.3);
      this._playTone(480 * j, 115 * j, 0.068, 'square', 0.22);
    } else if (weapon === 'H') {
      const j = 1 + (Math.random() * 2 - 1) * SHOT_PITCH_JITTER;
      this._playNoise(0.06, 1300, 'bandpass', 0.38);
      this._playTone(300 * j, 78 * j, 0.062, 'sawtooth', 0.28);
    } else if (weapon === 'S') {
      const j = 1 + (Math.random() * 2 - 1) * SHOT_PITCH_JITTER;
      this._playNoise(0.28, 480, 'lowpass', 0.72);
      this._playTone(165 * j, 34 * j, 0.24, 'sawtooth', 0.44);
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
    if (MOBILE_AUDIO && !this._throttle('tongue', 55)) return;
    this._playTone(340, 860, 0.06, 'triangle', 0.26);
    this._playTone(860, 240, 0.08, 'sine', 0.22, null, 0.05);
    this._playNoise(0.07, 2400, 'bandpass', 0.2, 0.02);
  }

  playJump(underwater = false) {
    if (MOBILE_AUDIO && !this._throttle('jump', 55)) return;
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
    if (!this._throttle(`expl_${big ? 1 : 0}`, MOBILE_AUDIO ? 60 : 35)) return;
    const dur = big ? 0.64 : 0.36;
    this._click(big ? 0.45 : 0.32);
    this._sub(big ? 50 : 58, big ? 0.48 : 0.2, big ? 0.6 : 0.42); // P4: big 次低频尾音 0.34s → 0.48s
    this._playNoise(dur, big ? 260 : 460, 'lowpass', big ? 0.82 : 0.56);
    this._playTone(big ? 115 : 165, 24, dur * 0.9, 'sawtooth', big ? 0.48 : 0.32);
    if (big) {
      this._playNoise(0.38, 950, 'bandpass', 0.36, 0.05);
      this._playTone(68, 22, 0.5, 'sine', 0.5, null, 0.02);
      // P4: 金属碎片高频清脆溅射（0.05s 延迟，2800Hz bandpass）
      this._playNoise(0.14, 2800, 'bandpass', 0.22, 0.05, 1.4);
    }
  }

  playShieldHit() {
    if (!this._throttle('shhit', MOBILE_AUDIO ? 55 : 30)) return;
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
      const nodes = [osc, lfo, lfoGain, out];
      [[f1, 5, 1.0], [f2, 6, 0.6]].forEach(([ff, q, gv]) => {
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(ff, t);
        bp.Q.setValueAtTime(q, t);
        const fg = ctx.createGain();
        fg.gain.setValueAtTime(gv, t);
        osc.connect(bp); bp.connect(fg); fg.connect(out);
        nodes.push(bp, fg);
      });
      out.connect(this.sfxGain);
      this._autoDisconnect(osc, nodes);
      osc.start(t); lfo.start(t);
      osc.stop(t + dur + 0.03); lfo.stop(t + dur + 0.03);
      this._sfxTrack(t + dur + 0.03, out, [osc, lfo], t);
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
    if (MOBILE_AUDIO && !this._throttle('crate', 55)) return;
    this._playNoise(0.16, 850, 'bandpass', 0.38);
    this._playTone(210, 75, 0.12, 'square', 0.2);
  }

  playPickup(isWeapon = false) {
    if (MOBILE_AUDIO && !this._throttle('pickup', 50)) return;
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
