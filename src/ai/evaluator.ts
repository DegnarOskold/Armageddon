import { AREA_BY_ID, IMPERIAL_SUPPLY_AREA_IDS, PLAYABLE_AREA_IDS } from '../data/map';
import { COUNTER_BY_ID, HIVE_IDS, getEffectiveStats } from '../data/counters';
import {
  getCombatUnitsInArea,
  hasIntactFactory,
  hasIntactHive,
  hasYarrick,
} from '../engine/rules';
import { AIDifficulty, CombatPreview, CRTResult, GameState, OrkTribe } from '../engine/types';

// Precompute shortest-path BFS distances between all playable areas
const DIST_CACHE: Record<string, Record<string, number>> = {};

function ensureDistanceCache(): void {
  if (Object.keys(DIST_CACHE).length > 0) return;
  for (const start of PLAYABLE_AREA_IDS) {
    const dist: Record<string, number> = { [start]: 0 };
    const queue = [start];
    while (queue.length > 0) {
      const cur = queue.shift()!;
      const d = dist[cur];
      for (const n of AREA_BY_ID[cur].neighbors) {
        const nextArea = AREA_BY_ID[n.to];
        if (!nextArea || nextArea.isImpassable) continue;
        if (dist[n.to] === undefined) {
          dist[n.to] = d + 1;
          queue.push(n.to);
        }
      }
    }
    DIST_CACHE[start] = dist;
  }
}

export function getAreaDistance(fromId: string, toId: string): number {
  ensureDistanceCache();
  return DIST_CACHE[fromId]?.[toId] ?? 99;
}

/**
 * Returns preferred strategic Hive & Factory targets for each Ork tribe.
 */
export function getTribeTargets(state: GameState, tribe: OrkTribe): string[] {
  // Prioritize intact Hives first, then uncaptured ruined Hives, then Factories
  const intactHiveAreas = HIVE_IDS.map((id) => state.counters[id])
    .filter((c) => c && !c.flipped && AREA_BY_ID[c.location])
    .map((c) => c.location);

  const preferredOrder: Record<OrkTribe, string[]> = {
    evil_sunz: ['helsreach_hive', 'fac_south_palidus', 'tartarus_hive', 'fac_south_central', 'infernus_hive'],
    goffs: ['infernus_hive', 'fac_south_diablo', 'hades_hive', 'fac_central_east', 'acheron_hive'],
    bad_moons: ['hades_hive', 'acheron_hive', 'fac_ne_ash', 'fac_far_ne', 'infernus_hive'],
    warlord: ['infernus_hive', 'hades_hive', 'helsreach_hive', 'acheron_hive', 'tartarus_hive'],
  };

  const base = preferredOrder[tribe];
  // Put intact Hives from this tribe's corridor at the front
  const sorted = [...base].sort((a, b) => {
    const aIntact = intactHiveAreas.includes(a) ? 0 : 1;
    const bIntact = intactHiveAreas.includes(b) ? 0 : 1;
    return aIntact - bIntact;
  });
  return sorted;
}

/**
 * Computes Expected Value of an Ork attack preview for the AI.
 * Higher score = more desirable attack.
 */
export function scoreOrkCombatPreview(
  state: GameState,
  preview: CombatPreview,
  difficulty: AIDifficulty
): number {
  const defArea = preview.defenderAreaId;
  const isHive = hasIntactHive(state, defArea);
  const isFactory = hasIntactFactory(state, defArea);
  const yarrickHere = hasYarrick(state, defArea);

  const defenders = getCombatUnitsInArea(state, defArea, 'imperial');
  const defValue = defenders.reduce((sum, u) => {
    const d = COUNTER_BY_ID[u.id];
    const s = getEffectiveStats(d, u.flipped);
    return sum + s.atk + s.def + (d.isSpaceMarine ? 6 : 0) + (d.category === 'titan' ? 6 : 0);
  }, 0);

  // Base CRT outcome utility for Orks
  const outcomeValue: Record<CRTResult, number> = {
    DE: 22 + defValue * 0.6 + (isHive ? 18 : isFactory ? 8 : 0),
    DR: 13 + (isHive && !yarrickHere ? 14 : isFactory && !yarrickHere ? 6 : 2),
    DW: 8 + (isHive && !yarrickHere ? 12 : isFactory && !yarrickHere ? 5 : 0),
    EX: (isHive && !yarrickHere ? 10 : isFactory && !yarrickHere ? 4 : 1) - (preview.attackerAreaIds.length - 1) * 2,
    AS: -7 - (preview.attackerAreaIds.length - 1) * 3,
    AR: -12 - (preview.attackerAreaIds.length - 1) * 3,
    AE: -28 - preview.attackerAreaIds.length * 6,
  };

  let ev = 0;
  for (const [res, prob] of Object.entries(preview.probabilities) as [CRTResult, number][]) {
    ev += prob * outcomeValue[res];
  }

  // Ghazghkull reroll substantially improves EV when bad rolls exist!
  if (preview.hasReroll && preview.rerollOwner === 'ghazghkull') {
    const badProb = preview.probabilities.AE + preview.probabilities.AR + preview.probabilities.AS;
    if (badProb > 0) {
      ev += badProb * 7;
    }
    // Protect Ghazghkull from suicide attacks on Warboss/Ghazghkull difficulties
    if (difficulty !== 'skirmish' && preview.probabilities.AE > 0.01) {
      ev -= 35 * preview.probabilities.AE;
    }
  }

  // On Brutal Ghazghkull, love hitting Hives & Imperial Supply Areas even at slight risk
  if (difficulty === 'ghazghkull') {
    if (isHive && !yarrickHere) ev += 4;
    if (IMPERIAL_SUPPLY_AREA_IDS.includes(defArea)) ev += 3;
  }

  return ev;
}

/**
 * Scores a candidate destination area for an Ork unit moving during the Ork Movement Phase.
 */
export function scoreOrkMoveDestination(
  state: GameState,
  counterId: string,
  destAreaId: string,
  difficulty: AIDifficulty
): number {
  const def = COUNTER_BY_ID[counterId];
  const tribe: OrkTribe = def.tribe ?? 'goffs';
  const targets = getTribeTargets(state, tribe);
  const primaryTarget = targets[0] ?? 'hades_hive';

  const distToPrimary = getAreaDistance(destAreaId, primaryTarget);
  const minDistToAnyHive = Math.min(...targets.slice(0, 3).map((t) => getAreaDistance(destAreaId, t)));

  // Lower distance = much higher score
  let score = (12 - distToPrimary) * 10 + (12 - minDistToAnyHive) * 4;

  // Prefer advancing south (higher Y coordinate) out of Northern Ork Staging
  score += AREA_BY_ID[destAreaId].centroid[1] * 0.025;

  // Bonus for being adjacent to an Imperial stack (ready to attack!)
  const area = AREA_BY_ID[destAreaId];
  const adjEnemies = area.neighbors.filter(
    (n) => getCombatUnitsInArea(state, n.to, 'imperial').length > 0
  );
  if (adjEnemies.length > 0) {
    score += 12;
    // Prefer non-river approach to an enemy Hive if possible!
    const nonRiverEnemy = adjEnemies.some((n) => !n.isRiver);
    if (nonRiverEnemy && difficulty !== 'skirmish') {
      score += 6;
    }
  }

  // Bonus for stacking with friendly Ork units of the same tribe (building strong 2-3 counter assault stacks)
  const friendsHere = getCombatUnitsInArea(state, destAreaId, 'ork');
  if (friendsHere.length === 1) score += 7;
  if (friendsHere.length === 2) score += 5;

  // Ghazghkull wants to accompany the strongest frontline Ork assault stack!
  if (counterId === 'ork_ghazghkull') {
    const friendAtk = friendsHere.reduce((s, f) => s + COUNTER_BY_ID[f.id].atk, 0);
    score += friendAtk * 1.8;
    if (friendsHere.length === 0) score -= 40; // Never leave Ghazghkull alone!
  }

  // On Brutal Ghazghkull, fast units (Move 3-4) get bonus for flanking behind enemy frontlines to cut supply
  if (difficulty === 'ghazghkull' && def.mov >= 3) {
    const distToSupply = Math.min(
      ...IMPERIAL_SUPPLY_AREA_IDS.map((s) => getAreaDistance(destAreaId, s))
    );
    score += (10 - distToSupply) * 2.5;
  }

  // Slight penalty for ending in Ash Wastes / Jungle unless adjacent to target
  if (
    (area.terrain === 'ash_waste' || area.terrain === 'jungle') &&
    adjEnemies.length === 0 &&
    !area.isOrkTerritory
  ) {
    score -= 3;
  }

  return score;
}
