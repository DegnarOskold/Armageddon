import React, { useEffect, useState } from 'react';
import {
  Swords,
  Factory,
  Sparkles,
  CheckCircle,
  Undo2,
  X,
  Dices,
  AlertTriangle,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import { AREA_BY_ID, MAP_AREAS } from '../data/map';
import {
  COUNTER_BY_ID,
  IMPERIAL_BUILD_CATEGORIES,
  getEffectiveStats,
} from '../data/counters';
import { CRT_RESULT_INFO } from '../data/crt';
import { SPECIAL_CARD_BY_ID } from '../data/cards';
import { getAvailableImperialPoolUnits } from '../engine/production';
import {
  getCombatUnitsInArea,
  getCountersInArea,
  getLegalMoveDestinations,
  getMobileUnitsInArea,
  getStackingCount,
  previewCombat,
} from '../engine/rules';
import {
  getFreeSetupTrayCounterIds,
  STARTING_IMPERIAL_COUNTER_IDS,
} from '../data/setup';
import { useGameStore } from '../store/gameStore';
import { CounterChip } from './CounterChip';

export const BottomDock: React.FC = () => {
  const {
    gameState,
    selectedAreaId,
    selectedMoveCounterIds,
    combatTargetAreaId,
    combatAttackerAreaIds,
    pendingSpecialCardId,
    deployingReadyCounterId,
    selectedSetupCounterId,
    strategyModalMinimized,
    lastCombatDisplay,
    dantePendingCombat,
    isReplayingAi,
    movementUndoSnapshot,
    selectArea,
    selectSetupCounter,
    pickupSetupCounter,
    autoFillSetup,
    resetSetup,
    completeFreeSetup,
    toggleMoveCounter,
    selectAllMovableInArea,
    undoMovementPhase,
    toggleCombatAttackerArea,
    executeImperialCombat,
    confirmDanteReroll,
    chooseCasualty,
    confirmAdvance,
    cancelSpecialCardTargeting,
    startDeployReadyUnit,
    setBuildDrawerOpen,
    setSpecialCardTrayOpen,
    endCurrentPhase,
    dismissCombatDisplay,
  } = useGameStore();

  const [selectedAdvanceIds, setSelectedAdvanceIds] = useState<string[]>([]);
  const [confirmEndBuildOpen, setConfirmEndBuildOpen] = useState(false);

  useEffect(() => {
    setConfirmEndBuildOpen(false);
  }, [
    gameState?.currentPhase,
    gameState?.activeFaction,
    gameState?.hasShiftedProductionThisPhase,
  ]);

  useEffect(() => {
    if (gameState?.pendingAdvance) {
      // Pre-select up to 3 eligible counters (preferring highest ATK + characters)
      const elig = gameState.pendingAdvance.eligibleCounterIds;
      const pre: string[] = [];
      let stack = 0;
      for (const id of elig) {
        const def = COUNTER_BY_ID[id];
        if (def.countsForStacking) {
          if (stack >= 3) continue;
          stack++;
        }
        pre.push(id);
      }
      setSelectedAdvanceIds(pre);
    } else {
      setSelectedAdvanceIds([]);
    }
  }, [gameState?.pendingAdvance]);

  if (!gameState || isReplayingAi || gameState.segment === 'game_over') {
    return null;
  }

  // ==================== FREE SETUP DOCK ====================
  if (gameState.segment === 'setup') {
    const trayIds = getFreeSetupTrayCounterIds(gameState);
    const totalSetup = STARTING_IMPERIAL_COUNTER_IDS.length;
    const placedCount = totalSetup - trayIds.length;
    const activeDef = selectedSetupCounterId ? COUNTER_BY_ID[selectedSetupCounterId] : null;
    const inspectedArea = selectedAreaId ? AREA_BY_ID[selectedAreaId] : null;
    const placedInInspected = selectedAreaId
      ? getCountersInArea(gameState, selectedAreaId).filter((c) =>
          STARTING_IMPERIAL_COUNTER_IDS.includes(c.id)
        )
      : [];

    return (
      <section className="bg-slate-950/95 border-t border-blue-500/50 safe-pb z-30 shrink-0 shadow-[0_-8px_24px_rgba(0,0,0,0.6)]">
        {/* Placed-Unit Pickup Strip when tapping an Imperial area */}
        {inspectedArea && placedInInspected.length > 0 && (
          <div className="px-3 py-1.5 bg-slate-900/95 border-b border-slate-800 flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-mono text-slate-400 truncate">
                {inspectedArea.name} — tap any deployed unit to pick up:
              </div>
              <div className="flex gap-1.5 overflow-x-auto tactical-scroll pt-1 pb-0.5">
                {placedInInspected.map((inst) => (
                  <button
                    key={inst.id}
                    type="button"
                    onClick={() => pickupSetupCounter(inst.id)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-950 border border-blue-400/50 text-[10px] font-bold text-blue-100 shrink-0 active:scale-95"
                    title="Pick up back into setup tray"
                  >
                    <Undo2 className="w-3 h-3 text-amber-300" />
                    {COUNTER_BY_ID[inst.id]?.shortName}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => selectArea(null)}
              className="p-1 rounded-lg text-slate-400 hover:text-white shrink-0"
              aria-label="Close Area Strip"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="px-3 pt-2.5 pb-2 space-y-2">
          {/* Header Row */}
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-display font-extrabold uppercase tracking-wider text-sky-300">
                Imperial Free Setup • {placedCount}/{totalSetup} Placed
              </div>
              <div className="text-[10px] text-slate-400">
                {activeDef ? (
                  <>
                    Selected:{' '}
                    <strong className="text-amber-200">{activeDef.name}</strong> ({activeDef.atk}-
                    {activeDef.def}-{activeDef.mov}) —{' '}
                    {activeDef.category === 'hive_defense'
                      ? 'tap any intact Hive'
                      : 'tap any blue-highlighted Imperial area'}
                  </>
                ) : trayIds.length === 0 ? (
                  <span className="text-emerald-300 font-semibold">
                    All 30 formations deployed! Tap Begin Turn 1 or tap any area to adjust.
                  </span>
                ) : (
                  'Tap a unit below, then tap an Imperial area to deploy.'
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {placedCount > 0 && (
                <button
                  type="button"
                  onClick={resetSetup}
                  className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[10px] font-bold text-slate-300 hover:border-red-400 active:scale-95"
                >
                  Reset
                </button>
              )}
              {trayIds.length > 0 && (
                <button
                  type="button"
                  onClick={autoFillSetup}
                  className="px-2.5 py-1 rounded-lg bg-blue-900/80 border border-blue-400/60 text-[10px] font-bold text-blue-100 active:scale-95"
                >
                  Auto-Fill
                </button>
              )}
            </div>
          </div>

          {/* Unplaced Counters Tray OR Ready CTA */}
          {trayIds.length > 0 ? (
            <div className="flex gap-2 overflow-x-auto tactical-scroll pb-1">
              {trayIds.map((id) => (
                <CounterChip
                  key={id}
                  counterId={id}
                  instance={gameState.counters[id]}
                  size="sm"
                  selected={selectedSetupCounterId === id}
                  onClick={() =>
                    selectSetupCounter(selectedSetupCounterId === id ? null : id)
                  }
                />
              ))}
            </div>
          ) : (
            <button
              type="button"
              onClick={completeFreeSetup}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-400 hover:to-green-400 text-slate-950 font-display font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg active:scale-[0.98] transition"
            >
              <CheckCircle className="w-4 h-4" />
              Begin Turn 1 — Select Order Cards
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </section>
    );
  }

  // ==================== STRATEGY PEEK READ-ONLY INSPECTOR ====================
  if (gameState.segment === 'strategy') {
    if (!strategyModalMinimized || !selectedAreaId) return null;
    const peekArea = AREA_BY_ID[selectedAreaId];
    const peekCounters = getCountersInArea(gameState, selectedAreaId);
    if (!peekArea) return null;

    return (
      <section className="bg-slate-950/95 border-t border-amber-500/40 safe-pb z-30 shrink-0 shadow-[0_-8px_24px_rgba(0,0,0,0.6)]">
        <div className="px-3 py-2 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-display font-bold text-xs text-amber-200 truncate">
                {peekArea.name}
              </span>
              <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 shrink-0">
                {peekArea.terrain.replace('_', ' ')}
              </span>
            </div>
            <button
              type="button"
              onClick={() => selectArea(null)}
              className="p-1 rounded-lg text-slate-400 hover:text-white"
              aria-label="Close Inspector"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {peekCounters.length === 0 ? (
            <p className="text-[11px] text-slate-500">No counters stationed in this area.</p>
          ) : (
            <div className="flex gap-2 overflow-x-auto tactical-scroll pb-1">
              {peekCounters.map((inst) => (
                <CounterChip
                  key={inst.id}
                  counterId={inst.id}
                  instance={inst}
                  size="sm"
                />
              ))}
            </div>
          )}
        </div>
      </section>
    );
  }

  const area = selectedAreaId ? AREA_BY_ID[selectedAreaId] : null;
  const areaCounters = selectedAreaId ? getCountersInArea(gameState, selectedAreaId) : [];

  const legalMoveCount =
    selectedMoveCounterIds.length > 0
      ? Object.keys(getLegalMoveDestinations(gameState, selectedMoveCounterIds)).length
      : 0;

  const isEligibleImpAttackerArea = (aId: string) => {
    const units = getMobileUnitsInArea(gameState, aId, 'imperial');
    return (
      units.length > 0 &&
      units.every((u) => !u.attackedThisPhase) &&
      units.some((u) => getEffectiveStats(COUNTER_BY_ID[u.id], u.flipped).atk > 0)
    );
  };

  // Adjacent Imperial areas eligible to attack combatTargetAreaId
  const eligibleAttackerAreas =
    combatTargetAreaId && gameState.currentPhase === 'combat' && gameState.activeFaction === 'imperial'
      ? AREA_BY_ID[combatTargetAreaId].neighbors
          .map((n) => n.to)
          .filter(isEligibleImpAttackerArea)
      : [];

  // Adjacent attackable Ork areas when an Imperial stack is selected during Combat Phase
  const adjacentAttackableOrks =
    selectedAreaId &&
    !combatTargetAreaId &&
    gameState.currentPhase === 'combat' &&
    gameState.activeFaction === 'imperial' &&
    isEligibleImpAttackerArea(selectedAreaId)
      ? AREA_BY_ID[selectedAreaId].neighbors
          .map((n) => n.to)
          .filter(
            (nId) =>
              !gameState.attackedAreasThisPhase.includes(nId) &&
              getCombatUnitsInArea(gameState, nId, 'ork').length > 0
          )
      : [];

  const totalAttackableOrkCount =
    gameState.currentPhase === 'combat' && gameState.activeFaction === 'imperial'
      ? MAP_AREAS.filter(
          (a) =>
            !a.isImpassable &&
            !gameState.attackedAreasThisPhase.includes(a.id) &&
            getCombatUnitsInArea(gameState, a.id, 'ork').length > 0 &&
            a.neighbors.some((n) => isEligibleImpAttackerArea(n.to))
        ).length
      : 0;

  const targetAlreadyAttacked = Boolean(
    combatTargetAreaId && gameState.attackedAreasThisPhase.includes(combatTargetAreaId)
  );

  const combatPreview =
    combatTargetAreaId && combatAttackerAreaIds.length > 0
      ? previewCombat(gameState, combatAttackerAreaIds, combatTargetAreaId, 'imperial')
      : null;

  const hasBlockingPending =
    gameState.pendingCasualties.length > 0 ||
    gameState.pendingRetreats.length > 0 ||
    Boolean(gameState.pendingAdvance) ||
    Boolean(dantePendingCombat);

  return (
    <section className="bg-slate-950/95 border-t border-slate-800 safe-pb z-30 shrink-0 shadow-[0_-8px_24px_rgba(0,0,0,0.55)]">
      {/* Compact Combat Result Toast */}
      {lastCombatDisplay && (
        <div className="px-3 py-2 bg-slate-900 border-b border-amber-500/40 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`font-mono font-black text-xs px-2 py-1 rounded ${CRT_RESULT_INFO[lastCombatDisplay.result].colorClass}`}
            >
              {lastCombatDisplay.result}
            </span>
            <div className="text-xs min-w-0">
              <div className="font-bold text-slate-100 truncate">
                {lastCombatDisplay.oddsColumn} • Rolled {lastCombatDisplay.rawRoll}
                {lastCombatDisplay.modifiedRoll !== lastCombatDisplay.rawRoll
                  ? ` → ${lastCombatDisplay.modifiedRoll}`
                  : ''}
                {lastCombatDisplay.rerolled ? ' (REROLLED!)' : ''}
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                {CRT_RESULT_INFO[lastCombatDisplay.result].shortDesc}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={dismissCombatDisplay}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Special Card Targeting Mode */}
      {pendingSpecialCardId && (
        <div className="px-3 py-2.5 bg-amber-950/80 border-b border-amber-400/60 flex items-center justify-between gap-2">
          <div className="text-xs text-amber-100">
            <span className="font-bold uppercase text-amber-300">
              Target {SPECIAL_CARD_BY_ID[pendingSpecialCardId].name}:
            </span>{' '}
            Tap any gold-highlighted area on the map.
          </div>
          <button
            type="button"
            onClick={cancelSpecialCardTargeting}
            className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-slate-200 shrink-0"
          >
            Cancel
          </button>
        </div>
      )}

      {/* READY Unit Deployment Mode */}
      {deployingReadyCounterId && (
        <div className="px-3 py-2.5 bg-blue-950/85 border-b border-blue-400/60 flex items-center justify-between gap-2">
          <div className="text-xs text-blue-100">
            <span className="font-bold text-amber-300">
              Deploy {COUNTER_BY_ID[deployingReadyCounterId]?.shortName}:
            </span>{' '}
            Tap any gold-highlighted intact Hive or Factory.
          </div>
          <button
            type="button"
            onClick={() => startDeployReadyUnit(null)}
            className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-slate-200 shrink-0"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Interactive Dante CRT Reroll Prompt */}
      {dantePendingCombat && (
        <div className="p-3 bg-amber-950/75 border-b border-amber-400 space-y-2">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold text-amber-200 flex items-center gap-1.5">
              <Dices className="w-4 h-4 text-amber-400" />
              Commander Dante Reroll Available!
            </div>
            <span
              className={`font-mono font-black text-xs px-2 py-0.5 rounded ${CRT_RESULT_INFO[dantePendingCombat.result].colorClass}`}
            >
              Roll {dantePendingCombat.initialRoll} → {dantePendingCombat.result}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => confirmDanteReroll(false)}
              className="py-2 rounded-xl bg-slate-800 text-slate-200 font-bold text-xs"
            >
              Keep {dantePendingCombat.result}
            </button>
            <button
              type="button"
              onClick={() => confirmDanteReroll(true)}
              className="py-2 rounded-xl bg-amber-500 text-slate-950 font-black text-xs uppercase"
            >
              Dante Reroll 1D6!
            </button>
          </div>
        </div>
      )}

      {/* Interactive Pending Casualty Choice */}
      {gameState.pendingCasualties.length > 0 && (
        <div className="p-3 bg-red-950/70 border-b border-red-500/60 space-y-2">
          <div className="text-xs font-bold text-red-200 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-red-400" />
            Select 1 Imperial Casualty at {AREA_BY_ID[gameState.pendingCasualties[0].areaId]?.name}:
          </div>
          <div className="flex gap-2 overflow-x-auto tactical-scroll pb-1">
            {gameState.pendingCasualties[0].eligibleCounterIds.map((cid) => (
              <CounterChip
                key={cid}
                counterId={cid}
                instance={gameState.counters[cid]}
                size="sm"
                onClick={() => chooseCasualty(cid)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Interactive Pending Retreat Prompt */}
      {gameState.pendingCasualties.length === 0 && gameState.pendingRetreats.length > 0 && (
        <div className="p-3 bg-amber-950/70 border-b border-amber-400/60 flex items-center gap-2 text-xs text-amber-100">
          <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0" />
          <span>
            <strong>Retreat Required!</strong> Tap a gold-highlighted adjacent area for{' '}
            {gameState.pendingRetreats[0].counterIds
              .map((id) => COUNTER_BY_ID[id]?.shortName)
              .join(', ')}
            .
          </span>
        </div>
      )}

      {/* Interactive Pending Advance-After-Combat Prompt */}
      {gameState.pendingCasualties.length === 0 &&
        gameState.pendingRetreats.length === 0 &&
        gameState.pendingAdvance && (
          <div className="p-3 bg-emerald-950/60 border-b border-emerald-500/50 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold text-emerald-200">
                Advance into {AREA_BY_ID[gameState.pendingAdvance.toAreaId]?.name}? (Move ≥ 2)
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => confirmAdvance([])}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold"
                >
                  Stay
                </button>
                <button
                  type="button"
                  onClick={() => confirmAdvance(selectedAdvanceIds)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-black uppercase"
                >
                  Advance ({selectedAdvanceIds.length})
                </button>
              </div>
            </div>
            <div className="flex gap-2 overflow-x-auto tactical-scroll pb-1">
              {gameState.pendingAdvance.eligibleCounterIds.map((cid) => {
                const active = selectedAdvanceIds.includes(cid);
                return (
                  <CounterChip
                    key={cid}
                    counterId={cid}
                    instance={gameState.counters[cid]}
                    size="sm"
                    selected={active}
                    onClick={() =>
                      setSelectedAdvanceIds((prev) =>
                        prev.includes(cid) ? prev.filter((x) => x !== cid) : [...prev, cid]
                      )
                    }
                  />
                );
              })}
            </div>
          </div>
        )}

      {/* Combat Phase Guidance Banner (when idle in Combat Phase) */}
      {!hasBlockingPending &&
        !combatTargetAreaId &&
        !area &&
        !pendingSpecialCardId &&
        !deployingReadyCounterId &&
        gameState.activeFaction === 'imperial' &&
        gameState.currentPhase === 'combat' && (
          <div className="px-3 py-2 bg-red-950/45 border-b border-red-500/35 flex items-center gap-2 text-[11px] text-red-100">
            <Swords className="w-4 h-4 text-red-400 shrink-0" />
            <span>
              {totalAttackableOrkCount > 0 ? (
                <>
                  <strong className="text-red-300">Combat Phase:</strong> Tap any{' '}
                  <strong className="text-red-200">red-outlined Ork area</strong> (or your adjacent
                  Imperial stack) to attack.
                </>
              ) : (
                <>
                  <strong className="text-slate-300">Combat Phase:</strong> No adjacent Ork targets
                  available — tap <strong>End Combat</strong>.
                </>
              )}
            </span>
          </div>
        )}

      {/* Live Combat Builder Panel (when Ork area selected during Imperial Combat Phase) */}
      {!hasBlockingPending &&
        combatTargetAreaId &&
        gameState.activeFaction === 'imperial' &&
        gameState.currentPhase === 'combat' && (
          <div className="p-3 border-b border-slate-800 bg-slate-900/95 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs min-w-0">
                <span className="font-bold text-red-400 uppercase">Target:</span>{' '}
                <strong className="text-white">{AREA_BY_ID[combatTargetAreaId]?.name}</strong>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-[10px] font-mono text-slate-400">
                  Tap stacks to toggle
                </span>
                <button
                  type="button"
                  onClick={() => selectArea(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                  aria-label="Cancel Combat Target"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {targetAlreadyAttacked ? (
              <p className="text-xs text-amber-300">
                This area has already been attacked this Combat Phase (max 1 attack per area per phase).
              </p>
            ) : eligibleAttackerAreas.length === 0 ? (
              <p className="text-xs text-slate-400">
                No adjacent Imperial stacks available to attack this area.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {eligibleAttackerAreas.map((aId) => {
                  const active = combatAttackerAreaIds.includes(aId);
                  const atkSum = getMobileUnitsInArea(gameState, aId, 'imperial').reduce(
                    (s, u) => s + getEffectiveStats(COUNTER_BY_ID[u.id], u.flipped).atk,
                    0
                  );
                  return (
                    <button
                      key={aId}
                      type="button"
                      onClick={() => toggleCombatAttackerArea(aId)}
                      className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold transition ${
                        active
                          ? 'bg-orange-500 border-amber-300 text-slate-950'
                          : 'bg-slate-800 border-slate-700 text-slate-200'
                      }`}
                    >
                      {AREA_BY_ID[aId].shortName} ({atkSum} ATK)
                    </button>
                  );
                })}
              </div>
            )}

            {combatPreview && (
              <div className="rounded-xl bg-slate-950 border border-slate-800 p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="font-mono">
                    <span className="text-blue-300 font-bold">{combatPreview.totalAtk} ATK</span>
                    <span className="text-slate-500 mx-1">vs</span>
                    <span className="text-emerald-300 font-bold">{combatPreview.totalDef} DEF</span>
                    <span className="mx-1.5 text-slate-500">→</span>
                    <span className="px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 font-black">
                      {combatPreview.oddsColumn}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={executeImperialCombat}
                    className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-orange-500 to-red-600 text-white font-display font-black text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-md active:scale-95"
                  >
                    <Swords className="w-3.5 h-3.5" />
                    Roll Combat
                  </button>
                </div>

                {/* Modifiers & Exact 1-6 Outcomes Strip */}
                <div className="flex flex-wrap items-center gap-1 text-[10px]">
                  {combatPreview.modifiers.map((m) => (
                    <span
                      key={m.label}
                      className={`px-1.5 py-0.5 rounded font-mono font-bold ${
                        m.value > 0
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-600/40'
                          : 'bg-red-950 text-red-300 border border-red-600/40'
                      }`}
                    >
                      {m.value > 0 ? `+${m.value}` : m.value} {m.label}
                    </span>
                  ))}
                  {combatPreview.hasReroll && (
                    <span className="px-1.5 py-0.5 rounded font-mono font-bold bg-amber-950 text-amber-300 border border-amber-500/40">
                      ★ {combatPreview.rerollOwner === 'dante' ? 'Dante Reroll' : 'Ghazghkull Reroll'}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-6 gap-1 text-center font-mono text-[10px]">
                  {combatPreview.outcomesByRoll.map((o) => (
                    <div
                      key={o.rawRoll}
                      className={`rounded py-1 font-bold ${CRT_RESULT_INFO[o.result].colorClass}`}
                    >
                      <div className="text-[8px] opacity-75">D{o.rawRoll}</div>
                      <div>{o.result}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

      {/* Selected Area Stack Inspector */}
      {!hasBlockingPending && area && !combatTargetAreaId && (
        <div className="px-3 py-2 border-b border-slate-800/90 bg-slate-900/80 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="font-bold text-xs text-slate-100">{area.name}</span>
              <span className="ml-2 text-[10px] font-mono text-slate-400 uppercase">
                {area.terrain.replace('_', ' ')} • Stack{' '}
                {getStackingCount(gameState, area.id, 'imperial') ||
                  getStackingCount(gameState, area.id, 'ork')}
                /3
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {gameState.activeFaction === 'imperial' &&
                gameState.currentPhase === 'movement' &&
                areaCounters.some((c) => COUNTER_BY_ID[c.id].faction === 'imperial') && (
                  <>
                    {selectedMoveCounterIds.length > 0 && (
                      <span className="text-[10px] font-mono font-bold text-sky-300">
                        {legalMoveCount} Dest → Tap Map
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => selectAllMovableInArea(area.id)}
                      className="px-2 py-1 rounded-lg bg-blue-900/80 border border-blue-400/40 text-[10px] font-bold text-blue-100"
                    >
                      Select Stack
                    </button>
                  </>
                )}
              <button
                type="button"
                onClick={() => selectArea(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                aria-label="Close Area Inspector"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Direct One-Tap Attack Buttons when tapping your own Imperial stack during Combat Phase! */}
          {gameState.activeFaction === 'imperial' &&
            gameState.currentPhase === 'combat' &&
            adjacentAttackableOrks.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="text-[10px] font-mono font-bold uppercase text-red-300">
                  Attack Adjacent:
                </span>
                {adjacentAttackableOrks.map((targetId) => (
                  <button
                    key={targetId}
                    type="button"
                    onClick={() => selectArea(targetId)}
                    className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-orange-600 to-red-600 border border-amber-300/60 text-white text-[11px] font-bold flex items-center gap-1 shadow active:scale-95"
                  >
                    <Swords className="w-3 h-3" />
                    {AREA_BY_ID[targetId]?.shortName}
                  </button>
                ))}
              </div>
            )}

          {/* Helpful nudge if player taps an Ork stack while still in Movement Phase */}
          {gameState.activeFaction === 'imperial' &&
            gameState.currentPhase === 'movement' &&
            getCombatUnitsInArea(gameState, area.id, 'ork').length > 0 && (
              <div className="text-[10px] font-mono text-amber-300 bg-amber-950/50 border border-amber-500/35 rounded-lg px-2 py-1">
                Currently in Movement Phase — tap <strong>End Movement →</strong> when ready to attack!
              </div>
            )}

          {areaCounters.length === 0 ? (
            <p className="text-[11px] text-slate-500">Unoccupied territory.</p>
          ) : (
            <div className="flex gap-2 overflow-x-auto tactical-scroll pb-0.5">
              {areaCounters.map((inst) => {
                const def = COUNTER_BY_ID[inst.id];
                const isMovable =
                  gameState.activeFaction === 'imperial' &&
                  gameState.currentPhase === 'movement' &&
                  def.faction === 'imperial' &&
                  !def.isHive &&
                  !def.isFactory &&
                  !def.isFortification &&
                  getEffectiveStats(def, inst.flipped).mov > inst.mpSpent &&
                  !inst.stoppedInDifficultTerrain;

                return (
                  <CounterChip
                    key={inst.id}
                    counterId={inst.id}
                    instance={inst}
                    size="sm"
                    selected={selectedMoveCounterIds.includes(inst.id)}
                    dimmed={
                      gameState.currentPhase === 'movement' &&
                      def.faction === 'imperial' &&
                      !def.isHive &&
                      !def.isFactory &&
                      !isMovable
                    }
                    onClick={() => {
                      if (isMovable) toggleMoveCounter(inst.id);
                    }}
                  />
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Primary Thumb-Zone Command Bar */}
      <div className="px-3 py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {/* Special Cards Button */}
          <button
            type="button"
            onClick={() => setSpecialCardTrayOpen(true)}
            className={`px-3 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 active:scale-95 transition ${
              !gameState.specialCardPlayedThisSegment && gameState.imperialSpecialHand.length > 0
                ? 'bg-indigo-950/80 border-indigo-400/60 text-indigo-100'
                : 'bg-slate-900 border-slate-700 text-slate-400'
            }`}
          >
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>Cards ({gameState.imperialSpecialHand.length})</span>
          </button>

          {/* Build / Manufactorum Button */}
          <button
            type="button"
            onClick={() => setBuildDrawerOpen(true)}
            className={`px-3 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 active:scale-95 transition ${
              gameState.currentPhase === 'build' && gameState.activeFaction === 'imperial'
                ? 'bg-amber-500 border-amber-300 text-slate-950 animate-pulse'
                : 'bg-slate-900 border-slate-700 text-slate-200'
            }`}
          >
            <Factory className="w-4 h-4" />
            <span>Build</span>
          </button>

          {/* Undo Movement Button */}
          {gameState.currentPhase === 'movement' &&
            gameState.activeFaction === 'imperial' &&
            movementUndoSnapshot && (
              <button
                type="button"
                onClick={undoMovementPhase}
                className="p-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 active:scale-95"
                title="Undo moves in this Movement Phase"
                aria-label="Undo Movement"
              >
                <Undo2 className="w-4 h-4" />
              </button>
            )}
        </div>

        {/* End Phase CTA */}
        <button
          type="button"
          disabled={hasBlockingPending || gameState.activeFaction !== 'imperial'}
          onClick={() => {
            const hasUnspentImperialBp =
              gameState.activeFaction === 'imperial' &&
              gameState.currentPhase === 'build' &&
              !gameState.hasShiftedProductionThisPhase &&
              gameState.buildPointsRemainingThisPhase > 0;
            if (hasUnspentImperialBp) {
              setConfirmEndBuildOpen(true);
            } else {
              endCurrentPhase();
            }
          }}
          className={`px-4 py-2.5 rounded-xl font-display font-black text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-md transition ${
            hasBlockingPending || gameState.activeFaction !== 'imperial'
              ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
              : 'bg-gradient-to-r from-blue-600 to-sky-500 hover:from-blue-500 hover:to-sky-400 text-white active:scale-95'
          }`}
        >
          <CheckCircle className="w-4 h-4" />
          <span>End {gameState.currentPhase}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Unspent Build Points Warning Dialog when Ending Build Phase */}
      {confirmEndBuildOpen &&
        gameState.activeFaction === 'imperial' &&
        gameState.currentPhase === 'build' &&
        !gameState.hasShiftedProductionThisPhase &&
        gameState.buildPointsRemainingThisPhase > 0 && (() => {
          const affordableCount = IMPERIAL_BUILD_CATEGORIES.filter(
            (cat) =>
              cat.cost <= gameState.buildPointsRemainingThisPhase &&
              getAvailableImperialPoolUnits(gameState, cat.category).length > 0
          ).length;
          return (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs"
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="end-build-unspent-bp-title"
            >
              <div className="w-full max-w-sm rounded-2xl border border-amber-400/70 bg-slate-950 shadow-2xl p-4 space-y-3">
                <div className="flex items-start gap-2.5">
                  <div className="p-2 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-300 shrink-0">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <h3
                      id="end-build-unspent-bp-title"
                      className="font-display font-black text-sm text-amber-100 uppercase tracking-wide"
                    >
                      Unspent Build Points ({gameState.buildPointsRemainingThisPhase} BP)
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      You still have{' '}
                      <strong className="text-amber-300">
                        {gameState.buildPointsRemainingThisPhase} BP
                      </strong>{' '}
                      unspent this Build Phase. Ending the Build Phase now will advance the
                      Production Track and forfeit unused Build Points.
                    </p>
                    <p className="text-[11px] font-mono text-slate-400">
                      {affordableCount > 0
                        ? `${affordableCount} unit type${
                            affordableCount === 1 ? '' : 's'
                          } can still be ordered in the Manufactorum.`
                        : `No units left in the pool cost ${gameState.buildPointsRemainingThisPhase} BP or less.`}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmEndBuildOpen(false);
                      setBuildDrawerOpen(true);
                    }}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-display font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow active:scale-95"
                  >
                    <Factory className="w-4 h-4" />
                    Open Build Drawer
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmEndBuildOpen(false)}
                      className="py-2 rounded-xl border border-slate-700 bg-slate-900 text-slate-300 text-xs font-bold active:scale-95"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmEndBuildOpen(false);
                        endCurrentPhase();
                      }}
                      className="py-2 rounded-xl border border-red-500/50 bg-red-950/70 hover:bg-red-900/70 text-red-200 text-xs font-bold active:scale-95"
                    >
                      End Build Anyway
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
    </section>
  );
};
