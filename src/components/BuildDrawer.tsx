import React, { useEffect, useState } from 'react';
import {
  Factory,
  X,
  ArrowRight,
  MapPin,
  Undo2,
  Sparkles,
  Check,
  AlertTriangle,
} from 'lucide-react';
import { COUNTER_BY_ID, IMPERIAL_BUILD_CATEGORIES } from '../data/counters';
import {
  getAvailableImperialPoolUnits,
  getProductionTrackSnapshot,
} from '../engine/production';
import { UnitCategory } from '../engine/types';
import { useGameStore } from '../store/gameStore';
import { CounterChip } from './CounterChip';

export const BuildDrawer: React.FC = () => {
  const {
    gameState,
    buildDrawerOpen,
    setBuildDrawerOpen,
    buyImperialUnit,
    cancelPendingBuild,
    cancelAllPendingBuilds,
    shiftProductionTrack,
    startDeployReadyUnit,
  } = useGameStore();

  // First-tap counter preview state (tap category -> inspect counter stats -> tap counter again to build or X to cancel)
  const [previewCategory, setPreviewCategory] = useState<UnitCategory | null>(null);
  // Confirmation dialog state when player tries to advance track (or deploy READY) with unspent BP
  const [unspentBpConfirm, setUnspentBpConfirm] = useState<
    { mode: 'advance' } | { mode: 'deploy'; counterId: string } | null
  >(null);

  useEffect(() => {
    if (!buildDrawerOpen || gameState?.hasShiftedProductionThisPhase) {
      setPreviewCategory(null);
      setUnspentBpConfirm(null);
    }
  }, [buildDrawerOpen, gameState?.hasShiftedProductionThisPhase]);

  if (!buildDrawerOpen || !gameState) return null;

  const isBuildPhase =
    gameState.activeFaction === 'imperial' && gameState.currentPhase === 'build';
  const track = getProductionTrackSnapshot(gameState);
  const pendingBuilds = !gameState.hasShiftedProductionThisPhase
    ? gameState.purchasedThisBuildPhase ?? []
    : [];
  const hasUnspentBp =
    isBuildPhase &&
    !gameState.hasShiftedProductionThisPhase &&
    gameState.buildPointsRemainingThisPhase > 0;
  const affordableCategoryCount = hasUnspentBp
    ? IMPERIAL_BUILD_CATEGORIES.filter(
        (cat) =>
          cat.cost <= gameState.buildPointsRemainingThisPhase &&
          getAvailableImperialPoolUnits(gameState, cat.category).length > 0
      ).length
    : 0;

  // Resolve the currently previewed counter from pool (if any)
  const previewCatDef = previewCategory
    ? IMPERIAL_BUILD_CATEGORIES.find((c) => c.category === previewCategory) ?? null
    : null;
  const previewPool = previewCategory
    ? getAvailableImperialPoolUnits(gameState, previewCategory)
    : [];
  const previewCounterId = previewPool[0] ?? null;
  const previewCounterDef = previewCounterId ? COUNTER_BY_ID[previewCounterId] : null;
  const canConfirmPreviewBuild =
    isBuildPhase &&
    !gameState.hasShiftedProductionThisPhase &&
    Boolean(previewCounterId) &&
    Boolean(previewCatDef) &&
    gameState.buildPointsRemainingThisPhase >= (previewCatDef?.cost ?? 999);

  const handleConfirmPreviewBuild = () => {
    if (!previewCounterId || !canConfirmPreviewBuild) return;
    buyImperialUnit(previewCounterId);
    // Keep preview open only if another unit of this category can still be built; otherwise dismiss
    const remainingBp =
      gameState.buildPointsRemainingThisPhase - (previewCatDef?.cost ?? 0);
    if (previewPool.length <= 1 || remainingBp < (previewCatDef?.cost ?? 999)) {
      setPreviewCategory(null);
    }
  };

  const handleRequestAdvanceTrack = () => {
    setPreviewCategory(null);
    if (hasUnspentBp) {
      setUnspentBpConfirm({ mode: 'advance' });
    } else {
      shiftProductionTrack();
    }
  };

  const handleConfirmUnspentBpProceed = () => {
    const pending = unspentBpConfirm;
    setUnspentBpConfirm(null);
    if (!pending) return;
    if (pending.mode === 'advance') {
      shiftProductionTrack();
    } else {
      startDeployReadyUnit(pending.counterId);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-t-3xl border-t border-x border-amber-500/40 bg-[#111827] shadow-2xl flex flex-col max-h-[88dvh] safe-pb">
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-800 bg-slate-900/95 flex items-center justify-between rounded-t-3xl">
          <div className="flex items-center gap-2">
            <Factory className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-display font-extrabold text-sm text-amber-100 uppercase">
                Imperial Manufactorum
              </h2>
              <p className="text-[11px] font-mono text-slate-400">
                {isBuildPhase
                  ? `Remaining: ${gameState.buildPointsRemainingThisPhase} BP${
                      gameState.turn === 1 ? ' (Turn 1 Halved!)' : ''
                    }`
                  : `Track Capacity: ${gameState.buildPoints} BP (View Only)`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setBuildDrawerOpen(false)}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
            aria-label="Close Build Drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto tactical-scroll">
          {/* 4-Box Production Track + READY Box */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                4-Box Production Track → READY
              </span>
              {isBuildPhase && !gameState.hasShiftedProductionThisPhase && (
                <button
                  type="button"
                  onClick={handleRequestAdvanceTrack}
                  className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[11px] uppercase flex items-center gap-1 shadow active:scale-95"
                >
                  {pendingBuilds.length > 0 ? 'Commit & Advance' : 'Advance Track'}{' '}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-4 gap-1.5 text-center">
              {(
                [
                  { label: 'Box 4', list: track.box4 },
                  { label: 'Box 3', list: track.box3 },
                  { label: 'Box 2', list: track.box2 },
                  { label: 'Box 1', list: track.box1 },
                ] as const
              ).map((b) => (
                <div
                  key={b.label}
                  className="rounded-xl border border-slate-800 bg-slate-950/80 p-2 min-h-[76px]"
                >
                  <div className="text-[10px] font-mono font-bold text-slate-400 mb-1">
                    {b.label}
                  </div>
                  <div className="space-y-1">
                    {b.list.length === 0 ? (
                      <div className="text-[10px] text-slate-600">—</div>
                    ) : (
                      b.list.map((id) => {
                        const isPending = pendingBuilds.includes(id);
                        return (
                          <div
                            key={id}
                            className={`text-[9px] font-bold rounded px-1 py-0.5 flex items-center justify-between gap-0.5 ${
                              isPending
                                ? 'bg-amber-500/25 border border-amber-400/60 text-amber-100'
                                : 'bg-blue-900/80 text-blue-100'
                            }`}
                          >
                            <span className="truncate">{COUNTER_BY_ID[id]?.shortName}</span>
                            {isPending && (
                              <button
                                type="button"
                                onClick={() => cancelPendingBuild(id)}
                                className="text-red-300 hover:text-red-100 shrink-0"
                                title="Cancel & refund this build"
                                aria-label={`Cancel ${COUNTER_BY_ID[id]?.name}`}
                              >
                                <X className="w-2.5 h-2.5" />
                              </button>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Pre-Commit Pending Orders Strip (Cancel / Refund before committing track!) */}
            {isBuildPhase && !gameState.hasShiftedProductionThisPhase && pendingBuilds.length > 0 && (
              <div className="rounded-xl border border-amber-400/60 bg-amber-950/35 p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-200">
                    Pending Orders ({pendingBuilds.length}) — Uncommitted
                  </span>
                  <button
                    type="button"
                    onClick={cancelAllPendingBuilds}
                    className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-red-950/80 border border-red-500/50 text-red-200 hover:bg-red-900/80 flex items-center gap-1 active:scale-95"
                  >
                    <Undo2 className="w-3 h-3" />
                    Cancel All
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {pendingBuilds.map((id) => {
                    const def = COUNTER_BY_ID[id];
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => cancelPendingBuild(id)}
                        className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-900 border border-amber-400/50 text-[11px] text-amber-100 hover:border-red-400 active:scale-95 transition"
                        title="Tap to cancel & refund BP"
                      >
                        <span className="font-bold">{def?.shortName}</span>
                        <span className="text-[10px] font-mono text-amber-300">
                          +{def?.buildCost}BP
                        </span>
                        <X className="w-3.5 h-3.5 text-red-400" />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* READY Deployment Tray */}
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/20 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-300 uppercase flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" />
                  READY Box ({track.ready.length})
                </span>
                <span className="text-[10px] text-slate-400">
                  {isBuildPhase ? 'Tap unit to deploy onto intact Hive/Factory' : 'Deploy in Build Phase'}
                </span>
              </div>
              {track.ready.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No units currently in READY. Buy Box-1 units or Advance Track!
                </p>
              ) : (
                <div className="flex gap-2 overflow-x-auto tactical-scroll pb-1">
                  {track.ready.map((id) => (
                    <CounterChip
                      key={id}
                      counterId={id}
                      instance={gameState.counters[id]}
                      size="sm"
                      onClick={() => {
                        if (!isBuildPhase) return;
                        if (hasUnspentBp) {
                          setPreviewCategory(null);
                          setUnspentBpConfirm({ mode: 'deploy', counterId: id });
                        } else {
                          startDeployReadyUnit(id);
                        }
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 2-Tap Counter Inspection & Confirmation Card */}
          {previewCategory && previewCounterId && previewCounterDef && previewCatDef && (
            <div className="rounded-2xl border-2 border-amber-400 bg-gradient-to-br from-slate-900 via-blue-950/70 to-slate-950 p-3 shadow-xl space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  Unit Counter Preview — Tap Counter to Build
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewCategory(null)}
                  className="p-1 rounded-lg bg-slate-800/90 border border-slate-700 text-slate-300 hover:text-white hover:border-red-400 active:scale-95"
                  aria-label="Cancel unit selection"
                  title="Cancel"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-3">
                {/* Tapping the Counter Chip itself confirms and builds the unit! */}
                <div className="shrink-0">
                  <CounterChip
                    counterId={previewCounterId}
                    instance={gameState.counters[previewCounterId]}
                    size="md"
                    selected={canConfirmPreviewBuild}
                    dimmed={!canConfirmPreviewBuild}
                    onClick={handleConfirmPreviewBuild}
                  />
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="font-display font-bold text-sm text-white leading-tight">
                    {previewCounterDef.name}
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[10px] font-mono">
                    <span className="px-1.5 py-0.5 rounded bg-slate-800 text-amber-200 font-bold">
                      ATK {previewCounterDef.atk}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-800 text-sky-200 font-bold">
                      DEF {previewCounterDef.def}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-800 text-emerald-200 font-bold">
                      MOV {previewCounterDef.mov}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">
                      {previewCatDef.cost} BP • Box {previewCatDef.box}
                    </span>
                  </div>
                  {previewCounterDef.specialRule && (
                    <p className="text-[10px] text-slate-300 leading-snug">
                      {previewCounterDef.specialRule}
                    </p>
                  )}
                  {previewCatDef.box === 1 && (
                    <p className="text-[10px] text-emerald-300 font-semibold">
                      Box 1: Enters READY immediately when you Commit &amp; Advance Track!
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => setPreviewCategory(null)}
                  className="px-3 py-2 rounded-xl border border-slate-700 bg-slate-900 text-slate-300 text-xs font-bold flex items-center gap-1 active:scale-95"
                >
                  <X className="w-3.5 h-3.5" />
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!canConfirmPreviewBuild}
                  onClick={handleConfirmPreviewBuild}
                  className={`flex-1 py-2 rounded-xl font-display font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition ${
                    canConfirmPreviewBuild
                      ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 shadow active:scale-95'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <Check className="w-4 h-4" />
                  {canConfirmPreviewBuild
                    ? `Build ${previewCounterDef.shortName} (−${previewCatDef.cost} BP)`
                    : !isBuildPhase
                    ? 'Build Phase Required'
                    : gameState.hasShiftedProductionThisPhase
                    ? 'Track Already Committed'
                    : `Need ${previewCatDef.cost} BP`}
                </button>
              </div>
            </div>
          )}

          {/* Purchase Grid — First Tap Inspects Counter Stats */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Purchase Reinforcements (Tap to Inspect)
              </span>
              {gameState.hasShiftedProductionThisPhase && isBuildPhase && (
                <span className="text-[10px] font-mono text-amber-400">
                  Track shifted — deploy READY units now
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              {IMPERIAL_BUILD_CATEGORIES.map((cat) => {
                const pool = getAvailableImperialPoolUnits(gameState, cat.category);
                const hasPool = pool.length > 0;
                const canBuy =
                  isBuildPhase &&
                  !gameState.hasShiftedProductionThisPhase &&
                  hasPool &&
                  gameState.buildPointsRemainingThisPhase >= cat.cost;
                const isSelected = previewCategory === cat.category;

                return (
                  <button
                    key={cat.category}
                    type="button"
                    disabled={!hasPool}
                    onClick={() =>
                      setPreviewCategory((prev) => (prev === cat.category ? null : cat.category))
                    }
                    className={`rounded-xl border p-2.5 text-left transition flex flex-col justify-between gap-1.5 ${
                      isSelected
                        ? 'bg-blue-950/90 border-amber-400 ring-1 ring-amber-400'
                        : canBuy
                        ? 'bg-slate-900 border-blue-500/50 hover:border-amber-400 active:scale-95'
                        : hasPool
                        ? 'bg-slate-950/80 border-slate-800 text-slate-400 opacity-75'
                        : 'bg-slate-950/50 border-slate-800/80 opacity-40 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1">
                      <span className="font-bold text-xs text-slate-100 leading-tight">
                        {cat.label}
                      </span>
                      <span className="text-[10px] font-mono font-black px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 shrink-0">
                        {cat.cost} BP
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span>Box {cat.box} • Pool: {pool.length}</span>
                      <span className="text-[9px] font-mono text-amber-300/90">
                        {isSelected ? 'Previewing' : hasPool ? 'Inspect' : 'Empty'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Unspent Build Points Warning Dialog */}
      {unspentBpConfirm && hasUnspentBp && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="drawer-unspent-bp-title"
        >
          <div className="w-full max-w-sm rounded-2xl border border-amber-400/70 bg-slate-950 shadow-2xl p-4 space-y-3">
            <div className="flex items-start gap-2.5">
              <div className="p-2 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-300 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3
                  id="drawer-unspent-bp-title"
                  className="font-display font-black text-sm text-amber-100 uppercase tracking-wide"
                >
                  Unspent Build Points ({gameState.buildPointsRemainingThisPhase} BP)
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {unspentBpConfirm.mode === 'advance' ? (
                    <>
                      You still have{' '}
                      <strong className="text-amber-300">
                        {gameState.buildPointsRemainingThisPhase} BP
                      </strong>{' '}
                      unused this Build Phase. Advancing the Production Track locks new orders and
                      forfeits any unspent Build Points.
                    </>
                  ) : (
                    <>
                      You still have{' '}
                      <strong className="text-amber-300">
                        {gameState.buildPointsRemainingThisPhase} BP
                      </strong>{' '}
                      unused. Deploying{' '}
                      <strong className="text-white">
                        {COUNTER_BY_ID[unspentBpConfirm.counterId]?.shortName}
                      </strong>{' '}
                      now will automatically advance the Production Track and forfeit any unspent
                      Build Points.
                    </>
                  )}
                </p>
                <p className="text-[11px] font-mono text-slate-400">
                  {affordableCategoryCount > 0
                    ? `${affordableCategoryCount} unit type${
                        affordableCategoryCount === 1 ? '' : 's'
                      } can still be ordered with your remaining BP.`
                    : `No units left in the pool cost ${gameState.buildPointsRemainingThisPhase} BP or less.`}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setUnspentBpConfirm(null)}
                className="py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-display font-black text-xs uppercase tracking-wider active:scale-95 shadow"
              >
                Go Back
              </button>
              <button
                type="button"
                onClick={handleConfirmUnspentBpProceed}
                className="py-2.5 rounded-xl border border-red-500/50 bg-red-950/70 hover:bg-red-900/70 text-red-200 font-bold text-xs active:scale-95"
              >
                {unspentBpConfirm.mode === 'advance' ? 'Advance Anyway' : 'Deploy Anyway'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
