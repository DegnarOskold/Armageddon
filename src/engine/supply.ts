import { AREA_BY_ID, IMPERIAL_SUPPLY_AREA_IDS, ORK_SUPPLY_AREA_IDS, PLAYABLE_AREA_IDS } from '../data/map';
import { COUNTER_BY_ID } from '../data/counters';
import {
  cloneState,
  eliminateCounter,
  getCombatUnitsInArea,
  getMobileUnitsInArea,
  hasIntactFortification,
  hasIntactHive,
  nextEventId,
} from './rules';
import { Faction, GameState, TurnEvent } from './types';

/**
 * Returns the set of all playable areaIds that can trace a valid, unbroken supply path
 * back to at least one friendly Supply Area (avoiding impassable Mountains and enemy-occupied areas).
 * Ash Wastes & Equatorial Jungle DO allow supply tracing per 1992 rules.
 */
export function computeSuppliedAreas(state: GameState, faction: Faction): Set<string> {
  const enemy: Faction = faction === 'imperial' ? 'ork' : 'imperial';
  const supplySources = faction === 'imperial' ? IMPERIAL_SUPPLY_AREA_IDS : ORK_SUPPLY_AREA_IDS;

  const supplied = new Set<string>();
  const queue: string[] = [];

  for (const srcId of supplySources) {
    if (getCombatUnitsInArea(state, srcId, enemy).length === 0) {
      supplied.add(srcId);
      queue.push(srcId);
    }
  }

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const area = AREA_BY_ID[cur];
    if (!area) continue;
    for (const n of area.neighbors) {
      if (supplied.has(n.to)) continue;
      const nextArea = AREA_BY_ID[n.to];
      if (!nextArea || nextArea.isImpassable) continue;
      // Enemy combat units block supply lines
      if (getCombatUnitsInArea(state, n.to, enemy).length > 0) continue;
      supplied.add(n.to);
      queue.push(n.to);
    }
  }

  return supplied;
}

/**
 * Returns all areaIds containing mobile/combat units of `faction` that are currently Out of Supply.
 */
export function getOutOfSupplyAreas(state: GameState, faction: Faction): string[] {
  if (faction === 'imperial' && state.segmentBuffs.blockadeRunner) {
    return [];
  }

  const supplied = computeSuppliedAreas(state, faction);
  const oos: string[] = [];

  for (const areaId of PLAYABLE_AREA_IDS) {
    const units = getMobileUnitsInArea(state, areaId, faction);
    if (units.length > 0 && !supplied.has(areaId)) {
      oos.push(areaId);
    }
  }

  return oos;
}

/**
 * Executes the mandatory End-of-Action-Segment Supply Check for `faction`:
 * - Out-of-Supply stacks are eliminated immediately UNLESS stacked with an intact Hive or Fortification.
 * - With Hive OR Fortification: roll 1D6 (1-3 eliminates entire stack; 4-6 survives).
 * - With BOTH Hive AND Fortification: roll 1D6 twice (eliminated only if BOTH rolls are 1-3).
 */
export function performSupplyCheck(
  state: GameState,
  faction: Faction,
  rng: () => number = Math.random
): { state: GameState; events: TurnEvent[] } {
  const next = cloneState(state);
  const events: TurnEvent[] = [];

  if (faction === 'imperial' && next.segmentBuffs.blockadeRunner) {
    events.push({
      id: nextEventId('sup_br'),
      turn: next.turn,
      segment: next.segment,
      faction: 'imperial',
      type: 'SUPPLY_CHECK',
      title: 'Blockade Runner Resupply Active',
      detail: 'All Imperial forces automatically count as In Supply this Action Segment.',
    });
    next.eventLog.push(...events);
    return { state: next, events };
  }

  const oosAreas = getOutOfSupplyAreas(next, faction);
  if (oosAreas.length === 0) {
    events.push({
      id: nextEventId('sup_ok'),
      turn: next.turn,
      segment: next.segment,
      faction,
      type: 'SUPPLY_CHECK',
      title: `${faction === 'imperial' ? 'Imperial' : 'Ork'} Supply Lines Intact`,
      detail: 'All friendly forces traced unbroken supply lines.',
    });
    next.eventLog.push(...events);
    return { state: next, events };
  }

  const rollD6 = () => Math.floor(rng() * 6) + 1;

  for (const areaId of oosAreas) {
    const areaName = AREA_BY_ID[areaId].name;
    const units = getMobileUnitsInArea(next, areaId, faction);
    if (units.length === 0) continue;

    const hasHive = faction === 'imperial' && hasIntactHive(next, areaId);
    const hasFort = faction === 'imperial' && hasIntactFortification(next, areaId);

    let eliminated = true;
    let rollSummary = 'No Hive or Fortification — eliminated immediately!';

    if (hasHive && hasFort) {
      const r1 = rollD6();
      const r2 = rollD6();
      eliminated = r1 <= 3 && r2 <= 3;
      rollSummary = `Hive + Fortification double save: rolled ${r1} & ${r2} (${eliminated ? 'BOTH FAILED' : 'SURVIVED'}).`;
    } else if (hasHive || hasFort) {
      const r1 = rollD6();
      eliminated = r1 <= 3;
      rollSummary = `${hasHive ? 'Hive' : 'Fortification'} supply save: rolled ${r1} (${eliminated ? 'FAILED (1-3)' : 'SURVIVED (4-6)'}).`;
    }

    events.push({
      id: nextEventId('sup_chk'),
      turn: next.turn,
      segment: next.segment,
      faction,
      type: 'SUPPLY_CHECK',
      title: `Out of Supply at ${areaName}`,
      detail: rollSummary,
      areaId,
      counterIds: units.map((u) => u.id),
    });

    if (eliminated) {
      const nonChars = units.filter((u) => !COUNTER_BY_ID[u.id].isCharacter);
      const chars = units.filter((u) => COUNTER_BY_ID[u.id].isCharacter);
      let anySurvived = false;
      for (const u of nonChars) {
        const res = eliminateCounter(next, u.id, events, `Out of Supply at ${areaName}`);
        if (res.flippedSpaceMarine) anySurvived = true;
      }
      if (!anySurvived) {
        for (const ch of chars) {
          eliminateCounter(next, ch.id, events, `Out of Supply at ${areaName}`);
        }
      }
    }
  }

  next.eventLog.push(...events);
  return { state: next, events };
}
