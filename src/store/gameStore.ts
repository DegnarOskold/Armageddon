import { create } from 'zustand';
import {
  AIDifficulty,
  CRTResult,
  CampaignSetupMode,
  GameState,
  OddsColumn,
  SpecialCardId,
  StrategyCardId,
  TurnEvent,
} from '../engine/types';
import {
  autoFillRemainingFreeSetup,
  createCampaignState,
  finishFreeSetup,
  getFreeSetupTrayCounterIds,
  getLegalFreeSetupAreas,
  placeFreeSetupCounter,
  resetFreeSetup,
  unplaceFreeSetupCounter,
} from '../data/setup';
import { TUTORIAL_BY_ID } from '../data/tutorials';
import { AREA_BY_ID } from '../data/map';
import { COUNTER_BY_ID, getEffectiveStats } from '../data/counters';
import {
  getMobileUnitsInArea,
  moveCounters,
  previewCombat,
  resolveCombat,
  resolvePendingAdvance,
  resolvePendingCasualty,
  resolvePendingRetreat,
} from '../engine/rules';
import {
  advanceProductionTrack,
  cancelAllImperialPurchases,
  cancelImperialPurchase,
  deployReadyImperialUnit,
  purchaseImperialUnit,
} from '../engine/production';
import { playSpecialCard } from '../engine/specialCards';
import { advancePhaseOrSegment, commitStrategyCards } from '../engine/gameLoop';
import { chooseOrkStrategyCards, executeOrkActionSegment } from '../ai/orkAI';
import { audioEngine, AudioSettings } from '../audio/audioEngine';

export type AppScreen = 'menu' | 'rules' | 'tutorials' | 'game';

const CAMPAIGN_SAVE_KEY = 'armageddon92_campaign_save_v4';
const TUTORIAL_DONE_KEY = 'armageddon92_tutorials_done_v1';

function loadSavedCampaign(): GameState | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(CAMPAIGN_SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (parsed && parsed.mode === 'campaign' && parsed.counters) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function saveCampaign(state: GameState): void {
  try {
    if (typeof localStorage === 'undefined') return;
    if (state.mode === 'campaign') {
      localStorage.setItem(CAMPAIGN_SAVE_KEY, JSON.stringify(state));
    }
  } catch {
    // ignore storage quota
  }
}

function loadCompletedTutorials(): string[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(TUTORIAL_DONE_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function saveCompletedTutorials(ids: string[]): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(TUTORIAL_DONE_KEY, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

export interface CombatDiceDisplay {
  attackerAreaIds: string[];
  defenderAreaId: string;
  oddsColumn: OddsColumn;
  rawRoll: number;
  modifiedRoll: number;
  result: CRTResult;
  rerolled: boolean;
  canDanteReroll?: boolean;
}

interface GameStore {
  screen: AppScreen;
  gameState: GameState | null;
  savedCampaignSummary: {
    turn: number;
    difficulty: AIDifficulty;
    buildPoints: number;
  } | null;
  completedTutorials: string[];
  tutorialCompleteModal: boolean;

  // UI Selection state
  selectedAreaId: string | null;
  selectedMoveCounterIds: string[];
  combatTargetAreaId: string | null;
  combatAttackerAreaIds: string[];
  pendingSpecialCardId: SpecialCardId | null;
  deployingReadyCounterId: string | null;
  selectedSetupCounterId: string | null;
  lastCombatDisplay: CombatDiceDisplay | null;
  dantePendingCombat: {
    preState: GameState;
    attackerAreaIds: string[];
    defenderAreaId: string;
    initialRoll: number;
    modifiedRoll: number;
    result: CRTResult;
    oddsColumn: OddsColumn;
  } | null;

  // Undo snapshot (within Imperial Movement Phase)
  movementUndoSnapshot: GameState | null;

  // Modals & Drawers
  strategyModalMinimized: boolean;
  buildDrawerOpen: boolean;
  specialCardTrayOpen: boolean;
  codexOpen: boolean;
  audioModalOpen: boolean;
  logOpen: boolean;

  // Ork AI Replay Queue
  aiReplayEvents: TurnEvent[];
  aiReplayStates: GameState[];
  aiReplayIndex: number;
  aiReplaySpeed: 1 | 2;
  pendingPostAiState: GameState | null;
  isReplayingAi: boolean;

  // Audio reactive mirror
  audio: AudioSettings;

  // Navigation actions
  setScreen: (screen: AppScreen) => void;
  startNewCampaign: (difficulty: AIDifficulty, setupMode?: CampaignSetupMode) => void;
  resumeCampaign: () => void;
  startTutorial: (tutorialId: string) => void;
  returnToMenu: () => void;

  // Free Setup actions
  selectSetupCounter: (counterId: string | null) => void;
  placeSetupCounterTo: (areaId: string) => void;
  pickupSetupCounter: (counterId: string) => void;
  autoFillSetup: () => void;
  resetSetup: () => void;
  completeFreeSetup: () => void;

  // Audio actions
  toggleSfx: () => void;
  toggleMusic: () => void;
  selectTrack: (idx: number) => void;
  nextTrack: () => void;
  toggleAutoCycleTracks: () => void;
  setAudioModalOpen: (open: boolean) => void;

  // Drawer / Modal toggles
  setStrategyModalMinimized: (minimized: boolean) => void;
  setBuildDrawerOpen: (open: boolean) => void;
  setSpecialCardTrayOpen: (open: boolean) => void;
  setCodexOpen: (open: boolean) => void;
  setLogOpen: (open: boolean) => void;
  dismissCombatDisplay: () => void;

  // Gameplay actions
  selectArea: (areaId: string | null) => void;
  toggleMoveCounter: (counterId: string) => void;
  selectAllMovableInArea: (areaId: string) => void;
  executeMoveTo: (toAreaId: string) => void;
  undoMovementPhase: () => void;

  toggleCombatAttackerArea: (areaId: string) => void;
  executeImperialCombat: () => void;
  confirmDanteReroll: (doReroll: boolean) => void;
  chooseCasualty: (counterId: string) => void;
  chooseRetreatArea: (toAreaId: string) => void;
  confirmAdvance: (counterIds: string[]) => void;

  buyImperialUnit: (counterId: string) => void;
  cancelPendingBuild: (counterId: string) => void;
  cancelAllPendingBuilds: () => void;
  shiftProductionTrack: () => void;
  startDeployReadyUnit: (counterId: string | null) => void;
  deployReadyUnitTo: (areaId: string) => void;

  activateSpecialCard: (cardId: SpecialCardId, targetAreaId?: string) => void;
  cancelSpecialCardTargeting: () => void;

  submitStrategyCards: (cards: [StrategyCardId, StrategyCardId]) => void;
  endCurrentPhase: () => void;

  // AI Replay controls
  stepAiReplay: () => void;
  skipAiReplay: () => void;
  toggleAiReplaySpeed: () => void;
}

function getSummary(state: GameState | null) {
  if (!state || state.mode !== 'campaign') return null;
  return {
    turn: state.turn,
    difficulty: state.difficulty,
    buildPoints: state.buildPoints,
  };
}

function checkAndUpdateTutorialProgress(
  state: GameState,
  completedTutorials: string[]
): { state: GameState; tutorialComplete: boolean; completedTutorials: string[] } {
  if (state.mode !== 'tutorial' || !state.tutorialId) {
    return { state, tutorialComplete: false, completedTutorials };
  }
  const tut = TUTORIAL_BY_ID[state.tutorialId];
  if (!tut) return { state, tutorialComplete: false, completedTutorials };

  let stepIdx = state.tutorialStepIndex ?? 0;
  let advanced = false;
  while (stepIdx < tut.steps.length && tut.steps[stepIdx].checkCompleted(state)) {
    stepIdx++;
    advanced = true;
  }

  if (advanced) {
    audioEngine.playSfx('tutorial_step');
    const updated: GameState = { ...state, tutorialStepIndex: stepIdx };
    if (stepIdx >= tut.steps.length) {
      const nextDone = completedTutorials.includes(tut.id)
        ? completedTutorials
        : [...completedTutorials, tut.id];
      saveCompletedTutorials(nextDone);
      audioEngine.playSfx('victory');
      return { state: updated, tutorialComplete: true, completedTutorials: nextDone };
    }
    return { state: updated, tutorialComplete: false, completedTutorials };
  }

  return { state, tutorialComplete: false, completedTutorials };
}

const initialSaved = loadSavedCampaign();

export const useGameStore = create<GameStore>((set, get) => {
  // Keep audio state synced with audioEngine
  audioEngine.subscribe((audio) => {
    set({ audio });
  });

  const commitState = (nextState: GameState, extra?: Partial<GameStore>) => {
    if (nextState.mode === 'campaign') {
      saveCampaign(nextState);
    }
    const { state: checked, tutorialComplete, completedTutorials } = checkAndUpdateTutorialProgress(
      nextState,
      get().completedTutorials
    );

    // Check if Ork AI needs to run automatically!
    if (
      !tutorialComplete &&
      checked.segment !== 'setup' &&
      checked.segment !== 'strategy' &&
      checked.segment !== 'game_over' &&
      checked.activeFaction === 'ork'
    ) {
      const aiRes = executeOrkActionSegment(checked);
      set({
        gameState: aiRes.replayStates[0] ?? checked,
        savedCampaignSummary: checked.mode === 'campaign' ? getSummary(checked) : get().savedCampaignSummary,
        completedTutorials,
        tutorialCompleteModal: tutorialComplete,
        aiReplayEvents: aiRes.replayEvents,
        aiReplayStates: aiRes.replayStates,
        aiReplayIndex: 0,
        pendingPostAiState: aiRes.state,
        isReplayingAi: true,
        selectedMoveCounterIds: [],
        combatTargetAreaId: null,
        combatAttackerAreaIds: [],
        pendingSpecialCardId: null,
        deployingReadyCounterId: null,
        buildDrawerOpen: false,
        specialCardTrayOpen: false,
        ...extra,
      });
      return;
    }

    // Play victory/defeat fanfare on campaign end
    if (checked.segment === 'game_over' && get().gameState?.segment !== 'game_over') {
      audioEngine.playSfx(checked.winner === 'imperial' ? 'victory' : 'defeat');
    }

    set({
      gameState: checked,
      savedCampaignSummary: checked.mode === 'campaign' ? getSummary(checked) : get().savedCampaignSummary,
      completedTutorials,
      tutorialCompleteModal: tutorialComplete || get().tutorialCompleteModal,
      ...(checked.segment === 'strategy' && get().gameState?.segment !== 'strategy'
        ? { strategyModalMinimized: false }
        : {}),
      ...extra,
    });
  };

  return {
    screen: 'menu',
    gameState: null,
    savedCampaignSummary: getSummary(initialSaved),
    completedTutorials: loadCompletedTutorials(),
    tutorialCompleteModal: false,

    selectedAreaId: null,
    selectedMoveCounterIds: [],
    combatTargetAreaId: null,
    combatAttackerAreaIds: [],
    pendingSpecialCardId: null,
    deployingReadyCounterId: null,
    selectedSetupCounterId: null,
    lastCombatDisplay: null,
    dantePendingCombat: null,
    movementUndoSnapshot: null,

    strategyModalMinimized: false,
    buildDrawerOpen: false,
    specialCardTrayOpen: false,
    codexOpen: false,
    audioModalOpen: false,
    logOpen: false,

    aiReplayEvents: [],
    aiReplayStates: [],
    aiReplayIndex: 0,
    aiReplaySpeed: 1,
    pendingPostAiState: null,
    isReplayingAi: false,

    audio: audioEngine.getSettings(),

    setScreen: (screen) => {
      audioEngine.unlock();
      audioEngine.playSfx('click');
      set({ screen });
    },

    startNewCampaign: (difficulty, setupMode = 'default') => {
      audioEngine.unlock();
      audioEngine.playSfx('card');
      const fresh = createCampaignState(difficulty, Math.random, setupMode);
      const firstTrayId = setupMode === 'free' ? getFreeSetupTrayCounterIds(fresh)[0] ?? null : null;
      saveCampaign(fresh);
      set({
        screen: 'game',
        gameState: fresh,
        savedCampaignSummary: getSummary(fresh),
        tutorialCompleteModal: false,
        selectedAreaId: null,
        selectedMoveCounterIds: [],
        combatTargetAreaId: null,
        combatAttackerAreaIds: [],
        pendingSpecialCardId: null,
        deployingReadyCounterId: null,
        selectedSetupCounterId: firstTrayId,
        lastCombatDisplay: null,
        dantePendingCombat: null,
        movementUndoSnapshot: null,
        strategyModalMinimized: false,
        isReplayingAi: false,
        aiReplayEvents: [],
        pendingPostAiState: null,
        buildDrawerOpen: false,
        specialCardTrayOpen: false,
        codexOpen: false,
      });
    },

    resumeCampaign: () => {
      audioEngine.unlock();
      audioEngine.playSfx('click');
      const loaded = loadSavedCampaign();
      if (!loaded) return;
      const firstTrayId =
        loaded.segment === 'setup' ? getFreeSetupTrayCounterIds(loaded)[0] ?? null : null;
      set({
        screen: 'game',
        gameState: loaded,
        tutorialCompleteModal: false,
        selectedAreaId: null,
        selectedMoveCounterIds: [],
        combatTargetAreaId: null,
        combatAttackerAreaIds: [],
        pendingSpecialCardId: null,
        deployingReadyCounterId: null,
        selectedSetupCounterId: firstTrayId,
        lastCombatDisplay: null,
        dantePendingCombat: null,
        strategyModalMinimized: false,
        isReplayingAi: false,
        aiReplayEvents: [],
        pendingPostAiState: null,
      });
    },

    selectSetupCounter: (counterId) => {
      audioEngine.playSfx('select');
      set({ selectedSetupCounterId: counterId });
    },

    placeSetupCounterTo: (areaId) => {
      const { gameState, selectedSetupCounterId } = get();
      if (!gameState || gameState.segment !== 'setup' || !selectedSetupCounterId) return;
      const next = placeFreeSetupCounter(gameState, selectedSetupCounterId, areaId);
      if (!next) return;
      audioEngine.playSfx('move');
      const remaining = getFreeSetupTrayCounterIds(next);
      commitState(next, {
        selectedSetupCounterId: remaining[0] ?? null,
        selectedAreaId: areaId,
      });
    },

    pickupSetupCounter: (counterId) => {
      const { gameState } = get();
      if (!gameState || gameState.segment !== 'setup') return;
      const next = unplaceFreeSetupCounter(gameState, counterId);
      if (!next) return;
      audioEngine.playSfx('click');
      commitState(next, { selectedSetupCounterId: counterId });
    },

    autoFillSetup: () => {
      const { gameState } = get();
      if (!gameState || gameState.segment !== 'setup') return;
      audioEngine.playSfx('build');
      const next = autoFillRemainingFreeSetup(gameState);
      commitState(next, { selectedSetupCounterId: null });
    },

    resetSetup: () => {
      const { gameState } = get();
      if (!gameState || gameState.segment !== 'setup') return;
      audioEngine.playSfx('click');
      const next = resetFreeSetup(gameState);
      const firstTrayId = getFreeSetupTrayCounterIds(next)[0] ?? null;
      commitState(next, {
        selectedSetupCounterId: firstTrayId,
        selectedAreaId: null,
      });
    },

    completeFreeSetup: () => {
      const { gameState } = get();
      if (!gameState || gameState.segment !== 'setup') return;
      const next = finishFreeSetup(gameState);
      if (!next) return;
      audioEngine.playSfx('card');
      commitState(next, {
        selectedSetupCounterId: null,
        selectedAreaId: null,
        strategyModalMinimized: false,
      });
    },

    startTutorial: (tutorialId) => {
      audioEngine.unlock();
      audioEngine.playSfx('card');
      const tut = TUTORIAL_BY_ID[tutorialId];
      if (!tut) return;
      const state = tut.createInitialState();
      set({
        screen: 'game',
        gameState: state,
        tutorialCompleteModal: false,
        selectedAreaId: tut.steps[0]?.focusAreaIds?.[0] ?? null,
        selectedMoveCounterIds: [],
        combatTargetAreaId: null,
        combatAttackerAreaIds: [],
        pendingSpecialCardId: null,
        deployingReadyCounterId: null,
        lastCombatDisplay: null,
        dantePendingCombat: null,
        movementUndoSnapshot: structuredClone(state),
        isReplayingAi: false,
        aiReplayEvents: [],
        pendingPostAiState: null,
        buildDrawerOpen: false,
        specialCardTrayOpen: false,
        codexOpen: false,
      });
    },

    returnToMenu: () => {
      audioEngine.playSfx('click');
      const saved = loadSavedCampaign();
      set({
        screen: 'menu',
        savedCampaignSummary: getSummary(saved),
        tutorialCompleteModal: false,
        isReplayingAi: false,
        aiReplayEvents: [],
        pendingPostAiState: null,
        buildDrawerOpen: false,
        specialCardTrayOpen: false,
        codexOpen: false,
      });
    },

    toggleSfx: () => {
      audioEngine.unlock();
      const next = !get().audio.sfxEnabled;
      audioEngine.setSfxEnabled(next);
      if (next) audioEngine.playSfx('click');
    },

    toggleMusic: () => {
      audioEngine.unlock();
      const next = !get().audio.musicEnabled;
      audioEngine.setMusicEnabled(next);
      audioEngine.playSfx('click');
    },

    selectTrack: (idx) => {
      audioEngine.unlock();
      audioEngine.setTrackIndex(idx);
      if (!get().audio.musicEnabled) {
        audioEngine.setMusicEnabled(true);
      }
      audioEngine.playSfx('select');
    },

    nextTrack: () => {
      audioEngine.unlock();
      audioEngine.nextTrack();
      audioEngine.playSfx('click');
    },

    toggleAutoCycleTracks: () => {
      audioEngine.unlock();
      audioEngine.setAutoCycleTracks(!get().audio.autoCycleTracks);
      audioEngine.playSfx('click');
    },

    setAudioModalOpen: (open) => {
      audioEngine.unlock();
      audioEngine.playSfx('click');
      set({ audioModalOpen: open });
    },

    setStrategyModalMinimized: (minimized) => {
      audioEngine.playSfx('click');
      set({ strategyModalMinimized: minimized });
    },

    setBuildDrawerOpen: (open) => {
      audioEngine.playSfx('click');
      set({ buildDrawerOpen: open, specialCardTrayOpen: false });
    },

    setSpecialCardTrayOpen: (open) => {
      audioEngine.playSfx('click');
      set({ specialCardTrayOpen: open, buildDrawerOpen: false });
    },

    setCodexOpen: (open) => {
      audioEngine.playSfx('click');
      set({ codexOpen: open });
    },

    setLogOpen: (open) => {
      audioEngine.playSfx('click');
      set({ logOpen: open });
    },

    dismissCombatDisplay: () => set({ lastCombatDisplay: null }),

    selectArea: (areaId) => {
      const {
        gameState,
        pendingSpecialCardId,
        deployingReadyCounterId,
        selectedSetupCounterId,
        selectedMoveCounterIds,
        isReplayingAi,
      } = get();
      if (!gameState || isReplayingAi) return;

      // 0. Free Setup Phase: tapping a legal Imperial area places the selected setup counter!
      if (gameState.segment === 'setup') {
        if (selectedSetupCounterId && areaId) {
          const legal = getLegalFreeSetupAreas(gameState, selectedSetupCounterId);
          if (legal.includes(areaId)) {
            get().placeSetupCounterTo(areaId);
            return;
          }
        }
        audioEngine.playSfx('select');
        set({ selectedAreaId: areaId });
        return;
      }

      // 0b. Strategy Phase (when minimized to peek map): allow read-only area inspection!
      if (gameState.segment === 'strategy') {
        audioEngine.playSfx('select');
        set({ selectedAreaId: areaId });
        return;
      }

      // 1. If targeting a Special Card, tapping a valid area executes the card!
      if (pendingSpecialCardId && areaId) {
        get().activateSpecialCard(pendingSpecialCardId, areaId);
        return;
      }

      // 2. If deploying a READY unit from Manufactorum, tapping a valid Hive/Factory deploys it!
      if (deployingReadyCounterId && areaId) {
        get().deployReadyUnitTo(areaId);
        return;
      }

      // 3. If in pending Retreat choice, tapping a legal retreat area retreats immediately!
      if (gameState.pendingRetreats.length > 0 && areaId) {
        get().chooseRetreatArea(areaId);
        return;
      }

      // 4. If moving selected counters and tapping a reachable destination, move there!
      if (
        gameState.activeFaction === 'imperial' &&
        gameState.currentPhase === 'movement' &&
        selectedMoveCounterIds.length > 0 &&
        areaId
      ) {
        const res = moveCounters(gameState, selectedMoveCounterIds, areaId);
        if (res) {
          audioEngine.playSfx('move');
          commitState(res.state, {
            selectedAreaId: areaId,
            selectedMoveCounterIds: [],
          });
          return;
        }
      }

      audioEngine.playSfx('select');

      // 5. In Imperial Combat Phase: support BOTH tapping an Ork target AND tapping your Imperial stack!
      if (
        gameState.activeFaction === 'imperial' &&
        gameState.currentPhase === 'combat' &&
        areaId
      ) {
        const { combatTargetAreaId, combatAttackerAreaIds, selectedAreaId } = get();
        const isEligibleImpAttackerArea = (aId: string) => {
          const units = getMobileUnitsInArea(gameState, aId, 'imperial');
          return (
            units.length > 0 &&
            units.every((u) => !u.attackedThisPhase) &&
            units.some((u) => getEffectiveStats(COUNTER_BY_ID[u.id], u.flipped).atk > 0)
          );
        };

        const hasOrks = Object.values(gameState.counters).some(
          (c) => c.location === areaId && c.id.startsWith('ork_')
        );

        if (hasOrks) {
          // Find adjacent eligible Imperial attacker stacks
          const adjEligible = (AREA_BY_ID[areaId]?.neighbors ?? [])
            .map((n) => n.to)
            .filter(isEligibleImpAttackerArea);

          // If user tapped their own adjacent Imperial stack first, pre-select it; otherwise pre-select all adjacent eligible stacks!
          const initialAttackers =
            selectedAreaId && adjEligible.includes(selectedAreaId)
              ? [selectedAreaId]
              : adjEligible;

          set({
            selectedAreaId: areaId,
            combatTargetAreaId: areaId,
            combatAttackerAreaIds: initialAttackers,
            selectedMoveCounterIds: [],
          });
          return;
        }

        // If a combat target is already open and user taps an adjacent eligible Imperial area on the map, toggle it as an attacker!
        if (
          combatTargetAreaId &&
          AREA_BY_ID[combatTargetAreaId]?.neighbors.some((n) => n.to === areaId) &&
          isEligibleImpAttackerArea(areaId)
        ) {
          const nextAttackers = combatAttackerAreaIds.includes(areaId)
            ? combatAttackerAreaIds.filter((id) => id !== areaId)
            : [...combatAttackerAreaIds, areaId];
          set({ combatAttackerAreaIds: nextAttackers });
          return;
        }
      }

      set({
        selectedAreaId: areaId,
        selectedMoveCounterIds: [],
        combatTargetAreaId: null,
        combatAttackerAreaIds: [],
      });
    },

    toggleMoveCounter: (counterId) => {
      const { selectedMoveCounterIds, gameState } = get();
      if (!gameState || gameState.currentPhase !== 'movement' || gameState.activeFaction !== 'imperial') return;
      audioEngine.playSfx('select');
      if (selectedMoveCounterIds.includes(counterId)) {
        set({ selectedMoveCounterIds: selectedMoveCounterIds.filter((id) => id !== counterId) });
      } else {
        // Ensure same origin area
        const origin = gameState.counters[counterId]?.location;
        const filtered = selectedMoveCounterIds.filter(
          (id) => gameState.counters[id]?.location === origin
        );
        set({ selectedMoveCounterIds: [...filtered, counterId] });
      }
    },

    selectAllMovableInArea: (areaId) => {
      const { gameState } = get();
      if (!gameState || gameState.currentPhase !== 'movement' || gameState.activeFaction !== 'imperial') return;
      const movable = Object.values(gameState.counters)
        .filter((c) => {
          if (c.location !== areaId || !c.id.startsWith('imp_')) return false;
          if (c.stoppedInDifficultTerrain) return false;
          if (c.id.startsWith('imp_fort_') || c.id.startsWith('imp_hdf_')) return false;
          return true;
        })
        .map((c) => c.id);
      if (movable.length > 0) {
        audioEngine.playSfx('select');
        set({ selectedMoveCounterIds: movable });
      }
    },

    executeMoveTo: (toAreaId) => {
      const { gameState, selectedMoveCounterIds } = get();
      if (!gameState || selectedMoveCounterIds.length === 0) return;
      const res = moveCounters(gameState, selectedMoveCounterIds, toAreaId);
      if (!res) return;
      audioEngine.playSfx('move');
      commitState(res.state, {
        selectedAreaId: toAreaId,
        selectedMoveCounterIds: [],
      });
    },

    undoMovementPhase: () => {
      const { movementUndoSnapshot, gameState } = get();
      if (!movementUndoSnapshot || !gameState || gameState.currentPhase !== 'movement') return;
      audioEngine.playSfx('click');
      commitState(structuredClone(movementUndoSnapshot), {
        selectedMoveCounterIds: [],
      });
    },

    toggleCombatAttackerArea: (areaId) => {
      const { combatAttackerAreaIds } = get();
      audioEngine.playSfx('select');
      if (combatAttackerAreaIds.includes(areaId)) {
        set({ combatAttackerAreaIds: combatAttackerAreaIds.filter((id) => id !== areaId) });
      } else {
        set({ combatAttackerAreaIds: [...combatAttackerAreaIds, areaId] });
      }
    },

    executeImperialCombat: () => {
      const { gameState, combatAttackerAreaIds, combatTargetAreaId } = get();
      if (!gameState || !combatTargetAreaId || combatAttackerAreaIds.length === 0) return;

      const preview = previewCombat(gameState, combatAttackerAreaIds, combatTargetAreaId, 'imperial');
      if (!preview) return;

      audioEngine.playSfx('dice');
      const roll = Math.floor(Math.random() * 6) + 1;

      // If Dante is in the Imperial stack, let the player decide whether to use Dante's Reroll!
      if (preview.hasReroll && preview.rerollOwner === 'dante') {
        const modifiedRoll = Math.max(1, Math.min(6, roll + preview.netModifier));
        const res = resolveCombat(gameState, combatAttackerAreaIds, combatTargetAreaId, {
          fixedRoll: roll,
          useReroll: false,
        });
        if (!res) return;
        // If result is already DE, no need to prompt reroll — execute immediately!
        if (res.result !== 'DE') {
          set({
            dantePendingCombat: {
              preState: structuredClone(gameState),
              attackerAreaIds: [...combatAttackerAreaIds],
              defenderAreaId: combatTargetAreaId,
              initialRoll: roll,
              modifiedRoll,
              result: res.result,
              oddsColumn: preview.oddsColumn,
            },
          });
          return;
        }
      }

      const res = resolveCombat(gameState, combatAttackerAreaIds, combatTargetAreaId, {
        fixedRoll: roll,
      });
      if (!res) return;

      audioEngine.playSfx(res.result === 'DE' || res.result === 'AE' ? 'explosion' : 'combat');
      if (res.rerolled) audioEngine.playSfx('reroll');

      commitState(res.state, {
        combatAttackerAreaIds: [],
        combatTargetAreaId: null,
        lastCombatDisplay: {
          attackerAreaIds: preview.attackerAreaIds,
          defenderAreaId: combatTargetAreaId,
          oddsColumn: preview.oddsColumn,
          rawRoll: res.rawRoll,
          modifiedRoll: res.modifiedRoll,
          result: res.result,
          rerolled: res.rerolled,
        },
      });
    },

    confirmDanteReroll: (doReroll) => {
      const { dantePendingCombat } = get();
      if (!dantePendingCombat) return;
      const { preState, attackerAreaIds, defenderAreaId, initialRoll, oddsColumn } = dantePendingCombat;

      const res = resolveCombat(preState, attackerAreaIds, defenderAreaId, {
        fixedRoll: initialRoll,
        useReroll: doReroll,
      });
      if (!res) return;

      audioEngine.playSfx(doReroll ? 'reroll' : 'combat');
      if (res.result === 'DE' || res.result === 'AE') audioEngine.playSfx('explosion');

      commitState(res.state, {
        dantePendingCombat: null,
        combatAttackerAreaIds: [],
        combatTargetAreaId: null,
        lastCombatDisplay: {
          attackerAreaIds,
          defenderAreaId,
          oddsColumn,
          rawRoll: res.rawRoll,
          modifiedRoll: res.modifiedRoll,
          result: res.result,
          rerolled: doReroll,
        },
      });
    },

    chooseCasualty: (counterId) => {
      const { gameState } = get();
      if (!gameState) return;
      audioEngine.playSfx('explosion');
      const next = resolvePendingCasualty(gameState, counterId);
      commitState(next);
    },

    chooseRetreatArea: (toAreaId) => {
      const { gameState } = get();
      if (!gameState) return;
      const next = resolvePendingRetreat(gameState, toAreaId);
      if (next !== gameState) {
        audioEngine.playSfx('move');
        commitState(next);
      }
    },

    confirmAdvance: (counterIds) => {
      const { gameState } = get();
      if (!gameState) return;
      if (counterIds.length > 0) audioEngine.playSfx('move');
      else audioEngine.playSfx('click');
      const next = resolvePendingAdvance(gameState, counterIds);
      commitState(next);
    },

    buyImperialUnit: (counterId) => {
      const { gameState } = get();
      if (!gameState) return;
      const next = purchaseImperialUnit(gameState, counterId);
      if (!next) return;
      audioEngine.playSfx('build');
      commitState(next);
    },

    cancelPendingBuild: (counterId) => {
      const { gameState } = get();
      if (!gameState) return;
      const next = cancelImperialPurchase(gameState, counterId);
      if (!next) return;
      audioEngine.playSfx('click');
      commitState(next);
    },

    cancelAllPendingBuilds: () => {
      const { gameState } = get();
      if (!gameState) return;
      const next = cancelAllImperialPurchases(gameState);
      audioEngine.playSfx('click');
      commitState(next);
    },

    shiftProductionTrack: () => {
      const { gameState } = get();
      if (!gameState) return;
      const next = advanceProductionTrack(gameState);
      audioEngine.playSfx('build');
      commitState(next);
    },

    startDeployReadyUnit: (counterId) => {
      audioEngine.playSfx('select');
      set({
        deployingReadyCounterId: counterId,
        buildDrawerOpen: counterId ? false : get().buildDrawerOpen,
      });
    },

    deployReadyUnitTo: (areaId) => {
      const { gameState, deployingReadyCounterId } = get();
      if (!gameState || !deployingReadyCounterId) return;
      const next = deployReadyImperialUnit(gameState, deployingReadyCounterId, areaId);
      if (!next) return;
      audioEngine.playSfx('move');
      commitState(next, {
        deployingReadyCounterId: null,
        selectedAreaId: areaId,
      });
    },

    activateSpecialCard: (cardId, targetAreaId) => {
      const { gameState } = get();
      if (!gameState) return;

      // Cards needing a target area enter targeting mode first if no targetAreaId given
      const needsTarget = [
        'imp_drop_pod',
        'imp_reconstruction',
        'imp_virus_bombs',
        'imp_orbital_bombardment',
      ].includes(cardId);

      if (needsTarget && !targetAreaId) {
        audioEngine.playSfx('card');
        set({ pendingSpecialCardId: cardId, specialCardTrayOpen: false });
        return;
      }

      const res = playSpecialCard(gameState, 'imperial', cardId, { targetAreaId });
      if (!res) {
        set({ pendingSpecialCardId: null });
        return;
      }

      audioEngine.playSfx(
        cardId === 'imp_virus_bombs' || cardId === 'imp_orbital_bombardment' ? 'explosion' : 'card'
      );
      commitState(res.state, {
        pendingSpecialCardId: null,
        specialCardTrayOpen: false,
      });
    },

    cancelSpecialCardTargeting: () => {
      audioEngine.playSfx('click');
      set({ pendingSpecialCardId: null });
    },

    submitStrategyCards: (imperialCards) => {
      const { gameState } = get();
      if (!gameState || gameState.segment !== 'strategy') return;
      audioEngine.playSfx('dice');
      const orkCards = chooseOrkStrategyCards(gameState);
      const next = commitStrategyCards(gameState, imperialCards, orkCards);
      const snap =
        next.activeFaction === 'imperial' && next.currentPhase === 'movement'
          ? structuredClone(next)
          : null;
      commitState(next, { movementUndoSnapshot: snap });
    },

    endCurrentPhase: () => {
      const { gameState } = get();
      if (!gameState || gameState.activeFaction !== 'imperial') return;
      if (
        gameState.pendingCasualties.length > 0 ||
        gameState.pendingRetreats.length > 0 ||
        gameState.pendingAdvance
      ) {
        return;
      }

      audioEngine.playSfx('click');
      const { state: next, supplyEvents } = advancePhaseOrSegment(gameState);
      if (supplyEvents.some((e) => e.title.startsWith('Out of Supply'))) {
        audioEngine.playSfx('supply_warn');
      }

      const snap =
        next.activeFaction === 'imperial' && next.currentPhase === 'movement'
          ? structuredClone(next)
          : null;

      commitState(next, {
        selectedMoveCounterIds: [],
        combatTargetAreaId: null,
        combatAttackerAreaIds: [],
        pendingSpecialCardId: null,
        deployingReadyCounterId: null,
        buildDrawerOpen: false,
        specialCardTrayOpen: false,
        movementUndoSnapshot: snap,
      });
    },

    stepAiReplay: () => {
      const { aiReplayEvents, aiReplayStates, aiReplayIndex, pendingPostAiState } = get();
      const nextIdx = aiReplayIndex + 1;
      if (nextIdx >= aiReplayEvents.length) {
        if (pendingPostAiState) {
          const snap =
            pendingPostAiState.activeFaction === 'imperial' &&
            pendingPostAiState.currentPhase === 'movement'
              ? structuredClone(pendingPostAiState)
              : null;
          set({
            isReplayingAi: false,
            aiReplayEvents: [],
            aiReplayStates: [],
            aiReplayIndex: 0,
            pendingPostAiState: null,
          });
          commitState(pendingPostAiState, { movementUndoSnapshot: snap });
        } else {
          set({ isReplayingAi: false, aiReplayStates: [] });
        }
        return;
      }

      const evt = aiReplayEvents[nextIdx];
      if (evt) {
        if (evt.type === 'MOVE' || evt.type === 'ADVANCE' || evt.type === 'RETREAT') {
          audioEngine.playSfx('move');
        } else if (evt.type === 'DICE_ROLL') {
          audioEngine.playSfx('dice');
        } else if (evt.type === 'REROLL') {
          audioEngine.playSfx('reroll');
        } else if (evt.type === 'RUIN_FLIP' || evt.type === 'CASUALTY') {
          audioEngine.playSfx('explosion');
        } else if (evt.type === 'SPECIAL_CARD' || evt.type === 'AI_CARD_REVEAL') {
          audioEngine.playSfx('card');
        } else if (evt.type === 'BUILD') {
          audioEngine.playSfx('build');
        }
      }

      set({
        aiReplayIndex: nextIdx,
        gameState: aiReplayStates[nextIdx] ?? get().gameState,
      });
    },

    skipAiReplay: () => {
      const { pendingPostAiState } = get();
      audioEngine.playSfx('click');
      if (pendingPostAiState) {
        const snap =
          pendingPostAiState.activeFaction === 'imperial' &&
          pendingPostAiState.currentPhase === 'movement'
            ? structuredClone(pendingPostAiState)
            : null;
        set({
          isReplayingAi: false,
          aiReplayEvents: [],
          aiReplayStates: [],
          aiReplayIndex: 0,
          pendingPostAiState: null,
        });
        commitState(pendingPostAiState, { movementUndoSnapshot: snap });
      } else {
        set({ isReplayingAi: false, aiReplayStates: [] });
      }
    },

    toggleAiReplaySpeed: () => {
      audioEngine.playSfx('click');
      set({ aiReplaySpeed: get().aiReplaySpeed === 1 ? 2 : 1 });
    },
  };
});
