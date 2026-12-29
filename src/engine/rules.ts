import { COUNTER_BY_ID, getEffectiveStats } from '../data/counters';
import { AREA_BY_ID, areAdjacent, isRiverBetween } from '../data/map';
import { calculateOddsColumn, computeCRTProbabilities, lookupCRT } from '../data/crt';
import {
  CombatPreview,
  CounterInstance,
  CRTResult,
  Faction,
  GameState,
  OrkTribe,
  PendingCasualtyChoice,
  PendingRetreat,
  TurnEvent,
} from './types';

let eventSeq = 1;
export function nextEventId(prefix = 'evt'): string {
  return `${prefix}_${Date.now()}_${eventSeq++}`;
}

export function cloneState(state: GameState): GameState {
  const counters: GameState['counters'] = {};
  for (const key in state.counters) {
    counters[key] = { ...state.counters[key] };
  }
  return {
    ...state,
    imperialStrategyOrder: [...state.imperialStrategyOrder],
    orkStrategyOrder: [...state.orkStrategyOrder],
    revealedCards: { ...state.revealedCards },
    imperialSpecialDeck: [...state.imperialSpecialDeck],
    imperialSpecialHand: [...state.imperialSpecialHand],
    imperialSpecialDiscard: [...state.imperialSpecialDiscard],
    orkSpecialDeck: [...state.orkSpecialDeck],
    orkSpecialHand: [...state.orkSpecialHand],
    orkSpecialDiscard: [...state.orkSpecialDiscard],
    segmentBuffs: { ...state.segmentBuffs },
    counters,
    attackedAreasThisPhase: [...state.attackedAreasThisPhase],
    pendingCasualties: state.pendingCasualties.map((p) => ({
      ...p,
      eligibleCounterIds: [...p.eligibleCounterIds],
    })),
    pendingRetreats: state.pendingRetreats.map((r) => ({
      ...r,
      counterIds: [...r.counterIds],
    })),
    pendingAdvance: state.pendingAdvance
      ? {
          ...state.pendingAdvance,
          eligibleCounterIds: [...state.pendingAdvance.eligibleCounterIds],
        }
      : null,
    eventLog: [...state.eventLog],
  };
}

export function getCountersInArea(
  state: GameState,
  areaId: string,
  faction?: Faction
): CounterInstance[] {
  return Object.values(state.counters).filter((c) => {
    if (c.location !== areaId) return false;
    const def = COUNTER_BY_ID[c.id];
    if (!def || def.isMarker) return false;
    if (faction && def.faction !== faction) return false;
    return true;
  });
}

/**
 * Returns combat/blocking units belonging to a faction in an area.
 * Note: Flipped Smoking Ruins do NOT count as defending/blocking Imperial units!
 */
export function getCombatUnitsInArea(
  state: GameState,
  areaId: string,
  faction?: Faction
): CounterInstance[] {
  return getCountersInArea(state, areaId, faction).filter((c) => {
    const def = COUNTER_BY_ID[c.id];
    if ((def.isHive || def.isFactory) && c.flipped) return false;
    return true;
  });
}

/**
 * Returns mobile/regular counters (excluding structures & fortifications) for a faction in an area.
 */
export function getMobileUnitsInArea(
  state: GameState,
  areaId: string,
  faction: Faction
): CounterInstance[] {
  return getCountersInArea(state, areaId, faction).filter((c) => {
    const def = COUNTER_BY_ID[c.id];
    return !def.isHive && !def.isFactory && !def.isFortification;
  });
}

export function getAreaOccupyingFaction(state: GameState, areaId: string): Faction | null {
  const orks = getCombatUnitsInArea(state, areaId, 'ork');
  if (orks.length > 0) return 'ork';
  const imps = getCombatUnitsInArea(state, areaId, 'imperial');
  if (imps.length > 0) return 'imperial';
  return null;
}

export function getStackingCount(state: GameState, areaId: string, faction: Faction): number {
  return getCountersInArea(state, areaId, faction).filter(
    (c) => COUNTER_BY_ID[c.id].countsForStacking
  ).length;
}

/**
 * Returns the Ork tribe currently occupying an area (ignoring Ghazghkull 'warlord'),
 * or null if no tribe-specific Ork units are present.
 */
export function getAreaOrkTribe(state: GameState, areaId: string): OrkTribe | null {
  const orks = getCountersInArea(state, areaId, 'ork');
  for (const c of orks) {
    const def = COUNTER_BY_ID[c.id];
    if (def.tribe && def.tribe !== 'warlord') {
      return def.tribe;
    }
  }
  return null;
}

export function hasYarrick(state: GameState, areaId: string): boolean {
  const y = state.counters['imp_yarrick'];
  return Boolean(y && y.location === areaId);
}

export function hasDante(state: GameState, areaId: string): boolean {
  const d = state.counters['imp_dante'];
  return Boolean(d && d.location === areaId);
}

export function hasGhazghkull(state: GameState, areaId: string): boolean {
  const g = state.counters['ork_ghazghkull'];
  return Boolean(g && g.location === areaId);
}

export function hasIntactFortification(state: GameState, areaId: string): boolean {
  return getCountersInArea(state, areaId, 'imperial').some(
    (c) => COUNTER_BY_ID[c.id].isFortification
  );
}

export function hasIntactHive(state: GameState, areaId: string): boolean {
  return getCountersInArea(state, areaId, 'imperial').some(
    (c) => COUNTER_BY_ID[c.id].isHive && !c.flipped
  );
}

export function hasIntactFactory(state: GameState, areaId: string): boolean {
  return getCountersInArea(state, areaId, 'imperial').some(
    (c) => COUNTER_BY_ID[c.id].isFactory && !c.flipped
  );
}

export function hasSmokingRuins(state: GameState, areaId: string): CounterInstance | null {
  const found = getCountersInArea(state, areaId).find(
    (c) => (COUNTER_BY_ID[c.id].isHive || COUNTER_BY_ID[c.id].isFactory) && c.flipped
  );
  return found ?? null;
}

/**
 * Checks whether a single counter can legally enter `toAreaId`.
 * If `enforceStackLimit` is true, enforces <= 3 normal counters in `toAreaId`.
 */
export function canCounterEnterArea(
  state: GameState,
  counterId: string,
  toAreaId: string,
  enforceStackLimit = true
): boolean {
  const def = COUNTER_BY_ID[counterId];
  const area = AREA_BY_ID[toAreaId];
  if (!def || !area || area.isImpassable) return false;
  if (def.faction !== 'imperial' && def.faction !== 'ork') return false;

  // Cannot enter enemy-occupied area (combat units or intact enemy structures)
  const enemyFaction: Faction = def.faction === 'imperial' ? 'ork' : 'imperial';
  if (getCombatUnitsInArea(state, toAreaId, enemyFaction).length > 0) {
    return false;
  }

  // Ork Tribe Separation rule: non-warlord Orks cannot mix tribes in the same area
  if (def.faction === 'ork' && def.tribe && def.tribe !== 'warlord') {
    const existingTribe = getAreaOrkTribe(state, toAreaId);
    if (existingTribe && existingTribe !== def.tribe) {
      return false;
    }
  }

  // Stacking limit: max 3 normal counters at end of move
  if (enforceStackLimit && def.countsForStacking) {
    const existingCount = getStackingCount(state, toAreaId, def.faction);
    const alreadyHere = state.counters[counterId]?.location === toAreaId ? 1 : 0;
    if (existingCount - alreadyHere >= 3) {
      return false;
    }
  }

  return true;
}

/**
 * Computes all legal reachable destination areaIds for a counter (or group of counters moving together)
 * during a Movement Phase using BFS, respecting:
 * - Effective Move allowance minus mpSpent
 * - Ash Waste & Equatorial Jungle mandatory stop on entry
 * - Impassable Mountains
 * - Enemy blocking
 * - Ork tribe separation
 * - Temporary pass-through over full friendly stacks, but destination must satisfy <= 3 stacking!
 */
export function getLegalMoveDestinations(
  state: GameState,
  counterIds: string[]
): Record<string, { mpCost: number; stopsHere: boolean; path: string[] }> {
  if (counterIds.length === 0) return {};

  const instances = counterIds.map((id) => state.counters[id]).filter(Boolean);
  if (instances.length !== counterIds.length) return {};

  const origin = instances[0].location;
  if (!AREA_BY_ID[origin]) return {};
  if (!instances.every((i) => i.location === origin)) return {};

  const faction = COUNTER_BY_ID[instances[0].id].faction;
  if (faction !== 'imperial' && faction !== 'ork') return {};

  // Group remaining MP is the minimum remaining MP among selected counters
  let minRemainingMp = Infinity;
  for (const inst of instances) {
    const def = COUNTER_BY_ID[inst.id];
    const stats = getEffectiveStats(def, inst.flipped);
    if (stats.mov <= 0 || inst.stoppedInDifficultTerrain) return {};
    const rem = stats.mov - inst.mpSpent;
    if (rem <= 0) return {};
    minRemainingMp = Math.min(minRemainingMp, rem);
  }

  // Stacking counters count in moving group
  const movingStackCount = instances.filter((i) => COUNTER_BY_ID[i.id].countsForStacking).length;
  const movingOrkTribes = new Set(
    instances
      .map((i) => COUNTER_BY_ID[i.id].tribe)
      .filter((t): t is OrkTribe => Boolean(t && t !== 'warlord'))
  );
  if (faction === 'ork' && movingOrkTribes.size > 1) return {};
  const movingTribe = movingOrkTribes.size === 1 ? [...movingOrkTribes][0] : null;

  const reachable: Record<string, { mpCost: number; stopsHere: boolean; path: string[] }> = {};
  const visitedBestMp: Record<string, number> = { [origin]: 0 };

  interface QueueNode {
    areaId: string;
    cost: number;
    stopped: boolean;
    path: string[];
  }
  const queue: QueueNode[] = [{ areaId: origin, cost: 0, stopped: false, path: [origin] }];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.stopped || cur.cost >= minRemainingMp) continue;

    const areaDef = AREA_BY_ID[cur.areaId];
    for (const neighbor of areaDef.neighbors) {
      const nextId = neighbor.to;
      const nextArea = AREA_BY_ID[nextId];
      if (!nextArea || nextArea.isImpassable) continue;

      // Enemy check
      const enemy: Faction = faction === 'imperial' ? 'ork' : 'imperial';
      if (getCombatUnitsInArea(state, nextId, enemy).length > 0) continue;

      // Ork tribe check (even for pass-through, don't mix tribes)
      if (faction === 'ork' && movingTribe) {
        const destTribe = getAreaOrkTribe(state, nextId);
        if (destTribe && destTribe !== movingTribe) continue;
      }

      const nextCost = cur.cost + 1;
      if (nextCost > minRemainingMp) continue;

      const stopsHere = nextArea.terrain === 'ash_waste' || nextArea.terrain === 'jungle';
      const nextPath = [...cur.path, nextId];

      // Check if landing here satisfies final stacking limit
      const existingStack = getStackingCount(state, nextId, faction);
      const canStopHere = nextId !== origin && existingStack + movingStackCount <= 3;

      if (canStopHere) {
        if (!reachable[nextId] || nextCost < reachable[nextId].mpCost) {
          reachable[nextId] = { mpCost: nextCost, stopsHere, path: nextPath };
        }
      }

      if (visitedBestMp[nextId] === undefined || nextCost < visitedBestMp[nextId]) {
        visitedBestMp[nextId] = nextCost;
        if (!stopsHere) {
          queue.push({ areaId: nextId, cost: nextCost, stopped: false, path: nextPath });
        }
      }
    }
  }

  return reachable;
}

/**
 * Executes a validated move of `counterIds` to `toAreaId`.
 */
export function moveCounters(
  state: GameState,
  counterIds: string[],
  toAreaId: string
): { state: GameState; event: TurnEvent } | null {
  const destinations = getLegalMoveDestinations(state, counterIds);
  const dest = destinations[toAreaId];
  if (!dest) return null;

  const next = cloneState(state);
  const fromAreaId = next.counters[counterIds[0]].location;
  const faction = COUNTER_BY_ID[counterIds[0]].faction as Faction;

  for (const cid of counterIds) {
    const inst = next.counters[cid];
    inst.location = toAreaId;
    inst.movedThisPhase = true;
    inst.mpSpent += dest.mpCost;
    if (dest.stopsHere) {
      inst.stoppedInDifficultTerrain = true;
    }
  }

  const names = counterIds.map((id) => COUNTER_BY_ID[id].shortName).join(', ');
  const fromName = AREA_BY_ID[fromAreaId]?.shortName ?? fromAreaId;
  const toName = AREA_BY_ID[toAreaId]?.shortName ?? toAreaId;

  const event: TurnEvent = {
    id: nextEventId('move'),
    turn: next.turn,
    segment: next.segment,
    faction,
    type: 'MOVE',
    title: `${faction === 'imperial' ? 'Imperial' : 'Ork'} Maneuver`,
    detail: `${names} moved from ${fromName} → ${toName}${dest.stopsHere ? ' (halted in difficult terrain)' : ''}.`,
    fromAreaId,
    toAreaId,
    counterIds: [...counterIds],
  };

  next.eventLog.push(event);
  return { state: next, event };
}

/**
 * Computes exact Combat Preview (totals, odds column, modifiers, CRT probabilities) before committing.
 */
export function previewCombat(
  state: GameState,
  attackerAreaIds: string[],
  defenderAreaId: string,
  attackerFaction: Faction = state.activeFaction
): CombatPreview | null {
  if (attackerAreaIds.length === 0) return null;
  const defenderFaction: Faction = attackerFaction === 'imperial' ? 'ork' : 'imperial';

  // Target area cannot be attacked twice in the same Combat Phase
  if (state.attackedAreasThisPhase.includes(defenderAreaId)) return null;

  const defenders = getCombatUnitsInArea(state, defenderAreaId, defenderFaction);
  if (defenders.length === 0) return null;

  // Validate attackers
  const uniqueAttackerAreas = [...new Set(attackerAreaIds)];
  const orkTribes = new Set<OrkTribe>();
  let totalAtk = 0;
  let hasMadboyz = false;
  let allAcrossRiver = true;
  let attackerHasDante = false;
  let attackerHasGhazg = false;

  for (const areaId of uniqueAttackerAreas) {
    if (!areAdjacent(areaId, defenderAreaId)) return null;
    if (!isRiverBetween(areaId, defenderAreaId)) {
      allAcrossRiver = false;
    }

    const attackers = getMobileUnitsInArea(state, areaId, attackerFaction);
    if (attackers.length === 0) return null;

    // Every unit in an attacking stack must not have attacked already
    if (attackers.some((u) => u.attackedThisPhase)) return null;

    for (const u of attackers) {
      const def = COUNTER_BY_ID[u.id];
      const stats = getEffectiveStats(def, u.flipped);
      totalAtk += stats.atk;
      if (def.category === 'madboyz') hasMadboyz = true;
      if (u.id === 'imp_dante') attackerHasDante = true;
      if (u.id === 'ork_ghazghkull') attackerHasGhazg = true;
      if (attackerFaction === 'ork' && def.tribe && def.tribe !== 'warlord') {
        orkTribes.add(def.tribe);
      }
    }
  }

  // Must have > 0 attack strength (characters alone can't launch an attack)
  if (totalAtk <= 0) return null;

  // Ork Tribe Separation on combined attacks (unless Great Waaagh! Special Card is active)
  if (attackerFaction === 'ork' && orkTribes.size > 1 && !state.segmentBuffs.greatWaaagh) {
    return null;
  }

  // Calculate Total Defense (already-retreated units contribute 0 DEF!)
  let baseDef = 0;
  let defenderHasDante = false;
  let defenderHasGhazg = false;
  for (const d of defenders) {
    const def = COUNTER_BY_ID[d.id];
    if (d.id === 'imp_dante') defenderHasDante = true;
    if (d.id === 'ork_ghazghkull') defenderHasGhazg = true;
    if (d.retreatedThisPhase) continue;
    const stats = getEffectiveStats(def, d.flipped);
    baseDef += stats.def;
  }

  const fortPresent = defenderFaction === 'imperial' && hasIntactFortification(state, defenderAreaId);
  const fortNullified =
    attackerFaction === 'ork' && state.segmentBuffs.weirdboyStormTarget === defenderAreaId;
  const fortificationMultiplier = fortPresent && !fortNullified ? 2 : 1;
  const totalDef = baseDef * fortificationMultiplier;

  const oddsColumn = calculateOddsColumn(totalAtk, totalDef);

  // Modifiers
  const modifiers: { label: string; value: number }[] = [];

  // First Turn Surprise: +1 Ork attack ONLY on Turn 1
  if (state.turn === 1 && attackerFaction === 'ork') {
    modifiers.push({ label: 'Turn 1 Surprise (Ork Attack)', value: 1 });
  }

  // River penalty: -1 if ALL attackers cross a river (ignored by Mekboy Siege Engines)
  const ignoreRiver =
    attackerFaction === 'ork' && state.segmentBuffs.mekboySiegeTarget === defenderAreaId;
  if (allAcrossRiver && !ignoreRiver) {
    modifiers.push({ label: 'All Attackers Across River', value: -1 });
  }

  // Special Card modifiers
  if (attackerFaction === 'imperial' && state.segmentBuffs.imperialResolve) {
    modifiers.push({ label: 'Imperial Resolve', value: 1 });
  }
  if (attackerFaction === 'ork' && state.segmentBuffs.madboyzFrenzy && hasMadboyz) {
    modifiers.push({ label: 'Madboyz Frenzy', value: 2 });
  }
  if (attackerFaction === 'ork' && state.segmentBuffs.weirdboyStormTarget === defenderAreaId) {
    modifiers.push({ label: 'Weirdboy Psychic Storm', value: 1 });
  }
  if (attackerFaction === 'ork' && state.segmentBuffs.mekboySiegeTarget === defenderAreaId) {
    modifiers.push({ label: 'Mekboy Siege Engines', value: 2 });
  }

  const netModifier = modifiers.reduce((sum, m) => sum + m.value, 0);
  const { probabilities, outcomesByRoll } = computeCRTProbabilities(oddsColumn, netModifier);

  let rerollOwner: 'dante' | 'ghazghkull' | undefined;
  if (attackerHasDante || defenderHasDante) rerollOwner = 'dante';
  if (attackerHasGhazg || defenderHasGhazg) rerollOwner = 'ghazghkull';

  return {
    attackerAreaIds: uniqueAttackerAreas,
    defenderAreaId,
    totalAtk,
    totalDef,
    rawRatio: totalDef > 0 ? totalAtk / totalDef : 99,
    oddsColumn,
    allAcrossRiver,
    fortificationMultiplier,
    modifiers,
    netModifier,
    hasReroll: Boolean(rerollOwner),
    rerollOwner,
    defenderHasYarrick: defenderFaction === 'imperial' && hasYarrick(state, defenderAreaId),
    probabilities,
    outcomesByRoll,
  };
}

/**
 * Eliminates a single counter with full 1992 special-unit rules:
 * - Space Marine Chapter (front side): flips to Detachment instead of permanent elimination!
 * - Space Marine Detachment (already flipped): permanently eliminated!
 * - Hives/Factories: flipped to Smoking Ruins and drop Imperial BP by 2 or 1!
 * - Fortifications & Imperial buildable units: returned to 'pool' (rebuildable via BP).
 * - Characters (Yarrick, Dante, Ghazghkull): moved to 'eliminated' (non-rebuildable).
 * - Ork combat units: moved to 'eliminated' (rebuildable via Smoking Ruins).
 */
export function eliminateCounter(
  state: GameState,
  counterId: string,
  events: TurnEvent[],
  reason: string
): { flippedSpaceMarine: boolean; flippedStructure: boolean } {
  const inst = state.counters[counterId];
  const def = COUNTER_BY_ID[counterId];
  if (!inst || !def) return { flippedSpaceMarine: false, flippedStructure: false };

  // Space Marine Chapter flips to Detachment on 1st elimination!
  if (def.isSpaceMarine && !inst.flipped) {
    inst.flipped = true;
    events.push({
      id: nextEventId('sm_flip'),
      turn: state.turn,
      segment: state.segment,
      faction: 'imperial',
      type: 'CASUALTY',
      title: `${def.shortName} Reduced to Detachment`,
      detail: `${def.name} took heavy losses (${reason}) and flipped to Detachment (4-4-2)!`,
      areaId: inst.location,
      counterIds: [counterId],
    });
    return { flippedSpaceMarine: true, flippedStructure: false };
  }

  // Hive or Factory flips to Smoking Ruins and reduces Build Points!
  if (def.isHive || def.isFactory) {
    if (!inst.flipped) {
      inst.flipped = true;
      const bpLoss = def.isHive ? 2 : 1;
      state.buildPoints = Math.max(0, state.buildPoints - bpLoss);
      events.push({
        id: nextEventId('ruin'),
        turn: state.turn,
        segment: state.segment,
        faction: 'imperial',
        type: 'RUIN_FLIP',
        title: `${def.name} Reduced to Smoking Ruins!`,
        detail: `${def.name} fell (${reason}) — Imperial Build Points reduced by -${bpLoss} (now ${state.buildPoints} BP).`,
        areaId: inst.location,
        counterIds: [counterId],
      });
      return { flippedSpaceMarine: false, flippedStructure: true };
    }
    return { flippedSpaceMarine: false, flippedStructure: false };
  }

  const prevArea = inst.location;
  // Determine destination bin
  if (def.faction === 'imperial') {
    if (def.buildCost !== undefined) {
      inst.location = 'pool';
    } else {
      inst.location = 'eliminated'; // Yarrick, Dante, Space Marine Detachment
    }
  } else {
    inst.location = 'eliminated'; // All Orks go to eliminated (rebuildable except Ghazghkull)
  }

  inst.movedThisPhase = false;
  inst.mpSpent = 0;
  inst.stoppedInDifficultTerrain = false;
  inst.attackedThisPhase = false;
  inst.retreatedThisPhase = false;

  events.push({
    id: nextEventId('cas'),
    turn: state.turn,
    segment: state.segment,
    faction: def.faction === 'imperial' ? 'imperial' : 'ork',
    type: 'CASUALTY',
    title: `${def.shortName} Eliminated`,
    detail: `${def.name} eliminated (${reason}).`,
    areaId: AREA_BY_ID[prevArea] ? prevArea : undefined,
    counterIds: [counterId],
  });

  return { flippedSpaceMarine: false, flippedStructure: false };
}

/**
 * Picks the lowest-value expendable casualty automatically (used for AI or when only 1 choice exists).
 */
export function selectAutoCasualty(state: GameState, eligibleIds: string[]): string {
  return [...eligibleIds].sort((a, b) => {
    const da = COUNTER_BY_ID[a];
    const db = COUNTER_BY_ID[b];
    const ia = state.counters[a];
    const ib = state.counters[b];
    const sa = getEffectiveStats(da, ia.flipped);
    const sb = getEffectiveStats(db, ib.flipped);
    // Prefer losing weaker counters first (Gretchin, Hive Gangs, weak Boyz/Guard)
    const scoreA = sa.atk + sa.def + (da.isSpaceMarine ? 6 : 0) + (da.category === 'titan' || da.category === 'gargant' ? 8 : 0);
    const scoreB = sb.atk + sb.def + (db.isSpaceMarine ? 6 : 0) + (db.category === 'titan' || db.category === 'gargant' ? 8 : 0);
    return scoreA - scoreB;
  })[0];
}

/**
 * Computes legal 1-area retreat destinations for a stack of counters leaving `fromAreaId`.
 */
export function getLegalRetreatDestinations(
  state: GameState,
  fromAreaId: string,
  counterIds: string[]
): string[] {
  const area = AREA_BY_ID[fromAreaId];
  if (!area || counterIds.length === 0) return [];

  const faction = COUNTER_BY_ID[counterIds[0]].faction as Faction;
  const enemy: Faction = faction === 'imperial' ? 'ork' : 'imperial';
  const stackCount = counterIds.filter((id) => COUNTER_BY_ID[id].countsForStacking).length;
  const orkTribe =
    faction === 'ork'
      ? counterIds
          .map((id) => COUNTER_BY_ID[id].tribe)
          .find((t): t is OrkTribe => Boolean(t && t !== 'warlord')) ?? null
      : null;

  return area.neighbors
    .map((n) => n.to)
    .filter((toId) => {
      const dest = AREA_BY_ID[toId];
      if (!dest || dest.isImpassable) return false;
      if (getCombatUnitsInArea(state, toId, enemy).length > 0) return false;
      if (faction === 'ork' && orkTribe) {
        const destTribe = getAreaOrkTribe(state, toId);
        if (destTribe && destTribe !== orkTribe) return false;
      }
      const existing = getStackingCount(state, toId, faction);
      return existing + stackCount <= 3;
    });
}

/**
 * Forces a stack in `areaId` to retreat (respecting Yarrick no-retreat, Move 0 destruction,
 * Fortification destruction, Hive/Factory Smoking Ruins flip, and 2nd-retreat destruction).
 */
export function triggerStackRetreat(
  state: GameState,
  areaId: string,
  faction: Faction,
  reason: PendingRetreat['reason'],
  events: TurnEvent[],
  autoRetreatForAI: boolean
): void {
  // Commissar Yarrick rule: ALL counters stacked with Yarrick MUST ignore retreat results!
  if (faction === 'imperial' && hasYarrick(state, areaId)) {
    events.push({
      id: nextEventId('yarrick'),
      turn: state.turn,
      segment: state.segment,
      faction: 'imperial',
      type: 'RETREAT',
      title: 'Commissar Yarrick Holds the Line!',
      detail: `Stack at ${AREA_BY_ID[areaId].name} ignores retreat thanks to Commissar Yarrick!`,
      areaId,
      counterIds: ['imp_yarrick'],
    });
    return;
  }

  const units = getCombatUnitsInArea(state, areaId, faction);
  if (units.length === 0) return;

  const mobileRetreaters: string[] = [];

  for (const u of units) {
    const def = COUNTER_BY_ID[u.id];
    const stats = getEffectiveStats(def, u.flipped);

    // Intact Hives & Factories flip to Smoking Ruins on retreat!
    if (def.isHive || def.isFactory) {
      eliminateCounter(state, u.id, events, 'forced to retreat');
      continue;
    }

    // Fortifications & Move 0 units (e.g. Hive Defense Force) are destroyed on retreat!
    if (def.isFortification || stats.mov === 0) {
      eliminateCounter(state, u.id, events, 'Move 0 / Fortification forced to retreat');
      continue;
    }

    // Units that already retreated in this Combat Phase are destroyed on a 2nd retreat!
    if (u.retreatedThisPhase) {
      eliminateCounter(state, u.id, events, 'forced to retreat a second time');
      continue;
    }

    mobileRetreaters.push(u.id);
  }

  if (mobileRetreaters.length === 0) return;

  // Check if any legal retreat destination exists for the group (or individually)
  const groupDests = getLegalRetreatDestinations(state, areaId, mobileRetreaters);
  if (groupDests.length === 0) {
    // Try retreating each counter individually before destroying trapped units
    const remaining: string[] = [];
    for (const cid of mobileRetreaters) {
      const indivDests = getLegalRetreatDestinations(state, areaId, [cid]);
      if (indivDests.length === 0) {
        eliminateCounter(state, cid, events, 'no legal retreat path');
      } else {
        remaining.push(cid);
      }
    }
    if (remaining.length === 0) return;

    if (autoRetreatForAI || faction === 'ork') {
      for (const cid of remaining) {
        const dests = getLegalRetreatDestinations(state, areaId, [cid]);
        if (dests.length > 0) {
          applyRetreat(state, areaId, [cid], dests[0], events);
        } else {
          eliminateCounter(state, cid, events, 'no legal retreat path');
        }
      }
    } else {
      for (const cid of remaining) {
        state.pendingRetreats.push({
          faction,
          fromAreaId: areaId,
          counterIds: [cid],
          reason,
        });
      }
    }
    return;
  }

  if (autoRetreatForAI || faction === 'ork') {
    // Pick retreat destination closest to friendly supply (or North for Orks, South for Imperium)
    const sorted = [...groupDests].sort((a, b) => {
      const ya = AREA_BY_ID[a].centroid[1];
      const yb = AREA_BY_ID[b].centroid[1];
      return faction === 'ork' ? ya - yb : yb - ya;
    });
    applyRetreat(state, areaId, mobileRetreaters, sorted[0], events);
  } else {
    state.pendingRetreats.push({
      faction,
      fromAreaId: areaId,
      counterIds: mobileRetreaters,
      reason,
    });
  }
}

export function applyRetreat(
  state: GameState,
  fromAreaId: string,
  counterIds: string[],
  toAreaId: string,
  events: TurnEvent[]
): void {
  const faction = COUNTER_BY_ID[counterIds[0]].faction as Faction;
  for (const cid of counterIds) {
    const inst = state.counters[cid];
    if (!inst) continue;
    inst.location = toAreaId;
    inst.retreatedThisPhase = true;
  }
  events.push({
    id: nextEventId('retreat'),
    turn: state.turn,
    segment: state.segment,
    faction,
    type: 'RETREAT',
    title: `${faction === 'imperial' ? 'Imperial' : 'Ork'} Retreat`,
    detail: `${counterIds.map((c) => COUNTER_BY_ID[c].shortName).join(', ')} retreated from ${AREA_BY_ID[fromAreaId].shortName} → ${AREA_BY_ID[toAreaId].shortName}.`,
    fromAreaId,
    toAreaId,
    counterIds: [...counterIds],
  });
}

/**
 * Resolves a declared combat roll (and optional Dante/Ghazghkull reroll).
 * When `autoResolveChoices` is true (e.g., Ork AI turn or automated simulation),
 * casualties and retreats are resolved immediately; otherwise Imperial choices populate
 * `pendingCasualties`, `pendingRetreats`, and `pendingAdvance` for interactive UI control!
 */
export function resolveCombat(
  state: GameState,
  attackerAreaIds: string[],
  defenderAreaId: string,
  options?: {
    fixedRoll?: number;
    fixedReroll?: number;
    useReroll?: boolean;
    autoResolveChoices?: boolean;
    rng?: () => number;
  }
): {
  state: GameState;
  preview: CombatPreview;
  rawRoll: number;
  modifiedRoll: number;
  result: CRTResult;
  rerolled: boolean;
  events: TurnEvent[];
} | null {
  const preview = previewCombat(state, attackerAreaIds, defenderAreaId, state.activeFaction);
  if (!preview) return null;

  const rng = options?.rng ?? Math.random;
  const rollD6 = () => Math.floor(rng() * 6) + 1;

  const next = cloneState(state);
  const events: TurnEvent[] = [];
  const attackerFaction = next.activeFaction;
  const defenderFaction: Faction = attackerFaction === 'imperial' ? 'ork' : 'imperial';
  const autoResolve = Boolean(options?.autoResolveChoices);

  // Mark attacking units & attacked area
  next.attackedAreasThisPhase.push(defenderAreaId);
  for (const aId of preview.attackerAreaIds) {
    for (const u of getMobileUnitsInArea(next, aId, attackerFaction)) {
      u.attackedThisPhase = true;
    }
  }

  events.push({
    id: nextEventId('cbt_decl'),
    turn: next.turn,
    segment: next.segment,
    faction: attackerFaction,
    type: 'COMBAT_DECLARE',
    title: `Assault on ${AREA_BY_ID[defenderAreaId].name}`,
    detail: `${preview.totalAtk} ATK vs ${preview.totalDef} DEF → ${preview.oddsColumn}${preview.netModifier !== 0 ? ` (${preview.netModifier > 0 ? '+' : ''}${preview.netModifier} mod)` : ''}.`,
    fromAreaId: preview.attackerAreaIds[0],
    toAreaId: defenderAreaId,
    areaId: defenderAreaId,
    oddsColumn: preview.oddsColumn,
  });

  let rawRoll = options?.fixedRoll ?? rollD6();
  let modifiedRoll = Math.max(1, Math.min(6, rawRoll + preview.netModifier));
  let result = lookupCRT(preview.oddsColumn, modifiedRoll);
  let rerolled = false;

  events.push({
    id: nextEventId('dice'),
    turn: next.turn,
    segment: next.segment,
    faction: attackerFaction,
    type: 'DICE_ROLL',
    title: `CRT Roll: ${rawRoll}${preview.netModifier !== 0 ? ` → ${modifiedRoll}` : ''} = ${result}`,
    detail: `Odds ${preview.oddsColumn} produced ${result}.`,
    areaId: defenderAreaId,
    diceRoll: rawRoll,
    modifiedRoll,
    crtResult: result,
    oddsColumn: preview.oddsColumn,
  });

  // Check Ghazghkull / Dante automatic or requested reroll
  if (preview.hasReroll && preview.rerollOwner) {
    const ownerFaction: Faction = preview.rerollOwner === 'dante' ? 'imperial' : 'ork';
    let shouldReroll = Boolean(options?.useReroll);

    // If AI owns the reroll (Ghazghkull) and caller didn't force useReroll false
    if (options?.useReroll === undefined && ownerFaction === 'ork') {
      if (attackerFaction === 'ork') {
        // Ork attacking: reroll AE, AR, AS (or EX on 4:1+)
        shouldReroll =
          result === 'AE' ||
          result === 'AR' ||
          result === 'AS' ||
          (result === 'EX' && ['4:1', '5:1', '6:1', '7:1'].includes(preview.oddsColumn));
      } else {
        // Ork defending: reroll DE or DR
        shouldReroll = result === 'DE' || result === 'DR';
      }
    }

    if (shouldReroll) {
      rerolled = true;
      rawRoll = options?.fixedReroll ?? rollD6();
      modifiedRoll = Math.max(1, Math.min(6, rawRoll + preview.netModifier));
      result = lookupCRT(preview.oddsColumn, modifiedRoll);
      events.push({
        id: nextEventId('reroll'),
        turn: next.turn,
        segment: next.segment,
        faction: ownerFaction,
        type: 'REROLL',
        title: `${preview.rerollOwner === 'dante' ? 'Commander Dante' : 'Warlord Ghazghkull'} Reroll!`,
        detail: `Rerolled die to ${rawRoll}${preview.netModifier !== 0 ? ` → ${modifiedRoll}` : ''} = ${result}!`,
        areaId: defenderAreaId,
        diceRoll: rawRoll,
        modifiedRoll,
        crtResult: result,
        oddsColumn: preview.oddsColumn,
      });
    }
  }

  // Apply CRT Result!
  const applyLoseOneFromStack = (
    areaId: string,
    faction: Faction,
    role: 'attacker' | 'defender'
  ) => {
    const stack = getCombatUnitsInArea(next, areaId, faction);
    // Eligible to absorb "lose 1": canAbsorbLoss && !retreatedThisPhase
    const eligible = stack.filter(
      (c) => COUNTER_BY_ID[c.id].canAbsorbLoss && !c.retreatedThisPhase
    );
    if (eligible.length === 0) {
      // Special case: if attacked alone (only a character with no absorbable troops), character dies!
      const loneChars = stack.filter((c) => COUNTER_BY_ID[c.id].isCharacter);
      if (loneChars.length > 0 && stack.length === loneChars.length) {
        for (const ch of loneChars) {
          eliminateCounter(next, ch.id, events, 'character caught alone in combat');
        }
      }
      return;
    }

    if (eligible.length === 1 || autoResolve || faction === 'ork') {
      const chosenId =
        eligible.length === 1
          ? eligible[0].id
          : selectAutoCasualty(
              next,
              eligible.map((e) => e.id)
            );
      eliminateCounter(next, chosenId, events, `${result} combat loss`);
    } else {
      next.pendingCasualties.push({
        faction,
        areaId,
        eligibleCounterIds: eligible.map((e) => e.id),
        count: 1,
        role,
      });
    }
  };

  // Track whether defenders might vacate for Advance-After-Combat
  let allowAdvance = false;

  switch (result) {
    case 'AE': {
      for (const aId of preview.attackerAreaIds) {
        const attackers = getMobileUnitsInArea(next, aId, attackerFaction);
        // Eliminate non-character units first; characters die only if entire stack is eliminated
        const nonChars = attackers.filter((c) => !COUNTER_BY_ID[c.id].isCharacter);
        const chars = attackers.filter((c) => COUNTER_BY_ID[c.id].isCharacter);
        let anySurvivor = false;
        for (const u of nonChars) {
          const res = eliminateCounter(next, u.id, events, 'AE — Attacker Eliminated');
          if (res.flippedSpaceMarine) anySurvivor = true;
        }
        if (!anySurvivor) {
          for (const ch of chars) {
            eliminateCounter(next, ch.id, events, 'AE — entire attacking stack eliminated');
          }
        }
      }
      break;
    }
    case 'AR': {
      for (const aId of preview.attackerAreaIds) {
        applyLoseOneFromStack(aId, attackerFaction, 'attacker');
        triggerStackRetreat(next, aId, attackerFaction, 'attacker_routed', events, autoResolve);
      }
      break;
    }
    case 'AS': {
      for (const aId of preview.attackerAreaIds) {
        applyLoseOneFromStack(aId, attackerFaction, 'attacker');
      }
      break;
    }
    case 'EX': {
      for (const aId of preview.attackerAreaIds) {
        applyLoseOneFromStack(aId, attackerFaction, 'attacker');
      }
      applyLoseOneFromStack(defenderAreaId, defenderFaction, 'defender');
      triggerStackRetreat(next, defenderAreaId, defenderFaction, 'defender_retreat', events, autoResolve);
      allowAdvance = true;
      break;
    }
    case 'DW': {
      triggerStackRetreat(next, defenderAreaId, defenderFaction, 'defender_retreat', events, autoResolve);
      allowAdvance = true;
      break;
    }
    case 'DR': {
      applyLoseOneFromStack(defenderAreaId, defenderFaction, 'defender');
      triggerStackRetreat(next, defenderAreaId, defenderFaction, 'defender_retreat', events, autoResolve);
      allowAdvance = true;
      break;
    }
    case 'DE': {
      const defenders = getCombatUnitsInArea(next, defenderAreaId, defenderFaction);
      const nonChars = defenders.filter((c) => !COUNTER_BY_ID[c.id].isCharacter);
      const chars = defenders.filter((c) => COUNTER_BY_ID[c.id].isCharacter);

      const flippedSpaceMarines: string[] = [];
      for (const u of nonChars) {
        const res = eliminateCounter(next, u.id, events, 'DE — Defender Eliminated');
        if (res.flippedSpaceMarine) {
          flippedSpaceMarines.push(u.id);
        }
      }

      if (flippedSpaceMarines.length > 0) {
        // Space Marine Chapters flipped to Detachment MUST retreat 1 area on DE (unless Yarrick!)
        triggerStackRetreat(
          next,
          defenderAreaId,
          defenderFaction,
          'sm_detachment_retreat',
          events,
          autoResolve
        );
      } else {
        // Entire stack wiped — characters die too
        for (const ch of chars) {
          eliminateCounter(next, ch.id, events, 'DE — entire defending stack eliminated');
        }
      }
      allowAdvance = true;
      break;
    }
  }

  // Advance after combat: if defender area is now empty of enemy combat units (and no pending defender retreats),
  // up to 3 surviving attacking counters with effective Move >= 2 may advance into defenderAreaId!
  if (allowAdvance && next.pendingRetreats.length === 0) {
    setupAdvanceIfVacated(next, preview.attackerAreaIds, defenderAreaId, attackerFaction);
  }

  // Clear one-shot target buffs consumed by this combat
  if (next.segmentBuffs.mekboySiegeTarget === defenderAreaId) {
    delete next.segmentBuffs.mekboySiegeTarget;
  }

  next.eventLog.push(...events);

  return {
    state: next,
    preview,
    rawRoll,
    modifiedRoll,
    result,
    rerolled,
    events,
  };
}

export function setupAdvanceIfVacated(
  state: GameState,
  attackerAreaIds: string[],
  defenderAreaId: string,
  attackerFaction: Faction
): void {
  const enemy: Faction = attackerFaction === 'imperial' ? 'ork' : 'imperial';
  if (getCombatUnitsInArea(state, defenderAreaId, enemy).length > 0) {
    return;
  }

  const eligible: string[] = [];
  for (const aId of attackerAreaIds) {
    for (const u of getMobileUnitsInArea(state, aId, attackerFaction)) {
      const def = COUNTER_BY_ID[u.id];
      const stats = getEffectiveStats(def, u.flipped);
      if (stats.mov >= 2 && !u.retreatedThisPhase) {
        eligible.push(u.id);
      }
    }
  }

  if (eligible.length > 0) {
    state.pendingAdvance = {
      faction: attackerFaction,
      toAreaId: defenderAreaId,
      eligibleCounterIds: eligible,
      maxCount: 3,
    };
  }
}

/**
 * Resolves an interactive Imperial casualty choice.
 */
export function resolvePendingCasualty(
  state: GameState,
  counterId: string
): GameState {
  if (state.pendingCasualties.length === 0) return state;
  const next = cloneState(state);
  const current = next.pendingCasualties[0];
  if (!current.eligibleCounterIds.includes(counterId)) return state;

  const events: TurnEvent[] = [];
  eliminateCounter(next, counterId, events, 'selected combat casualty');
  next.pendingCasualties.shift();
  next.eventLog.push(...events);
  return next;
}

/**
 * Resolves an interactive Imperial retreat choice.
 */
export function resolvePendingRetreat(
  state: GameState,
  toAreaId: string
): GameState {
  if (state.pendingRetreats.length === 0) return state;
  const next = cloneState(state);
  const current = next.pendingRetreats[0];
  const legal = getLegalRetreatDestinations(next, current.fromAreaId, current.counterIds);
  if (!legal.includes(toAreaId)) return state;

  const events: TurnEvent[] = [];
  applyRetreat(next, current.fromAreaId, current.counterIds, toAreaId, events);
  next.pendingRetreats.shift();
  next.eventLog.push(...events);
  return next;
}

/**
 * Resolves an Advance-after-Combat choice (0..3 normal counters + any accompanying characters).
 */
export function resolvePendingAdvance(
  state: GameState,
  chosenCounterIds: string[]
): GameState {
  if (!state.pendingAdvance) return state;
  const next = cloneState(state);
  const adv = next.pendingAdvance;
  if (!adv) return state;

  // Filter valid & enforce stacking <= 3 and Ork tribe separation
  const validIds: string[] = [];
  let stackingUsed = getStackingCount(next, adv.toAreaId, adv.faction);
  let chosenTribe: OrkTribe | null = getAreaOrkTribe(next, adv.toAreaId);

  for (const cid of chosenCounterIds) {
    if (!adv.eligibleCounterIds.includes(cid)) continue;
    const def = COUNTER_BY_ID[cid];
    if (adv.faction === 'ork' && def.tribe && def.tribe !== 'warlord') {
      if (chosenTribe && chosenTribe !== def.tribe) continue;
      chosenTribe = def.tribe;
    }
    if (def.countsForStacking) {
      if (stackingUsed >= 3) continue;
      stackingUsed++;
    }
    validIds.push(cid);
  }

  if (validIds.length > 0) {
    const fromAreaId = next.counters[validIds[0]].location;
    for (const cid of validIds) {
      next.counters[cid].location = adv.toAreaId;
    }
    next.eventLog.push({
      id: nextEventId('adv'),
      turn: next.turn,
      segment: next.segment,
      faction: adv.faction,
      type: 'ADVANCE',
      title: `${adv.faction === 'imperial' ? 'Imperial' : 'Ork'} Advance After Combat`,
      detail: `${validIds.map((id) => COUNTER_BY_ID[id].shortName).join(', ')} advanced into ${AREA_BY_ID[adv.toAreaId].name}.`,
      fromAreaId,
      toAreaId: adv.toAreaId,
      counterIds: validIds,
    });
  }

  next.pendingAdvance = null;
  return next;
}

/**
 * Resets per-phase movement/combat flags cleanly when transitioning phases.
 */
export function resetPhaseUnitFlags(state: GameState): void {
  for (const inst of Object.values(state.counters)) {
    inst.movedThisPhase = false;
    inst.mpSpent = 0;
    inst.stoppedInDifficultTerrain = false;
    inst.attackedThisPhase = false;
    inst.retreatedThisPhase = false;
  }
  state.attackedAreasThisPhase = [];
  state.pendingCasualties = [];
  state.pendingRetreats = [];
  state.pendingAdvance = null;
}

/**
 * Computes exact Build Points from intact Hives (x2) + intact Factories (x1).
 */
export function recalculateBuildPoints(state: GameState): number {
  let bp = 0;
  for (const inst of Object.values(state.counters)) {
    const def = COUNTER_BY_ID[inst.id];
    if (!inst.flipped && AREA_BY_ID[inst.location]) {
      if (def.isHive) bp += 2;
      if (def.isFactory) bp += 1;
    }
  }
  return bp;
}
