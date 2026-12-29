import React from 'react';
import { Sparkles, X, Zap } from 'lucide-react';
import { SPECIAL_CARD_BY_ID } from '../data/cards';
import { canPlaySpecialCard } from '../engine/specialCards';
import { useGameStore } from '../store/gameStore';

export const SpecialCardTray: React.FC = () => {
  const {
    gameState,
    specialCardTrayOpen,
    setSpecialCardTrayOpen,
    activateSpecialCard,
  } = useGameStore();

  if (!specialCardTrayOpen || !gameState) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-t-3xl border-t border-x border-indigo-400/50 bg-[#111827] shadow-2xl flex flex-col max-h-[82dvh] safe-pb">
        <div className="px-4 py-3 border-b border-slate-800 bg-slate-900/95 flex items-center justify-between rounded-t-3xl">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-display font-extrabold text-sm text-indigo-100 uppercase">
                Imperial Special Cards
              </h2>
              <p className="text-[11px] text-slate-400">
                {gameState.specialCardPlayedThisSegment
                  ? 'Already played 1 Special Card this Action Segment'
                  : 'Play up to 1 Special Card per Action Segment'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSpecialCardTrayOpen(false)}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-2.5 overflow-y-auto tactical-scroll">
          {gameState.imperialSpecialHand.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6">
              No Special Cards in hand. You draw 1 at the start of every Turn!
            </p>
          ) : (
            gameState.imperialSpecialHand.map((cardId) => {
              const def = SPECIAL_CARD_BY_ID[cardId];
              const playable = canPlaySpecialCard(gameState, 'imperial', cardId);
              return (
                <div
                  key={cardId}
                  className={`rounded-2xl border p-3.5 space-y-2 ${
                    playable
                      ? 'border-indigo-400/60 bg-indigo-950/35'
                      : 'border-slate-800 bg-slate-900/60 opacity-65'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display font-bold text-sm text-amber-200">{def.name}</h3>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300 uppercase">
                      {def.timing === 'combat' ? 'Combat Phase' : 'Any Phase'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{def.description}</p>
                  <button
                    type="button"
                    disabled={!playable}
                    onClick={() => activateSpecialCard(cardId)}
                    className={`w-full py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition ${
                      playable
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 active:scale-[0.98]'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Zap className="w-3.5 h-3.5" />
                    {playable
                      ? def.needsTargetArea
                        ? 'Select Target Area'
                        : 'Play Card Now'
                      : gameState.specialCardPlayedThisSegment
                      ? 'Limit Reached This Segment'
                      : def.timing === 'combat'
                      ? 'Playable in Combat Phase Only'
                      : 'No Valid Targets'}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
