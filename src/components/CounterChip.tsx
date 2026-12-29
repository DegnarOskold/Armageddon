import React from 'react';
import { COUNTER_BY_ID, getEffectiveStats } from '../data/counters';
import { CounterInstance } from '../engine/types';

interface CounterChipProps {
  counterId: string;
  instance?: CounterInstance;
  size?: 'xs' | 'sm' | 'md';
  selected?: boolean;
  dimmed?: boolean;
  onClick?: () => void;
}

/**
 * Renders bespoke high-contrast silhouette SVG icons matching 1992 Battle for Armageddon counter classes.
 */
function UnitIcon({ iconKey, flipped }: { iconKey: string; flipped?: boolean }) {
  if (flipped && (iconKey === 'hive' || iconKey === 'factory')) {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-orange-400">
        <path d="M12 2c1 4-2 6-1 9 1-2 3-3 4-1 2 3 1 8-3 10-5 2-9-2-8-7 0-3 3-5 4-8 1 2 2 2 4-3z" />
      </svg>
    );
  }

  switch (iconKey) {
    case 'titan':
    case 'gargant':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
          <path d="M9 3h6l2 4v6l2 2v2h-3v4h-2.5v-4h-3v4H8v-4H5v-2l2-2V7l2-4zm1 5v3h4V8h-4z" />
        </svg>
      );
    case 'space_marine':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
          <path d="M12 2l7 4v7c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-4zm0 4l-3 2v4l3 2 3-2V8l-3-2z" />
        </svg>
      );
    case 'tank':
    case 'battlewagon':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
          <path d="M14 7h8v2h-6v2h3l2 4H3l2-4h3V7h6zm-9 9h14a2 2 0 110 4H5a2 2 0 110-4z" />
        </svg>
      );
    case 'rough_rider':
    case 'bikeboyz':
    case 'warbuggy':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
          <path d="M4 16a3 3 0 106 0 3 3 0 00-6 0zm10 0a3 3 0 106 0 3 3 0 00-6 0zM6 12l4-5h5l3 5H6z" />
        </svg>
      );
    case 'yarrick':
    case 'dante':
    case 'ghazghkull':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
          <path d="M12 2l2.6 5.6 6.1.7-4.6 4.1 1.3 6L12 15.3 6.6 18.4l1.3-6L3.3 8.3l6.1-.7L12 2z" />
        </svg>
      );
    case 'fortification':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
          <path d="M3 5h4v3h3V5h4v3h3V5h4v14H3V5zm6 8v6h6v-6H9z" />
        </svg>
      );
    case 'hive':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
          <path d="M12 2l4 7h2l3 11H3L6 9h2l4-7zm-1 10v6h2v-6h-2z" />
        </svg>
      );
    case 'factory':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
          <path d="M3 20V9l6 4V9l6 4V5h6v15H3z" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
          <path d="M12 3a3.5 3.5 0 110 7 3.5 3.5 0 010-7zm-6 14c0-3.3 2.7-6 6-6s6 2.7 6 6v3H6v-3z" />
        </svg>
      );
  }
}

export const CounterChip: React.FC<CounterChipProps> = ({
  counterId,
  instance,
  size = 'md',
  selected = false,
  dimmed = false,
  onClick,
}) => {
  const def = COUNTER_BY_ID[counterId];
  if (!def) return null;

  const flipped = Boolean(instance?.flipped);
  const stats = getEffectiveStats(def, flipped);

  // Authentic 1992 color coding (modernized high-contrast palette)
  let bgClass = 'bg-blue-800/95 border-blue-400/80 text-white';
  let tribeRibbon: React.ReactNode = null;

  if (def.isHive || def.isFactory) {
    bgClass = flipped
      ? 'bg-stone-900 border-orange-600/90 text-orange-300'
      : 'bg-amber-900/90 border-amber-400 text-amber-100';
  } else if (def.isFortification) {
    bgClass = 'bg-slate-700 border-cyan-300 text-cyan-100';
  } else if (def.isSpaceMarine) {
    bgClass = flipped
      ? 'bg-indigo-900 border-amber-400/70 text-amber-100'
      : 'bg-amber-700/95 border-yellow-300 text-white';
  } else if (def.category === 'titan') {
    bgClass = 'bg-sky-900 border-amber-400 text-amber-100';
  } else if (def.id === 'imp_yarrick' || def.id === 'imp_dante') {
    bgClass = 'bg-gradient-to-b from-amber-600 to-blue-900 border-yellow-300 text-yellow-100';
  } else if (def.faction === 'ork') {
    bgClass = 'bg-emerald-800/95 border-emerald-400/80 text-white';
    if (def.tribe === 'goffs') {
      tribeRibbon = (
        <div
          className="h-1.5 w-full rounded-t-[3px]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(90deg, #111827 0px, #111827 5px, #f8fafc 5px, #f8fafc 10px)',
          }}
        />
      );
    } else if (def.tribe === 'evil_sunz') {
      tribeRibbon = <div className="h-1.5 w-full rounded-t-[3px] bg-red-600" />;
    } else if (def.tribe === 'bad_moons') {
      tribeRibbon = <div className="h-1.5 w-full rounded-t-[3px] bg-yellow-400" />;
    } else if (def.tribe === 'warlord') {
      bgClass = 'bg-gradient-to-b from-emerald-700 to-stone-950 border-yellow-400 text-yellow-200';
      tribeRibbon = <div className="h-1.5 w-full rounded-t-[3px] bg-amber-400" />;
    }
  }

  const sizeClass =
    size === 'xs'
      ? 'w-12 h-12 text-[9px]'
      : size === 'sm'
      ? 'w-14 h-14 text-[10px]'
      : 'w-[66px] h-[68px] text-[10px]';

  const statLine = def.isFortification
    ? '- ×2 -'
    : `${stats.atk}-${stats.def}-${stats.mov}`;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative flex flex-col justify-between rounded-md border-2 shadow-md transition-all select-none overflow-hidden shrink-0 ${bgClass} ${sizeClass} ${
        selected ? 'ring-2 ring-amber-300 scale-105 z-10' : ''
      } ${dimmed ? 'opacity-45' : 'active:scale-95'}`}
    >
      {tribeRibbon ?? <div className="h-1 w-full bg-white/15" />}

      <div className="px-0.5 leading-tight font-bold truncate text-center tracking-tight">
        {stats.shortName}
      </div>

      <div className="flex items-center justify-center opacity-95">
        <UnitIcon iconKey={def.iconKey} flipped={flipped} />
      </div>

      <div className="w-full bg-black/55 py-0.5 font-mono font-extrabold text-[11px] leading-none text-center tracking-tight">
        {statLine}
      </div>

      {instance?.retreatedThisPhase && (
        <span className="absolute top-1.5 right-0.5 bg-red-600 text-[8px] font-black px-1 rounded text-white">
          RET
        </span>
      )}
      {instance?.attackedThisPhase && (
        <span className="absolute top-1.5 left-0.5 bg-amber-500 text-[8px] font-black px-1 rounded text-black">
          ATK
        </span>
      )}
    </button>
  );
};
