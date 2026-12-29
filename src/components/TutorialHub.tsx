import React from 'react';
import { ArrowLeft, CheckCircle2, Play, GraduationCap } from 'lucide-react';
import { TUTORIAL_SCENARIOS } from '../data/tutorials';
import { useGameStore } from '../store/gameStore';

export const TutorialHub: React.FC = () => {
  const { completedTutorials, startTutorial, setScreen } = useGameStore();

  return (
    <div className="h-full w-full flex flex-col bg-[#0d1117]">
      <header className="safe-pt px-4 pb-3 border-b border-slate-800 bg-slate-950/90 flex items-center justify-between shrink-0">
        <button
          type="button"
          onClick={() => setScreen('menu')}
          className="flex items-center gap-1.5 px-2.5 py-2 -ml-2 rounded-xl text-amber-300 hover:bg-slate-800 text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          Menu
        </button>
        <div className="text-center">
          <h1 className="font-display font-extrabold text-sm tracking-wider text-blue-100 uppercase flex items-center justify-center gap-1.5">
            <GraduationCap className="w-4 h-4 text-blue-400" />
            Tactical Tutorials
          </h1>
          <p className="text-[10px] text-slate-400">
            Standalone One-Off Scenarios (Never Overwrites Campaign)
          </p>
        </div>
        <div className="w-14 text-right font-mono text-xs text-blue-300 font-bold">
          {completedTutorials.length}/{TUTORIAL_SCENARIOS.length}
        </div>
      </header>

      <main className="flex-1 overflow-y-auto tactical-scroll px-4 py-4 space-y-3 safe-pb max-w-md mx-auto w-full">
        <p className="text-xs text-slate-400 leading-relaxed bg-slate-900/60 border border-slate-800 rounded-xl p-3">
          Each tutorial drops you into a focused, isolated battle scenario to practice one core part
          of the 1992 ruleset in 2–3 minutes.
        </p>

        {TUTORIAL_SCENARIOS.map((tut) => {
          const done = completedTutorials.includes(tut.id);
          return (
            <div
              key={tut.id}
              className={`rounded-2xl border p-4 space-y-2.5 transition ${
                done
                  ? 'border-emerald-500/50 bg-emerald-950/20'
                  : 'border-slate-800 bg-slate-900/80'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-blue-900/80 text-blue-200">
                      LESSON {tut.number}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">{tut.duration}</span>
                    {done && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        DONE
                      </span>
                    )}
                  </div>
                  <h2 className="font-display font-bold text-sm text-slate-100 mt-1">
                    {tut.title}
                  </h2>
                  <p className="text-[11px] text-amber-300/90">{tut.subtitle}</p>
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">{tut.briefing}</p>

              <div className="flex flex-wrap gap-1.5">
                {tut.mechanics.map((m) => (
                  <span
                    key={m}
                    className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-950/80 border border-slate-700/80 text-slate-300"
                  >
                    {m}
                  </span>
                ))}
              </div>

              <button
                type="button"
                onClick={() => startTutorial(tut.id)}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 active:scale-[0.98] transition"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                {done ? 'Replay Lesson' : 'Launch Scenario'}
              </button>
            </div>
          );
        })}
      </main>
    </div>
  );
};
