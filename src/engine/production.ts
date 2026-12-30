import { COUNTER_BY_ID, SPACE_MARINE_IDS } from '../data/counters';
import { AREA_BY_ID, ORK_SUPPLY_AREA_IDS, PLAYABLE_AREA_IDS } from '../data/map';
import {
  canCounterEnterArea,
  cloneState,
  getCombatUnitsInArea,
  getCountersInArea,
  hasIntactFactory,
  hasIntactHive,
  hasSmokingRuins,
  nextEventId,
} from './rules';
import { GameState, TurnEvent, UnitCategory } from './types';

/**
 * Returns Imperial Build Points available for a Build Phase (halved on Turn 1 per First Turn Surprise).
 */
export function getAvailableImperialBuildPoints(state: GameState): number {
  if (state.turn === 1) {
    return Math.floor(state.buildPoints / 2);
  }
  return state.buildPoints;
}

/**
 * Returns counters in the Imperial Reserve Pool available to buy for a given UnitCategory.
 * Sorted strongest-first so players buy their highest-rated available division.
 */
export function getAvailableImperialPoolUnits(
  state: GameState,
  category?: UnitCategory
): string[] {
  return Object.values(state.counters)
    .filter((c) => {
      if (c.location !== 'pool') return false;
      const def = COUNTER_BY_ID[c.id];
      if (def.faction !== 'imperial' || def.buildCost === undefined) return false;
      if (category && def.category !== category) return false;
      return true;
    })
    .sort((a, b) => {
      const da = COUNTER_BY_ID[a.id];
      const db = COUNTER_BY_ID[b.id];
      return db.atk + db.def - (da.atk + da.def);
    })
    .map((c) => c.id);
}

/**
 * Purchases a single Imperial counter from the pool and places it into its Production Track box.
 * Must be called BEFORE shifting the Production Track in the current Build Phase.
 */
export function purchaseImperialUnit(
  state: GameState,
  counterId: string
): GameState | null {
  if (state.hasShiftedProductionThisPhase) return null;
  const inst = state.counters[counterId];
  const def = COUNTER_BY_ID[counterId];
  if (!inst || !def || inst.location !== 'pool') return null;
  if (def.faction !== 'imperial' || def.buildCost === undefined || !def.prodTrackBox) return null;
  if (state.buildPointsRemainingThisPhase < def.buildCost) return null;

  const next = cloneState(state);
  next.buildPointsRemainingThisPhase -= def.buildCost;
  next.counters[counterId].location = `box${def.prodTrackBox}`;
  next.purchasedThisBuildPhase = [...(next.purchasedThisBuildPhase ?? []), counterId];

  next.eventLog.push({
    id: nextEventId('buy'),
    turn: next.turn,
    segment: next.segment,
    faction: 'imperial',
    type: 'BUILD',
    title: `Ordered ${def.shortName}`,
    detail: `Spent ${def.buildCost} BP — placed ${def.name} into Production Box ${def.prodTrackBox}.`,
    counterIds: [counterId],
  });

  return next;
}

/**
 * Cancels a single pending Imperial purchase made during the current Build Phase
 * (before the Production Track is committed/advanced), returning the counter to the pool and refunding its BP.
 */
export function cancelImperialPurchase(
  state: GameState,
  counterId: string
): GameState | null {
  if (state.hasShiftedProductionThisPhase) return null;
  const pending = state.purchasedThisBuildPhase ?? [];
  if (!pending.includes(counterId)) return null;
  const inst = state.counters[counterId];
  const def = COUNTER_BY_ID[counterId];
  if (!inst || !def || def.buildCost === undefined) return null;

  const next = cloneState(state);
  next.counters[counterId].location = 'pool';
  next.buildPointsRemainingThisPhase += def.buildCost;
  next.purchasedThisBuildPhase = (next.purchasedThisBuildPhase ?? []).filter((id) => id !== counterId);

  next.eventLog.push({
    id: nextEventId('buy_cancel'),
    turn: next.turn,
    segment: next.segment,
    faction: 'imperial',
    type: 'BUILD',
    title: `Cancelled Order: ${def.shortName}`,
    detail: `Refunded +${def.buildCost} BP — returned ${def.name} to the build pool.`,
    counterIds: [counterId],
  });

  return next;
}

/**
 * Cancels all pending Imperial purchases made during the current Build Phase before committing.
 */
export function cancelAllImperialPurchases(state: GameState): GameState {
  if (state.hasShiftedProductionThisPhase) return state;
  const pending = [...(state.purchasedThisBuildPhase ?? [])];
  let cur = state;
  for (const id of pending) {
    cur = cancelImperialPurchase(cur, id) ?? cur;
  }
  return cur;
}

/**
 * Advances ALL counters on the Imperial Production Track 1 box to the right:
 * Box 1 -> READY, Box 2 -> Box 1, Box 3 -> Box 2, Box 4 -> Box 3.
 * Per 1992 rules, newly bought Box 1 counters (Hive Gangs & Fortifications) immediately enter READY!
 */
export function advanceProductionTrack(state: GameState): GameState {
  if (state.hasShiftedProductionThisPhase) return state;
  const next = cloneState(state);
  const movedToReady: string[] = [];

  for (const inst of Object.values(next.counters)) {
    if (inst.location === 'box1') {
      inst.location = 'ready';
      movedToReady.push(inst.id);
    } else if (inst.location === 'box2') {
      inst.location = 'box1';
    } else if (inst.location === 'box3') {
      inst.location = 'box2';
    } else if (inst.location === 'box4') {
      inst.location = 'box3';
    }
  }

  next.hasShiftedProductionThisPhase = true;
  next.purchasedThisBuildPhase = [];
  if (movedToReady.length > 0) {
    next.eventLog.push({
      id: nextEventId('prod_adv'),
      turn: next.turn,
      segment: next.segment,
      faction: 'imperial',
      type: 'BUILD',
      title: 'Production Track Advanced',
      detail: `${movedToReady.map((id) => COUNTER_BY_ID[id].shortName).join(', ')} moved to READY for deployment!`,
      counterIds: movedToReady,
    });
  }
  return next;
}

/**
 * Returns all legal Imperial deployment areas (any intact Hive or intact Factory free of Orks,
 * respecting the 3-counter stacking limit for the given counter).
 */
export function getLegalImperialDeployAreas(state: GameState, counterId: string): string[] {
  const inst = state.counters[counterId];
  if (!inst || inst.location !== 'ready') return [];

  return PLAYABLE_AREA_IDS.filter((areaId) => {
    const hasIntactStruct = hasIntactHive(state, areaId) || hasIntactFactory(state, areaId);
    if (!hasIntactStruct) return false;
    if (getCombatUnitsInArea(state, areaId, 'ork').length > 0) return false;
    return canCounterEnterArea(state, counterId, areaId, true);
  });
}

/**
 * Deploys a READY Imperial counter onto a legal intact Hive or Factory.
 */
export function deployReadyImperialUnit(
  state: GameState,
  counterId: string,
  toAreaId: string
): GameState | null {
  // Automatically shift track if player jumps straight to deploying existing READY units
  const base = state.hasShiftedProductionThisPhase ? state : advanceProductionTrack(state);
  const legalAreas = getLegalImperialDeployAreas(base, counterId);
  if (!legalAreas.includes(toAreaId)) return null;

  const next = cloneState(base);
  const def = COUNTER_BY_ID[counterId];
  next.counters[counterId].location = toAreaId;

  next.eventLog.push({
    id: nextEventId('deploy'),
    turn: next.turn,
    segment: next.segment,
    faction: 'imperial',
    type: 'DEPLOY',
    title: `Deployed ${def.shortName}`,
    detail: `${def.name} deployed from READY to ${AREA_BY_ID[toAreaId].name}.`,
    toAreaId,
    areaId: toAreaId,
    counterIds: [counterId],
  });

  return next;
}

/**
 * Turn 3 Special Event: Dante & all 3 Space Marine Chapters enter the READY box!
 */
export function triggerTurn3SpaceMarineArrival(state: GameState): GameState {
  if (state.turn3Arrived) return state;
  const next = cloneState(state);
  const arrivals = ['imp_dante', ...SPACE_MARINE_IDS];
  for (const id of arrivals) {
    if (next.counters[id] && next.counters[id].location === 'turn3_reserve') {
      next.counters[id].location = 'ready';
    }
  }
  next.turn3Arrived = true;
  next.eventLog.push({
    id: nextEventId('turn3_sm'),
    turn: next.turn,
    segment: next.segment,
    faction: 'imperial',
    type: 'TURN_EVENT',
    title: 'Space Marine Reinforcements Arrive!',
    detail:
      'Commander Dante, Blood Angels, Salamanders, and Ultramarines have arrived in the READY box! Deploy them during your Build Phase or via Drop Pod.',
    counterIds: arrivals,
  });
  return next;
}

/**
 * Counts Smoking Ruins currently garrisoned by at least 1 Ork counter.
 */
export function getOrkGarrisonedSmokingRuinAreas(state: GameState): string[] {
  return PLAYABLE_AREA_IDS.filter((areaId) => {
    if (!hasSmokingRuins(state, areaId)) return false;
    return getCombatUnitsInArea(state, areaId, 'ork').length > 0;
  });
}

/**
 * Computes how many eliminated Ork counters the Orks can rebuild during an Ork Build Phase:
 * floor(Ork-garrisoned Smoking Ruins / 2).
 */
export function getOrkRebuildAllowance(state: GameState): number {
  return Math.floor(getOrkGarrisonedSmokingRuinAreas(state).length / 2);
}

/**
 * Returns valid deployment destinations for an Ork rebuild (or Rok Drop):
 * Any Ork Supply Area (not Imperial-occupied) OR Ork-garrisoned Smoking Ruin,
 * respecting stacking (<= 3) and Ork tribe separation.
 */
export function getLegalOrkRebuildAreas(state: GameState, counterId: string): string[] {
  const candidates = [...new Set([...ORK_SUPPLY_AREA_IDS, ...getOrkGarrisonedSmokingRuinAreas(state)])];
  return candidates.filter((areaId) => canCounterEnterArea(state, counterId, areaId, true));
}

/**
 * Rebuilds a single eliminated Ork counter (never Ghazghkull!) onto a valid Ork Supply Area or garrisoned Ruin.
 */
export function rebuildOrkUnit(
  state: GameState,
  counterId: string,
  toAreaId: string,
  reason = 'Ork Build Phase'
): { state: GameState; event: TurnEvent } | null {
  const inst = state.counters[counterId];
  const def = COUNTER_BY_ID[counterId];
  if (!inst || !def || def.faction !== 'ork' || counterId === 'ork_ghazghkull') return null;
  if (inst.location !== 'eliminated') return null;
  if (!getLegalOrkRebuildAreas(state, counterId).includes(toAreaId)) return null;

  const next = cloneState(state);
  next.counters[counterId].location = toAreaId;
  next.counters[counterId].flipped = false;
  next.counters[counterId].movedThisPhase = false;
  next.counters[counterId].mpSpent = 0;

  const event: TurnEvent = {
    id: nextEventId('ork_build'),
    turn: next.turn,
    segment: next.segment,
    faction: 'ork',
    type: 'BUILD',
    title: `Ork Mob Rebuilt: ${def.shortName}`,
    detail: `${def.name} returned to ${AREA_BY_ID[toAreaId].name} (${reason}).`,
    toAreaId,
    areaId: toAreaId,
    counterIds: [counterId],
  };
  next.eventLog.push(event);
  return { state: next, event };
}

/**
 * Deploys staged 2nd-wave Ork counters from the Northern Ork Drop Zone ('pool')
 * onto open Ork Supply Areas matching their tribe (respecting <= 3 stacking).
 * Called at the start of each Ork Movement Phase so all 58 Ork counters enter play seamlessly.
 */
export function deployOrkNorthernWave(state: GameState): { state: GameState; events: TurnEvent[] } {
  const next = cloneState(state);
  const events: TurnEvent[] = [];

  const tribeToSupply: Record<string, string[]> = {
    bad_moons: ['ork_j1', 'ork_j2'],
    goffs: ['ork_j3', 'ork_j4'],
    evil_sunz: ['ork_j5', 'ork_j6'],
  };

  const pooledOrks = Object.values(next.counters)
    .filter((c) => c.location === 'pool' && COUNTER_BY_ID[c.id].faction === 'ork')
    .sort((a, b) => {
      const da = COUNTER_BY_ID[a.id];
      const db = COUNTER_BY_ID[b.id];
      return db.atk + db.def - (da.atk + da.def);
    });

  for (const inst of pooledOrks) {
    const def = COUNTER_BY_ID[inst.id];
    const preferred = def.tribe ? tribeToSupply[def.tribe] ?? [] : [];
    const candidateAreas = [
      ...preferred,
      ...ORK_SUPPLY_AREA_IDS.filter((id) => !preferred.includes(id)),
    ];

    const dest = candidateAreas.find((areaId) => canCounterEnterArea(next, inst.id, areaId, true));
    if (dest) {
      next.counters[inst.id].location = dest;
      const evt: TurnEvent = {
        id: nextEventId('ork_wave'),
        turn: next.turn,
        segment: next.segment,
        faction: 'ork',
        type: 'DEPLOY',
        title: `Waaagh! Wave Lands: ${def.shortName}`,
        detail: `${def.name} poured into ${AREA_BY_ID[dest].name} from northern Rok landers.`,
        toAreaId: dest,
        areaId: dest,
        counterIds: [inst.id],
      };
      events.push(evt);
    }
  }

  next.eventLog.push(...events);
  return { state: next, events };
}

export function getProductionTrackSnapshot(state: GameState): {
  box4: string[];
  box3: string[];
  box2: string[];
  box1: string[];
  ready: string[];
} {
  const result = { box4: [] as string[], box3: [] as string[], box2: [] as string[], box1: [] as string[], ready: [] as string[] };
  for (const c of Object.values(state.counters)) {
    if (c.location === 'box4') result.box4.push(c.id);
    else if (c.location === 'box3') result.box3.push(c.id);
    else if (c.location === 'box2') result.box2.push(c.id);
    else if (c.location === 'box1') result.box1.push(c.id);
    else if (c.location === 'ready') result.ready.push(c.id);
  }
  return result;
}
