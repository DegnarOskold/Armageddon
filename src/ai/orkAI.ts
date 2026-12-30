import { COUNTER_BY_ID, getEffectiveStats } from '../data/counters';
import { AREA_BY_ID, PLAYABLE_AREA_IDS } from '../data/map';
import {
  getAreaOrkTribe,
  getCombatUnitsInArea,
  getLegalMoveDestinations,
  getMobileUnitsInArea,
  hasIntactFactory,
  hasIntactFortification,
  hasIntactHive,
  moveCounters,
  previewCombat,
  resolveCombat,
  resolvePendingAdvance,
} from '../engine/rules';
import {
  deployOrkNorthernWave,
  getLegalOrkRebuildAreas,
  getOrkRebuildAllowance,
  rebuildOrkUnit,
} from '../engine/production';
import { canPlaySpecialCard, getValidSpecialCardTargets, playSpecialCard } from '../engine/specialCards';
import { advancePhaseOrSegment, getHiveControlCounts } from '../engine/gameLoop';
import {
  CombatPreview,
  GameState,
  OrkTribe,
  StrategyCardId,
  TurnEvent,
} from '../engine/types';
import { scoreOrkCombatPreview, scoreOrkMoveDestination } from './evaluator';

/**
 * Selects the Ork AI's 2 Strategy Cards in secret execution order for the Strategy Segment.
 */
export function chooseOrkStrategyCards(
  state: GameState,
  rng: () => number = Math.random
): [StrategyCardId, StrategyCardId] {
  const diff = state.difficulty;

  // Turn 1 Surprise: Orks have +1 to attacks — unleash maximum aggression!
  if (state.turn === 1) {
    if (diff === 'ghazghkull') return ['ork_assault', 'ork_all_out'];
    if (diff === 'warboss') return ['ork_assault', 'ork_breakthrough'];
    return ['ork_assault', 'ork_consolidate'];
  }

  const elimOrks = Object.values(state.counters).filter(
    (c) =>
      c.location === 'eliminated' &&
      COUNTER_BY_ID[c.id].faction === 'ork' &&
      c.id !== 'ork_ghazghkull'
  ).length;
  const rebuilds = getOrkRebuildAllowance(state);
  const { orkHives } = getHiveControlCounts(state);

  // Count Ork stacks currently adjacent to Imperial units
  let adjacentOrkStacks = 0;
  for (const areaId of PLAYABLE_AREA_IDS) {
    if (getCombatUnitsInArea(state, areaId, 'ork').length > 0) {
      if (
        AREA_BY_ID[areaId].neighbors.some(
          (n) => getCombatUnitsInArea(state, n.to, 'imperial').length > 0
        )
      ) {
        adjacentOrkStacks++;
      }
    }
  }

  // Push for 3rd Hive victory!
  if (orkHives >= 2 && adjacentOrkStacks >= 2) {
    return diff === 'skirmish' ? ['ork_assault', 'ork_breakthrough'] : ['ork_all_out', 'ork_breakthrough'];
  }

  // Need rebuilds from Smoking Ruins?
  if (rebuilds >= 2 && elimOrks >= 2) {
    return adjacentOrkStacks >= 3 ? ['ork_prepare', 'ork_assault'] : ['ork_reinforce', 'ork_assault'];
  }

  // Heavy contact along frontlines -> strike first then exploit or double-combat!
  if (adjacentOrkStacks >= 4) {
    if (diff === 'ghazghkull') return ['ork_breakthrough', 'ork_all_out'];
    return rng() < 0.5 ? ['ork_breakthrough', 'ork_assault'] : ['ork_assault', 'ork_breakthrough'];
  }

  return ['ork_assault', 'ork_breakthrough'];
}

/**
 * Executes an entire Ork Movement Phase and returns updated state + emitted replay events.
 */
function runOrkMovementPhase(state: GameState): {
  state: GameState;
  events: TurnEvent[];
  states: GameState[];
} {
  const events: TurnEvent[] = [];
  const states: GameState[] = [];

  // 1. Deploy staged 2nd-wave northern Ork counters onto open Ork Supply Areas
  const waveRes = deployOrkNorthernWave(state);
  let cur = waveRes.state;
  for (const evt of waveRes.events) {
    events.push(evt);
    states.push(cur);
  }

  // 2. Move Ork combat units from south-to-north (frontline pushes first, opening space behind them!)
  const orkUnits = Object.values(cur.counters)
    .filter((c) => {
      const def = COUNTER_BY_ID[c.id];
      return (
        def.faction === 'ork' &&
        Boolean(AREA_BY_ID[c.location]) &&
        c.id !== 'ork_ghazghkull' &&
        getEffectiveStats(def, c.flipped).mov > 0
      );
    })
    .sort((a, b) => {
      const ya = AREA_BY_ID[a.location].centroid[1];
      const yb = AREA_BY_ID[b.location].centroid[1];
      if (yb !== ya) return yb - ya; // Southernmost move first
      return COUNTER_BY_ID[b.id].atk - COUNTER_BY_ID[a.id].atk;
    });

  for (const unit of orkUnits) {
    const fresh = cur.counters[unit.id];
    if (!fresh || !AREA_BY_ID[fresh.location]) continue;

    // If this unit is already sitting on an enemy Hive Smoking Ruin (needed for victory) with no backup, hold it!
    const currentArea = AREA_BY_ID[fresh.location];
    const currentUnits = getMobileUnitsInArea(cur, fresh.location, 'ork');
    const holdsRuinedHive =
      currentArea.initialStructureId &&
      COUNTER_BY_ID[currentArea.initialStructureId]?.isHive &&
      cur.counters[currentArea.initialStructureId]?.flipped;
    if (holdsRuinedHive && currentUnits.length === 1) {
      continue; // Keep at least 1 garrison on captured Hive!
    }

    const dests = getLegalMoveDestinations(cur, [unit.id]);
    const destIds = Object.keys(dests);
    if (destIds.length === 0) continue;

    const currentScore = scoreOrkMoveDestination(cur, unit.id, fresh.location, cur.difficulty);
    let bestDest: string | null = null;
    let bestScore = currentScore + (cur.difficulty === 'skirmish' ? 2 : 0.5);

    for (const dId of destIds) {
      const s = scoreOrkMoveDestination(cur, unit.id, dId, cur.difficulty);
      if (s > bestScore) {
        bestScore = s;
        bestDest = dId;
      }
    }

    if (bestDest) {
      const res = moveCounters(cur, [unit.id], bestDest);
      if (res) {
        cur = res.state;
        events.push(res.event);
        states.push(cur);
      }
    }
  }

  // 3. Move Ghazghkull last so he joins the strongest forward Ork assault stack!
  const ghazg = cur.counters['ork_ghazghkull'];
  if (ghazg && AREA_BY_ID[ghazg.location]) {
    const dests = getLegalMoveDestinations(cur, ['ork_ghazghkull']);
    const currentScore = scoreOrkMoveDestination(cur, 'ork_ghazghkull', ghazg.location, cur.difficulty);
    let bestDest: string | null = null;
    let bestScore = currentScore + 1;
    for (const dId of Object.keys(dests)) {
      const s = scoreOrkMoveDestination(cur, 'ork_ghazghkull', dId, cur.difficulty);
      if (s > bestScore) {
        bestScore = s;
        bestDest = dId;
      }
    }
    if (bestDest) {
      const res = moveCounters(cur, ['ork_ghazghkull'], bestDest);
      if (res) {
        cur = res.state;
        events.push(res.event);
        states.push(cur);
      }
    }
  }

  return { state: cur, events, states };
}

/**
 * Checks whether the Ork AI should play a Special Card before executing combats.
 */
function considerOrkSpecialCard(
  state: GameState,
  rng: () => number
): { state: GameState; events: TurnEvent[] } {
  if (state.specialCardPlayedThisSegment) return { state, events: [] };
  if (state.difficulty === 'skirmish' && rng() < 0.45) return { state, events: [] };

  // Priority order for Ork Special Cards during Combat Phase
  const priorityOrder = [
    'ork_kommando_sabotage',
    'ork_weirdboy_storm',
    'ork_mekboy_siege',
    'ork_great_waaagh',
    'ork_madboyz_frenzy',
    'ork_rok_drop',
  ] as const;

  for (const cardId of priorityOrder) {
    if (!canPlaySpecialCard(state, 'ork', cardId)) continue;

    if (cardId === 'ork_kommando_sabotage' || cardId === 'ork_weirdboy_storm' || cardId === 'ork_mekboy_siege') {
      const validTargets = getValidSpecialCardTargets(state, cardId).filter((targetId) =>
        // Only target areas that Orks are actually adjacent to and ready to attack!
        AREA_BY_ID[targetId].neighbors.some((n) => {
          const orks = getMobileUnitsInArea(state, n.to, 'ork');
          return orks.length > 0 && orks.every((u) => !u.attackedThisPhase);
        })
      );
      if (validTargets.length === 0) continue;

      // Prefer Hives with Fortifications
      const bestTarget = [...validTargets].sort((a, b) => {
        const sa = (hasIntactHive(state, a) ? 10 : hasIntactFactory(state, a) ? 4 : 0) + (hasIntactFortification(state, a) ? 6 : 0);
        const sb = (hasIntactHive(state, b) ? 10 : hasIntactFactory(state, b) ? 4 : 0) + (hasIntactFortification(state, b) ? 6 : 0);
        return sb - sa;
      })[0];

      const res = playSpecialCard(state, 'ork', cardId, { targetAreaId: bestTarget, rng });
      if (res) return res;
    } else if (cardId === 'ork_madboyz_frenzy') {
      // Only play if at least 1 Madboyz is adjacent to an Imperial stack
      const madboyzReady = PLAYABLE_AREA_IDS.some((aId) => {
        const orks = getMobileUnitsInArea(state, aId, 'ork');
        return (
          orks.some((u) => COUNTER_BY_ID[u.id].category === 'madboyz' && !u.attackedThisPhase) &&
          AREA_BY_ID[aId].neighbors.some((n) => getCombatUnitsInArea(state, n.to, 'imperial').length > 0)
        );
      });
      if (!madboyzReady) continue;
      const res = playSpecialCard(state, 'ork', cardId, { rng });
      if (res) return res;
    } else if (cardId === 'ork_great_waaagh') {
      // Play if at least one Imperial area is bordered by 2+ DIFFERENT Ork tribes!
      const multiTribeTarget = PLAYABLE_AREA_IDS.some((targetId) => {
        if (getCombatUnitsInArea(state, targetId, 'imperial').length === 0) return false;
        const tribes = new Set<OrkTribe>();
        for (const n of AREA_BY_ID[targetId].neighbors) {
          const t = getAreaOrkTribe(state, n.to);
          if (t) tribes.add(t);
        }
        return tribes.size >= 2;
      });
      if (!multiTribeTarget) continue;
      const res = playSpecialCard(state, 'ork', cardId, { rng });
      if (res) return res;
    } else if (cardId === 'ork_rok_drop') {
      const res = playSpecialCard(state, 'ork', cardId, { rng });
      if (res) return res;
    }
  }

  return { state, events: [] };
}

/**
 * Executes an entire Ork Combat Phase using greedy-optimal EV attack selection.
 */
function runOrkCombatPhase(
  state: GameState,
  rng: () => number
): { state: GameState; events: TurnEvent[]; states: GameState[] } {
  const events: TurnEvent[] = [];
  const states: GameState[] = [];

  // 1. Consider playing a Special Card to empower this Combat Phase
  const cardRes = considerOrkSpecialCard(state, rng);
  let cur = cardRes.state;
  for (const evt of cardRes.events) {
    events.push(evt);
    states.push(cur);
  }

  const minEvThreshold = cur.difficulty === 'skirmish' ? -1.5 : cur.difficulty === 'warboss' ? 1.5 : 2.5;

  // 2. Iteratively find & execute the highest-EV legal Ork attack
  for (let safety = 0; safety < 16; safety++) {
    let bestAttack: { preview: CombatPreview; score: number } | null = null;

    const imperialAreas = PLAYABLE_AREA_IDS.filter(
      (id) =>
        !cur.attackedAreasThisPhase.includes(id) &&
        getCombatUnitsInArea(cur, id, 'imperial').length > 0
    );

    for (const targetId of imperialAreas) {
      // Find all adjacent un-attacked Ork stacks
      const adjOrkAreas = AREA_BY_ID[targetId].neighbors
        .map((n) => n.to)
        .filter((aId) => {
          const orks = getMobileUnitsInArea(cur, aId, 'ork');
          return (
            orks.length > 0 &&
            orks.every((u) => !u.attackedThisPhase) &&
            orks.some((u) => COUNTER_BY_ID[u.id].atk > 0)
          );
        });

      if (adjOrkAreas.length === 0) continue;

      // Group adjacent Ork stacks by tribe (or all together if Great Waaagh! is active!)
      const candidateGroups: string[][] = [];
      if (cur.segmentBuffs.greatWaaagh) {
        candidateGroups.push(adjOrkAreas);
      } else {
        const byTribe: Record<string, string[]> = {};
        for (const aId of adjOrkAreas) {
          const t = getAreaOrkTribe(cur, aId) ?? 'warlord';
          if (!byTribe[t]) byTribe[t] = [];
          byTribe[t].push(aId);
        }
        Object.values(byTribe).forEach((group) => {
          candidateGroups.push(group);
          // Also evaluate individual stacks in case a single stack already gets 6:1/7:1 without risking a 2nd stack
          if (group.length > 1) {
            group.forEach((single) => candidateGroups.push([single]));
          }
        });
      }

      for (const atkAreas of candidateGroups) {
        const prev = previewCombat(cur, atkAreas, targetId, 'ork');
        if (!prev) continue;
        const score = scoreOrkCombatPreview(cur, prev, cur.difficulty);
        if (score >= minEvThreshold && (!bestAttack || score > bestAttack.score)) {
          bestAttack = { preview: prev, score };
        }
      }
    }

    if (!bestAttack) break;

    const combatRes = resolveCombat(
      cur,
      bestAttack.preview.attackerAreaIds,
      bestAttack.preview.defenderAreaId,
      { autoResolveChoices: true, rng }
    );
    if (!combatRes) break;

    cur = combatRes.state;
    for (const evt of combatRes.events) {
      events.push(evt);
      states.push(cur);
    }

    // Handle Ork Advance-After-Combat (advance strongest Move 2+ counters + Ghazghkull into vacated area!)
    if (cur.pendingAdvance && cur.pendingAdvance.faction === 'ork') {
      const elig = [...cur.pendingAdvance.eligibleCounterIds].sort((a, b) => {
        if (a === 'ork_ghazghkull') return -1;
        if (b === 'ork_ghazghkull') return 1;
        return COUNTER_BY_ID[b].atk - COUNTER_BY_ID[a].atk;
      });
      // Advance up to 3 normal counters of the same tribe (+ Ghazghkull)
      const chosen: string[] = [];
      let stack = 0;
      let tribe: OrkTribe | null = null;
      for (const cid of elig) {
        const def = COUNTER_BY_ID[cid];
        if (def.tribe && def.tribe !== 'warlord') {
          if (tribe && tribe !== def.tribe) continue;
          tribe = def.tribe;
        }
        if (def.countsForStacking) {
          if (stack >= 3) continue;
          stack++;
        }
        chosen.push(cid);
      }
      const prevLogLen = cur.eventLog.length;
      cur = resolvePendingAdvance(cur, chosen);
      if (cur.eventLog.length > prevLogLen) {
        for (const evt of cur.eventLog.slice(prevLogLen)) {
          events.push(evt);
          states.push(cur);
        }
      }
    }
  }

  return { state: cur, events, states };
}

/**
 * Executes an entire Ork Build Phase: rebuilds floor(Ork-garrisoned Smoking Ruins / 2) eliminated units.
 */
function runOrkBuildPhase(state: GameState): {
  state: GameState;
  events: TurnEvent[];
  states: GameState[];
} {
  let cur = state;
  const events: TurnEvent[] = [];
  const states: GameState[] = [];
  const allowance = getOrkRebuildAllowance(cur);

  if (allowance <= 0) return { state: cur, events, states };

  const eliminatedOrks = Object.values(cur.counters)
    .filter(
      (c) =>
        c.location === 'eliminated' &&
        COUNTER_BY_ID[c.id].faction === 'ork' &&
        c.id !== 'ork_ghazghkull'
    )
    .sort((a, b) => {
      const da = COUNTER_BY_ID[a.id];
      const db = COUNTER_BY_ID[b.id];
      // Priority: Gargants > Nobz > Battlewagons > Heavy Hordes > Boyz > Buggies/Bikes > Madboyz > Gretchin
      return db.atk * 2 + db.def + db.mov - (da.atk * 2 + da.def + da.mov);
    });

  let rebuiltCount = 0;
  for (const ork of eliminatedOrks) {
    if (rebuiltCount >= allowance) break;
    const legalAreas = getLegalOrkRebuildAreas(cur, ork.id);
    if (legalAreas.length === 0) continue;

    // Prefer furthest south (forward Smoking Ruins!)
    const bestArea = [...legalAreas].sort(
      (a, b) => AREA_BY_ID[b].centroid[1] - AREA_BY_ID[a].centroid[1]
    )[0];

    const res = rebuildOrkUnit(cur, ork.id, bestArea, 'Ork Build Phase');
    if (res) {
      cur = res.state;
      events.push(res.event);
      states.push(cur);
      rebuiltCount++;
    }
  }

  return { state: cur, events, states };
}

/**
 * Executes a complete Ork Action Segment (Phase 0 + Phase 1 + Supply Check -> Next Segment)
 * and captures a full ordered list of replay events + live board snapshots for animated Ork Turn Replay!
 */
export function executeOrkActionSegment(
  state: GameState,
  rng: () => number = Math.random
): { state: GameState; replayEvents: TurnEvent[]; replayStates: GameState[] } {
  if (state.activeFaction !== 'ork') {
    return { state, replayEvents: [], replayStates: [] };
  }

  const replayEvents: TurnEvent[] = [];
  const replayStates: GameState[] = [];
  // Include the card reveal event if it was the last event pushed upon entering this segment
  const lastEvt = state.eventLog[state.eventLog.length - 1];
  if (lastEvt && lastEvt.type === 'AI_CARD_REVEAL') {
    replayEvents.push(lastEvt);
    replayStates.push(state);
  }

  let cur = state;

  // Execute Phase 0 and Phase 1
  for (let p = 0; p < 2; p++) {
    if (cur.activeFaction !== 'ork' || !cur.currentPhase) break;

    if (cur.currentPhase === 'movement') {
      const res = runOrkMovementPhase(cur);
      cur = res.state;
      replayEvents.push(...res.events);
      replayStates.push(...res.states);
    } else if (cur.currentPhase === 'combat') {
      const res = runOrkCombatPhase(cur, rng);
      cur = res.state;
      replayEvents.push(...res.events);
      replayStates.push(...res.states);
    } else if (cur.currentPhase === 'build') {
      const res = runOrkBuildPhase(cur);
      cur = res.state;
      replayEvents.push(...res.events);
      replayStates.push(...res.states);
    }

    const adv = advancePhaseOrSegment(cur, rng);
    cur = adv.state;
    for (const se of adv.supplyEvents) {
      replayEvents.push(se);
      replayStates.push(cur);
    }
  }

  return { state: cur, replayEvents, replayStates };
}
