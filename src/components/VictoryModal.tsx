import React from 'react';
import { Trophy, Skull, Shield, RotateCcw, Home } from 'lucide-react';
import { getHiveControlCounts } from '../engine/gameLoop';
import { useGameStore } from '../store/gameStore';

export const VictoryModal: React.FC = () => {
  const { gameState, startNewCampaign, returnToMenu } = useGameStore();
  if (!gameState || gameState.segment !== 'game_over') return null;

  const { imperialHives, orkHives } = getHiveControlCounts(gameState);
  const ghazgAlive = gameState.counters['ork_ghazghkull']?.location !== 'eliminated';

  const isImpWin = gameState.winner === 'imperial';
  const isOrkWin = gameState.winner === 'ork';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4">
      <div
        className={`w-full max-w-sm rounded-3xl border-2 p-6 text-center space-y-5 shadow-2xl ${
          isImpWin
            ? 'border-amber-400 bg-gradient-to-b from-blue-950 to-slate-950'
            : isOrkWin
            ? 'border-emerald-500 bg-gradient-to-b from-emerald-950 to-slate-950'
            : 'border-slate-500 bg-slate-900'
        }`}
      >
        <div className="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center bg-black/40 border border-white/15">
          {isImpWin ? (
            <Trophy className="w-9 h-9 text-amber-400" />
          ) : isOrkWin ? (
            <Skull className="w-9 h-9 text-emerald-400" />
          ) : (
            <Shield className="w-9 h-9 text-slate-300" />
          )}
        </div>

        <div className="space-y-1.5">
          <div className="text-[11px] font-mono uppercase tracking-widest text-amber-300 font-bold">
            Turn {gameState.turn} • Campaign Concluded
          </div>
          <h2 className="font-display font-black text-2xl uppercase text-white">
            {isImpWin
              ? 'Imperial Victory!'
              : isOrkWin
              ? 'Ork Waaagh! Victory'
              : 'Campaign Draw'}
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">{gameState.victoryReason}</p>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center bg-black/35 rounded-2xl p-3 border border-white/10 font-mono">
          <div>
            <div className="text-[10px] text-slate-400">IMP HIVES</div>
            <div className="text-base font-black text-blue-300">{imperialHives}/5</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400">ORK HIVES</div>
            <div className="text-base font-black text-emerald-300">{orkHives}/3</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400">GHAZGHKULL</div>
            <div
              className={`text-sm font-black ${
                ghazgAlive ? 'text-emerald-400' : 'text-amber-300'
              }`}
            >
              {ghazgAlive ? 'ALIVE' : 'SLAIN'}
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <button
            type="button"
            onClick={() => startNewCampaign(gameState.difficulty)}
            className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            Play Rematch
          </button>
          <button
            type="button"
            onClick={returnToMenu}
            className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center gap-2"
          >
            <Home className="w-4 h-4" />
            Return to Main Menu
          </button>
        </div>
      </div>
    </div>
  );
};
