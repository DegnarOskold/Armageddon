import React, { useState } from 'react';
import { GraduationCap, Lightbulb, CheckCircle2, ArrowRight } from 'lucide-react';
import { TUTORIAL_BY_ID, TUTORIAL_SCENARIOS } from '../data/tutorials';
import { useGameStore } from '../store/gameStore';

export const TutorialOverlay: React.FC = () => {
  const { gameState, tutorialCompleteModal, startTutorial, setScreen } = useGameStore();
  const [showHint, setShowHint] = useState(false);

  if (!gameState || gameState.mode !== 'tutorial' || !gameState.tutorialId) return null;
  const tut = TUTORIAL_BY_ID[gameState.tutorialId];
  if (!tut) return null;

  const stepIdx = gameState.tutorialStepIndex ?? 0;
  const currentStep = tut.steps[stepIdx];
  const nextTutorial = TUTORIAL_SCENARIOS.find((t) => t.number === tut.number + 1);

  if (tutorialCompleteModal) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4">
        <div className="w-full max-w-sm rounded-2xl border-2 border-emerald-400 bg-slate-900 p-5 text-center space-y-4 shadow-2xl">
          <div className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-400 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7 text-emerald-400" />
          </div>
          <div>
            <div className="text-[11px] font-mono font-bold uppercase text-emerald-300">
              Lesson {tut.number} Complete!
            </div>
            <h2 className="font-display font-black text-lg text-white mt-0.5">{tut.title}</h2>
            <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
              You mastered {tut.mechanics.join(', ')}. Your main campaign save remains untouched.
            </p>
          </div>

          <div className="space-y-2 pt-1">
            {nextTutorial && (
              <button
                type="button"
                onClick={() => startTutorial(nextTutorial.id)}
                className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5"
              >
                Next: Lesson {nextTutorial.number} — {nextTutorial.title}
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setScreen('tutorials')}
              className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs"
            >
              Back to Tutorials
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!currentStep) return null;

  return (
    <div className="px-3 py-2 bg-blue-950/90 border-b border-blue-500/50 text-xs shrink-0 z-20">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-blue-300 uppercase">
            <GraduationCap className="w-3.5 h-3.5" />
            <span>
              Lesson {tut.number} • Step {stepIdx + 1}/{tut.steps.length}: {currentStep.title}
            </span>
          </div>
          <p className="text-slate-100 leading-snug mt-0.5">{currentStep.instruction}</p>
          {showHint && (
            <p className="text-amber-300 text-[11px] mt-1 font-medium">💡 {currentStep.hint}</p>
          )}
        </div>
        <button
          type="button"
          onClick={() => setShowHint((h) => !h)}
          className="px-2 py-1 rounded-lg bg-blue-900/80 border border-blue-400/40 text-amber-200 text-[10px] font-bold shrink-0 flex items-center gap-1"
        >
          <Lightbulb className="w-3 h-3" />
          Hint
        </button>
      </div>
    </div>
  );
};
