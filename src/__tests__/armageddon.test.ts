import { describe, it, expect } from 'vitest';
import { ALL_COUNTERS, COUNTER_BY_ID, HIVE_IDS, FACTORY_IDS } from '../data/counters';
import { STRATEGY_CARDS, SPECIAL_CARDS } from '../data/cards';
import {
  AREA_BY_ID,
  IMPERIAL_BORDER_AREA_IDS,
  IMPERIAL_SUPPLY_AREA_IDS,
  MAP_AREAS,
  ORK_BORDER_SEGMENTS,
  ORK_SUPPLY_AREA_IDS,
  ORK_TERRITORY_AREA_IDS,
  PLAYABLE_AREA_IDS,
  isRiverBetween,
} from '../data/map';
import { calculateOddsColumn, lookupCRT } from '../data/crt';
import {
  autoFillRemainingFreeSetup,
  createCampaignState,
  finishFreeSetup,
  getFreeSetupTrayCounterIds,
  getLegalFreeSetupAreas,
  placeFreeSetupCounter,
  unplaceFreeSetupCounter,
} from '../data/setup';
import { TUTORIAL_SCENARIOS } from '../data/tutorials';
import { MARTIAL_SOUNDTRACKS } from '../audio/soundtracks';
import {
  canCounterEnterArea,
  getAreaOrkTribe,
  getCombatUnitsInArea,
  getLegalMoveDestinations,
  getStackingCount,
  hasIntactFortification,
  hasIntactHive,
  hasSmokingRuins,
  moveCounters,
  previewCombat,
  recalculateBuildPoints,
  resolveCombat,
} from '../engine/rules';
import { computeSuppliedAreas, getOutOfSupplyAreas, performSupplyCheck } from '../engine/supply';
import {
  advanceProductionTrack,
  cancelImperialPurchase,
  getAvailableImperialBuildPoints,
  getOrkRebuildAllowance,
  purchaseImperialUnit,
  triggerTurn3SpaceMarineArrival,
} from '../engine/production';
import { playSpecialCard } from '../engine/specialCards';
import {
  advancePhaseOrSegment,
  commitStrategyCards,
  evaluateVictoryAndNextTurn,
} from '../engine/gameLoop';
import { chooseOrkStrategyCards, executeOrkActionSegment } from '../ai/orkAI';
import { AIDifficulty, GameState } from '../engine/types';

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

describe('1992 Battle for Armageddon — Base Box & Authentic Map Integrity', () => {
  it('contains exact 145 base-box counters (70 Imperial + 17 Structures/Markers + 58 Orks)', () => {
    expect(ALL_COUNTERS.length).toBe(145);

    const uniqueIds = new Set(ALL_COUNTERS.map((c) => c.id));
    expect(uniqueIds.size).toBe(145);

    const structuresAndMarkers = ALL_COUNTERS.filter(
      (c) => c.isHive || c.isFactory || c.isMarker
    );
    const imperialNonStruct = ALL_COUNTERS.filter(
      (c) => c.faction === 'imperial' && !c.isHive && !c.isFactory
    );
    const orks = ALL_COUNTERS.filter((c) => c.faction === 'ork');

    expect(imperialNonStruct.length).toBe(70);
    expect(structuresAndMarkers.length).toBe(17);
    expect(orks.length).toBe(58);
    expect(HIVE_IDS.length).toBe(5);
    expect(FACTORY_IDS.length).toBe(10);

    expect(orks.filter((o) => o.tribe === 'warlord').length).toBe(1);
    expect(orks.filter((o) => o.tribe === 'goffs').length).toBe(19);
    expect(orks.filter((o) => o.tribe === 'evil_sunz').length).toBe(19);
    expect(orks.filter((o) => o.tribe === 'bad_moons').length).toBe(19);
  });

  it('contains exact 24 cards (12 Strategy + 12 Special)', () => {
    expect(STRATEGY_CARDS.length).toBe(12);
    expect(STRATEGY_CARDS.filter((c) => c.faction === 'imperial').length).toBe(6);
    expect(STRATEGY_CARDS.filter((c) => c.faction === 'ork').length).toBe(6);

    expect(SPECIAL_CARDS.length).toBe(12);
    expect(SPECIAL_CARDS.filter((c) => c.faction === 'imperial').length).toBe(6);
    expect(SPECIAL_CARDS.filter((c) => c.faction === 'ork').length).toBe(6);
  });

  it('verifies authentic 83-zone calibrated 1992 Armageddon Secundus planar topology, landmarks, and 20 BP', () => {
    expect(MAP_AREAS.length).toBe(83);
    expect(ORK_SUPPLY_AREA_IDS.length).toBe(6);
    expect(IMPERIAL_SUPPLY_AREA_IDS.length).toBe(5);
    expect(ORK_TERRITORY_AREA_IDS.length).toBe(16);
    expect(IMPERIAL_BORDER_AREA_IDS.length).toBe(6);
    expect(ORK_BORDER_SEGMENTS.length).toBeGreaterThanOrEqual(6);
    expect(MAP_AREAS.filter((a) => a.terrain === 'mountain').length).toBe(2);
    expect(MAP_AREAS.filter((a) => a.terrain === 'ash_waste').length).toBe(13);
    expect(MAP_AREAS.filter((a) => a.terrain === 'jungle').length).toBe(6);

    const state = createCampaignState('warboss', createRng(42));
    expect(state.buildPoints).toBe(20);
    expect(recalculateBuildPoints(state)).toBe(20);

    // Every Hive & Factory sits on a valid map area
    for (const id of [...HIVE_IDS, ...FACTORY_IDS]) {
      expect(AREA_BY_ID[state.counters[id].location]).toBeDefined();
    }

    // Verify 100% symmetric adjacency & bidirectional river consistency
    for (const area of MAP_AREAS) {
      for (const n of area.neighbors) {
        const other = AREA_BY_ID[n.to];
        expect(other).toBeDefined();
        const back = other.neighbors.find((x) => x.to === area.id);
        expect(back).toBeDefined();
        expect(Boolean(back?.isRiver)).toBe(Boolean(n.isRiver));
      }
    }

    // Verify zero isolated playable regions
    const visited = new Set<string>(['helsreach_hive']);
    const q = ['helsreach_hive'];
    while (q.length > 0) {
      const cur = q.shift()!;
      for (const n of AREA_BY_ID[cur].neighbors) {
        if (!AREA_BY_ID[n.to].isImpassable && !visited.has(n.to)) {
          visited.add(n.to);
          q.push(n.to);
        }
      }
    }
    expect(visited.size).toBe(PLAYABLE_AREA_IDS.length);

    // Verify all starting stacks satisfy <= 3 normal counters & zero Ork tribe mixing
    for (const areaId of PLAYABLE_AREA_IDS) {
      expect(getStackingCount(state, areaId, 'imperial')).toBeLessThanOrEqual(3);
      expect(getStackingCount(state, areaId, 'ork')).toBeLessThanOrEqual(3);
      const orkTribes = new Set(
        getCombatUnitsInArea(state, areaId, 'ork')
          .map((c) => COUNTER_BY_ID[c.id].tribe)
          .filter((t) => t && t !== 'warlord')
      );
      expect(orkTribes.size).toBeLessThanOrEqual(1);
    }

    // Verify all initial Imperial & Ork forces begin In Supply!
    expect(getOutOfSupplyAreas(state, 'imperial')).toEqual([]);
    expect(getOutOfSupplyAreas(state, 'ork')).toEqual([]);
  });
});

describe('1992 Battle for Armageddon — Core Rules Engine', () => {
  it('enforces First Turn Surprise (Ork auto-initiative, +1 Ork attack, halved Imperial BP)', () => {
    const rng = createRng(100);
    const state = createCampaignState('warboss', rng);
    expect(getAvailableImperialBuildPoints(state)).toBe(10);

    const afterStrat = commitStrategyCards(
      state,
      ['imp_assault', 'imp_consolidate'],
      ['ork_assault', 'ork_breakthrough'],
      rng
    );
    expect(afterStrat.initiativeWinner).toBe('ork');
    expect(afterStrat.activeFaction).toBe('ork');

    // ork_w4 (Goffs + Ghazghkull) borders imp_b3 (Imperial border)!
    const orkPreview = previewCombat(afterStrat, ['ork_w4'], 'imp_b3', 'ork');
    expect(orkPreview).not.toBeNull();
    expect(orkPreview?.modifiers.some((m) => m.label.includes('Turn 1 Surprise') && m.value === 1)).toBe(
      true
    );

    const impPreview = previewCombat(afterStrat, ['imp_b3'], 'ork_w4', 'imperial');
    expect(impPreview).not.toBeNull();
    expect(impPreview?.modifiers.some((m) => m.label.includes('Turn 1 Surprise'))).toBe(false);
  });

  it('computes exact CRT odds rounding down & applies River -1 only when all attackers cross', () => {
    expect(calculateOddsColumn(11, 4)).toBe('2:1');
    expect(calculateOddsColumn(4, 12)).toBe('1:3');
    expect(calculateOddsColumn(4, 10)).toBe('1:3');
    expect(calculateOddsColumn(5, 10)).toBe('1:2');
    expect(calculateOddsColumn(10, 0)).toBe('7:1');
    expect(lookupCRT('3:1', 6)).toBe('DE');
    expect(lookupCRT('1:4', 1)).toBe('AE');
    expect(lookupCRT('7:1', 1)).toBe('DW');

    // Authentic 1992 River Stygies check: stygies_central_mid -> fac_south_palidus IS across River Stygies,
    // while infernus_south -> fac_south_palidus is NOT!
    expect(isRiverBetween('stygies_central_mid', 'fac_south_palidus')).toBe(true);
    expect(isRiverBetween('infernus_south', 'fac_south_palidus')).toBe(false);
    // Authentic River Eumendies check: ash_ne_nw -> hades_hive IS across River Eumendies,
    // while eum_coast_1 -> hades_hive is NOT!
    expect(isRiverBetween('ash_ne_nw', 'hades_hive')).toBe(true);
    expect(isRiverBetween('eum_coast_1', 'hades_hive')).toBe(false);

    const state = createCampaignState('warboss', createRng(7));
    state.turn = 2;
    state.activeFaction = 'ork';
    state.counters['imp_fort_1'].location = 'fac_south_palidus';
    state.counters['imp_guard_1'].location = 'fac_south_palidus';
    state.counters['ork_goff_boyz_1'].location = 'stygies_central_mid';
    state.counters['ork_goff_boyz_2'].location = 'infernus_south';

    const riverOnly = previewCombat(state, ['stygies_central_mid'], 'fac_south_palidus', 'ork');
    expect(riverOnly?.allAcrossRiver).toBe(true);
    expect(riverOnly?.modifiers.some((m) => m.value === -1)).toBe(true);

    const mixed = previewCombat(
      state,
      ['stygies_central_mid', 'infernus_south'],
      'fac_south_palidus',
      'ork'
    );
    expect(mixed?.allAcrossRiver).toBe(false);
    expect(mixed?.modifiers.some((m) => m.value === -1)).toBe(false);
    expect(mixed?.fortificationMultiplier).toBe(2);
  });

  it('enforces Ash Waste halt, Ork tribe separation, and Yarrick no-retreat saving Hades Hive & Fortification', () => {
    const state = createCampaignState('warboss', createRng(12));
    state.turn = 2;

    // 1. Rough Riders (Move 3) halt immediately upon entering Palidus South Ash Waste
    state.counters['imp_rr_1'].location = 'fac_south_palidus';
    const moved = moveCounters(state, ['imp_rr_1'], 'ash_palidus_s');
    expect(moved).not.toBeNull();
    expect(moved!.state.counters['imp_rr_1'].stoppedInDifficultTerrain).toBe(true);
    expect(Object.keys(getLegalMoveDestinations(moved!.state, ['imp_rr_1'])).length).toBe(0);

    // 2. Ork Tribe separation blocks Evil Sunz entering Goff area, while Ghazghkull CAN
    expect(canCounterEnterArea(state, 'ork_sunz_bike_1', 'ork_w4', true)).toBe(false);
    expect(getAreaOrkTribe(state, 'ork_w4')).toBe('goffs');
    expect(canCounterEnterArea(state, 'ork_ghazghkull', 'ork_w7', true)).toBe(true);

    // 3. Yarrick saves Hades Hive + Fortification from DW retreat!
    state.activeFaction = 'ork';
    state.counters['imp_hdf_1'].location = 'pool';
    state.counters['imp_guard_7'].location = 'pool';
    state.counters['imp_gang_1'].location = 'pool';
    // Hades now has Hive (2) * Fort (2) = 4 DEF + Yarrick!
    state.counters['ork_goff_gargant_1'].location = 'eum_coast_1'; // 8 (land approach to Hades!)
    state.counters['ork_goff_gargant_2'].location = 'eum_coast_1'; // 7
    state.counters['ork_goff_nobz_1'].location = 'eum_coast_1'; // 6 => 21 vs 4 => 5:1, roll 3 = DW!
    const dwRes = resolveCombat(state, ['eum_coast_1'], 'hades_hive', {
      fixedRoll: 3,
      useReroll: false,
      autoResolveChoices: true,
    });
    expect(dwRes?.result).toBe('DW');
    expect(hasIntactHive(dwRes!.state, 'hades_hive')).toBe(true);
    expect(hasIntactFortification(dwRes!.state, 'hades_hive')).toBe(true);
    expect(dwRes!.state.buildPoints).toBe(20);
  });

  it('flips Space Marine Chapters to Detachment on 1st elimination and retreats on DE', () => {
    let state = createCampaignState('warboss', createRng(55));
    state = triggerTurn3SpaceMarineArrival(state);
    expect(state.counters['imp_sm_blood_angels'].location).toBe('ready');
    expect(state.counters['imp_dante'].location).toBe('ready');

    state.activeFaction = 'ork';
    state.turn = 3;
    // Place Blood Angels alone at imp_b3 (remove border units/fort)
    state.counters['imp_fort_3'].location = 'pool';
    state.counters['imp_titan_1'].location = 'pool';
    state.counters['imp_tank_1'].location = 'pool';
    state.counters['imp_guard_3'].location = 'pool';
    state.counters['imp_sm_blood_angels'].location = 'imp_b3';

    // Put heavy Goff stacks in ork_w4 (8+6+6=20) & ash_palidus_w (7+6+6=19) — both adjacent to imp_b3 (ash_palidus_w is land!) => 39 vs 7 = 5:1, roll 5 = DE!
    Object.values(state.counters).forEach((c) => {
      if (c.location === 'ash_palidus_w') c.location = 'pool';
    });
    state.counters['ork_goff_gargant_2'].location = 'ash_palidus_w';
    state.counters['ork_goff_nobz_2'].location = 'ash_palidus_w';
    state.counters['ork_goff_heavy_2'].location = 'ash_palidus_w';

    const res1 = resolveCombat(state, ['ork_w4', 'ash_palidus_w'], 'imp_b3', {
      fixedRoll: 5,
      useReroll: false,
      autoResolveChoices: true,
    });
    expect(res1?.result).toBe('DE');
    expect(res1!.state.counters['imp_sm_blood_angels'].flipped).toBe(true);
    expect(res1!.state.counters['imp_sm_blood_angels'].location).not.toBe('eliminated');
    expect(res1!.state.counters['imp_sm_blood_angels'].location).not.toBe('imp_b3');
  });

  it('executes Production Track shifts, Pre-Commit Build Cancel, Supply OOS double saves at Hades, and Reconstruction', () => {
    let state = createCampaignState('warboss', createRng(77));
    state.turn = 2;
    state.buildPointsRemainingThisPhase = 20;

    // Return a Fortification to pool so we can buy it cleanly
    state.counters['imp_fort_1'].location = 'pool';
    state = purchaseImperialUnit(state, 'imp_fort_1')!;
    state = purchaseImperialUnit(state, 'imp_tank_3')!;
    expect(state.buildPointsRemainingThisPhase).toBe(15);
    expect(state.purchasedThisBuildPhase).toEqual(['imp_fort_1', 'imp_tank_3']);

    // Cancel mistaken purchase before committing -> full BP refund!
    state = cancelImperialPurchase(state, 'imp_tank_3')!;
    expect(state.buildPointsRemainingThisPhase).toBe(18);
    expect(state.counters['imp_tank_3'].location).toBe('pool');
    expect(state.purchasedThisBuildPhase).toEqual(['imp_fort_1']);

    // Re-buy tank and commit track shift
    state = purchaseImperialUnit(state, 'imp_tank_3')!;
    expect(state.buildPointsRemainingThisPhase).toBe(15);
    expect(state.counters['imp_fort_1'].location).toBe('box1');
    expect(state.counters['imp_tank_3'].location).toBe('box3');

    state = advanceProductionTrack(state);
    expect(state.counters['imp_fort_1'].location).toBe('ready');
    expect(state.counters['imp_tank_3'].location).toBe('box2');
    expect(state.purchasedThisBuildPhase).toEqual([]);
    // Cannot cancel after committing/advancing track!
    expect(cancelImperialPurchase(state, 'imp_fort_1')).toBeNull();

    // Supply Check test: isolate Hades Hive by blocking all 3 of its land/river approaches!
    state.counters['ork_goff_boyz_1'].location = 'hades_west';
    state.counters['ork_goff_boyz_2'].location = 'ash_ne_nw';
    state.counters['ork_goff_boyz_3'].location = 'eum_coast_1';

    const supplied = computeSuppliedAreas(state, 'imperial');
    expect(supplied.has('hades_hive')).toBe(false);
    expect(getOutOfSupplyAreas(state, 'imperial')).toContain('hades_hive');

    // Hades has Hive + Fortification -> survives OOS with rng returning 0.8 (roll 5)
    const supSurvived = performSupplyCheck(state, 'imperial', () => 0.8);
    expect(supSurvived.state.counters['imp_guard_7'].location).toBe('hades_hive');

    // Reconstruction restores a Smoking Ruin Hive and +2 BP!
    const recState = createCampaignState('warboss', createRng(99));
    recState.segment = 'action_1';
    recState.activeFaction = 'imperial';
    recState.currentPhase = 'movement';
    recState.counters['struct_hive_hades'].flipped = true;
    recState.buildPoints = 18;
    recState.imperialSpecialHand = ['imp_reconstruction'];
    expect(hasSmokingRuins(recState, 'hades_hive')).not.toBeNull();
    const afterRec = playSpecialCard(recState, 'imperial', 'imp_reconstruction', {
      targetAreaId: 'hades_hive',
    });
    expect(afterRec).not.toBeNull();
    expect(hasSmokingRuins(afterRec!.state, 'hades_hive')).toBeNull();
    expect(afterRec!.state.buildPoints).toBe(20);
  });

  it('supports Free Setup Phase (manual place, pickup, HDF hive constraint, auto-fill, and finish)', () => {
    let state = createCampaignState('warboss', createRng(123), 'free');
    expect(state.segment).toBe('setup');
    expect(getFreeSetupTrayCounterIds(state).length).toBe(30);

    // Hive Defence Force can ONLY deploy on intact Hives (5 areas)
    const hdfAreas = getLegalFreeSetupAreas(state, 'imp_hdf_1');
    expect(hdfAreas.length).toBe(5);
    expect(hdfAreas).toContain('hades_hive');
    expect(hdfAreas).not.toContain('imp_b1');

    // Place & pick up back to tray
    state = placeFreeSetupCounter(state, 'imp_yarrick', 'helsreach_hive')!;
    expect(state.counters['imp_yarrick'].location).toBe('helsreach_hive');
    expect(getFreeSetupTrayCounterIds(state).length).toBe(29);

    state = unplaceFreeSetupCounter(state, 'imp_yarrick')!;
    expect(state.counters['imp_yarrick'].location).toBe('setup_tray');
    expect(getFreeSetupTrayCounterIds(state).length).toBe(30);

    // Cannot finish until all 30 units placed
    expect(finishFreeSetup(state)).toBeNull();

    // Auto-fill remaining & finish -> transitions cleanly to Turn 1 Strategy Segment!
    state = autoFillRemainingFreeSetup(state);
    expect(getFreeSetupTrayCounterIds(state).length).toBe(0);
    const ready = finishFreeSetup(state)!;
    expect(ready.segment).toBe('strategy');
  });

  it('evaluates Ork Victory (3+ Hives), Imperial Victory (5 Hives + Ghazghkull dead), and Turn 8 Draw', () => {
    const orkWinState = createCampaignState('warboss', createRng(1));
    ['struct_hive_hades', 'struct_hive_infernus', 'struct_hive_helsreach'].forEach((hId, idx) => {
      orkWinState.counters[hId].flipped = true;
      const areaId = orkWinState.counters[hId].location;
      orkWinState.counters[`ork_goff_boyz_${idx + 1}`].location = areaId;
    });
    expect(getOrkRebuildAllowance(orkWinState)).toBe(1);
    expect(evaluateVictoryAndNextTurn(orkWinState, createRng(1)).winner).toBe('ork');

    const impWinState = createCampaignState('warboss', createRng(2));
    impWinState.counters['ork_ghazghkull'].location = 'eliminated';
    expect(evaluateVictoryAndNextTurn(impWinState, createRng(2)).winner).toBe('imperial');

    const drawState = createCampaignState('warboss', createRng(3));
    drawState.turn = 8;
    expect(evaluateVictoryAndNextTurn(drawState, createRng(3)).winner).toBe('draw');
  });
});

describe('Tutorials & 8 Looping Martial Soundtracks', () => {
  it('validates all 5 standalone one-off Tutorial Scenarios on the authentic 1992 board', () => {
    expect(TUTORIAL_SCENARIOS.length).toBe(5);
    for (const tut of TUTORIAL_SCENARIOS) {
      const s = tut.createInitialState();
      expect(s.mode).toBe('tutorial');
      expect(s.tutorialId).toBe(tut.id);
      expect(tut.steps.length).toBeGreaterThanOrEqual(2);
      for (const areaId of PLAYABLE_AREA_IDS) {
        expect(getStackingCount(s, areaId, 'imperial')).toBeLessThanOrEqual(3);
        expect(getStackingCount(s, areaId, 'ork')).toBeLessThanOrEqual(3);
      }
    }

    const les1 = TUTORIAL_SCENARIOS[0];
    let s1 = les1.createInitialState();
    expect(les1.steps[0].checkCompleted(s1)).toBe(false);
    s1 = moveCounters(s1, ['imp_rr_1'], 'ash_palidus_s')!.state;
    expect(les1.steps[0].checkCompleted(s1)).toBe(true);
    s1 = moveCounters(s1, ['imp_guard_1'], 'helsreach_hive')!.state;
    expect(les1.steps[1].checkCompleted(s1)).toBe(true);
  });

  it('registers all 8 distinct looping dramatic martial soundtracks with valid loop data', () => {
    expect(MARTIAL_SOUNDTRACKS.length).toBe(8);
    expect(new Set(MARTIAL_SOUNDTRACKS.map((t) => t.id)).size).toBe(8);
    for (const track of MARTIAL_SOUNDTRACKS) {
      expect(track.bpm).toBeGreaterThanOrEqual(80);
      expect(track.steps).toBe(32);
      expect(track.brassLead.length).toBe(32);
    }
  });
});

describe('Ork Heuristic AI — 20 Full 8-Turn Simulation Smoke Tests on Authentic 83-Zone Board', () => {
  it('completes 20 full games across all 3 difficulties with zero illegal stacks or tribe mixing', () => {
    const difficulties: AIDifficulty[] = ['skirmish', 'warboss', 'ghazghkull'];

    for (let gameIdx = 0; gameIdx < 20; gameIdx++) {
      const diff = difficulties[gameIdx % difficulties.length];
      const rng = createRng(2000 + gameIdx * 41);
      let state: GameState = createCampaignState(diff, rng);

      let safetySteps = 0;
      while (state.segment !== 'game_over' && safetySteps < 120) {
        safetySteps++;

        if (state.segment === 'strategy') {
          const orkCards = chooseOrkStrategyCards(state, rng);
          state = commitStrategyCards(state, ['imp_reinforce', 'imp_assault'], orkCards, rng);
        } else if (state.activeFaction === 'ork') {
          const res = executeOrkActionSegment(state, rng);
          state = res.state;
        } else {
          if (state.currentPhase === 'build' && !state.hasShiftedProductionThisPhase) {
            const availUnit = Object.values(state.counters).find(
              (c) => c.location === 'pool' && COUNTER_BY_ID[c.id].category === 'guard'
            );
            if (availUnit && state.buildPointsRemainingThisPhase >= 2) {
              state = purchaseImperialUnit(state, availUnit.id) ?? state;
            }
            state = advanceProductionTrack(state);
          }
          state = advancePhaseOrSegment(state, rng).state;
        }

        for (const areaId of PLAYABLE_AREA_IDS) {
          expect(getStackingCount(state, areaId, 'ork')).toBeLessThanOrEqual(3);
          const tribes = new Set(
            getCombatUnitsInArea(state, areaId, 'ork')
              .map((c) => COUNTER_BY_ID[c.id].tribe)
              .filter((t) => t && t !== 'warlord')
          );
          expect(tribes.size).toBeLessThanOrEqual(1);
        }
      }

      expect(state.segment).toBe('game_over');
      expect(['imperial', 'ork', 'draw']).toContain(state.winner);
    }
  }, 30000);
});
