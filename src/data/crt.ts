import { CRTResult, OddsColumn } from '../engine/types';

export const ODDS_COLUMNS: OddsColumn[] = [
  '1:4',
  '1:3',
  '1:2',
  '1:1',
  '2:1',
  '3:1',
  '4:1',
  '5:1',
  '6:1',
  '7:1',
];

/**
 * Exact 1992 Battle for Armageddon Combat Results Table (CRT).
 * Index [roll - 1] (0..5) corresponds to modified 1D6 rolls 1..6 (clamped).
 */
export const CRT_TABLE: Record<OddsColumn, [CRTResult, CRTResult, CRTResult, CRTResult, CRTResult, CRTResult]> = {
  '1:4': ['AE', 'AE', 'AR', 'AR', 'AS', 'AS'],
  '1:3': ['AE', 'AR', 'AR', 'AS', 'AS', 'EX'],
  '1:2': ['AR', 'AR', 'AS', 'AS', 'EX', 'EX'],
  '1:1': ['AR', 'AS', 'AS', 'EX', 'EX', 'DR'],
  '2:1': ['AS', 'AS', 'EX', 'EX', 'DR', 'DW'],
  '3:1': ['AS', 'EX', 'EX', 'DR', 'DW', 'DE'],
  '4:1': ['EX', 'EX', 'DR', 'DW', 'DE', 'DE'],
  '5:1': ['EX', 'DR', 'DW', 'DE', 'DE', 'DE'],
  '6:1': ['DR', 'DW', 'DE', 'DE', 'DE', 'DE'],
  '7:1': ['DW', 'DE', 'DE', 'DE', 'DE', 'DE'],
};

export const CRT_RESULT_INFO: Record<
  CRTResult,
  {
    code: CRTResult;
    name: string;
    shortDesc: string;
    colorClass: string;
    favors: 'attacker' | 'defender' | 'both';
  }
> = {
  AE: {
    code: 'AE',
    name: 'Attacker Eliminated',
    shortDesc: 'All attacking counters are eliminated.',
    colorClass: 'bg-red-700 text-white',
    favors: 'defender',
  },
  AR: {
    code: 'AR',
    name: 'Attacker Routed',
    shortDesc: 'Each attacking stack loses 1 counter; survivors retreat 1 area.',
    colorClass: 'bg-red-600/90 text-white',
    favors: 'defender',
  },
  AS: {
    code: 'AS',
    name: 'Attacker Stopped',
    shortDesc: 'Each attacking stack loses 1 counter; attack halts.',
    colorClass: 'bg-orange-600 text-white',
    favors: 'defender',
  },
  EX: {
    code: 'EX',
    name: 'Exchange',
    shortDesc: 'Both sides lose 1 counter per stack; defenders retreat 1; Move 2+ attackers may advance.',
    colorClass: 'bg-amber-500 text-slate-950',
    favors: 'both',
  },
  DW: {
    code: 'DW',
    name: 'Defender Withdraws',
    shortDesc: 'All defenders retreat 1 area; Move 2+ attackers may advance.',
    colorClass: 'bg-sky-500 text-slate-950',
    favors: 'attacker',
  },
  DR: {
    code: 'DR',
    name: 'Defender Routed',
    shortDesc: 'Defender loses 1 counter & survivors retreat 1 area; Move 2+ attackers may advance.',
    colorClass: 'bg-emerald-500 text-slate-950',
    favors: 'attacker',
  },
  DE: {
    code: 'DE',
    name: 'Defender Eliminated',
    shortDesc: 'All defenders eliminated (Space Marines flip & retreat); Move 2+ attackers may advance.',
    colorClass: 'bg-emerald-600 text-white',
    favors: 'attacker',
  },
};

/**
 * Computes the 1992 Battle for Armageddon odds column from total Attack and Defense.
 * Rulebook: divide larger by smaller and ALWAYS round fractions down in defender's favor!
 * Examples:
 * - 11 ATK vs 4 DEF => 2.75 => 2:1
 * - 4 ATK vs 12 DEF => 1:3
 * - 4 ATK vs 10 DEF => 1:2.5 => rounds in defender's favor to 1:3!
 *   Wait: in 1992 Battle for Armageddon, fractions round DOWN against attacker:
 *   When atk >= def: floor(atk / def) clamped to 1..7 => "N:1".
 *   When atk < def: ceil(def / atk) clamped to 2..4 => "1:N" (so 4 vs 10 is worse than 1:2 => 1:3; 5 vs 10 is exact 1:2).
 *   When def === 0 (e.g. already-retreated units or Smoking Ruins alone): automatically 7:1.
 */
export function calculateOddsColumn(totalAtk: number, totalDef: number): OddsColumn {
  if (totalAtk <= 0) return '1:4';
  if (totalDef <= 0) return '7:1';

  if (totalAtk >= totalDef) {
    const ratio = Math.floor(totalAtk / totalDef);
    if (ratio >= 7) return '7:1';
    return `${ratio}:1` as OddsColumn;
  } else {
    const invRatio = Math.ceil(totalDef / totalAtk);
    if (invRatio >= 4) return '1:4';
    if (invRatio <= 2) return '1:2';
    return `1:${invRatio}` as OddsColumn;
  }
}

/**
 * Clamps modified roll to 1..6 and returns the exact CRT outcome.
 */
export function lookupCRT(odds: OddsColumn, modifiedRoll: number): CRTResult {
  const clamped = Math.max(1, Math.min(6, Math.round(modifiedRoll)));
  return CRT_TABLE[odds][clamped - 1];
}

/**
 * Returns probability distribution over CRT results for a given odds column & net modifier.
 */
export function computeCRTProbabilities(
  odds: OddsColumn,
  netModifier: number
): {
  probabilities: Record<CRTResult, number>;
  outcomesByRoll: { rawRoll: number; modifiedRoll: number; result: CRTResult }[];
} {
  const probabilities: Record<CRTResult, number> = {
    AE: 0,
    AR: 0,
    AS: 0,
    EX: 0,
    DW: 0,
    DR: 0,
    DE: 0,
  };
  const outcomesByRoll: { rawRoll: number; modifiedRoll: number; result: CRTResult }[] = [];

  for (let rawRoll = 1; rawRoll <= 6; rawRoll++) {
    const modifiedRoll = Math.max(1, Math.min(6, rawRoll + netModifier));
    const result = lookupCRT(odds, modifiedRoll);
    probabilities[result] += 1 / 6;
    outcomesByRoll.push({ rawRoll, modifiedRoll, result });
  }

  return { probabilities, outcomesByRoll };
}
