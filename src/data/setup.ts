import { ALL_COUNTERS, COUNTER_BY_ID, SPACE_MARINE_IDS } from './counters';
import { AREA_BY_ID, MAP_AREAS, PLAYABLE_AREA_IDS } from './map';
import { IMPERIAL_SPECIAL_CARD_IDS, ORK_SPECIAL_CARD_IDS } from './cards';
import {
  canCounterEnterArea,
  cloneState,
  hasIntactFortification,
  hasIntactHive,
} from '../engine/rules';
import {
  AIDifficulty,
  CampaignSetupMode,
  CounterInstance,
  GameState,
  SpecialCardId,
} from '../engine/types';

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
 * Authentic 1992 Imperial Starting Deployment mapped to the user's 83-zone Armageddon Secundus board:
 * - All 5 Hives + 10 Factories placed on their exact printed 1992 board positions (20 Starting BP).
 * - All 6 Imperial Border Areas directly bordering Ork Territory (imp_b1..imp_b6) start fortified.
 * - Commissar Yarrick + garrison at Hades Hive; garrisons at Helsreach, Infernus, Acheron, Tartarus.
 * - Commander Dante + 3 Space Marine Chapters reserved until Turn 3 READY.
 */
export const HISTORICAL_IMPERIAL_PLACEMENT: Record<string, string> = {
  // --- 6 IMPERIAL BORDER AREAS (adjacent to dashed Ork Territory boundary) ---
  imp_fort_1: 'imp_b1',
  imp_guard_1: 'imp_b1',
  imp_rr_1: 'imp_b1',

  imp_fort_2: 'imp_b2',
  imp_guard_2: 'imp_b2',

  imp_fort_3: 'imp_b3',
  imp_titan_1: 'imp_b3',
  imp_tank_1: 'imp_b3',
  imp_guard_3: 'imp_b3',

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
 * All 28 starting Imperial counters available in both Default and Free Setup modes.
 * Sorted strategically (Yarrick -> Fortifications -> HDF -> Titans/Tanks -> Assault -> Rough Riders -> Guard -> Gangs).
 */
const SETUP_CATEGORY_ORDER: Record<string, number> = {
  character: 0,
  fortification: 1,
  hive_defense: 2,
  titan: 3,
  tank: 4,
  assault_corps: 5,
  rough_rider: 6,
  guard: 7,
  hive_gang: 8,
};

export const STARTING_IMPERIAL_COUNTER_IDS: string[] = Object.keys(
  HISTORICAL_IMPERIAL_PLACEMENT
).sort((a, b) => {
  const da = COUNTER_BY_ID[a];
  const db = COUNTER_BY_ID[b];
  const oa = SETUP_CATEGORY_ORDER[da.category] ?? 99;
  const ob = SETUP_CATEGORY_ORDER[db.category] ?? 99;
  if (oa !== ob) return oa - ob;
  return db.atk + db.def - (da.atk + da.def);
});

/**
 * Authentic 1992 Ork Starting Deployment across all 16 calibrated Ork Territory zones
 * (6 Equatorial Jungle Ork Supply + 10 Ork Wasteland Staging zones):
 * - 49 frontline Ork counters (48 normal + Ghazghkull) deployed legally (<= 3 per area, strict tribe separation).
 * - Remaining 9 Ork counters stage in Northern Reserve ('pool') and pour onto the 6 Equatorial Jungles.
 */
export const HISTORICAL_ORK_PLACEMENT: Record<string, string> = {
  // --- BAD MOONS (Right Flank / Original NW — 15 frontline in 5 zones) ---
  ork_moons_gargant_1: 'ork_w2',
  ork_moons_nobz_1: 'ork_w2',
  ork_moons_heavy_1: 'ork_w2',

  ork_moons_gargant_2: 'ork_w1',
  ork_moons_bw_1: 'ork_w1',
  ork_moons_bw_2: 'ork_w1',

  ork_moons_nobz_2: 'ork_w3',
  ork_moons_heavy_2: 'ork_w3',
  ork_moons_stompa_1: 'ork_w3',

  ork_moons_boyz_1: 'ork_j1',
  ork_moons_bw_3: 'ork_j1',
  ork_moons_madboyz_1: 'ork_j1',

  ork_moons_boyz_2: 'ork_j2',
  ork_moons_bw_4: 'ork_j2',
  ork_moons_dread_1: 'ork_j2',

  // --- GOFFS + GHAZGHKULL (Center / Original Mid-West — 15 frontline + Ghazghkull in 5 zones) ---
  ork_ghazghkull: 'ork_w4',
  ork_goff_gargant_1: 'ork_w4',
  ork_goff_nobz_1: 'ork_w4',
  ork_goff_heavy_1: 'ork_w4',

  ork_goff_gargant_2: 'ork_w45',
  ork_goff_nobz_2: 'ork_w45',
  ork_goff_bw_1: 'ork_w45',

  ork_goff_heavy_2: 'ork_w5',
  ork_goff_heavy_3: 'ork_w5',
  ork_goff_dread_1: 'ork_w5',

  ork_goff_boyz_1: 'ork_j3',
  ork_goff_bw_2: 'ork_j3',
  ork_goff_madboyz_1: 'ork_j3',

  ork_goff_boyz_2: 'ork_j4',
  ork_goff_boyz_3: 'ork_j4',
  ork_goff_buggy_1: 'ork_j4',

  // --- EVIL SUNZ (Left Flank / Original SW — 18 frontline in 6 zones) ---
  ork_sunz_gargant_1: 'ork_w7',
  ork_sunz_nobz_1: 'ork_w7',
  ork_sunz_bw_1: 'ork_w7',

  ork_sunz_nobz_2: 'ork_w8',
  ork_sunz_bike_1: 'ork_w8',
  ork_sunz_bike_2: 'ork_w8',

  ork_sunz_bw_2: 'ork_w9',
  ork_sunz_bw_3: 'ork_w9',
  ork_sunz_bike_3: 'ork_w9',

  ork_sunz_heavy_1: 'ork_w6',
  ork_sunz_buggy_1: 'ork_w6',
  ork_sunz_madboyz_1: 'ork_w6',

  ork_sunz_heavy_2: 'ork_j5',
  ork_sunz_bw_4: 'ork_j5',
  ork_sunz_boyz_1: 'ork_j5',

  ork_sunz_boyz_2: 'ork_j6',
  ork_sunz_boyz_3: 'ork_j6',
  ork_sunz_dread_1: 'ork_j6',
};

export function createCampaignState(
  difficulty: AIDifficulty = 'warboss',
  rng: () => number = Math.random,
  setupMode: CampaignSetupMode = 'default'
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

  // 3. Place Historical Imperial starting forces OR stage them in the Free Setup tray
  Object.entries(HISTORICAL_IMPERIAL_PLACEMENT).forEach(([cid, areaId]) => {
    if (counters[cid]) {
      counters[cid].location = setupMode === 'free' ? 'setup_tray' : areaId;
    }
  });

  // 4. Place Ork frontline forces across all 16 Ork Territory zones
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
    segment: setupMode === 'free' ? 'setup' : 'strategy',
    initiativeWinner: 'ork', // Turn 1 Surprise: Orks auto-win Initiative
    activeFaction: 'imperial',
    currentPhaseIndex: 0,
    currentPhase: null,

    buildPoints: 20, // 5 Hives × 2 + 10 Factories × 1 = 20
    buildPointsRemainingThisPhase: 0,
    hasShiftedProductionThisPhase: false,
    purchasedThisBuildPhase: [],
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
        segment: setupMode === 'free' ? 'setup' : 'strategy',
        faction: 'system',
        type: 'TURN_EVENT',
        title:
          setupMode === 'free'
            ? 'Free Imperial Setup — Deploy Your Defences'
            : 'Battle for Armageddon — Turn 1 (First Turn Surprise!)',
        detail:
          setupMode === 'free'
            ? 'Deploy your 30 starting Imperial divisions, Fortifications, and Commissar Yarrick across Imperial territory before Ghazghkull’s Turn 1 Surprise begins!'
            : 'Ghazghkull’s Waaagh! bursts out of the Equatorial Jungle! Orks automatically win Turn 1 Initiative, gain +1 to all Ork attack rolls, and Imperial Build Points are halved this turn.',
      },
    ],
    winner: null,
    victoryReason: null,
    turn3Arrived: false,
  };
}

// ==================== FREE SETUP PHASE HELPERS ====================

/**
 * Returns remaining unplaced Imperial starting counters currently in the Free Setup tray.
 */
export function getFreeSetupTrayCounterIds(state: GameState): string[] {
  return STARTING_IMPERIAL_COUNTER_IDS.filter(
    (id) => state.counters[id]?.location === 'setup_tray'
  );
}

/**
 * Returns all legal Imperial territory areas where the given counter may be deployed during Free Setup:
 * - Playable, non-Ork territory, non-impassable.
 * - Max 3 normal counters per area (Yarrick & Fortifications exempt from stacking count).
 * - Fortifications: max 1 Fortification per area.
 * - Hive Defence Forces (Move 0): must deploy onto an intact Imperial Hive!
 */
export function getLegalFreeSetupAreas(state: GameState, counterId: string): string[] {
  const def = COUNTER_BY_ID[counterId];
  if (!def || def.faction !== 'imperial') return [];

  return PLAYABLE_AREA_IDS.filter((areaId) => {
    const area = AREA_BY_ID[areaId];
    if (!area || area.isImpassable || area.isOrkTerritory) return false;
    if (def.isFortification && hasIntactFortification(state, areaId)) return false;
    if (def.category === 'hive_defense' && !hasIntactHive(state, areaId)) return false;
    return canCounterEnterArea(state, counterId, areaId, true);
  });
}

/**
 * Places a starting Imperial counter from 'setup_tray' onto a legal Imperial area.
 */
export function placeFreeSetupCounter(
  state: GameState,
  counterId: string,
  areaId: string
): GameState | null {
  if (state.segment !== 'setup') return null;
  if (state.counters[counterId]?.location !== 'setup_tray') return null;
  if (!getLegalFreeSetupAreas(state, counterId).includes(areaId)) return null;

  const next = cloneState(state);
  next.counters[counterId].location = areaId;
  return next;
}

/**
 * Picks up a placed Imperial starting counter during Free Setup and returns it to 'setup_tray'.
 */
export function unplaceFreeSetupCounter(
  state: GameState,
  counterId: string
): GameState | null {
  if (state.segment !== 'setup') return null;
  if (!STARTING_IMPERIAL_COUNTER_IDS.includes(counterId)) return null;
  const loc = state.counters[counterId]?.location;
  if (!loc || loc === 'setup_tray' || !AREA_BY_ID[loc]) return null;

  const next = cloneState(state);
  next.counters[counterId].location = 'setup_tray';
  return next;
}

/**
 * Returns all starting Imperial counters back to 'setup_tray' during Free Setup.
 */
export function resetFreeSetup(state: GameState): GameState {
  if (state.segment !== 'setup') return state;
  const next = cloneState(state);
  for (const id of STARTING_IMPERIAL_COUNTER_IDS) {
    if (next.counters[id]) next.counters[id].location = 'setup_tray';
  }
  return next;
}

/**
 * Auto-places any remaining 'setup_tray' counters onto their historical defaults (or first legal area if full).
 */
export function autoFillRemainingFreeSetup(state: GameState): GameState {
  if (state.segment !== 'setup') return state;
  let cur = cloneState(state);
  const remaining = getFreeSetupTrayCounterIds(cur);
  for (const id of remaining) {
    const preferred = HISTORICAL_IMPERIAL_PLACEMENT[id];
    const legal = getLegalFreeSetupAreas(cur, id);
    const dest = legal.includes(preferred) ? preferred : legal[0];
    if (dest) {
      cur.counters[id].location = dest;
    }
  }
  return cur;
}

/**
 * Completes the Free Setup Phase once all 30 Imperial starting counters are placed,
 * transitioning cleanly into Turn 1 Strategy Segment!
 */
export function finishFreeSetup(state: GameState): GameState | null {
  if (state.segment !== 'setup') return null;
  if (getFreeSetupTrayCounterIds(state).length > 0) return null;

  const next = cloneState(state);
  next.segment = 'strategy';
  next.eventLog.push({
    id: `evt_setup_done_${Date.now()}`,
    turn: 1,
    segment: 'strategy',
    faction: 'imperial',
    type: 'TURN_EVENT',
    title: 'Imperial Deployment Complete — Turn 1 Begins!',
    detail:
      'All 30 starting Imperial formations are in position. Select your Turn 1 Strategy Cards (First Turn Surprise: Orks act first!).',
  });
  return next;
}
