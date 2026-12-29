import React from 'react';
import { Volume2, VolumeX, Music, X, Repeat, Play } from 'lucide-react';
import { MARTIAL_SOUNDTRACKS } from '../audio/soundtracks';
import { useGameStore } from '../store/gameStore';

export const AudioControlsModal: React.FC = () => {
  const {
    audioModalOpen,
    setAudioModalOpen,
    audio,
    toggleSfx,
    toggleMusic,
    selectTrack,
    toggleAutoCycleTracks,
  } = useGameStore();

  if (!audioModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-3">
      <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-[#111827] shadow-2xl overflow-hidden flex flex-col max-h-[85dvh]">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-900/90">
          <div className="flex items-center gap-2">
            <Music className="w-5 h-5 text-amber-400" />
            <h2 className="font-display font-bold text-base tracking-wide text-amber-100">
              VOX & MARTIAL SOUNDTRACKS
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setAudioModalOpen(false)}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            aria-label="Close Audio Settings"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto tactical-scroll">
          {/* Primary SFX & Music On/Off Switches */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={toggleSfx}
              className={`flex items-center justify-between px-3.5 py-3 rounded-xl border font-semibold text-sm transition ${
                audio.sfxEnabled
                  ? 'bg-emerald-950/60 border-emerald-500/70 text-emerald-200'
                  : 'bg-slate-900 border-slate-700 text-slate-400'
              }`}
            >
              <span className="flex items-center gap-2">
                {audio.sfxEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                SFX
              </span>
              <span className="text-xs font-mono px-1.5 py-0.5 rounded bg-black/40">
                {audio.sfxEnabled ? 'ON' : 'OFF'}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleMusic}
              className={`flex items-center justify-between px-3.5 py-3 rounded-xl border font-semibold text-sm transition ${
                audio.musicEnabled
                  ? 'bg-amber-950/60 border-amber-500/70 text-amber-200'
                  : 'bg-slate-900 border-slate-700 text-slate-400'
              }`}
            >
              <span className="flex items-center gap-2">
                <Music className="w-4 h-4" />
                Music
              </span>
              <span className="text-xs font-mono px-1.5 py-0.5 rounded bg-black/40">
                {audio.musicEnabled ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>

          {/* Auto-Cycle Toggle */}
          <button
            type="button"
            onClick={toggleAutoCycleTracks}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition ${
              audio.autoCycleTracks
                ? 'bg-blue-950/60 border-blue-500/70 text-blue-200'
                : 'bg-slate-900/70 border-slate-800 text-slate-400'
            }`}
          >
            <span className="flex items-center gap-2">
              <Repeat className="w-4 h-4" />
              Auto-Cycle All 8 Soundtracks
            </span>
            <span className="font-mono">{audio.autoCycleTracks ? 'AUTO' : 'LOOP 1'}</span>
          </button>

          {/* 8 Looping Dramatic Martial Soundtracks */}
          <div>
            <p className="text-[11px] uppercase tracking-wider font-bold text-slate-400 mb-2">
              8 Dramatic Martial Soundtracks (Seamless Loops)
            </p>
            <div className="space-y-1.5">
              {MARTIAL_SOUNDTRACKS.map((track, idx) => {
                const active = audio.currentTrackIndex === idx;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => selectTrack(idx)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border text-left transition ${
                      active
                        ? 'bg-amber-500/15 border-amber-400 text-amber-100'
                        : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono font-bold text-amber-400">
                          0{track.number}
                        </span>
                        <span className="font-semibold text-sm truncate">{track.title}</span>
                      </div>
                      <p className="text-[11px] text-slate-400 truncate pl-6">
                        {track.subtitle} • {track.keyLabel} • {track.bpm} BPM
                      </p>
                    </div>
                    <div className="shrink-0">
                      {active && audio.musicEnabled ? (
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-400 text-slate-950">
                          PLAYING
                        </span>
                      ) : (
                        <Play className="w-4 h-4 text-slate-400" />
                      )}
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
