import React from 'react';
import { BookOpen, Home, Volume2, VolumeX, Music, Skull, Shield, ScrollText } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { getHiveControlCounts } from '../engine/gameLoop';

export const TopHud: React.FC = () => {
  const {
    gameState,
    audio,
    returnToMenu,
    setCodexOpen,
    setAudioModalOpen,
    setLogOpen,
  } = useGameStore();

  if (!gameState) return null;

  const { imperialHives, orkHives } = getHiveControlCounts(gameState);
  const ghazgAlive = gameState.counters['ork_ghazghkull']?.location !== 'eliminated';

  const phaseLabel =
    gameState.segment === 'setup'
      ? 'FREE SETUP'
      : gameState.segment === 'strategy'
      ? 'STRATEGY'
      : gameState.segment === 'game_over'
      ? 'COMPLETE'
      : `${gameState.activeFaction === 'imperial' ? 'IMP' : 'ORK'} • ${(
          gameState.currentPhase ?? ''
        ).toUpperCase()}`;

  return (
    <header className="safe-pt px-2.5 pb-2 bg-slate-950/95 border-b border-slate-800 shrink-0 z-30">
      <div className="flex items-center justify-between gap-1.5">
        {/* Left: Menu + Turn/Phase Pill */}
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={returnToMenu}
            className="w-9 h-9 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 flex items-center justify-center shrink-0 active:scale-95"
            aria-label="Main Menu"
          >
            <Home className="w-4 h-4" />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-mono font-black text-xs text-amber-300">
                {gameState.mode === 'tutorial' ? 'TUTORIAL' : `T${gameState.turn}/${gameState.maxTurns}`}
              </span>
              <span
                className={`text-[10px] font-mono font-extrabold px-1.5 py-0.5 rounded truncate ${
                  gameState.activeFaction === 'ork'
                    ? 'bg-emerald-900/90 text-emerald-200 border border-emerald-500/40'
                    : 'bg-blue-900/90 text-blue-100 border border-blue-500/40'
                }`}
              >
                {phaseLabel}
              </span>
            </div>
            <div className="flex items-center gap-2 text-[10px] font-mono text-slate-300 mt-0.5">
              <span className="flex items-center gap-0.5 text-amber-200" title="Imperial Hives Held">
                <Shield className="w-3 h-3 text-blue-400" />
                {imperialHives}/5
              </span>
              <span className="text-slate-600">|</span>
              <span className="text-emerald-300" title="Ork Hives Captured (3 = Ork Win)">
                ORK:{orkHives}/3
              </span>
              <span className="text-slate-600">|</span>
              <span className="text-amber-300 font-bold">{gameState.buildPoints} BP</span>
              <span
                className={`inline-flex items-center gap-0.5 ${
                  ghazgAlive ? 'text-emerald-400' : 'text-red-400 line-through'
                }`}
                title="Warlord Ghazghkull Status"
              >
                <Skull className="w-3 h-3" />
                {ghazgAlive ? 'G' : 'DEAD'}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Log, Audio/Music, Codex */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setLogOpen(true)}
            className="w-9 h-9 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 flex items-center justify-center active:scale-95"
            aria-label="Battle Log"
          >
            <ScrollText className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setAudioModalOpen(true)}
            className={`w-9 h-9 rounded-xl border flex items-center justify-center active:scale-95 ${
              audio.musicEnabled || audio.sfxEnabled
                ? 'bg-slate-900 border-amber-500/40 text-amber-300'
                : 'bg-slate-900 border-slate-700 text-slate-500'
            }`}
            aria-label="Audio & Music Settings"
          >
            {audio.musicEnabled ? (
              <Music className="w-4 h-4" />
            ) : audio.sfxEnabled ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setCodexOpen(true)}
            className="w-9 h-9 rounded-xl bg-slate-900 border border-slate-700 text-amber-200 flex items-center justify-center active:scale-95"
            aria-label="Open 1992 Rules Codex"
          >
            <BookOpen className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Turn 1 Surprise Reminder Strip */}
      {gameState.mode === 'campaign' && gameState.turn === 1 && (
        <div className="mt-1.5 px-2 py-1 rounded-lg bg-red-950/60 border border-red-500/35 text-[10px] text-red-200 font-semibold text-center">
          TURN 1 SURPRISE: Orks win Initiative • Orks +1 Attack CRT • Imperial BP Halved ({Math.floor(gameState.buildPoints / 2)} BP)
        </div>
      )}
    </header>
  );
};
