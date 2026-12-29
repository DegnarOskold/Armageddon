import { createEmptyCounterMap } from './setup';
import { MAP_AREAS } from './map';
import { hasSmokingRuins } from '../engine/rules';
import { getOutOfSupplyAreas } from '../engine/supply';
import { GameState, TutorialScenarioDef } from '../engine/types';

function makeBaseTutorialState(tutorialId: string): GameState {
  const counters = createEmptyCounterMap();
  MAP_AREAS.forEach((area) => {
    if (area.initialStructureId && counters[area.initialStructureId]) {
      counters[area.initialStructureId].location = area.id;
    }
  });

  return {
    mode: 'tutorial',
    tutorialId,
    tutorialStepIndex: 0,
    difficulty: 'skirmish',
    turn: 2,
    maxTurns: 8,
    segment: 'action_1',
    initiativeWinner: 'imperial',
    activeFaction: 'imperial',
    currentPhaseIndex: 0,
    currentPhase: 'movement',

    buildPoints: 20,
    buildPointsRemainingThisPhase: 10,
    hasShiftedProductionThisPhase: false,
    orkRebuildsRemainingThisPhase: 0,

    imperialStrategyOrder: ['imp_assault', 'imp_consolidate'],
    orkStrategyOrder: ['ork_assault', 'ork_consolidate'],
    revealedCards: {
      action_1: 'imp_assault',
    },

    imperialSpecialDeck: [],
    imperialSpecialHand: [],
    imperialSpecialDiscard: [],
    orkSpecialDeck: [],
    orkSpecialHand: [],
    orkSpecialDiscard: [],
    specialCardPlayedThisSegment: false,
    segmentBuffs: {},

    counters,
    attackedAreasThisPhase: [],
    pendingCasualties: [],
    pendingRetreats: [],
    pendingAdvance: null,

    eventLog: [],
    winner: null,
    victoryReason: null,
    turn3Arrived: true,
  };
}

/**
 * 5 Standalone, Unrelated One-Off Tutorial Scenarios mapped onto the authentic 1992 board.
 */
export const TUTORIAL_SCENARIOS: TutorialScenarioDef[] = [
  // ==================== LESSON 1: MANEUVER, STACKING & TERRAIN ====================
  {
    id: 'tut_maneuver',
    number: 1,
    title: 'Maneuver, Stacking & Terrain',
    subtitle: 'Movement Allowances, Ash Waste Halt & 3-Counter Stacking',
    duration: '2 min',
    mechanics: ['Movement', '3-Stack Limit', 'Ash Waste Stop', 'Impassable Palidus'],
    briefing:
      'Learn how Imperial divisions maneuver across Armageddon Secundus. Fast Rough Riders can cross 3 Wasteland areas, but entering cratered Ash Wastes or Jungle halts them immediately—and every area holds at most 3 normal counters.',
    createInitialState: () => {
      const state = makeBaseTutorialState('tut_maneuver');
      state.currentPhase = 'movement';
      state.counters['imp_rr_1'].location = 'fac_south_palidus';
      state.counters['imp_guard_1'].location = 'helsreach_north';
      state.counters['imp_guard_2'].location = 'helsreach_hive';
      state.counters['imp_guard_3'].location = 'helsreach_hive';
      return state;
    },
    steps: [
      {
        id: 'step_ash_stop',
        title: 'Scout the Palidus South Ash Waste',
        instruction:
          'Tap Palidus South Factory, select 1st Rough Riders (Move 3), and move them into Palidus South Ash. Notice how cratered Ash Waste immediately halts their movement!',
        hint: 'Tap Palidus South Factory → tap 1st Rough Riders → tap the highlighted Palidus South Ash area.',
        focusAreaIds: ['fac_south_palidus', 'ash_palidus_s'],
        checkCompleted: (s) => s.counters['imp_rr_1'].location === 'ash_palidus_s',
      },
      {
        id: 'step_stack_3',
        title: 'Form a Full 3-Counter Garrison at Helsreach',
        instruction:
          'Now tap Helsreach North Bank, select 1st Imperial Guard, and march them into Helsreach Hive to build a maximum 3-counter stack (Hives & Fortifications do not count against the limit of 3!).',
        hint: 'Tap Helsreach North Bank → select 1st Imperial Guard → tap Helsreach Hive.',
        focusAreaIds: ['helsreach_north', 'helsreach_hive'],
        checkCompleted: (s) => s.counters['imp_guard_1'].location === 'helsreach_hive',
      },
    ],
  },

  // ==================== LESSON 2: COMBINED ARMS, RIVERS & THE CRT ====================
  {
    id: 'tut_combat',
    number: 2,
    title: 'Combined Arms, Rivers & CRT',
    subtitle: 'Multi-Stack Attacks, Avoiding River Stygies -1 & Advance',
    duration: '3 min',
    mechanics: ['Combat Preview', 'Odds Rounding', 'River -1 Rule', 'Advance (Move 2+)'],
    briefing:
      'Odds ratios always round down in the defender’s favor, and attacking exclusively across a River suffers -1 to the CRT roll. Combine stacks on both banks of River Stygies to avoid the river penalty and crush an Ork mob!',
    createInitialState: () => {
      const state = makeBaseTutorialState('tut_combat');
      state.currentPhase = 'combat';
      state.revealedCards.action_1 = 'imp_breakthrough';
      state.counters['imp_tank_1'].location = 'infernus_sw'; // 8-5-2 (same bank as Palidus South Factory — no river!)
      state.counters['imp_assault_1'].location = 'stygies_central_mid'; // 4-3-2 (across River Stygies, negated by infernus_sw!)
      state.counters['ork_goff_boyz_1'].location = 'fac_south_palidus'; // 4-3-1
      state.counters['struct_fac_south_palidus'].flipped = true; // ruined so Orks occupy it
      return state;
    },
    steps: [
      {
        id: 'step_combined_attack',
        title: 'Launch a Combined Arms Assault on Palidus South Factory',
        instruction:
          'Tap Palidus South Factory (occupied by Goff Boyz), select BOTH Infernus SW Plain (1st Tank Div, 8 ATK) and Stygies Mid-East (1st Assault Corps, 4 ATK) to reach 4:1 odds with ZERO river penalty, then tap Roll Combat!',
        hint: 'Tap Palidus South Factory → toggle both Imperial stacks → tap Roll Combat.',
        focusAreaIds: ['fac_south_palidus', 'infernus_sw', 'stygies_central_mid'],
        checkCompleted: (s) => s.attackedAreasThisPhase.includes('fac_south_palidus'),
      },
      {
        id: 'step_resolve_advance',
        title: 'Exploit the Breach',
        instruction:
          'Resolve any combat follow-up (Advance Move 2+ Tanks into Palidus South Factory if cleared, or tap End Phase if defenders held).',
        hint: 'Use the Advance prompt if Palidus South Factory was cleared, or tap End Phase to finish.',
        focusAreaIds: ['fac_south_palidus'],
        checkCompleted: (s) =>
          s.attackedAreasThisPhase.includes('fac_south_palidus') &&
          !s.pendingAdvance &&
          s.pendingCasualties.length === 0 &&
          s.pendingRetreats.length === 0 &&
          (s.counters['imp_tank_1'].location === 'fac_south_palidus' ||
            s.counters['imp_assault_1'].location === 'fac_south_palidus' ||
            s.currentPhase !== 'combat'),
      },
    ],
  },

  // ==================== LESSON 3: SIEGE OF HADES — SUPPLY & YARRICK ====================
  {
    id: 'tut_supply_yarrick',
    number: 3,
    title: 'Siege of Hades: Supply & Yarrick',
    subtitle: 'Supply Line Tracing, Fortifications ×2 & Commissar Yarrick',
    duration: '3 min',
    mechanics: ['Supply Lines', 'Out-of-Supply Saves', 'Fortification ×2', 'Yarrick No-Retreat'],
    briefing:
      'Ork raiders have cut all approaches to Hades Hive along Mount Diablo and River Eumendies! Units Out of Supply at segment end are destroyed unless saved by a Hive or Fortification. Play Imperial Resolve and break the blockade!',
    createInitialState: () => {
      const state = makeBaseTutorialState('tut_supply_yarrick');
      state.currentPhase = 'combat';
      state.revealedCards.action_1 = 'imp_breakthrough';
      state.imperialSpecialHand = ['imp_imperial_resolve'];
      // Hades Hive garrison with Yarrick & Fortification (currently isolated!)
      state.counters['imp_yarrick'].location = 'hades_hive';
      state.counters['imp_fort_1'].location = 'hades_hive';
      state.counters['imp_hdf_1'].location = 'hades_hive';
      state.counters['imp_guard_1'].location = 'hades_hive';
      // Orks blocking all 3 approaches to Hades!
      state.counters['ork_goff_gretchin_1'].location = 'diablo_east'; // 1-2-1
      state.counters['ork_goff_gretchin_2'].location = 'hades_west'; // 1-1-1
      state.counters['ork_goff_gretchin_3'].location = 'eum_coast_1'; // 1-1-1
      // Relief force at Diablo South Factory ready to smash through Hades-Diablo Pass!
      state.counters['imp_tank_2'].location = 'fac_south_diablo'; // 7-4-2
      state.counters['imp_guard_2'].location = 'fac_south_diablo'; // 3-4-1
      return state;
    },
    steps: [
      {
        id: 'step_play_resolve',
        title: 'Play Imperial Resolve',
        instruction:
          'Open the Special Cards tray at the bottom and activate Imperial Resolve (+1 to all Imperial CRT rolls this Action Segment).',
        hint: 'Tap Cards in the bottom bar → tap Play Card Now on Imperial Resolve.',
        focusAreaIds: ['hades_hive', 'diablo_east'],
        checkCompleted: (s) => Boolean(s.segmentBuffs.imperialResolve),
      },
      {
        id: 'step_break_siege',
        title: 'Reopen the Supply Corridor to Hades',
        instruction:
          'Attack the Ork screen at Hades-Diablo Pass using your relief force at Diablo South Factory (10 ATK vs 2 DEF = 5:1 +1 mod!) so Hades Hive reconnects to Imperial Supply!',
        hint: 'Tap Hades-Diablo Pass → select Diablo South Factory → Roll Combat.',
        focusAreaIds: ['diablo_east', 'fac_south_diablo', 'hades_hive'],
        checkCompleted: (s) => getOutOfSupplyAreas(s, 'imperial').length === 0,
      },
    ],
  },

  // ==================== LESSON 4: MANUFACTORUM & SPACE MARINES ====================
  {
    id: 'tut_production',
    number: 4,
    title: 'Manufactorum & Space Marines',
    subtitle: '4-Box Production Track, Immediate Box-1 Builds & Drop Pod Assault',
    duration: '3 min',
    mechanics: ['Build Points', 'Production Track', 'Immediate Fort/Gangs', 'Drop Pod'],
    briefing:
      'Master Imperial production! Buying Box-1 units (Fortifications & Hive Gangs) deploys them the SAME Build Phase when the track shifts right. Then unleash Turn 3 Space Marines via Drop Pod!',
    createInitialState: () => {
      const state = makeBaseTutorialState('tut_production');
      state.turn = 3;
      state.currentPhase = 'build';
      state.revealedCards.action_1 = 'imp_reinforce';
      state.buildPoints = 14;
      state.buildPointsRemainingThisPhase = 14;
      state.imperialSpecialHand = ['imp_drop_pod'];
      state.counters['imp_dante'].location = 'ready';
      state.counters['imp_sm_blood_angels'].location = 'ready';
      state.counters['imp_tank_3'].location = 'box1';
      state.counters['ork_goff_boyz_1'].location = 'imp_b2';
      return state;
    },
    steps: [
      {
        id: 'step_buy_and_shift',
        title: 'Purchase a Fortification & Shift Track',
        instruction:
          'Open the Manufactorum Build Drawer, buy a Fortification (2 BP, Box 1), then tap Advance Track — notice both the Fortification and Box-1 Tank shift immediately into READY!',
        hint: 'Tap Build → buy Fortification → tap Advance Track.',
        focusAreaIds: ['hades_hive'],
        checkCompleted: (s) => s.hasShiftedProductionThisPhase && s.buildPointsRemainingThisPhase < 14,
      },
      {
        id: 'step_drop_pod',
        title: 'Deploy Space Marines via Drop Pod',
        instruction:
          'Open Special Cards and play Space Marine Drop Pod to drop Commander Dante & the Blood Angels directly onto Diablo South Factory (or any Ork-free area)!',
        hint: 'Close Build Drawer → tap Cards → Select Target Area on Drop Pod → tap any gold area.',
        focusAreaIds: ['fac_south_diablo', 'hades_hive'],
        checkCompleted: (s) =>
          s.counters['imp_sm_blood_angels'].location !== 'ready' &&
          s.counters['imp_sm_blood_angels'].location !== 'pool',
      },
    ],
  },

  // ==================== LESSON 5: STRATEGY CARDS & RECONSTRUCTION ====================
  {
    id: 'tut_strategy',
    number: 5,
    title: 'Strategy Cards & Reconstruction',
    subtitle: 'Secret 2-Card Ordering, Initiative & Restoring Smoking Ruins',
    duration: '3 min',
    mechanics: ['Strategy Selection', 'Initiative Roll-Off', 'Smoking Ruins', 'Reconstruction'],
    briefing:
      'Every turn begins with each commander secretly choosing 2 of 6 Strategy Cards. Select your plan, roll Initiative against the Ork Warboss, and restore a fallen Smoking Ruin to recover lost Build Points!',
    createInitialState: () => {
      const state = makeBaseTutorialState('tut_strategy');
      state.turn = 2;
      state.segment = 'strategy';
      state.currentPhase = null;
      state.revealedCards = {};
      state.imperialStrategyOrder = [];
      state.orkStrategyOrder = [];
      state.imperialSpecialHand = ['imp_reconstruction'];
      // Flip Diablo South Factory to Smoking Ruins (-1 BP -> 19 BP)
      state.counters['struct_fac_south_diablo'].flipped = true;
      state.buildPoints = 19;
      state.counters['imp_guard_1'].location = 'fac_south_diablo';
      state.counters['imp_guard_2'].location = 'hades_hive';
      state.counters['ork_goff_boyz_1'].location = 'ork_j3';
      return state;
    },
    steps: [
      {
        id: 'step_pick_strategy',
        title: 'Commit 2 Strategy Cards',
        instruction:
          'Choose your 1st and 2nd Strategy Cards (e.g., Assault then Consolidate) and tap Lock In Orders to roll 1D6 Initiative against the Orks!',
        hint: 'Tap 2 Strategy Cards in the Strategy Modal, then tap Lock In Orders.',
        focusAreaIds: ['fac_south_diablo'],
        checkCompleted: (s) => s.segment !== 'strategy',
      },
      {
        id: 'step_reconstruct_ruin',
        title: 'Restore Diablo South Factory',
        instruction:
          'On your Imperial Action Segment, open Special Cards and play Reconstruction targeting Diablo South Factory to flip the Smoking Ruins intact and restore +1 Build Point (20 BP)!',
        hint: 'Tap Cards → Select Target Area on Reconstruction → tap Diablo South Factory.',
        focusAreaIds: ['fac_south_diablo'],
        checkCompleted: (s) => !hasSmokingRuins(s, 'fac_south_diablo') && s.buildPoints >= 20,
      },
    ],
  },
];

export const TUTORIAL_BY_ID: Record<string, TutorialScenarioDef> = Object.fromEntries(
  TUTORIAL_SCENARIOS.map((t) => [t.id, t])
);
