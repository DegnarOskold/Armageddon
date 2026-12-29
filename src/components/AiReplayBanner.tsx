import React, { useEffect } from 'react';
import { FastForward, SkipForward, Skull } from 'lucide-react';
import { CRT_RESULT_INFO } from '../data/crt';
import { useGameStore } from '../store/gameStore';

export const AiReplayBanner: React.FC = () => {
  const {
    isReplayingAi,
    aiReplayEvents,
    aiReplayIndex,
    aiReplaySpeed,
    stepAiReplay,
    skipAiReplay,
    toggleAiReplaySpeed,
  } = useGameStore();

  useEffect(() => {
    if (!isReplayingAi) return;
    const delayMs = aiReplaySpeed === 1 ? 1150 : 480;
    const timer = setTimeout(() => {
      stepAiReplay();
    }, delayMs);
    return () => clearTimeout(timer);
  }, [isReplayingAi, aiReplayIndex, aiReplaySpeed, stepAiReplay]);

  if (!isReplayingAi) return null;

  const currentEvt = aiReplayEvents[aiReplayIndex];
  const progressPct =
    aiReplayEvents.length > 0
      ? Math.min(100, Math.round(((aiReplayIndex + 1) / aiReplayEvents.length) * 100))
      : 100;

  return (
    <section className="bg-emerald-950/95 border-t-2 border-emerald-400 safe-pb z-40 shrink-0 shadow-[0_-10px_28px_rgba(0,0,0,0.65)]">
      {/* Progress bar */}
      <div className="h-1 w-full bg-emerald-950">
        <div
          className="h-full bg-emerald-400 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-emerald-800 border border-emerald-400 flex items-center justify-center shrink-0">
              <Skull className="w-4 h-4 text-amber-300" />
            </span>
            <div className="min-w-0">
              <div className="text-[10px] font-mono font-bold uppercase text-emerald-300 tracking-wider">
                ORK WAAAGH! TURN REPLAY ({aiReplayIndex + 1}/{Math.max(1, aiReplayEvents.length)})
              </div>
              <div className="font-display font-bold text-sm text-white truncate">
                {currentEvt?.title ?? 'Ork Warboss Planning...'}
              </div>
            </div>
          </div>

          {currentEvt?.crtResult && (
            <span
              className={`font-mono font-black text-xs px-2.5 py-1 rounded-lg shrink-0 ${
                CRT_RESULT_INFO[currentEvt.crtResult].colorClass
              }`}
            >
              {currentEvt.diceRoll ? `D${currentEvt.diceRoll} → ` : ''}
              {currentEvt.crtResult}
            </span>
          )}
        </div>

        <p className="text-xs text-emerald-100/90 leading-snug bg-black/30 rounded-xl px-3 py-2 border border-emerald-500/25">
          {currentEvt?.detail ?? 'Executing Ork maneuvers across Armageddon Secundus...'}
        </p>

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={toggleAiReplaySpeed}
            className="px-3 py-2 rounded-xl bg-slate-900 border border-emerald-500/40 text-emerald-200 font-mono font-bold text-xs flex items-center gap-1.5 active:scale-95"
          >
            <FastForward className="w-3.5 h-3.5" />
            Speed: {aiReplaySpeed}×
          </button>
          <button
            type="button"
            onClick={skipAiReplay}
            className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-display font-black text-xs uppercase flex items-center gap-1.5 active:scale-95"
          >
            <SkipForward className="w-3.5 h-3.5" />
            Skip Replay
          </button>
        </div>
      </div>
    </section>
  );
};
