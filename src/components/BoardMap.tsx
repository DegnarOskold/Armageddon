import React, { useMemo, useRef, useState } from 'react';
import { ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';
import {
  AREA_BY_ID,
  MAP_AREAS,
  MAP_VIEWBOX,
  ORK_BORDER_SEGMENTS,
  RIVER_SEGMENTS,
} from '../data/map';
import { COUNTER_BY_ID, getEffectiveStats } from '../data/counters';
import {
  getAreaOrkTribe,
  getCombatUnitsInArea,
  getLegalMoveDestinations,
  getLegalRetreatDestinations,
  getMobileUnitsInArea,
  getStackingCount,
  hasDante,
  hasGhazghkull,
  hasIntactFactory,
  hasIntactFortification,
  hasIntactHive,
  hasSmokingRuins,
  hasYarrick,
} from '../engine/rules';
import { getOutOfSupplyAreas } from '../engine/supply';
import { getLegalImperialDeployAreas } from '../engine/production';
import { getValidSpecialCardTargets } from '../engine/specialCards';
import { getLegalFreeSetupAreas } from '../data/setup';
import { TUTORIAL_BY_ID } from '../data/tutorials';
import { useGameStore } from '../store/gameStore';

export const BoardMap: React.FC = () => {
  const {
    gameState,
    selectedAreaId,
    selectedMoveCounterIds,
    combatTargetAreaId,
    combatAttackerAreaIds,
    pendingSpecialCardId,
    deployingReadyCounterId,
    selectedSetupCounterId,
    isReplayingAi,
    aiReplayEvents,
    aiReplayIndex,
    selectArea,
  } = useGameStore();

  // Pan & Zoom state (up to 3.8x for comfortable one-handed tapping on all 83 zones)
  const [scale, setScale] = useState(1.0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({ active: false, moved: false, startX: 0, startY: 0, origX: 0, origY: 0 });
  const pinchRef = useRef<{ dist: number; startScale: number } | null>(null);

  const reachableMoveAreas = useMemo(() => {
    if (!gameState || selectedMoveCounterIds.length === 0) return new Set<string>();
    return new Set(Object.keys(getLegalMoveDestinations(gameState, selectedMoveCounterIds)));
  }, [gameState, selectedMoveCounterIds]);

  const retreatAreas = useMemo(() => {
    if (!gameState || gameState.pendingRetreats.length === 0) return new Set<string>();
    const cur = gameState.pendingRetreats[0];
    return new Set(getLegalRetreatDestinations(gameState, cur.fromAreaId, cur.counterIds));
  }, [gameState]);

  const specialTargetAreas = useMemo(() => {
    if (!gameState || !pendingSpecialCardId) return new Set<string>();
    return new Set(getValidSpecialCardTargets(gameState, pendingSpecialCardId));
  }, [gameState, pendingSpecialCardId]);

  const deployAreas = useMemo(() => {
    if (!gameState || !deployingReadyCounterId) return new Set<string>();
    return new Set(getLegalImperialDeployAreas(gameState, deployingReadyCounterId));
  }, [gameState, deployingReadyCounterId]);

  const freeSetupLegalAreas = useMemo(() => {
    if (!gameState || gameState.segment !== 'setup' || !selectedSetupCounterId) {
      return new Set<string>();
    }
    return new Set(getLegalFreeSetupAreas(gameState, selectedSetupCounterId));
  }, [gameState, selectedSetupCounterId]);

  // Attackable Ork areas during Imperial Combat Phase (so player always sees legal attacks clearly!)
  const attackableOrkAreas = useMemo(() => {
    const out = new Set<string>();
    if (
      !gameState ||
      gameState.activeFaction !== 'imperial' ||
      gameState.currentPhase !== 'combat' ||
      gameState.pendingCasualties.length > 0 ||
      gameState.pendingRetreats.length > 0 ||
      gameState.pendingAdvance
    ) {
      return out;
    }

    const canImpAreaAttack = (aId: string) => {
      const units = getMobileUnitsInArea(gameState, aId, 'imperial');
      return (
        units.length > 0 &&
        units.every((u) => !u.attackedThisPhase) &&
        units.some((u) => getEffectiveStats(COUNTER_BY_ID[u.id], u.flipped).atk > 0)
      );
    };

    // If an Imperial stack is selected (and no target picked yet), highlight ITS adjacent Ork targets!
    if (!combatTargetAreaId && selectedAreaId && canImpAreaAttack(selectedAreaId)) {
      for (const n of AREA_BY_ID[selectedAreaId]?.neighbors ?? []) {
        if (
          !gameState.attackedAreasThisPhase.includes(n.to) &&
          getCombatUnitsInArea(gameState, n.to, 'ork').length > 0
        ) {
          out.add(n.to);
        }
      }
      return out;
    }

    // Otherwise highlight every Ork area that has at least 1 adjacent eligible Imperial attacker!
    for (const area of MAP_AREAS) {
      if (area.isImpassable || gameState.attackedAreasThisPhase.includes(area.id)) continue;
      if (getCombatUnitsInArea(gameState, area.id, 'ork').length === 0) continue;
      if (area.neighbors.some((n) => canImpAreaAttack(n.to))) {
        out.add(area.id);
      }
    }
    return out;
  }, [gameState, combatTargetAreaId, selectedAreaId]);

  // Adjacent Imperial areas eligible to join an active combatTargetAreaId
  const eligibleCombatAttackerAreas = useMemo(() => {
    const out = new Set<string>();
    if (
      !gameState ||
      !combatTargetAreaId ||
      gameState.activeFaction !== 'imperial' ||
      gameState.currentPhase !== 'combat'
    ) {
      return out;
    }
    for (const n of AREA_BY_ID[combatTargetAreaId]?.neighbors ?? []) {
      const units = getMobileUnitsInArea(gameState, n.to, 'imperial');
      if (
        units.length > 0 &&
        units.every((u) => !u.attackedThisPhase) &&
        units.some((u) => getEffectiveStats(COUNTER_BY_ID[u.id], u.flipped).atk > 0)
      ) {
        out.add(n.to);
      }
    }
    return out;
  }, [gameState, combatTargetAreaId]);

  const oosImperialAreas = useMemo(() => {
    if (!gameState) return new Set<string>();
    return new Set(getOutOfSupplyAreas(gameState, 'imperial'));
  }, [gameState]);

  const tutorialFocusAreas = useMemo(() => {
    if (!gameState || gameState.mode !== 'tutorial' || !gameState.tutorialId) return new Set<string>();
    const tut = TUTORIAL_BY_ID[gameState.tutorialId];
    const step = tut?.steps[gameState.tutorialStepIndex ?? 0];
    return new Set(step?.focusAreaIds ?? []);
  }, [gameState]);

  const activeAiEvent = isReplayingAi ? aiReplayEvents[aiReplayIndex] : null;

  if (!gameState) return null;

  const clampOffset = (x: number, y: number, s: number) => {
    const maxPanX = 340 * s;
    const maxPanY = 380 * s;
    return {
      x: Math.max(-maxPanX, Math.min(maxPanX, x)),
      y: Math.max(-maxPanY, Math.min(maxPanY, y)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch') return;
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      origX: offset.x,
      origY: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch' || !dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) dragRef.current.moved = true;
    setOffset(clampOffset(dragRef.current.origX + dx, dragRef.current.origY + dy, scale));
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchRef.current = { dist: Math.hypot(dx, dy), startScale: scale };
      dragRef.current.active = false;
    } else if (e.touches.length === 1) {
      dragRef.current = {
        active: true,
        moved: false,
        startX: e.touches[0].clientX,
        startY: e.touches[0].clientY,
        origX: offset.x,
        origY: offset.y,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const nextScale = Math.max(
        0.9,
        Math.min(3.8, pinchRef.current.startScale * (dist / pinchRef.current.dist))
      );
      setScale(nextScale);
    } else if (e.touches.length === 1 && dragRef.current.active) {
      const dx = e.touches[0].clientX - dragRef.current.startX;
      const dy = e.touches[0].clientY - dragRef.current.startY;
      if (Math.abs(dx) > 6 || Math.abs(dy) > 6) dragRef.current.moved = true;
      setOffset(clampOffset(dragRef.current.origX + dx, dragRef.current.origY + dy, scale));
    }
  };

  const handleTouchEnd = () => {
    pinchRef.current = null;
    dragRef.current.active = false;
  };

  const handleWheel = (e: React.WheelEvent) => {
    const delta = e.deltaY < 0 ? 0.2 : -0.2;
    const next = Math.max(0.9, Math.min(3.8, scale + delta));
    setScale(next);
  };

  const handleAreaTap = (areaId: string) => {
    if (dragRef.current.moved) return;
    if (AREA_BY_ID[areaId]?.isImpassable) return;
    selectArea(areaId);
  };

  // Authentic 1992-inspired high-contrast tactical palette
  const getTerrainFill = (terrain: string, isOrkTerritory?: boolean) => {
    if (terrain === 'mountain') return '#4a1515';
    if (terrain === 'jungle') return '#183d23';
    if (terrain === 'ash_waste') return '#313d3b';
    if (isOrkTerritory) return '#3a3421';
    return '#413522'; // Warm ochre Wasteland plains echoing the 1992 board!
  };

  return (
    <div
      ref={containerRef}
      className="relative flex-1 w-full overflow-hidden bg-[#081a30] select-none touch-none"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onWheel={handleWheel}
    >
      {/* Subtle Tempest Ocean Backdrop */}
      <div
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage: 'radial-gradient(#38bdf8 1px, transparent 1px)',
          backgroundSize: '22px 22px',
        }}
      />

      {/* Compact Authentic 1992 Terrain Legend Bar */}
      <div className="pointer-events-none absolute top-1.5 left-2 right-2 z-20 flex flex-wrap items-center justify-center gap-1.5 text-[9px] font-mono font-bold">
        <span className="px-1.5 py-0.5 rounded bg-slate-950/80 border border-amber-500/40 text-amber-200 flex items-center gap-1">
          <span className="w-2 h-2 rounded-xs bg-[#8a6d3b] inline-block" /> Wasteland
        </span>
        <span className="px-1.5 py-0.5 rounded bg-slate-950/80 border border-slate-500/50 text-slate-200 flex items-center gap-1">
          <span className="w-2 h-2 rounded-xs bg-[#5c706c] inline-block" /> Ash (Stop)
        </span>
        <span className="px-1.5 py-0.5 rounded bg-slate-950/80 border border-emerald-500/50 text-emerald-200 flex items-center gap-1">
          <span className="w-2 h-2 rounded-xs bg-[#226937] inline-block" /> Jungle (Stop)
        </span>
        <span className="px-1.5 py-0.5 rounded bg-slate-950/80 border border-red-500/50 text-red-200 flex items-center gap-1">
          <span className="w-2 h-2 rounded-xs bg-[#7f1d1d] inline-block" /> Mountain
        </span>
        <span className="px-1.5 py-0.5 rounded bg-slate-950/80 border border-sky-400/50 text-sky-200 flex items-center gap-1">
          <span className="w-2.5 h-1 rounded bg-sky-400 inline-block" /> River (-1)
        </span>
      </div>

      {/* Transformed SVG Viewport */}
      <div
        className="w-full h-full flex items-center justify-center origin-center will-change-transform pt-5"
        style={{
          transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
        }}
      >
        <svg
          viewBox={`-12 -12 ${MAP_VIEWBOX.width + 24} ${MAP_VIEWBOX.height + 24}`}
          className="w-full h-full max-h-full max-w-full"
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            {/* Mountain Volcanic Crag Hatch */}
            <pattern
              id="mtnHatch"
              width="14"
              height="14"
              patternTransform="rotate(45 0 0)"
              patternUnits="userSpaceOnUse"
            >
              <line x1="0" y1="0" x2="0" y2="14" stroke="#f97316" strokeWidth="2.8" strokeOpacity="0.35" />
            </pattern>
            {/* Ash Waste Crater Texture */}
            <pattern id="ashCraters" width="26" height="26" patternUnits="userSpaceOnUse">
              <circle cx="8" cy="9" r="4" fill="none" stroke="#94a3b8" strokeWidth="1" strokeOpacity="0.28" />
              <circle cx="20" cy="19" r="3" fill="#0f172a" fillOpacity="0.22" stroke="#cbd5e1" strokeWidth="0.8" strokeOpacity="0.22" />
            </pattern>
            {/* Equatorial Jungle Canopy Texture */}
            <pattern id="jungleCanopy" width="18" height="18" patternUnits="userSpaceOnUse">
              <circle cx="5" cy="5" r="3.5" fill="#22c55e" fillOpacity="0.14" />
              <circle cx="14" cy="13" r="4" fill="#4ade80" fillOpacity="0.12" />
            </pattern>
            <filter id="riverGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="2.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <marker
              id="arrowCrimson"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#f97316" />
            </marker>
            <marker
              id="arrowOrk"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#22c55e" />
            </marker>
          </defs>

          {/* Sea Labels in the Authentic Coastal Bays */}
          <text
            x="52"
            y="605"
            fill="#38bdf8"
            fillOpacity="0.4"
            fontSize="11.5"
            fontWeight="900"
            letterSpacing="3"
            textAnchor="middle"
            transform="rotate(-90 52 605)"
          >
            TEMPEST OCEAN
          </text>
          <text
            x="945"
            y="255"
            fill="#38bdf8"
            fillOpacity="0.35"
            fontSize="14"
            fontWeight="900"
            letterSpacing="4"
            textAnchor="middle"
            transform="rotate(90 945 255)"
          >
            NORTHERN SEA
          </text>

          {/* All 64 Authentic 1992 Armageddon Secundus Zone Polygons */}
          {MAP_AREAS.map((area) => {
            const isSelected = selectedAreaId === area.id;
            const isReachable = reachableMoveAreas.has(area.id);
            const isRetreatDest = retreatAreas.has(area.id);
            const isSpecialTarget = specialTargetAreas.has(area.id);
            const isDeployTarget = deployAreas.has(area.id);
            const isFreeSetupTarget = freeSetupLegalAreas.has(area.id);
            const isCombatTarget = combatTargetAreaId === area.id;
            const isCombatAttacker = combatAttackerAreaIds.includes(area.id);
            const isEligibleAttacker =
              !isCombatAttacker && eligibleCombatAttackerAreas.has(area.id);
            const isAttackableOrk =
              !isCombatTarget && attackableOrkAreas.has(area.id);
            const isTutorialFocus = tutorialFocusAreas.has(area.id);
            const isAiHighlight =
              activeAiEvent?.areaId === area.id ||
              activeAiEvent?.toAreaId === area.id ||
              activeAiEvent?.fromAreaId === area.id;

            const fill = getTerrainFill(area.terrain, area.isOrkTerritory);

            let stroke = area.isImpassable ? '#ef4444' : '#9f2b2b';
            let strokeWidth = area.isImpassable ? 2.2 : 1.5;

            if (isCombatTarget) {
              stroke = '#ef4444';
              strokeWidth = 4.5;
            } else if (isCombatAttacker) {
              stroke = '#f97316';
              strokeWidth = 4;
            } else if (isSelected) {
              stroke = '#fbbf24';
              strokeWidth = 4;
            } else if (isReachable) {
              stroke = '#38bdf8';
              strokeWidth = 3.8;
            } else if (isEligibleAttacker) {
              stroke = '#fbbf24';
              strokeWidth = 3;
            } else if (isAttackableOrk) {
              stroke = '#f87171';
              strokeWidth = 3.2;
            } else if (isFreeSetupTarget) {
              stroke = '#38bdf8';
              strokeWidth = 2.6;
            } else if (isRetreatDest || isSpecialTarget || isDeployTarget) {
              stroke = '#facc15';
              strokeWidth = 4;
            } else if (isAiHighlight) {
              stroke = '#22c55e';
              strokeWidth = 4;
            }

            return (
              <g
                key={area.id}
                onClick={() => handleAreaTap(area.id)}
                className={area.isImpassable ? 'cursor-not-allowed' : 'cursor-pointer'}
              >
                <path
                  d={area.svgPath}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={strokeWidth}
                  strokeLinejoin="round"
                />

                {/* Textured Overlays matching 1992 Terrain Types */}
                {area.terrain === 'mountain' && (
                  <path d={area.svgPath} fill="url(#mtnHatch)" pointerEvents="none" />
                )}
                {area.terrain === 'ash_waste' && (
                  <path d={area.svgPath} fill="url(#ashCraters)" pointerEvents="none" />
                )}
                {area.terrain === 'jungle' && (
                  <path d={area.svgPath} fill="url(#jungleCanopy)" pointerEvents="none" />
                )}

                {/* Interactive Highlight Fill */}
                {(isReachable || isSpecialTarget || isDeployTarget || isRetreatDest || isFreeSetupTarget) && (
                  <path
                    d={area.svgPath}
                    fill={isReachable || isFreeSetupTarget ? '#38bdf8' : '#facc15'}
                    fillOpacity={isFreeSetupTarget ? '0.14' : '0.24'}
                    pointerEvents="none"
                  />
                )}
                {(isCombatTarget || isAttackableOrk) && (
                  <path
                    d={area.svgPath}
                    fill="#ef4444"
                    fillOpacity={isCombatTarget ? '0.28' : '0.16'}
                    pointerEvents="none"
                  />
                )}
                {isCombatAttacker && (
                  <path d={area.svgPath} fill="#f97316" fillOpacity="0.18" pointerEvents="none" />
                )}

                {/* Tutorial Focus Pulse Ring */}
                {isTutorialFocus && (
                  <path
                    d={area.svgPath}
                    fill="none"
                    stroke="#38bdf8"
                    className="animate-pulse-ring"
                    pointerEvents="none"
                  />
                )}
              </g>
            );
          })}

          {/* Authentic Continuous Dashed Red Ork Territory Border */}
          <g pointerEvents="none">
            {ORK_BORDER_SEGMENTS.map((seg) => (
              <line
                key={seg.id}
                x1={seg.x1}
                y1={seg.y1}
                x2={seg.x2}
                y2={seg.y2}
                stroke="#ef4444"
                strokeWidth="4.6"
                strokeDasharray="9 6"
                strokeLinecap="round"
                opacity="0.95"
              />
            ))}
          </g>

          {/* All Authentic Named Rivers (Minos, Styx, Diabolus, Eumenides, Stygies, Plutus, Hemlock, Skeletus) */}
          <g pointerEvents="none">
            {RIVER_SEGMENTS.map((riv) => (
              <g key={riv.id}>
                <path
                  d={riv.svgPath}
                  stroke="#38bdf8"
                  strokeWidth="5.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                  filter="url(#riverGlow)"
                  opacity="0.94"
                />
                {riv.showLabel && (
                  <g transform={`translate(${riv.labelPos[0]}, ${riv.labelPos[1]})`}>
                    <rect
                      x="-26"
                      y="-7"
                      width="52"
                      height="13"
                      rx="4"
                      fill="#0c192c"
                      fillOpacity="0.88"
                      stroke="#38bdf8"
                      strokeWidth="0.9"
                    />
                    <text
                      x="0"
                      y="2.5"
                      textAnchor="middle"
                      fill="#bae6fd"
                      fontSize="8.2"
                      fontWeight="900"
                    >
                      {riv.name}
                    </text>
                  </g>
                )}
              </g>
            ))}
          </g>

          {/* Zone Labels, Supply Emblems, Structures & Stacked Counter Chips */}
          {MAP_AREAS.map((area) => {
            const [cx, cy] = area.centroid;
            const imps = getCombatUnitsInArea(gameState, area.id, 'imperial');
            const orks = getCombatUnitsInArea(gameState, area.id, 'ork');
            const intactHive = hasIntactHive(gameState, area.id);
            const intactFac = hasIntactFactory(gameState, area.id);
            const ruins = hasSmokingRuins(gameState, area.id);
            const fort = hasIntactFortification(gameState, area.id);
            const yarrick = hasYarrick(gameState, area.id);
            const dante = hasDante(gameState, area.id);
            const ghazg = hasGhazghkull(gameState, area.id);
            const isOos = oosImperialAreas.has(area.id);

            const faction = orks.length > 0 ? 'ork' : imps.length > 0 ? 'imperial' : null;
            const units = faction === 'ork' ? orks : imps;
            const mobileUnits = units.filter((u) => {
              const d = COUNTER_BY_ID[u.id];
              return !d.isHive && !d.isFactory && !d.isFortification;
            });

            let totalAtk = 0;
            let totalDef = 0;
            for (const u of units) {
              const d = COUNTER_BY_ID[u.id];
              const s = getEffectiveStats(d, u.flipped);
              totalAtk += s.atk;
              if (!u.retreatedThisPhase) totalDef += s.def;
            }
            if (faction === 'imperial' && fort) totalDef *= 2;

            const stackCount = faction ? getStackingCount(gameState, area.id, faction) : 0;
            const orkTribe = faction === 'ork' ? getAreaOrkTribe(gameState, area.id) : null;

            const tribeColor =
              orkTribe === 'evil_sunz'
                ? '#dc2626'
                : orkTribe === 'bad_moons'
                ? '#facc15'
                : orkTribe === 'goffs'
                ? '#f8fafc'
                : '#f59e0b';

            return (
              <g key={`lbl_${area.id}`} pointerEvents="none">
                {/* Area Name */}
                <text
                  x={cx}
                  y={area.isImpassable ? cy - 6 : cy - 23}
                  textAnchor="middle"
                  fill={
                    area.isImpassable
                      ? '#fca5a5'
                      : intactHive
                      ? '#fde68a'
                      : area.terrain === 'jungle'
                      ? '#86efac'
                      : area.terrain === 'ash_waste'
                      ? '#cbd5e1'
                      : '#e2d9c8'
                  }
                  fontSize={area.isImpassable ? '12.5' : intactHive ? '10.5' : '8.5'}
                  fontWeight={area.isImpassable || intactHive ? '900' : '700'}
                >
                  {area.shortName}
                </text>

                {area.isImpassable && (
                  <text
                    x={cx}
                    y={cy + 11}
                    textAnchor="middle"
                    fill="#fb923c"
                    fontSize="9"
                    fontWeight="900"
                  >
                    ▲ IMPASSABLE ▲
                  </text>
                )}

                {/* Supply Area Badges (6 Ork Red Squares + 5 Imperial Gold Circles) */}
                {area.supplyFaction === 'ork' && (
                  <g transform={`translate(${cx - 24}, ${cy + 19})`}>
                    <rect width="48" height="12" rx="2.5" fill="#991b1b" stroke="#fecaca" strokeWidth="1" />
                    <text x="24" y="9" textAnchor="middle" fill="#fff" fontSize="7.2" fontWeight="900">
                      ORK SUP
                    </text>
                  </g>
                )}
                {area.supplyFaction === 'imperial' && (
                  <g transform={`translate(${cx - 24}, ${cy + 19})`}>
                    <rect width="48" height="12" rx="6" fill="#1e3a8a" stroke="#fde047" strokeWidth="1.2" />
                    <text x="24" y="9" textAnchor="middle" fill="#fef08a" fontSize="7.2" fontWeight="900">
                      ★ IMP SUP
                    </text>
                  </g>
                )}

                {/* Empty Structure Marker (Hive / Factory / Smoking Ruins) */}
                {(intactHive || intactFac || ruins) && mobileUnits.length === 0 && !area.isImpassable && (
                  <g transform={`translate(${cx - 20}, ${cy - 15})`}>
                    <rect
                      width="40"
                      height="28"
                      rx="5"
                      fill={ruins ? '#291512' : intactHive ? '#78350f' : '#3b2f1e'}
                      stroke={ruins ? '#ea580c' : intactHive ? '#fbbf24' : '#d97706'}
                      strokeWidth="1.8"
                    />
                    <text
                      x="20"
                      y="12"
                      textAnchor="middle"
                      fill={ruins ? '#fb923c' : '#fef3c7'}
                      fontSize="8"
                      fontWeight="900"
                    >
                      {ruins ? 'RUINS' : intactHive ? 'HIVE' : 'FAC'}
                    </text>
                    <text
                      x="20"
                      y="23"
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="9"
                      fontFamily="monospace"
                      fontWeight="800"
                    >
                      {ruins ? '0-0' : intactHive ? '0-2' : '0-1'}
                    </text>
                  </g>
                )}

                {/* Compact Proportional Stack Chip for 64-Zone Clarity */}
                {mobileUnits.length > 0 && faction && (
                  <g transform={`translate(${cx - 26}, ${cy - 18})`}>
                    {stackCount >= 3 && (
                      <rect
                        x="4.5"
                        y="4.5"
                        width="52"
                        height="36"
                        rx="5"
                        fill={faction === 'imperial' ? '#1e3a8a' : '#14532d'}
                        stroke="#0f172a"
                        strokeWidth="1.2"
                      />
                    )}
                    {stackCount >= 2 && (
                      <rect
                        x="2.2"
                        y="2.2"
                        width="52"
                        height="36"
                        rx="5"
                        fill={faction === 'imperial' ? '#1e40af' : '#166534'}
                        stroke="#0f172a"
                        strokeWidth="1.2"
                      />
                    )}

                    <rect
                      width="52"
                      height="36"
                      rx="5"
                      fill={faction === 'imperial' ? '#1d4ed8' : '#15803d'}
                      stroke={
                        isOos
                          ? '#ef4444'
                          : ghazg || yarrick || dante
                          ? '#fde047'
                          : faction === 'imperial'
                          ? '#93c5fd'
                          : '#86efac'
                      }
                      strokeWidth={isOos ? '2.5' : '1.8'}
                    />

                    {/* Tribe / Elite Ribbon */}
                    <rect
                      x="2"
                      y="2"
                      width="48"
                      height="5"
                      rx="1.5"
                      fill={
                        faction === 'ork'
                          ? tribeColor
                          : mobileUnits.some((u) => COUNTER_BY_ID[u.id].isSpaceMarine)
                          ? '#f59e0b'
                          : '#60a5fa'
                      }
                    />

                    <text
                      x="26"
                      y="17"
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="8"
                      fontWeight="800"
                    >
                      {COUNTER_BY_ID[mobileUnits[0].id].shortName.slice(0, 8)}
                    </text>

                    <rect x="3" y="21" width="46" height="12.5" rx="2.5" fill="rgba(0,0,0,0.62)" />
                    <text
                      x="26"
                      y="30.5"
                      textAnchor="middle"
                      fill="#fef08a"
                      fontSize="10"
                      fontFamily="monospace"
                      fontWeight="900"
                    >
                      {totalAtk}-{totalDef}
                    </text>

                    {/* Stack Count Pip */}
                    <circle cx="51" cy="3" r="8" fill="#0f172a" stroke="#f8fafc" strokeWidth="1.2" />
                    <text x="51" y="6" textAnchor="middle" fill="#ffffff" fontSize="8.8" fontWeight="900">
                      {stackCount}
                    </text>

                    {/* Fortification / Character / OOS / Hive Badges */}
                    {fort && (
                      <g transform="translate(-5, 32)">
                        <rect width="17" height="11" rx="3" fill="#0891b2" stroke="#cffafe" strokeWidth="1" />
                        <text x="8.5" y="8.2" textAnchor="middle" fill="#fff" fontSize="7.2" fontWeight="900">
                          ×2
                        </text>
                      </g>
                    )}
                    {(yarrick || dante || ghazg) && (
                      <g transform="translate(-7, -5)">
                        <circle cx="6" cy="6" r="7" fill="#ca8a04" stroke="#fef08a" strokeWidth="1.2" />
                        <text x="6" y="9" textAnchor="middle" fill="#0f172a" fontSize="8.5" fontWeight="900">
                          {yarrick ? 'Y' : dante ? 'D' : 'G'}
                        </text>
                      </g>
                    )}
                    {isOos && (
                      <g transform="translate(10, -12)">
                        <rect width="32" height="11" rx="3" fill="#dc2626" stroke="#fecaca" strokeWidth="1" />
                        <text x="16" y="8.2" textAnchor="middle" fill="#fff" fontSize="7.2" fontWeight="900">
                          OOS!
                        </text>
                      </g>
                    )}
                    {(intactHive || intactFac || ruins) && (
                      <g transform="translate(33, 32)">
                        <rect
                          width="21"
                          height="11"
                          rx="2.5"
                          fill={ruins ? '#9a3412' : intactHive ? '#b45309' : '#713f12'}
                          stroke="#fde68a"
                          strokeWidth="0.9"
                        />
                        <text x="10.5" y="8.2" textAnchor="middle" fill="#fff" fontSize="6.6" fontWeight="900">
                          {ruins ? 'RUIN' : intactHive ? 'HIVE' : 'FAC'}
                        </text>
                      </g>
                    )}
                  </g>
                )}
              </g>
            );
          })}

          {/* Combat Attack Arrows */}
          {combatTargetAreaId &&
            combatAttackerAreaIds.map((atkId) => {
              const from = AREA_BY_ID[atkId]?.centroid;
              const to = AREA_BY_ID[combatTargetAreaId]?.centroid;
              if (!from || !to) return null;
              return (
                <line
                  key={`atk_${atkId}`}
                  x1={from[0]}
                  y1={from[1]}
                  x2={to[0]}
                  y2={to[1]}
                  stroke="#f97316"
                  strokeWidth="5"
                  strokeDasharray="8 5"
                  markerEnd="url(#arrowCrimson)"
                  pointerEvents="none"
                />
              );
            })}

          {/* Ork AI Replay Motion / Assault Arrow */}
          {activeAiEvent?.fromAreaId && activeAiEvent?.toAreaId && (() => {
            const from = AREA_BY_ID[activeAiEvent.fromAreaId]?.centroid;
            const to = AREA_BY_ID[activeAiEvent.toAreaId]?.centroid;
            if (!from || !to) return null;
            return (
              <line
                x1={from[0]}
                y1={from[1]}
                x2={to[0]}
                y2={to[1]}
                stroke="#22c55e"
                strokeWidth="6"
                markerEnd="url(#arrowOrk)"
                pointerEvents="none"
              />
            );
          })()}
        </svg>
      </div>

      {/* Floating Compact Zoom Controls (Thumb-Friendly Right Edge) */}
      <div className="absolute right-2.5 bottom-3 z-20 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => setScale((s) => Math.min(3.8, +(s + 0.4).toFixed(2)))}
          className="w-9 h-9 rounded-xl bg-slate-900/90 border border-slate-700 text-slate-200 flex items-center justify-center shadow-lg active:scale-95"
          aria-label="Zoom In"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setScale((s) => Math.max(0.9, +(s - 0.4).toFixed(2)))}
          className="w-9 h-9 rounded-xl bg-slate-900/90 border border-slate-700 text-slate-200 flex items-center justify-center shadow-lg active:scale-95"
          aria-label="Zoom Out"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => {
            setScale(1.0);
            setOffset({ x: 0, y: 0 });
          }}
          className="w-9 h-9 rounded-xl bg-slate-900/90 border border-slate-700 text-amber-300 flex items-center justify-center shadow-lg active:scale-95"
          aria-label="Reset View"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
