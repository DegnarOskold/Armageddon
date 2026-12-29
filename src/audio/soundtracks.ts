/**
 * 8 Distinct Looping Dramatic Martial Music Soundtracks for Battle for Armageddon (1992).
 * Each track is a seamless 32-step (8th-note grid = 4 bars of 4/4) or 64-step loop
 * scored for multi-voice Web Audio martial instruments:
 * - Brass Lead (detuned French horn / trumpet ensemble)
 * - Bass Brass (tuba / low trombone pedal & ostinato)
 * - Gothic Choir / String Pad (warm harmonic chords)
 * - Timpani (pitched war kettle-drums)
 * - Snare (crisp military marching cadence)
 * - Anvil / War Bell (heavy metallic martial accents)
 */

export interface MartialSoundtrack {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  keyLabel: string;
  bpm: number;
  steps: number; // 32 eighth-note steps (4 bars) per seamless loop
  // MIDI note numbers (null = rest)
  brassLead: (number | null)[];
  bassBrass: (number | null)[];
  padChords: Record<number, number[]>; // stepIndex -> array of MIDI notes held for 8 steps
  timpani: (number | null)[]; // pitched MIDI drum hits
  snare: number[]; // 0 = rest, 1 = soft tap, 2 = accent hit, 3 = roll/flam
  anvil: number[]; // 0 = rest, 1 = metallic strike
}

export const MARTIAL_SOUNDTRACKS: MartialSoundtrack[] = [
  // 1. Hymn of the Steel Legion (D minor, 108 BPM) — Heroic Imperial brass march
  {
    id: 'hymn_steel_legion',
    number: 1,
    title: 'Hymn of the Steel Legion',
    subtitle: 'Heroic Imperial Brass March',
    keyLabel: 'D Minor',
    bpm: 108,
    steps: 32,
    brassLead: [
      62, null, 62, 65, 69, null, 67, 65,
      64, null, 62, 60, 62, null, null, null,
      69, null, 69, 70, 72, null, 70, 69,
      67, null, 65, 64, 62, null, 65, null,
    ],
    bassBrass: [
      38, null, 38, null, 45, null, 38, null,
      36, null, 36, null, 38, null, 45, null,
      46, null, 46, null, 48, null, 45, null,
      43, null, 45, null, 38, null, 45, null,
    ],
    padChords: {
      0: [50, 57, 62],
      8: [48, 55, 60],
      16: [46, 53, 58],
      24: [45, 52, 57],
    },
    timpani: [
      38, null, null, 38, 45, null, null, null,
      38, null, null, 38, 38, null, 45, 38,
      46, null, null, 46, 48, null, null, null,
      45, null, 45, null, 38, null, 45, 38,
    ],
    snare: [
      2, 0, 1, 1, 2, 0, 1, 0,
      2, 0, 1, 1, 2, 1, 3, 1,
      2, 0, 1, 1, 2, 0, 1, 0,
      2, 1, 2, 1, 2, 0, 3, 2,
    ],
    anvil: [
      1, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 0,
      1, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 1, 0, 0, 0,
    ],
  },

  // 2. March of the Iron Skulls (C minor, 92 BPM) — Heavy Titan-stride percussion & deep fifths
  {
    id: 'march_iron_skulls',
    number: 2,
    title: 'March of the Iron Skulls',
    subtitle: 'Heavy Titan-Stride War Dirge',
    keyLabel: 'C Minor',
    bpm: 92,
    steps: 32,
    brassLead: [
      60, null, null, 63, 67, null, 63, null,
      62, null, null, 60, 55, null, null, null,
      60, null, null, 63, 68, null, 67, null,
      65, null, 63, 62, 60, null, null, null,
    ],
    bassBrass: [
      36, null, 36, null, 43, null, 36, null,
      34, null, 34, null, 31, null, 36, null,
      32, null, 32, null, 39, null, 36, null,
      35, null, 31, null, 36, null, 31, null,
    ],
    padChords: {
      0: [48, 55, 60],
      8: [46, 53, 58],
      16: [44, 51, 56],
      24: [43, 50, 55],
    },
    timpani: [
      36, null, null, null, 36, null, 43, null,
      36, null, null, null, 31, null, 36, 36,
      32, null, null, null, 32, null, 39, null,
      31, null, 31, null, 36, null, null, 31,
    ],
    snare: [
      2, 0, 0, 1, 2, 0, 0, 0,
      2, 0, 0, 1, 2, 0, 3, 1,
      2, 0, 0, 1, 2, 0, 0, 0,
      2, 0, 2, 1, 2, 0, 3, 0,
    ],
    anvil: [
      1, 0, 0, 0, 1, 0, 0, 0,
      1, 0, 0, 0, 0, 0, 0, 0,
      1, 0, 0, 0, 1, 0, 0, 0,
      0, 0, 1, 0, 1, 0, 0, 0,
    ],
  },

  // 3. Siege of Hades Hive (E minor, 114 BPM) — Tense ostinato & defiant horn fanfare
  {
    id: 'siege_hades_hive',
    number: 3,
    title: 'Siege of Hades Hive',
    subtitle: 'Defiant Bastion Ostinato',
    keyLabel: 'E Minor',
    bpm: 114,
    steps: 32,
    brassLead: [
      64, null, 67, null, 71, 69, 67, null,
      66, null, 64, 62, 64, null, null, null,
      71, null, 74, null, 76, 74, 71, null,
      69, 67, 66, null, 64, null, null, null,
    ],
    bassBrass: [
      40, 40, 47, 40, 40, 40, 47, 40,
      38, 38, 45, 38, 40, 40, 47, 40,
      36, 36, 43, 36, 40, 40, 47, 40,
      38, 38, 47, 38, 40, 40, 47, 40,
    ],
    padChords: {
      0: [52, 59, 64],
      8: [50, 57, 62],
      16: [48, 55, 60],
      24: [47, 54, 59],
    },
    timpani: [
      40, null, 40, 40, 47, null, 40, null,
      38, null, 38, 38, 40, null, 47, 40,
      36, null, 36, 36, 40, null, 47, null,
      47, null, 47, 47, 40, null, 47, 40,
    ],
    snare: [
      2, 1, 1, 2, 1, 1, 2, 1,
      2, 1, 1, 2, 1, 1, 3, 2,
      2, 1, 1, 2, 1, 1, 2, 1,
      2, 1, 2, 1, 2, 1, 3, 2,
    ],
    anvil: [
      0, 0, 0, 0, 1, 0, 0, 0,
      0, 0, 0, 0, 1, 0, 0, 0,
      0, 0, 0, 0, 1, 0, 0, 0,
      0, 0, 1, 0, 1, 0, 0, 0,
    ],
  },

  // 4. Waaagh! Ghazghkull (F Phrygian / Minor, 126 BPM) — Savage tribal war drums & brutal brass
  {
    id: 'waaagh_ghazghkull',
    number: 4,
    title: 'Waaagh! Ghazghkull',
    subtitle: 'Savage Tribal War-Drums & Brass',
    keyLabel: 'F Phrygian',
    bpm: 126,
    steps: 32,
    brassLead: [
      53, 53, 54, null, 53, null, 56, 54,
      53, 53, 51, null, 53, null, null, null,
      60, null, 61, 60, 56, null, 54, 53,
      56, null, 54, null, 53, null, null, null,
    ],
    bassBrass: [
      41, 41, 42, null, 41, 41, 44, null,
      41, 41, 39, null, 41, null, 41, 42,
      41, 41, 42, null, 44, 44, 42, null,
      41, 39, 41, 42, 41, null, 39, null,
    ],
    padChords: {
      0: [41, 48, 53],
      8: [42, 49, 54],
      16: [44, 51, 56],
      24: [42, 49, 53],
    },
    timpani: [
      41, 41, null, 41, 44, 41, null, 41,
      41, 41, null, 39, 41, 41, 44, 41,
      41, 41, null, 42, 44, 44, null, 41,
      39, 41, 42, 41, 41, 41, 44, 41,
    ],
    snare: [
      2, 0, 2, 1, 0, 2, 1, 1,
      2, 0, 2, 1, 2, 2, 3, 2,
      2, 0, 2, 1, 0, 2, 1, 1,
      2, 2, 2, 1, 2, 1, 3, 2,
    ],
    anvil: [
      1, 0, 1, 0, 0, 0, 1, 0,
      1, 0, 0, 0, 1, 0, 1, 0,
      1, 0, 1, 0, 0, 0, 1, 0,
      1, 0, 1, 0, 1, 1, 0, 0,
    ],
  },

  // 5. Crossing the Diabolus (G minor, 122 BPM) — Urgent double-time tactical cavalry/tank push
  {
    id: 'crossing_diabolus',
    number: 5,
    title: 'Crossing the Diabolus',
    subtitle: 'Double-Time Armored Advance',
    keyLabel: 'G Minor',
    bpm: 122,
    steps: 32,
    brassLead: [
      67, 67, 70, 67, 74, null, 72, 70,
      69, 67, 65, 67, 62, null, null, null,
      67, 70, 74, 72, 75, null, 74, 72,
      70, 69, 67, 65, 67, null, null, null,
    ],
    bassBrass: [
      43, null, 43, 43, 50, null, 43, null,
      41, null, 41, 41, 43, null, 50, null,
      39, null, 39, 39, 46, null, 43, null,
      41, null, 45, null, 43, null, 50, null,
    ],
    padChords: {
      0: [55, 62, 67],
      8: [53, 60, 65],
      16: [51, 58, 63],
      24: [50, 57, 62],
    },
    timpani: [
      43, null, 43, 43, 50, null, 43, 43,
      41, null, 41, 41, 43, null, 50, null,
      39, null, 39, 39, 46, null, 43, 43,
      41, null, 45, 45, 43, null, 50, 43,
    ],
    snare: [
      2, 1, 2, 1, 2, 1, 2, 1,
      2, 1, 2, 1, 2, 1, 3, 2,
      2, 1, 2, 1, 2, 1, 2, 1,
      2, 1, 2, 2, 2, 1, 3, 2,
    ],
    anvil: [
      1, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 1, 0, 0, 0,
      1, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 1, 0, 0, 0,
    ],
  },

  // 6. Angels of Death (A minor, 104 BPM) — Gothic Space Marine choir & triumphant brass
  {
    id: 'angels_of_death',
    number: 6,
    title: 'Angels of Death',
    subtitle: 'Drop Pod Gothic Choir & Horns',
    keyLabel: 'A Minor',
    bpm: 104,
    steps: 32,
    brassLead: [
      69, null, 72, null, 76, null, 74, 72,
      71, null, 69, 67, 69, null, null, null,
      76, null, 79, null, 81, null, 79, 76,
      74, null, 72, 71, 69, null, null, null,
    ],
    bassBrass: [
      45, null, null, 45, 48, null, 45, null,
      43, null, null, 43, 45, null, 40, null,
      41, null, null, 41, 45, null, 48, null,
      43, null, 40, null, 45, null, null, null,
    ],
    padChords: {
      0: [57, 60, 64, 69],
      8: [55, 59, 62, 67],
      16: [53, 57, 60, 65],
      24: [52, 56, 59, 64],
    },
    timpani: [
      45, null, null, 45, 45, null, 40, null,
      43, null, null, 43, 45, null, null, 40,
      41, null, null, 41, 45, null, 45, null,
      40, null, 40, 40, 45, null, null, null,
    ],
    snare: [
      2, 0, 1, 0, 2, 0, 1, 1,
      2, 0, 1, 0, 2, 0, 3, 1,
      2, 0, 1, 0, 2, 0, 1, 1,
      2, 1, 2, 1, 2, 0, 3, 0,
    ],
    anvil: [
      1, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 0,
      1, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 1, 0, 0, 0,
    ],
  },

  // 7. Ash Wastes Attrition (B minor, 88 BPM) — Brooding war-horn drones & stark kettle drums
  {
    id: 'ash_wastes_attrition',
    number: 7,
    title: 'Ash Wastes Attrition',
    subtitle: 'Brooding War-Horns & Kettle Drums',
    keyLabel: 'B Minor',
    bpm: 88,
    steps: 32,
    brassLead: [
      59, null, null, null, 62, null, 61, null,
      59, null, 57, null, 54, null, null, null,
      66, null, null, 64, 62, null, 61, null,
      59, null, 57, 54, 59, null, null, null,
    ],
    bassBrass: [
      35, null, null, null, 35, null, 42, null,
      33, null, null, null, 30, null, 35, null,
      31, null, null, null, 38, null, 35, null,
      30, null, 33, null, 35, null, null, null,
    ],
    padChords: {
      0: [47, 54, 59],
      8: [45, 52, 57],
      16: [43, 50, 55],
      24: [42, 49, 54],
    },
    timpani: [
      35, null, null, 35, null, null, 42, null,
      35, null, null, null, 30, null, null, 35,
      31, null, null, 31, null, null, 38, null,
      30, null, 30, null, 35, null, null, null,
    ],
    snare: [
      2, 0, 0, 0, 1, 0, 0, 0,
      2, 0, 0, 0, 1, 0, 3, 0,
      2, 0, 0, 0, 1, 0, 0, 0,
      2, 0, 1, 0, 2, 0, 0, 0,
    ],
    anvil: [
      1, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 1, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 0,
      1, 0, 0, 0, 1, 0, 0, 0,
    ],
  },

  // 8. Armageddon Secundus — Final Stand (D minor, 130 BPM) — Full-intensity climax
  {
    id: 'armageddon_final_stand',
    number: 8,
    title: 'Armageddon — Final Stand',
    subtitle: 'Full-Intensity Climax Anthem',
    keyLabel: 'D Minor',
    bpm: 130,
    steps: 32,
    brassLead: [
      74, null, 74, 72, 70, null, 69, 67,
      69, null, 70, 72, 74, null, 69, null,
      77, null, 76, 74, 72, null, 70, 69,
      67, 69, 70, 72, 74, null, null, null,
    ],
    bassBrass: [
      38, 38, 45, 38, 46, 46, 45, 38,
      36, 36, 43, 36, 38, 38, 45, 38,
      46, 46, 48, 46, 45, 45, 43, 41,
      43, 45, 46, 48, 38, 38, 45, 38,
    ],
    padChords: {
      0: [50, 57, 62, 65],
      8: [48, 55, 60, 64],
      16: [46, 53, 58, 62],
      24: [45, 52, 57, 61],
    },
    timpani: [
      38, 38, null, 38, 45, 38, 45, 38,
      36, 36, null, 36, 38, 38, 45, 38,
      46, 46, null, 46, 48, 45, 43, 41,
      45, 45, 45, 45, 38, 38, 45, 38,
    ],
    snare: [
      2, 1, 2, 1, 2, 1, 3, 1,
      2, 1, 2, 1, 2, 1, 3, 2,
      2, 1, 2, 1, 2, 1, 3, 1,
      2, 2, 2, 2, 2, 1, 3, 2,
    ],
    anvil: [
      1, 0, 0, 0, 1, 0, 0, 0,
      1, 0, 0, 0, 1, 0, 0, 0,
      1, 0, 0, 0, 1, 0, 0, 0,
      1, 0, 1, 0, 1, 0, 1, 0,
    ],
  },
];

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}
