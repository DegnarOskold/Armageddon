import { COUNTER_BY_ID, SPACE_MARINE_IDS } from '../data/counters';
import { SPECIAL_CARD_BY_ID } from '../data/cards';
import { AREA_BY_ID, PLAYABLE_AREA_IDS } from '../data/map';
import { lookupCRT } from '../data/crt';
import {
  canCounterEnterArea,
  cloneState,
  eliminateCounter,
  getCombatUnitsInArea,
  getCountersInArea,
  getMobileUnitsInArea,
  getStackingCount,
  hasIntactFactory,
  hasIntactFortification,
  hasIntactHive,
  hasSmokingRuins,
  nextEventId,
  selectAutoCasualty,
  triggerStackRetreat,
} from './rules';
import { getLegalOrkRebuildAreas, rebuildOrkUnit } from './production';
import { Faction, GameState, SpecialCardId, TurnEvent } from './types';

/**
 * Returns valid target areas for a Special Card (if it requires a target area).
 */
export function getValidSpecialCardTargets(state: GameState, cardId: SpecialCardId): string[] {
  switch (cardId) {
    case 'imp_drop_pod': {
      // Any passable land area free of Ork combat units with room for at least 1 Space Marine / Dante
      const availableSMs = ['imp_dante', ...SPACE_MARINE_IDS].filter((id) => {
        const loc = state.counters[id]?.location;
        return loc === 'ready' || Boolean(AREA_BY_ID[loc]);
      });
      if (availableSMs.length === 0) return [];
      return PLAYABLE_AREA_IDS.filter(
        (areaId) => getCombatUnitsInArea(state, areaId, 'ork').length === 0
      );
    }

    case 'imp_reconstruction': {
      // Any Imperial-controlled Smoking Ruins (flipped Hive or Factory, free of Orks)
      return PLAYABLE_AREA_IDS.filter((areaId) => {
        const ruin = hasSmokingRuins(state, areaId);
        if (!ruin) return false;
        if (getCombatUnitsInArea(state, areaId, 'ork').length > 0) return false;
        return true;
      });
    }

    case 'imp_virus_bombs':
    case 'imp_orbital_bombardment': {
      return PLAYABLE_AREA_IDS.filter(
        (areaId) => getCombatUnitsInArea(state, areaId, 'ork').length > 0
      );
    }

    case 'ork_weirdboy_storm': {
      return PLAYABLE_AREA_IDS.filter(
        (areaId) => getCombatUnitsInArea(state, areaId, 'imperial').length > 0
      );
    }

    case 'ork_kommando_sabotage': {
      return PLAYABLE_AREA_IDS.filter((areaId) => hasIntactFortification(state, areaId));
    }

    case 'ork_mekboy_siege': {
      return PLAYABLE_AREA_IDS.filter(
        (areaId) =>
          (hasIntactHive(state, areaId) || hasIntactFactory(state, areaId)) &&
          getCombatUnitsInArea(state, areaId, 'imperial').length > 0
      );
    }

    default:
      return [];
  }
}

export function canPlaySpecialCard(
  state: GameState,
  faction: Faction,
  cardId: SpecialCardId
): boolean {
  if (state.specialCardPlayedThisSegment) return false;
  if (state.activeFaction !== faction) return false;
  if (
    state.segment !== 'action_1' &&
    state.segment !== 'action_2' &&
    state.segment !== 'action_3' &&
    state.segment !== 'action_4'
  ) {
    return false;
  }

  const hand = faction === 'imperial' ? state.imperialSpecialHand : state.orkSpecialHand;
  if (!hand.includes(cardId)) return false;

  const def = SPECIAL_CARD_BY_ID[cardId];
  if (!def || def.faction !== faction) return false;

  // Timing check
  if (def.timing === 'combat' && state.currentPhase !== 'combat') return false;
  if (def.timing === 'movement' && state.currentPhase !== 'movement') return false;
  if (def.timing === 'build' && state.currentPhase !== 'build') return false;

  if (def.needsTargetArea) {
    return getValidSpecialCardTargets(state, cardId).length > 0;
  }

  if (cardId === 'ork_rok_drop') {
    const elimOrks = Object.values(state.counters).filter(
      (c) =>
        c.location === 'eliminated' &&
        COUNTER_BY_ID[c.id].faction === 'ork' &&
        c.id !== 'ork_ghazghkull'
    );
    return elimOrks.length > 0 && elimOrks.some((o) => getLegalOrkRebuildAreas(state, o.id).length > 0);
  }

  return true;
}

/**
 * Plays a Special Card (Imperial or Ork), consuming it into discard and marking the
 * once-per-Action-Segment limit.
 */
export function playSpecialCard(
  state: GameState,
  faction: Faction,
  cardId: SpecialCardId,
  options?: {
    targetAreaId?: string;
    dropPodCounterIds?: string[];
    rng?: () => number;
  }
): { state: GameState; events: TurnEvent[] } | null {
  if (!canPlaySpecialCard(state, faction, cardId)) return null;

  const def = SPECIAL_CARD_BY_ID[cardId];
  const targetAreaId = options?.targetAreaId;
  if (def.needsTargetArea) {
    if (!targetAreaId) return null;
    if (!getValidSpecialCardTargets(state, cardId).includes(targetAreaId)) return null;
  }

  const next = cloneState(state);
  const events: TurnEvent[] = [];
  const rng = options?.rng ?? Math.random;
  const rollD6 = () => Math.floor(rng() * 6) + 1;

  // Remove card from hand & place in discard
  if (faction === 'imperial') {
    next.imperialSpecialHand = next.imperialSpecialHand.filter((c) => c !== cardId);
    next.imperialSpecialDiscard.push(cardId);
  } else {
    next.orkSpecialHand = next.orkSpecialHand.filter((c) => c !== cardId);
    next.orkSpecialDiscard.push(cardId);
  }
  next.specialCardPlayedThisSegment = true;

  switch (cardId) {
    case 'imp_drop_pod': {
      const dest = targetAreaId!;
      const candidates =
        options?.dropPodCounterIds ??
        ['imp_dante', ...SPACE_MARINE_IDS].filter((id) => {
          const loc = next.counters[id]?.location;
          return loc === 'ready' || Boolean(AREA_BY_ID[loc]);
        });

      const deployed: string[] = [];
      let stackUsed = getStackingCount(next, dest, 'imperial');
      for (const id of candidates) {
        const inst = next.counters[id];
        if (!inst) continue;
        if (inst.location !== 'ready' && !AREA_BY_ID[inst.location]) continue;
        const cDef = COUNTER_BY_ID[id];
        if (cDef.countsForStacking) {
          if (stackUsed >= 3) continue;
          stackUsed++;
        }
        inst.location = dest;
        deployed.push(id);
      }
      events.push({
        id: nextEventId('card_dp'),
        turn: next.turn,
        segment: next.segment,
        faction: 'imperial',
        type: 'SPECIAL_CARD',
        title: 'Space Marine Drop Pod Assault!',
        detail: `${deployed.map((i) => COUNTER_BY_ID[i].shortName).join(', ')} dropped straight into ${AREA_BY_ID[dest].name}!`,
        toAreaId: dest,
        areaId: dest,
        counterIds: deployed,
      });
      break;
    }

    case 'imp_reconstruction': {
      const dest = targetAreaId!;
      const ruin = hasSmokingRuins(next, dest);
      if (ruin) {
        ruin.flipped = false;
        const cDef = COUNTER_BY_ID[ruin.id];
        const bpGain = cDef.isHive ? 2 : 1;
        next.buildPoints = Math.min(20, next.buildPoints + bpGain);
        events.push({
          id: nextEventId('card_rec'),
          turn: next.turn,
          segment: next.segment,
          faction: 'imperial',
          type: 'RUIN_RESTORED',
          title: `Reconstruction Complete: ${cDef.name}`,
          detail: `${cDef.name} restored to operational status (+${bpGain} BP, total ${next.buildPoints} BP).`,
          areaId: dest,
          counterIds: [ruin.id],
        });
      }
      break;
    }

    case 'imp_virus_bombs': {
      const dest = targetAreaId!;
      const orks = getMobileUnitsInArea(next, dest, 'ork');
      const nonChars = orks.filter((u) => !COUNTER_BY_ID[u.id].isCharacter);
      const chars = orks.filter((u) => COUNTER_BY_ID[u.id].isCharacter);
      const rolls: string[] = [];
      let killed = 0;

      for (const u of nonChars) {
        const r = rollD6();
        rolls.push(`${COUNTER_BY_ID[u.id].shortName}:${r}`);
        if (r >= 4) {
          eliminateCounter(next, u.id, events, "Von Strab's Virus Bombs");
          killed++;
        }
      }

      if (killed === nonChars.length && chars.length > 0) {
        for (const ch of chars) {
          eliminateCounter(next, ch.id, events, "Von Strab's Virus Bombs (entire stack wiped)");
        }
      }

      events.unshift({
        id: nextEventId('card_vb'),
        turn: next.turn,
        segment: next.segment,
        faction: 'imperial',
        type: 'SPECIAL_CARD',
        title: "Von Strab's Virus Bombs Unleashed!",
        detail: `Bio-weapons struck ${AREA_BY_ID[dest].name} (${rolls.join(', ')}) — ${killed} Ork counter(s) eliminated!`,
        areaId: dest,
      });
      break;
    }

    case 'imp_orbital_bombardment': {
      const dest = targetAreaId!;
      const roll = rollD6();
      const crt = lookupCRT('3:1', roll);
      events.push({
        id: nextEventId('card_ob'),
        turn: next.turn,
        segment: next.segment,
        faction: 'imperial',
        type: 'SPECIAL_CARD',
        title: `Orbital Bombardment on ${AREA_BY_ID[dest].name}`,
        detail: `Free 3:1 orbital lance strike rolled ${roll} → ${crt}!`,
        areaId: dest,
        diceRoll: roll,
        modifiedRoll: roll,
        crtResult: crt,
        oddsColumn: '3:1',
      });

      const defenders = getCombatUnitsInArea(next, dest, 'ork');
      if (crt === 'EX' || crt === 'DR') {
        const elig = defenders.filter((d) => COUNTER_BY_ID[d.id].canAbsorbLoss && !d.retreatedThisPhase);
        if (elig.length > 0) {
          const loss = selectAutoCasualty(next, elig.map((e) => e.id));
          eliminateCounter(next, loss, events, `Orbital Bombardment (${crt})`);
        }
        triggerStackRetreat(next, dest, 'ork', 'defender_retreat', events, true);
      } else if (crt === 'DW') {
        triggerStackRetreat(next, dest, 'ork', 'defender_retreat', events, true);
      } else if (crt === 'DE') {
        for (const d of defenders) {
          eliminateCounter(next, d.id, events, 'Orbital Bombardment (DE)');
        }
      }
      break;
    }

    case 'imp_blockade_runner': {
      next.segmentBuffs.blockadeRunner = true;
      events.push({
        id: nextEventId('card_br'),
        turn: next.turn,
        segment: next.segment,
        faction: 'imperial',
        type: 'SPECIAL_CARD',
        title: 'Blockade Runner Resupply',
        detail: 'All Imperial stacks automatically count as In Supply this Action Segment.',
      });
      break;
    }

    case 'imp_imperial_resolve': {
      next.segmentBuffs.imperialResolve = true;
      events.push({
        id: nextEventId('card_ir'),
        turn: next.turn,
        segment: next.segment,
        faction: 'imperial',
        type: 'SPECIAL_CARD',
        title: 'Imperial Resolve!',
        detail: 'All Imperial attacks gain +1 to CRT dice rolls this Action Segment.',
      });
      break;
    }

    case 'ork_madboyz_frenzy': {
      next.segmentBuffs.madboyzFrenzy = true;
      events.push({
        id: nextEventId('card_mf'),
        turn: next.turn,
        segment: next.segment,
        faction: 'ork',
        type: 'SPECIAL_CARD',
        title: 'Ork Card: Madboyz Frenzy!',
        detail: 'Ork attacks containing Madboyz gain +2 to CRT rolls this Combat Phase!',
      });
      break;
    }

    case 'ork_weirdboy_storm': {
      next.segmentBuffs.weirdboyStormTarget = targetAreaId!;
      events.push({
        id: nextEventId('card_ws'),
        turn: next.turn,
        segment: next.segment,
        faction: 'ork',
        type: 'SPECIAL_CARD',
        title: 'Ork Card: Weirdboy Psychic Storm!',
        detail: `Green warp lightning lashes ${AREA_BY_ID[targetAreaId!].name}: Fortifications nullified & +1 Ork CRT!`,
        areaId: targetAreaId!,
      });
      break;
    }

    case 'ork_great_waaagh': {
      next.segmentBuffs.greatWaaagh = true;
      events.push({
        id: nextEventId('card_gw'),
        turn: next.turn,
        segment: next.segment,
        faction: 'ork',
        type: 'SPECIAL_CARD',
        title: 'Ork Card: GREAT WAAAGH!!',
        detail: 'All Ork tribes may combine attacks together this Combat Phase!',
      });
      break;
    }

    case 'ork_kommando_sabotage': {
      const dest = targetAreaId!;
      const fort = getCountersInArea(next, dest, 'imperial').find(
        (c) => COUNTER_BY_ID[c.id].isFortification
      );
      if (fort) {
        eliminateCounter(next, fort.id, events, 'Ork Kommando Sabotage');
        events.unshift({
          id: nextEventId('card_ks'),
          turn: next.turn,
          segment: next.segment,
          faction: 'ork',
          type: 'SPECIAL_CARD',
          title: 'Ork Card: Kommando Sabotage!',
          detail: `Ork Kommandos blew up the Fortification at ${AREA_BY_ID[dest].name}!`,
          areaId: dest,
          counterIds: [fort.id],
        });
      }
      break;
    }

    case 'ork_mekboy_siege': {
      next.segmentBuffs.mekboySiegeTarget = targetAreaId!;
      events.push({
        id: nextEventId('card_ms'),
        turn: next.turn,
        segment: next.segment,
        faction: 'ork',
        type: 'SPECIAL_CARD',
        title: 'Ork Card: Mekboy Siege Engines!',
        detail: `Ork assault on ${AREA_BY_ID[targetAreaId!].name} ignores River (-1) and gains +2 CRT!`,
        areaId: targetAreaId!,
      });
      break;
    }

    case 'ork_rok_drop': {
      const elimOrks = Object.values(next.counters)
        .filter(
          (c) =>
            c.location === 'eliminated' &&
            COUNTER_BY_ID[c.id].faction === 'ork' &&
            c.id !== 'ork_ghazghkull'
        )
        .sort((a, b) => {
          const da = COUNTER_BY_ID[a.id];
          const db = COUNTER_BY_ID[b.id];
          return db.atk + db.def - (da.atk + da.def);
        });

      let curState = next;
      const rebuiltNames: string[] = [];
      for (const ork of elimOrks) {
        if (rebuiltNames.length >= 2) break;
        const areas = getLegalOrkRebuildAreas(curState, ork.id);
        if (areas.length === 0) continue;
        // Prefer furthest south (highest Y) Smoking Ruin or Supply Area
        const bestArea = [...areas].sort(
          (a, b) => AREA_BY_ID[b].centroid[1] - AREA_BY_ID[a].centroid[1]
        )[0];
        const res = rebuildOrkUnit(curState, ork.id, bestArea, 'Rok Drop Reinforcements');
        if (res) {
          curState = res.state;
          events.push(res.event);
          rebuiltNames.push(COUNTER_BY_ID[ork.id].shortName);
        }
      }

      events.unshift({
        id: nextEventId('card_rd'),
        turn: curState.turn,
        segment: curState.segment,
        faction: 'ork',
        type: 'SPECIAL_CARD',
        title: 'Ork Card: Rok Drop Reinforcements!',
        detail:
          rebuiltNames.length > 0
            ? `Ork Roks slammed down carrying ${rebuiltNames.join(' & ')}!`
            : 'Ork Roks dropped into staging orbits.',
      });

      curState.eventLog.push(...events);
      return { state: curState, events };
    }
  }

  next.eventLog.push(...events);
  return { state: next, events };
}
