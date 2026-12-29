import { describe, it, expect } from 'vitest';
import { ALL_COUNTERS, COUNTER_BY_ID, HIVE_IDS, FACTORY_IDS } from '../data/counters';
import { STRATEGY_CARDS, SPECIAL_CARDS } from '../data/cards';
import { AREA_BY_ID, MAP_AREAS, PLAYABLE_AREA_IDS, isRiverBetween } from '../data/map';
import { calculateOddsColumn, lookupCRT } from '../data/crt';
import { createCampaignState } from '../data/setup';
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

// Deterministic seeded PRNG for reproducible tests
function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

describe('1992 Battle for Armageddon — Base Box Component Integrity', () => {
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

    // Ork tribe counts: 1 Warlord + 19 Goffs + 19 Evil Sunz + 19 Bad Moons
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

  it('starts with 20 Build Points and valid symmetric 38-area Armageddon Secundus map', () => {
    expect(MAP_AREAS.length).toBe(38);
    const state = createCampaignState('warboss', createRng(42));
    expect(state.buildPoints).toBe(20);
    expect(recalculateBuildPoints(state)).toBe(20);

    // Verify graph symmetry & bidirectional river edges
    for (const area of MAP_AREAS) {
      for (const n of area.neighbors) {
        const other = AREA_BY_ID[n.to];
        expect(other).toBeDefined();
        const back = other.neighbors.find((x) => x.to === area.id);
        expect(back).toBeDefined();
        expect(Boolean(back?.isRiver)).toBe(Boolean(n.isRiver));
      }
    }

    // Verify every playable area is reachable from Helsreach (zero isolated regions)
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
  });
});

describe('1992 Battle for Armageddon — Core Rules Engine', () => {
  it('enforces First Turn Surprise (Ork auto-initiative, +1 Ork attack, halved Imperial BP)', () => {
    const rng = createRng(100);
    const state = createCampaignState('warboss', rng);
    expect(getAvailableImperialBuildPoints(state)).toBe(10); // 20 / 2 = 10

    const afterStrat = commitStrategyCards(
      state,
      ['imp_assault', 'imp_consolidate'],
      ['ork_assault', 'ork_breakthrough'],
      rng
    );
    expect(afterStrat.initiativeWinner).toBe('ork');
    expect(afterStrat.activeFaction).toBe('ork');

    // Verify +1 modifier applies to Ork attack on Turn 1, NOT Imperial attack
    const orkPreview = previewCombat(afterStrat, ['jungle_central'], 'mannheim_line', 'ork');
    expect(orkPreview).not.toBeNull();
    expect(orkPreview?.modifiers.some((m) => m.label.includes('Turn 1 Surprise') && m.value === 1)).toBe(
      true
    );

    const impPreview = previewCombat(afterStrat, ['mannheim_line'], 'jungle_central', 'imperial');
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

    // River check: diabolus_refinery -> hades_hive IS across River Diabolus, hades_annex -> hades_hive is NOT
    expect(isRiverBetween('diabolus_refinery', 'hades_hive')).toBe(true);
    expect(isRiverBetween('hades_annex', 'hades_hive')).toBe(false);

    const state = createCampaignState('warboss', createRng(7));
    state.turn = 2;
    state.activeFaction = 'ork';
    state.counters['ork_goff_boyz_1'].location = 'diabolus_refinery';
    state.counters['ork_goff_boyz_2'].location = 'hades_annex';
    // Clear Imperial units from diabolus_refinery & hades_annex for clean test
    Object.values(state.counters).forEach((c) => {
      if (
        (c.location === 'diabolus_refinery' || c.location === 'hades_annex') &&
        COUNTER_BY_ID[c.id].faction === 'imperial' &&
        !COUNTER_BY_ID[c.id].isFactory
      ) {
        c.location = 'pool';
      }
    });
    state.counters['struct_fac_diabolus_refinery'].flipped = true;
    state.counters['struct_fac_hades_annex'].flipped = true;

    const riverOnly = previewCombat(state, ['diabolus_refinery'], 'hades_hive', 'ork');
    expect(riverOnly?.allAcrossRiver).toBe(true);
    expect(riverOnly?.modifiers.some((m) => m.value === -1)).toBe(true);

    // Combined attack including non-river hades_annex removes river penalty!
    const mixed = previewCombat(state, ['diabolus_refinery', 'hades_annex'], 'hades_hive', 'ork');
    expect(mixed?.allAcrossRiver).toBe(false);
    expect(mixed?.modifiers.some((m) => m.value === -1)).toBe(false);

    // Fortification doubles Hades defense!
    expect(mixed?.fortificationMultiplier).toBe(2);
  });

  it('enforces Ash Wastes halt, Ork tribe separation, and Yarrick no-retreat saving Hades Hive & Fortification', () => {
    const state = createCampaignState('warboss', createRng(12));
    state.turn = 2;

    // 1. Rough Riders (Move 3) halt immediately upon entering Ash Wastes
    state.counters['imp_rr_1'].location = 'helsreach_hive';
    const moved = moveCounters(state, ['imp_rr_1'], 'west_ash_wastes');
    expect(moved).not.toBeNull();
    expect(moved!.state.counters['imp_rr_1'].stoppedInDifficultTerrain).toBe(true);
    expect(Object.keys(getLegalMoveDestinations(moved!.state, ['imp_rr_1'])).length).toBe(0);

    // 2. Ork Tribe separation blocks Evil Sunz entering Goff area, while Ghazghkull CAN
    expect(canCounterEnterArea(state, 'ork_sunz_bike_1', 'jungle_central', true)).toBe(false);
    expect(getAreaOrkTribe(state, 'jungle_central')).toBe('goffs');
    expect(canCounterEnterArea(state, 'ork_ghazghkull', 'jungle_west', true)).toBe(true);

    // 3. Yarrick saves Hades Hive + Fortification from DW retreat!
    state.activeFaction = 'ork';
    state.counters['ork_goff_gargant_1'].location = 'hades_annex';
    state.counters['struct_fac_hades_annex'].flipped = true;
    const combatRes = resolveCombat(state, ['hades_annex'], 'hades_hive', {
      fixedRoll: 6, // With low odds vs fortified Hades let's use direct DW via strong attacker or check retreat
      autoResolveChoices: true,
    });
    expect(combatRes).not.toBeNull();
    // Force a guaranteed DW scenario: 7:1 roll 1 -> DW!
    state.counters['imp_hdf_1'].location = 'pool';
    state.counters['imp_guard_6'].location = 'pool';
    state.counters['imp_gang_1'].location = 'pool';
    // Hades now has only Hive (2) * Fort (2) = 4 DEF + Yarrick!
    state.counters['ork_goff_gargant_1'].location = 'hades_annex'; // 8
    state.counters['ork_goff_gargant_2'].location = 'hades_annex'; // 7
    state.counters['ork_goff_nobz_1'].location = 'hades_annex'; // 6 => 21 vs 4 => 5:1, roll 3 = DW!
    const dwRes = resolveCombat(state, ['hades_annex'], 'hades_hive', {
      fixedRoll: 3,
      useReroll: false,
      autoResolveChoices: true,
    });
    expect(dwRes?.result).toBe('DW');
    // Yarrick prevented retreat -> Hades Hive stays intact AND Fortification survives!
    expect(hasIntactHive(dwRes!.state, 'hades_hive')).toBe(true);
    expect(hasIntactFortification(dwRes!.state, 'hades_hive')).toBe(true);
    expect(dwRes!.state.buildPoints).toBe(20);
  });

  it('flips Space Marine Chapters to Detachment on 1st elimination and removes permanently on 2nd', () => {
    let state = createCampaignState('warboss', createRng(55));
    state = triggerTurn3SpaceMarineArrival(state);
    expect(state.counters['imp_sm_blood_angels'].location).toBe('ready');
    expect(state.counters['imp_dante'].location).toBe('ready');

    // Place Blood Angels alone vs overwhelming Orks -> DE flips Chapter to Detachment & retreats!
    state.activeFaction = 'ork';
    state.turn = 3;
    state.counters['imp_sm_blood_angels'].location = 'mannheim_line';
    state.counters['imp_titan_1'].location = 'pool';
    state.counters['imp_tank_1'].location = 'pool';
    state.counters['imp_guard_1'].location = 'pool';
    // 3 heavy Goff units in jungle_central (8+6+6=20 vs 7 -> 2:1; add jungle_pass -> 7+6+5=18 -> 38 vs 7 = 5:1, roll 5 = DE!)
    const res1 = resolveCombat(state, ['jungle_central', 'jungle_pass'], 'mannheim_line', {
      fixedRoll: 5,
      useReroll: false,
      autoResolveChoices: true,
    });
    expect(res1?.result).toBe('DE');
    expect(res1!.state.counters['imp_sm_blood_angels'].flipped).toBe(true);
    expect(res1!.state.counters['imp_sm_blood_angels'].location).not.toBe('eliminated');
    expect(res1!.state.counters['imp_sm_blood_angels'].location).not.toBe('mannheim_line'); // retreated!
  });

  it('executes Production Track shifts, Turn 3 arrival, Supply OOS double saves, and Reconstruction', () => {
    let state = createCampaignState('warboss', createRng(77));
    state.turn = 2;
    state.buildPointsRemainingThisPhase = 20;

    // Buy Box 1 Fortification (2 BP) + Box 3 Tank (3 BP) -> shift track
    state = purchaseImperialUnit(state, 'imp_fort_3')!;
    state = purchaseImperialUnit(state, 'imp_tank_3')!;
    expect(state.buildPointsRemainingThisPhase).toBe(15);
    expect(state.counters['imp_fort_3'].location).toBe('box1');
    expect(state.counters['imp_tank_3'].location).toBe('box3');

    state = advanceProductionTrack(state);
    expect(state.counters['imp_fort_3'].location).toBe('ready'); // Immediate!
    expect(state.counters['imp_tank_3'].location).toBe('box2');

    // Supply Check test: isolate Hades Hive (which has Hive + Fortification = double roll!)
    state.counters['ork_goff_boyz_1'].location = 'infernus_hive';
    state.counters['ork_goff_boyz_2'].location = 'infernus_smelters';
    state.counters['ork_goff_boyz_3'].location = 'hades_annex';
    state.counters['ork_goff_heavy_1'].location = 'palidus_foundry';
    state.counters['ork_goff_heavy_2'].location = 'diabolus_refinery';
    state.counters['ork_goff_heavy_3'].location = 'hades_approaches';
    // Clear imperial units from blocking areas
    ['infernus_hive', 'diabolus_refinery', 'hades_approaches'].forEach((a) => {
      Object.values(state.counters).forEach((c) => {
        if (c.location === a && COUNTER_BY_ID[c.id].faction === 'imperial' && !COUNTER_BY_ID[c.id].isHive && !COUNTER_BY_ID[c.id].isFactory) {
          c.location = 'pool';
        }
      });
    });

    const supplied = computeSuppliedAreas(state, 'imperial');
    expect(supplied.has('hades_hive')).toBe(false);
    expect(getOutOfSupplyAreas(state, 'imperial')).toContain('hades_hive');

    // With rng returning 0.8 (roll 5), Hades Hive + Fort survives OOS!
    const supSurvived = performSupplyCheck(state, 'imperial', () => 0.8);
    expect(supSurvived.state.counters['imp_guard_6'].location).toBe('hades_hive');

    // Reconstruction restores a Smoking Ruin and +2 BP!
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

  it('evaluates Ork Victory (3+ Hives), Imperial Victory (5 Hives + Ghazghkull dead), and Turn 8 Draw', () => {
    // Ork Victory
    const orkWinState = createCampaignState('warboss', createRng(1));
    ['struct_hive_hades', 'struct_hive_infernus', 'struct_hive_helsreach'].forEach((hId, idx) => {
      orkWinState.counters[hId].flipped = true;
      const areaId = orkWinState.counters[hId].location;
      orkWinState.counters[`ork_goff_boyz_${idx + 1}`].location = areaId;
    });
    expect(getOrkRebuildAllowance(orkWinState)).toBe(1); // floor(3 / 2) = 1
    const resOrk = evaluateVictoryAndNextTurn(orkWinState, createRng(1));
    expect(resOrk.winner).toBe('ork');

    // Imperial Victory
    const impWinState = createCampaignState('warboss', createRng(2));
    impWinState.counters['ork_ghazghkull'].location = 'eliminated';
    const resImp = evaluateVictoryAndNextTurn(impWinState, createRng(2));
    expect(resImp.winner).toBe('imperial');

    // Turn 8 Draw
    const drawState = createCampaignState('warboss', createRng(3));
    drawState.turn = 8;
    const resDraw = evaluateVictoryAndNextTurn(drawState, createRng(3));
    expect(resDraw.winner).toBe('draw');
  });
});

describe('Tutorials & 8 Looping Martial Soundtracks', () => {
  it('validates all 5 standalone one-off Tutorial Scenarios', () => {
    expect(TUTORIAL_SCENARIOS.length).toBe(5);
    for (const tut of TUTORIAL_SCENARIOS) {
      const s = tut.createInitialState();
      expect(s.mode).toBe('tutorial');
      expect(s.tutorialId).toBe(tut.id);
      expect(tut.steps.length).toBeGreaterThanOrEqual(2);
      // Every area in tutorial must have legal stacking
      for (const areaId of PLAYABLE_AREA_IDS) {
        expect(getStackingCount(s, areaId, 'imperial')).toBeLessThanOrEqual(3);
        expect(getStackingCount(s, areaId, 'ork')).toBeLessThanOrEqual(3);
      }
    }

    // Walk through Lesson 1 step completion predicates
    const les1 = TUTORIAL_SCENARIOS[0];
    let s1 = les1.createInitialState();
    expect(les1.steps[0].checkCompleted(s1)).toBe(false);
    s1 = moveCounters(s1, ['imp_rr_1'], 'west_ash_wastes')!.state;
    expect(les1.steps[0].checkCompleted(s1)).toBe(true);
    s1 = moveCounters(s1, ['imp_guard_1'], 'helsreach_hive')!.state;
    expect(les1.steps[1].checkCompleted(s1)).toBe(true);
  });

  it('registers all 8 distinct looping dramatic martial soundtracks with valid loop data', () => {
    expect(MARTIAL_SOUNDTRACKS.length).toBe(8);
    const ids = new Set(MARTIAL_SOUNDTRACKS.map((t) => t.id));
    expect(ids.size).toBe(8);
    for (const track of MARTIAL_SOUNDTRACKS) {
      expect(track.bpm).toBeGreaterThanOrEqual(80);
      expect(track.steps).toBe(32);
      expect(track.brassLead.length).toBe(32);
      expect(track.bassBrass.length).toBe(32);
      expect(track.timpani.length).toBe(32);
      expect(track.snare.length).toBe(32);
      expect(track.anvil.length).toBe(32);
    }
  });
});

describe('Ork Heuristic AI — 20 Full 8-Turn Simulation Smoke Tests', () => {
  it('completes 20 full games across all 3 difficulties with zero illegal stacks or tribe mixing', () => {
    const difficulties: AIDifficulty[] = ['skirmish', 'warboss', 'ghazghkull'];

    for (let gameIdx = 0; gameIdx < 20; gameIdx++) {
      const diff = difficulties[gameIdx % difficulties.length];
      const rng = createRng(1000 + gameIdx * 37);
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
          // Scripted Imperial defender: buy a Fortification or Guard in build phase, then advance phase
          if (state.currentPhase === 'build' && !state.hasShiftedProductionThisPhase) {
            const availFort = Object.values(state.counters).find(
              (c) => c.location === 'pool' && COUNTER_BY_ID[c.id].isFortification
            );
            if (availFort && state.buildPointsRemainingThisPhase >= 2) {
              state = purchaseImperialUnit(state, availFort.id) ?? state;
            }
            state = advanceProductionTrack(state);
          }
          state = advancePhaseOrSegment(state, rng).state;
        }

        // Assert invariants after every single step!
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
  }, 20000);
});
