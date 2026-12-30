import { HIVE_IDS } from '../data/counters';
import { STRATEGY_CARD_BY_ID } from '../data/cards';
import { shuffle } from '../data/setup';
import {
  cloneState,
  getCombatUnitsInArea,
  nextEventId,
  resetPhaseUnitFlags,
} from './rules';
import { performSupplyCheck } from './supply';
import {
  advanceProductionTrack,
  getAvailableImperialBuildPoints,
  getOrkRebuildAllowance,
  triggerTurn3SpaceMarineArrival,
} from './production';
import { Faction, GameState, StrategyCardId, TurnEvent, TurnSegment } from './types';

export function getHiveControlCounts(state: GameState): {
  imperialHives: number;
  orkHives: number;
  contestedOrEmptyRuins: number;
} {
  let imperialHives = 0;
  let orkHives = 0;
  let contestedOrEmptyRuins = 0;

  for (const hiveId of HIVE_IDS) {
    const hive = state.counters[hiveId];
    if (!hive) continue;
    const areaId = hive.location;
    if (!hive.flipped) {
      // Intact Hive -> Imperial controlled
      imperialHives++;
    } else {
      const hasOrks = getCombatUnitsInArea(state, areaId, 'ork').length > 0;
      const hasImps = getCombatUnitsInArea(state, areaId, 'imperial').length > 0;
      if (hasOrks) {
        orkHives++;
      } else if (hasImps) {
        imperialHives++;
      } else {
        contestedOrEmptyRuins++;
      }
    }
  }

  return { imperialHives, orkHives, contestedOrEmptyRuins };
}

/**
 * Draws 1 Special Card for each faction (reshuffling discard pile when empty).
 */
export function drawSpecialCardsForTurn(
  state: GameState,
  rng: () => number = Math.random
): void {
  const drawFor = (faction: Faction) => {
    const deck = faction === 'imperial' ? state.imperialSpecialDeck : state.orkSpecialDeck;
    const hand = faction === 'imperial' ? state.imperialSpecialHand : state.orkSpecialHand;
    const discard = faction === 'imperial' ? state.imperialSpecialDiscard : state.orkSpecialDiscard;

    if (deck.length === 0 && discard.length > 0) {
      const reshuffled = shuffle(discard, rng);
      deck.push(...reshuffled);
      discard.length = 0;
    }

    if (deck.length > 0) {
      const drawn = deck.shift()!;
      hand.push(drawn);
    }
  };

  drawFor('imperial');
  drawFor('ork');
}

/**
 * Commits both sides' 2 secretly chosen Strategy Cards, resolves Initiative (Turn 1 Surprise = auto Ork),
 * and enters Action Segment 1!
 */
export function commitStrategyCards(
  state: GameState,
  imperialCards: [StrategyCardId, StrategyCardId],
  orkCards: [StrategyCardId, StrategyCardId],
  rng: () => number = Math.random
): GameState {
  const next = cloneState(state);
  next.imperialStrategyOrder = [...imperialCards];
  next.orkStrategyOrder = [...orkCards];
  next.revealedCards = {};

  // Roll Initiative (Turn 1 Surprise: Orks win automatically!)
  let initiativeWinner: Faction = 'ork';
  if (next.turn === 1) {
    initiativeWinner = 'ork';
    next.lastInitiativeRolls = { imperial: 0, ork: 6, autoOrkTurn1: true };
  } else {
    const roll = () => Math.floor(rng() * 6) + 1;
    let impRoll = roll();
    let orkRoll = roll();
    while (impRoll === orkRoll) {
      impRoll = roll();
      orkRoll = roll();
    }
    initiativeWinner = impRoll > orkRoll ? 'imperial' : 'ork';
    next.lastInitiativeRolls = { imperial: impRoll, ork: orkRoll };
  }

  next.initiativeWinner = initiativeWinner;

  next.eventLog.push({
    id: nextEventId('init'),
    turn: next.turn,
    segment: 'strategy',
    faction: 'system',
    type: 'TURN_EVENT',
    title:
      next.turn === 1
        ? 'Turn 1 Surprise — Orks Seize Initiative!'
        : `Initiative Roll: Imperium ${next.lastInitiativeRolls.imperial} vs Orks ${next.lastInitiativeRolls.ork}`,
    detail:
      initiativeWinner === 'imperial'
        ? 'Imperium wins Initiative and acts first in Action Segments 1 & 3.'
        : 'Orks win Initiative and strike first in Action Segments 1 & 3!',
  });

  return enterActionSegment(next, 'action_1');
}

function getCardForSegment(state: GameState, segment: TurnSegment): {
  faction: Faction;
  cardId: StrategyCardId;
} {
  const first = state.initiativeWinner;
  const second: Faction = first === 'imperial' ? 'ork' : 'imperial';

  if (segment === 'action_1') {
    return {
      faction: first,
      cardId: first === 'imperial' ? state.imperialStrategyOrder[0] : state.orkStrategyOrder[0],
    };
  }
  if (segment === 'action_2') {
    return {
      faction: second,
      cardId: second === 'imperial' ? state.imperialStrategyOrder[0] : state.orkStrategyOrder[0],
    };
  }
  if (segment === 'action_3') {
    return {
      faction: first,
      cardId: first === 'imperial' ? state.imperialStrategyOrder[1] : state.orkStrategyOrder[1],
    };
  }
  return {
    faction: second,
    cardId: second === 'imperial' ? state.imperialStrategyOrder[1] : state.orkStrategyOrder[1],
  };
}

export function enterActionSegment(state: GameState, segment: 'action_1' | 'action_2' | 'action_3' | 'action_4'): GameState {
  const next = cloneState(state);
  const { faction, cardId } = getCardForSegment(next, segment);
  const cardDef = STRATEGY_CARD_BY_ID[cardId];

  next.segment = segment;
  next.activeFaction = faction;
  next.revealedCards[segment] = cardId;
  next.specialCardPlayedThisSegment = false;
  next.segmentBuffs = {};
  next.currentPhaseIndex = 0;

  next.eventLog.push({
    id: nextEventId('seg'),
    turn: next.turn,
    segment,
    faction,
    type: faction === 'ork' ? 'AI_CARD_REVEAL' : 'PHASE_START',
    title: `${faction === 'imperial' ? 'Imperial' : 'Ork'} Reveals: ${cardDef.name}`,
    detail: `Phases: ${cardDef.phases[0].toUpperCase()} → ${cardDef.phases[1].toUpperCase()}.`,
  });

  return startPhase(next, 0);
}

export function startPhase(state: GameState, phaseIndex: 0 | 1): GameState {
  const next = cloneState(state);
  const seg = next.segment as 'action_1' | 'action_2' | 'action_3' | 'action_4';
  const cardId = next.revealedCards[seg];
  if (!cardId) return next;
  const phase = STRATEGY_CARD_BY_ID[cardId].phases[phaseIndex];

  resetPhaseUnitFlags(next);
  next.currentPhaseIndex = phaseIndex;
  next.currentPhase = phase;
  next.hasShiftedProductionThisPhase = false;
  next.purchasedThisBuildPhase = [];

  if (phase === 'build') {
    if (next.activeFaction === 'imperial') {
      next.buildPointsRemainingThisPhase = getAvailableImperialBuildPoints(next);
    } else {
      next.orkRebuildsRemainingThisPhase = getOrkRebuildAllowance(next);
    }
  } else {
    next.buildPointsRemainingThisPhase = 0;
    next.orkRebuildsRemainingThisPhase = 0;
  }

  return next;
}

/**
 * Finishes the current phase (Phase 0 -> Phase 1, or Phase 1 -> End-of-Segment Supply Check -> Next Segment).
 */
export function advancePhaseOrSegment(
  state: GameState,
  rng: () => number = Math.random
): { state: GameState; supplyEvents: TurnEvent[] } {
  let next = cloneState(state);

  // If leaving an Imperial Build Phase without having shifted the Production Track yet, shift it now!
  if (
    next.currentPhase === 'build' &&
    next.activeFaction === 'imperial' &&
    !next.hasShiftedProductionThisPhase
  ) {
    next = advanceProductionTrack(next);
  }

  // If we were on phase 0 of the current Strategy Card, advance to phase 1
  if (next.currentPhaseIndex === 0) {
    return { state: startPhase(next, 1), supplyEvents: [] };
  }

  // Otherwise we finished Phase 1 -> run mandatory End-of-Segment Supply Check for activeFaction!
  const { state: afterSupply, events: supplyEvents } = performSupplyCheck(
    next,
    next.activeFaction,
    rng
  );
  next = afterSupply;

  // Transition to next segment
  if (next.segment === 'action_1') {
    return { state: enterActionSegment(next, 'action_2'), supplyEvents };
  }
  if (next.segment === 'action_2') {
    return { state: enterActionSegment(next, 'action_3'), supplyEvents };
  }
  if (next.segment === 'action_3') {
    return { state: enterActionSegment(next, 'action_4'), supplyEvents };
  }

  // Finished Action Segment 4 -> Victory Segment!
  return { state: evaluateVictoryAndNextTurn(next, rng), supplyEvents };
}

/**
 * Evaluates 1992 Victory Conditions at the end of a turn:
 * - Ork Victory: Controls >= 3 of 5 Hives (Smoking Ruins + Ork counter).
 * - Imperial Victory: Controls all 5 Hives (intact or Imperial counter on Ruins) AND Ghazghkull eliminated.
 * - Draw: End of Turn 8 with neither condition met.
 */
export function evaluateVictoryAndNextTurn(
  state: GameState,
  rng: () => number = Math.random
): GameState {
  let next = cloneState(state);
  next.segment = 'victory';
  next.currentPhase = null;

  const { imperialHives, orkHives } = getHiveControlCounts(next);
  const ghazgAlive = next.counters['ork_ghazghkull']?.location !== 'eliminated';

  if (orkHives >= 3) {
    next.segment = 'game_over';
    next.winner = 'ork';
    next.victoryReason = `Ork Waaagh! controls ${orkHives} of 5 Imperial Hives (3+ required) — Armageddon Secundus falls!`;
    next.eventLog.push({
      id: nextEventId('vic_ork'),
      turn: next.turn,
      segment: 'game_over',
      faction: 'ork',
      type: 'VICTORY',
      title: 'ORK VICTORY — WAAAGH! ARMAGEDDON!',
      detail: next.victoryReason,
    });
    return next;
  }

  if (imperialHives === 5 && !ghazgAlive) {
    next.segment = 'game_over';
    next.winner = 'imperial';
    next.victoryReason =
      'The Imperium holds all 5 Hives and Warlord Ghazghkull Thraka has been slain — Armageddon is saved!';
    next.eventLog.push({
      id: nextEventId('vic_imp'),
      turn: next.turn,
      segment: 'game_over',
      faction: 'imperial',
      type: 'VICTORY',
      title: 'IMPERIAL VICTORY — FOR THE EMPEROR!',
      detail: next.victoryReason,
    });
    return next;
  }

  if (next.turn >= next.maxTurns) {
    next.segment = 'game_over';
    next.winner = 'draw';
    next.victoryReason = `End of Turn ${next.maxTurns}: Imperium holds ${imperialHives}/5 Hives, Orks hold ${orkHives}/5 Hives, Ghazghkull is ${ghazgAlive ? 'alive' : 'slain'}. Stalemate on Armageddon!`;
    next.eventLog.push({
      id: nextEventId('vic_draw'),
      turn: next.turn,
      segment: 'game_over',
      faction: 'system',
      type: 'VICTORY',
      title: 'CAMPAIGN DRAW — ENDLESS ATTRITION',
      detail: next.victoryReason,
    });
    return next;
  }

  // Advance to Next Turn -> Strategy Segment!
  next.turn += 1;
  next.segment = 'strategy';
  next.activeFaction = 'imperial';
  next.imperialStrategyOrder = [];
  next.orkStrategyOrder = [];
  next.revealedCards = {};
  next.segmentBuffs = {};
  next.specialCardPlayedThisSegment = false;

  // Draw 1 Special Card per side (starting Turn 2+)
  drawSpecialCardsForTurn(next, rng);

  // Turn 3 Special Event: Dante & 3 Space Marine Chapters enter READY box!
  if (next.turn === 3 && !next.turn3Arrived) {
    next = triggerTurn3SpaceMarineArrival(next);
  }

  next.eventLog.push({
    id: nextEventId('turn_start'),
    turn: next.turn,
    segment: 'strategy',
    faction: 'system',
    type: 'TURN_EVENT',
    title: `Turn ${next.turn} Begins — Strategy Segment`,
    detail: `Select 2 Strategy Cards in secret order. Each side drew 1 Special Card.`,
  });

  return next;
}
