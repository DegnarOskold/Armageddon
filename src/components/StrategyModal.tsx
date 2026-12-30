import React, { useEffect, useState } from 'react';
import { Swords, Check, AlertCircle, Map as MapIcon, Maximize2 } from 'lucide-react';
import { IMPERIAL_STRATEGY_CARDS } from '../data/cards';
import { StrategyCardId } from '../engine/types';
import { useGameStore } from '../store/gameStore';

export const StrategyModal: React.FC = () => {
  const {
    gameState,
    strategyModalMinimized,
    setStrategyModalMinimized,
    submitStrategyCards,
  } = useGameStore();
  const [selected, setSelected] = useState<StrategyCardId[]>([]);

  // Reset picks when entering a new turn's Strategy Segment
  useEffect(() => {
    setSelected([]);
  }, [gameState?.turn, gameState?.segment]);

  if (!gameState || gameState.segment !== 'strategy') return null;

  const toggleCard = (id: StrategyCardId) => {
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((c) => c !== id);
      if (prev.length >= 2) return [prev[0], id];
      return [...prev, id];
    });
  };

  const handleConfirm = () => {
    if (selected.length !== 2) return;
    submitStrategyCards([selected[0], selected[1]]);
    setSelected([]);
  };

  // Minimized state: non-blocking floating pill so player can pan, zoom & inspect the board!
  if (strategyModalMinimized) {
    return (
      <div className="fixed top-[104px] left-1/2 -translate-x-1/2 z-40 w-[calc(100%-24px)] max-w-md pointer-events-none">
        <div className="pointer-events-auto rounded-2xl border border-amber-400/70 bg-slate-950/95 shadow-2xl px-3 py-2 flex items-center justify-between gap-2 backdrop-blur-md">
          <div className="min-w-0">
            <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-300">
              Turn {gameState.turn} Strategy • Inspecting Map
            </div>
            <div className="text-[11px] text-slate-300 truncate">
              {selected.length}/2 Order Cards selected — tap any area to inspect
            </div>
          </div>
          <button
            type="button"
            onClick={() => setStrategyModalMinimized(false)}
            className="shrink-0 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-display font-black text-xs uppercase flex items-center gap-1 shadow active:scale-95"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            Orders
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-3">
      <div className="w-full max-w-md rounded-2xl border border-amber-500/50 bg-[#111827] shadow-2xl overflow-hidden flex flex-col max-h-[86dvh]">
        <div className="px-4 py-3 bg-gradient-to-r from-blue-950 to-slate-900 border-b border-slate-800">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-amber-300">
              Turn {gameState.turn} of {gameState.maxTurns} • Strategy Segment
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setStrategyModalMinimized(true)}
                className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-sky-200 flex items-center gap-1 active:scale-95 transition"
                title="Minimize to inspect the map before choosing orders"
              >
                <MapIcon className="w-3 h-3 text-sky-300" />
                Peek Map
              </button>
              <span className="text-[10px] font-mono px-2 py-1 rounded-lg bg-blue-900/80 text-blue-200 font-bold">
                {selected.length}/2
              </span>
            </div>
          </div>
          <h2 className="font-display font-black text-base text-white mt-1">
            Select 2 Strategy Cards in Order
          </h2>
          <p className="text-[11px] text-slate-300">
            Card #1 plays in your first Action Segment; Card #2 plays in your second.
          </p>
        </div>

        {gameState.turn === 1 && gameState.mode === 'campaign' && (
          <div className="px-4 py-2 bg-red-950/75 border-b border-red-500/40 flex items-start gap-2 text-[11px] text-red-200">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>
              <strong>First Turn Surprise:</strong> Orks automatically win Turn 1 Initiative, gain
              +1 to Ork attacks, and Imperial Build Points are halved ({Math.floor(gameState.buildPoints / 2)} BP).
            </span>
          </div>
        )}

        <div className="p-3 grid grid-cols-1 gap-2 overflow-y-auto tactical-scroll">
          {IMPERIAL_STRATEGY_CARDS.map((card) => {
            const idx = selected.indexOf(card.id);
            const isPicked = idx !== -1;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => toggleCard(card.id)}
                className={`w-full rounded-xl border p-3 text-left transition flex items-center justify-between gap-2 ${
                  isPicked
                    ? 'bg-blue-950/80 border-amber-400 ring-1 ring-amber-400'
                    : 'bg-slate-900/80 border-slate-800 hover:border-slate-600'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-display font-bold text-sm text-white">{card.name}</span>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-800 text-amber-300 uppercase">
                      {card.phases[0]} → {card.phases[1]}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                    {card.description}
                  </p>
                </div>

                <div className="shrink-0">
                  {isPicked ? (
                    <span className="w-8 h-8 rounded-full bg-amber-400 text-slate-950 font-mono font-black text-sm flex items-center justify-center shadow">
                      #{idx + 1}
                    </span>
                  ) : (
                    <span className="w-8 h-8 rounded-full border border-slate-700 bg-slate-950/60 flex items-center justify-center text-slate-600">
                      <Check className="w-4 h-4" />
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <div className="p-3 border-t border-slate-800 bg-slate-950/90">
          <button
            type="button"
            disabled={selected.length !== 2}
            onClick={handleConfirm}
            className={`w-full py-3.5 rounded-xl font-display font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition ${
              selected.length === 2
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 shadow-lg active:scale-[0.98]'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            <Swords className="w-4 h-4" />
            {gameState.turn === 1 && gameState.mode === 'campaign'
              ? 'Lock In Orders (Orks Go First)'
              : 'Lock In Orders & Roll Initiative'}
          </button>
        </div>
      </div>
    </div>
  );
};
