import React from 'react';
import { Factory, X, ArrowRight, Plus, MapPin } from 'lucide-react';
import { COUNTER_BY_ID, IMPERIAL_BUILD_CATEGORIES } from '../data/counters';
import {
  getAvailableImperialPoolUnits,
  getProductionTrackSnapshot,
} from '../engine/production';
import { useGameStore } from '../store/gameStore';
import { CounterChip } from './CounterChip';

export const BuildDrawer: React.FC = () => {
  const {
    gameState,
    buildDrawerOpen,
    setBuildDrawerOpen,
    buyImperialUnit,
    shiftProductionTrack,
    startDeployReadyUnit,
  } = useGameStore();

  if (!buildDrawerOpen || !gameState) return null;

  const isBuildPhase =
    gameState.activeFaction === 'imperial' && gameState.currentPhase === 'build';
  const track = getProductionTrackSnapshot(gameState);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-t-3xl border-t border-x border-amber-500/40 bg-[#111827] shadow-2xl flex flex-col max-h-[86dvh] safe-pb">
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
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto tactical-scroll">
          {/* 4-Box Production Track + READY Box */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                4-Box Production Track → READY
              </span>
              {isBuildPhase && !gameState.hasShiftedProductionThisPhase && (
                <button
                  type="button"
                  onClick={shiftProductionTrack}
                  className="px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 font-black text-[11px] uppercase flex items-center gap-1 shadow active:scale-95"
                >
                  Advance Track <ArrowRight className="w-3.5 h-3.5" />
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
                      b.list.map((id) => (
                        <div
                          key={id}
                          className="text-[9px] font-bold bg-blue-900/80 text-blue-100 rounded px-1 py-0.5 truncate"
                        >
                          {COUNTER_BY_ID[id]?.shortName}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ))}
            </div>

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
                        if (isBuildPhase) startDeployReadyUnit(id);
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Purchase Grid */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Purchase Reinforcements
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
                const nextId = pool[0];
                const canBuy =
                  isBuildPhase &&
                  !gameState.hasShiftedProductionThisPhase &&
                  Boolean(nextId) &&
                  gameState.buildPointsRemainingThisPhase >= cat.cost;

                return (
                  <button
                    key={cat.category}
                    type="button"
                    disabled={!canBuy}
                    onClick={() => nextId && buyImperialUnit(nextId)}
                    className={`rounded-xl border p-2.5 text-left transition flex flex-col justify-between gap-1.5 ${
                      canBuy
                        ? 'bg-slate-900 border-blue-500/50 hover:border-amber-400 active:scale-95'
                        : 'bg-slate-950/60 border-slate-800/80 opacity-50 cursor-not-allowed'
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
                      {canBuy && <Plus className="w-3.5 h-3.5 text-amber-400" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
