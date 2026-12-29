import { ALL_COUNTERS, SPACE_MARINE_IDS } from './counters';
import { MAP_AREAS } from './map';
import { IMPERIAL_SPECIAL_CARD_IDS, ORK_SPECIAL_CARD_IDS } from './cards';
import { AIDifficulty, CounterInstance, GameState, SpecialCardId } from '../engine/types';

export function shuffle<T>(items: T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createEmptyCounterMap(): Record<string, CounterInstance> {
  const map: Record<string, CounterInstance> = {};
  ALL_COUNTERS.forEach((def) => {
    map[def.id] = {
      id: def.id,
      location: def.isMarker ? 'track' : 'pool',
      flipped: false,
      movedThisPhase: false,
      mpSpent: 0,
      stoppedInDifficultTerrain: false,
      attackedThisPhase: false,
      retreatedThisPhase: false,
    };
  });
  return map;
}

/**
 * Authentic 1992 Imperial Starting Deployment:
 * - All 5 Hives + 10 Factories placed on their exact printed 1992 board positions (20 Starting BP).
 * - All 6 Imperial Border Areas adjacent to the dashed Ork Territory line start fortified
 *   (1 Fortification + forward border garrison per 1992 setup sheet!).
 * - Commissar Yarrick + garrison at Hades Hive; garrisons at Helsreach, Infernus, Acheron, Tartarus.
 * - Commander Dante + 3 Space Marine Chapters reserved until Turn 3 READY.
 */
export const HISTORICAL_IMPERIAL_PLACEMENT: Record<string, string> = {
  // --- 6 IMPERIAL BORDER AREAS (adjacent to dashed Ork Territory boundary) ---
  imp_fort_1: 'imp_b1',
  imp_guard_1: 'imp_b1',
  imp_rr_1: 'imp_b1',

  imp_fort_2: 'imp_b2',
  imp_titan_1: 'imp_b2',
  imp_tank_1: 'imp_b2',
  imp_guard_2: 'imp_b2',

  imp_fort_3: 'ash_palidus_w',
  imp_guard_3: 'ash_palidus_w',

  imp_fort_4: 'imp_b4',
  imp_guard_4: 'imp_b4',
  imp_rr_2: 'imp_b4',

  imp_fort_5: 'imp_b5',
  imp_guard_5: 'imp_b5',

  imp_fort_6: 'imp_b6',
  imp_guard_6: 'imp_b6',

  // --- HIVE GARRISONS ---
  imp_yarrick: 'hades_hive',
  imp_fort_7: 'hades_hive',
  imp_hdf_1: 'hades_hive',
  imp_guard_7: 'hades_hive',
  imp_gang_1: 'hades_hive',

  imp_fort_8: 'helsreach_hive',
  imp_hdf_2: 'helsreach_hive',
  imp_guard_8: 'helsreach_hive',
  imp_gang_2: 'helsreach_hive',

  imp_tank_2: 'infernus_hive',
  imp_assault_1: 'infernus_hive',
  imp_guard_9: 'infernus_hive',

  imp_guard_10: 'acheron_hive',
  imp_gang_3: 'tartarus_hive',
};

/**
 * Authentic 1992 Ork Starting Deployment (all 58 Ork counters accounted for):
 * - 43 frontline Ork counters (42 normal + Ghazghkull) deployed legally (<= 3 per area,
 *   strict tribe separation) across all 14 Ork Territory zones (6 Jungle Supply + 8 Wasteland Staging).
 * - Remaining 15 Ork counters (4 Evil Sunz, 4 Goffs, 7 Bad Moons) stage in Northern Ork Reserve ('pool')
 *   and pour onto the 6 Equatorial Jungle Ork Supply Areas as vanguard stacks advance!
 */
export const HISTORICAL_ORK_PLACEMENT: Record<string, string> = {
  // --- BAD MOONS (Right Flank / Original NW — 12 frontline in 4 zones, drives toward Diablo & Hades) ---
  ork_moons_gargant_1: 'ork_w2',
  ork_moons_nobz_1: 'ork_w2',
  ork_moons_heavy_1: 'ork_w2',

  ork_moons_gargant_2: 'ork_w1',
  ork_moons_bw_1: 'ork_w1',
  ork_moons_bw_2: 'ork_w1',

  ork_moons_nobz_2: 'ork_j1',
  ork_moons_heavy_2: 'ork_j1',
  ork_moons_stompa_1: 'ork_j1',

  ork_moons_boyz_1: 'ork_j2',
  ork_moons_bw_3: 'ork_j2',
  ork_moons_madboyz_1: 'ork_j2',

  // --- GOFFS + GHAZGHKULL (Center / Original Mid-West — 15 frontline + Ghazghkull in 5 zones, drives past Palidus to Infernus & Hades) ---
  ork_ghazghkull: 'ork_w4',
  ork_goff_gargant_1: 'ork_w4',
  ork_goff_nobz_1: 'ork_w4',
  ork_goff_heavy_1: 'ork_w4',

  ork_goff_gargant_2: 'ork_w4b',
  ork_goff_nobz_2: 'ork_w4b',
  ork_goff_bw_1: 'ork_w4b',

  ork_goff_heavy_2: 'ork_w3',
  ork_goff_heavy_3: 'ork_w3',
  ork_goff_dread_1: 'ork_w3',

  ork_goff_boyz_1: 'ork_j3',
  ork_goff_bw_2: 'ork_j3',
  ork_goff_madboyz_1: 'ork_j3',

  ork_goff_boyz_2: 'ork_j4',
  ork_goff_boyz_3: 'ork_j4',
  ork_goff_buggy_1: 'ork_j4',

  // --- EVIL SUNZ (Left Flank / Original SW — 15 frontline in 5 zones, drives across Styx toward Helsreach & Tartarus) ---
  ork_sunz_gargant_1: 'ork_w5',
  ork_sunz_nobz_1: 'ork_w5',
  ork_sunz_bw_1: 'ork_w5',

  ork_sunz_bw_2: 'ork_w6',
  ork_sunz_bike_1: 'ork_w6',
  ork_sunz_bike_2: 'ork_w6',

  ork_sunz_nobz_2: 'ork_w7',
  ork_sunz_bw_3: 'ork_w7',
  ork_sunz_bike_3: 'ork_w7',

  ork_sunz_heavy_1: 'ork_j5',
  ork_sunz_bw_4: 'ork_j5',
  ork_sunz_madboyz_1: 'ork_j5',

  ork_sunz_heavy_2: 'ork_j6',
  ork_sunz_boyz_1: 'ork_j6',
  ork_sunz_boyz_2: 'ork_j6',
};

export function createCampaignState(
  difficulty: AIDifficulty = 'warboss',
  rng: () => number = Math.random
): GameState {
  const counters = createEmptyCounterMap();

  // 1. Place all 5 Hives + 10 Factories on their printed 1992 map areas
  MAP_AREAS.forEach((area) => {
    if (area.initialStructureId && counters[area.initialStructureId]) {
      counters[area.initialStructureId].location = area.id;
    }
  });

  // 2. Reserve Turn 3 Space Marine Chapters + Dante
  SPACE_MARINE_IDS.forEach((id) => {
    counters[id].location = 'turn3_reserve';
  });
  counters['imp_dante'].location = 'turn3_reserve';

  // 3. Place Historical Imperial starting forces (including 6 Border Areas + Hive garrisons)
  Object.entries(HISTORICAL_IMPERIAL_PLACEMENT).forEach(([cid, areaId]) => {
    if (counters[cid]) {
      counters[cid].location = areaId;
    }
  });

  // 4. Place Ork frontline forces across all 14 Ork Territory zones
  Object.entries(HISTORICAL_ORK_PLACEMENT).forEach(([cid, areaId]) => {
    if (counters[cid]) {
      counters[cid].location = areaId;
    }
  });

  // 5. Shuffle Special Decks and deal 2 starting Special Cards to each side
  const impDeck = shuffle<SpecialCardId>([...IMPERIAL_SPECIAL_CARD_IDS], rng);
  const orkDeck = shuffle<SpecialCardId>([...ORK_SPECIAL_CARD_IDS], rng);

  const imperialSpecialHand = impDeck.splice(0, 2);
  const orkSpecialHand = orkDeck.splice(0, 2);

  return {
    mode: 'campaign',
    difficulty,
    turn: 1,
    maxTurns: 8,
    segment: 'strategy',
    initiativeWinner: 'ork', // Turn 1 Surprise: Orks auto-win Initiative
    activeFaction: 'imperial',
    currentPhaseIndex: 0,
    currentPhase: null,

    buildPoints: 20, // 5 Hives × 2 + 10 Factories × 1 = 20
    buildPointsRemainingThisPhase: 0,
    hasShiftedProductionThisPhase: false,
    orkRebuildsRemainingThisPhase: 0,

    imperialStrategyOrder: [],
    orkStrategyOrder: [],
    revealedCards: {},

    imperialSpecialDeck: impDeck,
    imperialSpecialHand,
    imperialSpecialDiscard: [],
    orkSpecialDeck: orkDeck,
    orkSpecialHand,
    orkSpecialDiscard: [],
    specialCardPlayedThisSegment: false,
    segmentBuffs: {},

    counters,
    attackedAreasThisPhase: [],
    pendingCasualties: [],
    pendingRetreats: [],
    pendingAdvance: null,

    eventLog: [
      {
        id: 'evt_start',
        turn: 1,
        segment: 'strategy',
        faction: 'system',
        type: 'TURN_EVENT',
        title: 'Battle for Armageddon — Turn 1 (First Turn Surprise!)',
        detail:
          'Ghazghkull’s Waaagh! bursts out of the Equatorial Jungle! Orks automatically win Turn 1 Initiative, gain +1 to all Ork attack rolls, and Imperial Build Points are halved this turn.',
      },
    ],
    winner: null,
    victoryReason: null,
    turn3Arrived: false,
  };
}
