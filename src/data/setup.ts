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
 * Historical Imperial Starting Deployment:
 * - All 5 Hives + 10 Factories on their printed Armageddon Secundus map areas (20 Starting BP).
 * - Forward Northern Cordon (Mannheim's exposed border screen).
 * - River & Hive Garrisons (including Commissar Yarrick at Hades Hive, Fortifications at Hades & Helsreach).
 * - Dante + 3 Space Marine Chapters reserved until Turn 3 READY.
 * - Remaining Imperial forces in Reserve Pool (buildable via Production Track).
 */
export const HISTORICAL_IMPERIAL_PLACEMENT: Record<string, string> = {
  // Northern Border Screen (north of Rivers Stygies & Diabolus)
  imp_titan_1: 'mannheim_line',
  imp_tank_1: 'mannheim_line',
  imp_guard_1: 'mannheim_line',

  imp_guard_2: 'stygies_ford',
  imp_rr_1: 'stygies_ford',
  imp_guard_3: 'stygies_works',

  imp_guard_4: 'diabolus_refinery',
  imp_rr_2: 'diabolus_refinery',
  imp_guard_5: 'hades_approaches',

  // River & Hive Garrisons
  imp_yarrick: 'hades_hive',
  imp_fort_1: 'hades_hive',
  imp_hdf_1: 'hades_hive',
  imp_guard_6: 'hades_hive',
  imp_gang_1: 'hades_hive',

  imp_fort_2: 'helsreach_hive',
  imp_hdf_2: 'helsreach_hive',
  imp_guard_7: 'helsreach_hive',
  imp_gang_2: 'helsreach_hive',

  imp_tank_2: 'infernus_hive',
  imp_guard_8: 'infernus_hive',
  imp_assault_1: 'infernus_hive',

  imp_guard_9: 'tartarus_hive',
  imp_guard_10: 'acheron_hive',
};

/**
 * Ork Starting Deployment (all 58 counters accounted for):
 * - 37 frontline Ork counters (12 Evil Sunz West, 12 Goffs + Ghazghkull Central, 12 Bad Moons East)
 *   deployed legally (max 3 per area, strict tribe separation) across the 12 Northern Ork Territory areas.
 * - Remaining 21 Ork counters (7 Evil Sunz, 7 Goffs, 7 Bad Moons) staged in Ork Northern Reserve ('pool')
 *   and automatically pour onto their tribe's Ork Supply Areas as vanguard waves advance south!
 */
export const HISTORICAL_ORK_PLACEMENT: Record<string, string> = {
  // --- EVIL SUNZ (West Flank — 12 frontline in 4 West Ork Areas, 7 in second wave) ---
  ork_sunz_gargant_1: 'jungle_stygies',
  ork_sunz_nobz_1: 'jungle_stygies',
  ork_sunz_bw_1: 'jungle_stygies',

  ork_sunz_bw_2: 'jungle_west',
  ork_sunz_bike_1: 'jungle_west',
  ork_sunz_bike_2: 'jungle_west',

  ork_sunz_nobz_2: 'ork_north_west',
  ork_sunz_heavy_1: 'ork_north_west',
  ork_sunz_bw_3: 'ork_north_west',

  ork_sunz_heavy_2: 'ork_supply_west',
  ork_sunz_boyz_1: 'ork_supply_west',
  ork_sunz_madboyz_1: 'ork_supply_west',

  // --- GOFFS + GHAZGHKULL (Central — 12 frontline + Ghazghkull in 4 Central Ork Areas, 7 in second wave) ---
  ork_ghazghkull: 'jungle_central',
  ork_goff_gargant_1: 'jungle_central',
  ork_goff_nobz_1: 'jungle_central',
  ork_goff_heavy_1: 'jungle_central',

  ork_goff_gargant_2: 'jungle_pass',
  ork_goff_nobz_2: 'jungle_pass',
  ork_goff_bw_1: 'jungle_pass',

  ork_goff_heavy_2: 'ork_north_central',
  ork_goff_heavy_3: 'ork_north_central',
  ork_goff_dread_1: 'ork_north_central',

  ork_goff_boyz_1: 'ork_supply_central',
  ork_goff_bw_2: 'ork_supply_central',
  ork_goff_madboyz_1: 'ork_supply_central',

  // --- BAD MOONS (East Flank — 12 frontline in 4 East Ork Areas, 7 in second wave) ---
  ork_moons_gargant_1: 'jungle_diabolus',
  ork_moons_nobz_1: 'jungle_diabolus',
  ork_moons_heavy_1: 'jungle_diabolus',

  ork_moons_gargant_2: 'jungle_east',
  ork_moons_bw_1: 'jungle_east',
  ork_moons_bw_2: 'jungle_east',

  ork_moons_nobz_2: 'ork_north_east',
  ork_moons_heavy_2: 'ork_north_east',
  ork_moons_stompa_1: 'ork_north_east',

  ork_moons_boyz_1: 'ork_supply_east',
  ork_moons_bw_3: 'ork_supply_east',
  ork_moons_madboyz_1: 'ork_supply_east',
};

export function createCampaignState(
  difficulty: AIDifficulty = 'warboss',
  rng: () => number = Math.random
): GameState {
  const counters = createEmptyCounterMap();

  // 1. Place all 5 Hives + 10 Factories on their printed map areas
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

  // 3. Place Historical Imperial starting forces
  Object.entries(HISTORICAL_IMPERIAL_PLACEMENT).forEach(([cid, areaId]) => {
    if (counters[cid]) {
      counters[cid].location = areaId;
    }
  });

  // 4. Place Ork frontline forces (remaining 21 Ork counters sit in 'pool' as Northern Ork Wave Reinforcements)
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
    activeFaction: 'imperial', // Player picks 2 Strategy Cards first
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
