import React, { useState } from 'react';
import {
  Play,
  RotateCcw,
  GraduationCap,
  BookOpen,
  Volume2,
  VolumeX,
  Music,
  Shield,
  Skull,
  Flame,
  ChevronRight,
} from 'lucide-react';
import { AIDifficulty } from '../engine/types';
import { useGameStore } from '../store/gameStore';
import { MARTIAL_SOUNDTRACKS } from '../audio/soundtracks';
import { TUTORIAL_SCENARIOS } from '../data/tutorials';

const DIFFICULTIES: {
  id: AIDifficulty;
  label: string;
  desc: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'skirmish',
    label: 'Skirmish Boyz',
    desc: 'Direct, greedy Ork assaults — great for learning.',
    icon: <Shield className="w-4 h-4 text-emerald-400" />,
  },
  {
    id: 'warboss',
    label: 'Standard Warboss',
    desc: 'Authentic 1992 challenge: smart CRT odds & Ghazghkull rerolls.',
    icon: <Flame className="w-4 h-4 text-amber-400" />,
  },
  {
    id: 'ghazghkull',
    label: 'Brutal Ghazghkull',
    desc: 'Ruthless Hive sniping, flanking supply cuts & coordinated Waaagh!',
    icon: <Skull className="w-4 h-4 text-red-400" />,
  },
];

export const MainMenu: React.FC = () => {
  const {
    savedCampaignSummary,
    completedTutorials,
    audio,
    startNewCampaign,
    resumeCampaign,
    setScreen,
    toggleSfx,
    toggleMusic,
    setAudioModalOpen,
  } = useGameStore();

  const [difficulty, setDifficulty] = useState<AIDifficulty>('warboss');
  const [setupMode, setSetupMode] = useState<'default' | 'free'>('default');
  const currentTrack = MARTIAL_SOUNDTRACKS[audio.currentTrackIndex];

  return (
    <div className="h-full w-full flex flex-col bg-[#0d1117] relative overflow-hidden">
      {/* Volcanic Gothic Ambient Glow */}
      <div
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          background:
            'radial-gradient(circle at 50% 10%, rgba(217,119,6,0.32), transparent 55%), radial-gradient(circle at 15% 85%, rgba(29,78,216,0.22), transparent 50%), radial-gradient(circle at 85% 80%, rgba(21,128,61,0.22), transparent 50%)',
        }}
      />

      <div className="relative z-10 flex-1 overflow-y-auto tactical-scroll px-5 safe-pt safe-pb flex flex-col justify-between gap-5 max-w-md mx-auto w-full py-5">
        {/* Title Emblem */}
        <header className="text-center space-y-2 pt-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-amber-500/40 bg-amber-950/40 text-amber-300 text-[10px] font-mono font-bold tracking-widest uppercase">
            <span>1992 Base Box Edition</span>
            <span>•</span>
            <span>145 Counters</span>
          </div>
          <h1 className="font-display font-black text-3xl tracking-wider uppercase leading-none text-transparent bg-clip-text bg-gradient-to-b from-amber-200 via-amber-400 to-orange-600 drop-shadow-sm">
            Battle for Armageddon
          </h1>
          <p className="text-xs text-slate-400 max-w-xs mx-auto">
            Command the Imperium of Man across Armageddon Secundus against Ghazghkull’s Ork Waaagh!
          </p>
        </header>

        {/* Primary Actions */}
        <div className="space-y-3">
          {/* Resume Campaign Banner (if saved game exists) */}
          {savedCampaignSummary && (
            <button
              type="button"
              onClick={resumeCampaign}
              className="w-full rounded-2xl border-2 border-emerald-400/70 bg-gradient-to-r from-emerald-950/90 to-slate-900 p-4 text-left shadow-lg active:scale-[0.98] transition flex items-center justify-between"
            >
              <div>
                <div className="flex items-center gap-2">
                  <Play className="w-4 h-4 text-emerald-400 fill-emerald-400" />
                  <span className="font-display font-extrabold text-sm tracking-wide uppercase text-emerald-200">
                    Resume Saved Campaign
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-0.5 font-mono">
                  Turn {savedCampaignSummary.turn}/8 • {savedCampaignSummary.buildPoints} BP •{' '}
                  {savedCampaignSummary.difficulty.toUpperCase()}
                </p>
              </div>
              <ChevronRight className="w-5 h-5 text-emerald-300 shrink-0" />
            </button>
          )}

          {/* New Campaign Card + AI Difficulty + Setup Mode Selector */}
          <div className="rounded-2xl border border-slate-700/90 bg-slate-900/85 p-3.5 space-y-3 shadow-xl">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Ork AI Difficulty
              </span>
              <span className="text-[10px] font-mono text-blue-300">YOU PLAY: IMPERIUM</span>
            </div>

            <div className="grid grid-cols-1 gap-1.5">
              {DIFFICULTIES.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDifficulty(d.id)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border text-left transition ${
                    difficulty === d.id
                      ? 'bg-amber-500/15 border-amber-400 text-amber-100'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="shrink-0">{d.icon}</div>
                  <div className="min-w-0">
                    <div className="font-bold text-xs text-slate-100">{d.label}</div>
                    <div className="text-[11px] text-slate-400 leading-tight">{d.desc}</div>
                  </div>
                </button>
              ))}
            </div>

            {/* Imperial Starting Setup Mode Toggle */}
            <div className="space-y-1.5 pt-1 border-t border-slate-800">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                Imperial Starting Deployment
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSetupMode('default')}
                  className={`px-3 py-2 rounded-xl border text-left transition ${
                    setupMode === 'default'
                      ? 'bg-blue-500/20 border-blue-400 text-blue-100'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="font-bold text-xs text-slate-100">Default (1992)</div>
                  <div className="text-[10px] text-slate-400 leading-tight mt-0.5">
                    Historical border &amp; Hive garrisons
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setSetupMode('free')}
                  className={`px-3 py-2 rounded-xl border text-left transition ${
                    setupMode === 'free'
                      ? 'bg-blue-500/20 border-blue-400 text-blue-100'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="font-bold text-xs text-slate-100">Free Setup</div>
                  <div className="text-[10px] text-slate-400 leading-tight mt-0.5">
                    Place your 30 starting units manually
                  </div>
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => startNewCampaign(difficulty, setupMode)}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-display font-black text-sm tracking-wider uppercase shadow-lg shadow-amber-900/40 active:scale-[0.98] transition flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              {setupMode === 'free'
                ? 'Start Free Setup'
                : savedCampaignSummary
                ? 'Start New Campaign'
                : 'Deploy to Armageddon'}
            </button>
          </div>

          {/* Secondary Menu Grid: Tutorials + Full 1992 Rules Section */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setScreen('tutorials')}
              className="rounded-2xl border border-blue-500/40 bg-blue-950/35 hover:bg-blue-950/55 p-3.5 text-left active:scale-[0.98] transition flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between">
                <GraduationCap className="w-6 h-6 text-blue-400" />
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-blue-900/80 text-blue-200">
                  {completedTutorials.length}/{TUTORIAL_SCENARIOS.length}
                </span>
              </div>
              <div>
                <div className="font-display font-bold text-sm text-blue-100">Tutorials</div>
                <p className="text-[11px] text-slate-400 leading-tight mt-0.5">
                  5 standalone one-off tactical lessons
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setScreen('rules')}
              className="rounded-2xl border border-amber-500/40 bg-amber-950/30 hover:bg-amber-950/50 p-3.5 text-left active:scale-[0.98] transition flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between">
                <BookOpen className="w-6 h-6 text-amber-400" />
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-900/70 text-amber-200">
                  1992
                </span>
              </div>
              <div>
                <div className="font-display font-bold text-sm text-amber-100">Rules & CRT</div>
                <p className="text-[11px] text-slate-400 leading-tight mt-0.5">
                  Full rulebook, CRT, 24 cards & units
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* Audio & 8 Martial Soundtracks Dock */}
        <footer className="rounded-2xl border border-slate-800 bg-slate-900/90 p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={toggleSfx}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border text-xs font-bold transition ${
                audio.sfxEnabled
                  ? 'border-emerald-500/50 bg-emerald-950/50 text-emerald-200'
                  : 'border-slate-700 bg-slate-950 text-slate-500'
              }`}
            >
              {audio.sfxEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              SFX: {audio.sfxEnabled ? 'ON' : 'OFF'}
            </button>

            <button
              type="button"
              onClick={toggleMusic}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border text-xs font-bold transition ${
                audio.musicEnabled
                  ? 'border-amber-500/50 bg-amber-950/50 text-amber-200'
                  : 'border-slate-700 bg-slate-950 text-slate-500'
              }`}
            >
              <Music className="w-4 h-4" />
              Music: {audio.musicEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setAudioModalOpen(true)}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-amber-500/40 transition text-left"
          >
            <div className="min-w-0 pr-2">
              <div className="text-[10px] font-mono uppercase text-amber-400">
                Track {currentTrack.number}/8 • Martial Score
              </div>
              <div className="text-xs font-semibold text-slate-200 truncate">
                {currentTrack.title}
              </div>
            </div>
            <span className="text-[10px] font-bold text-slate-400 shrink-0 flex items-center gap-0.5">
              Select <ChevronRight className="w-3.5 h-3.5" />
            </span>
          </button>

          <div className="flex items-center justify-between pt-1 border-t border-slate-800/80 text-[10px] font-mono text-slate-500">
            <span>Map v4 • 83 Zones</span>
            <button
              type="button"
              onClick={async () => {
                try {
                  if ('serviceWorker' in navigator) {
                    const regs = await navigator.serviceWorker.getRegistrations();
                    await Promise.all(regs.map((r) => r.unregister()));
                  }
                  if ('caches' in window) {
                    const keys = await caches.keys();
                    await Promise.all(keys.map((k) => caches.delete(k)));
                  }
                } catch {
                  // ignore cache errors
                }
                window.location.reload();
              }}
              className="text-sky-400 hover:text-sky-300 underline underline-offset-2"
            >
              Force Refresh App
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};
