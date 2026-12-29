import React from 'react';
import { ScrollText, X } from 'lucide-react';
import { useGameStore } from '../store/gameStore';

export const BattleLogModal: React.FC = () => {
  const { gameState, logOpen, setLogOpen } = useGameStore();
  if (!logOpen || !gameState) return null;

  const events = [...gameState.eventLog].reverse();

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-3">
      <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-[#111827] shadow-2xl flex flex-col max-h-[82dvh] overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-800 bg-slate-900 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ScrollText className="w-5 h-5 text-amber-400" />
            <h2 className="font-display font-bold text-sm text-amber-100 uppercase">
              Campaign Chronology ({events.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setLogOpen(false)}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3 space-y-2 overflow-y-auto tactical-scroll">
          {events.map((evt) => (
            <div
              key={evt.id}
              className={`rounded-xl border p-2.5 text-xs ${
                evt.faction === 'ork'
                  ? 'border-emerald-900/70 bg-emerald-950/25'
                  : evt.faction === 'imperial'
                  ? 'border-blue-900/70 bg-blue-950/25'
                  : 'border-amber-900/50 bg-amber-950/20'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-100">{evt.title}</span>
                <span className="text-[10px] font-mono text-slate-400 shrink-0">T{evt.turn}</span>
              </div>
              <p className="text-slate-300 mt-0.5 leading-snug">{evt.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
