import React, { useMemo, useRef, useState } from 'react';
import { ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';
import { AREA_BY_ID, MAP_AREAS, MAP_VIEWBOX, RIVER_SEGMENTS } from '../data/map';
import { COUNTER_BY_ID, getEffectiveStats } from '../data/counters';
import {
  getCombatUnitsInArea,
  getLegalMoveDestinations,
  getLegalRetreatDestinations,
  getStackingCount,
  hasDante,
  hasGhazghkull,
  hasIntactFactory,
  hasIntactFortification,
  hasIntactHive,
  hasSmokingRuins,
  hasYarrick,
  getAreaOrkTribe,
} from '../engine/rules';
import { getOutOfSupplyAreas } from '../engine/supply';
import { getLegalImperialDeployAreas } from '../engine/production';
import { getValidSpecialCardTargets } from '../engine/specialCards';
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
    isReplayingAi,
    aiReplayEvents,
    aiReplayIndex,
    selectArea,
  } = useGameStore();

  // Pan & Zoom state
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
    const maxPanX = 280 * s;
    const maxPanY = 340 * s;
    return {
      x: Math.max(-maxPanX, Math.min(maxPanX, x)),
      y: Math.max(-maxPanY, Math.min(maxPanY, y)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch') return; // handled by touch handlers for smooth pinch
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
        0.85,
        Math.min(3.0, pinchRef.current.startScale * (dist / pinchRef.current.dist))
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
    const delta = e.deltaY < 0 ? 0.16 : -0.16;
    const next = Math.max(0.85, Math.min(3.0, scale + delta));
    setScale(next);
  };

  const handleAreaTap = (areaId: string) => {
    if (dragRef.current.moved) return;
    if (AREA_BY_ID[areaId]?.isImpassable) return;
    selectArea(areaId);
  };

  const getTerrainFill = (terrain: string, isOrkTerritory?: boolean) => {
    if (terrain === 'mountain') return '#11141c';
    if (terrain === 'jungle') return '#182b1e';
    if (terrain === 'ash_waste') return '#332924';
    if (isOrkTerritory) return '#1f281f';
    return '#262932';
  };

  return (
    <div
      ref={containerRef}
      className="relative flex-1 w-full overflow-hidden bg-[#0a1320] select-none touch-none"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onWheel={handleWheel}
    >
      {/* Subtle Tempest Ocean Grid Backdrop */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'radial-gradient(#38bdf8 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />

      {/* Transformed SVG Viewport */}
      <div
        className="w-full h-full flex items-center justify-center origin-center will-change-transform"
        style={{
          transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
        }}
      >
        <svg
          viewBox={`0 0 ${MAP_VIEWBOX.width} ${MAP_VIEWBOX.height}`}
          className="w-full h-full max-h-full max-w-full"
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            {/* Mountain Hazard Hatch Pattern */}
            <pattern
              id="mtnHatch"
              width="12"
              height="12"
              patternTransform="rotate(45 0 0)"
              patternUnits="userSpaceOnUse"
            >
              <line x1="0" y1="0" x2="0" y2="12" stroke="#f59e0b" strokeWidth="2.5" strokeOpacity="0.22" />
            </pattern>
            <filter id="riverGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="2.5" result="blur" />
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

          {/* Ocean Perimeter Watermark */}
          <text
            x="16"
            y="620"
            fill="#38bdf8"
            fillOpacity="0.22"
            fontSize="16"
            fontWeight="800"
            letterSpacing="6"
            transform="rotate(-90 16 620)"
          >
            TEMPEST OCEAN
          </text>

          {/* 38 Armageddon Secundus Area Polygons */}
          {MAP_AREAS.map((area) => {
            const isSelected = selectedAreaId === area.id;
            const isReachable = reachableMoveAreas.has(area.id);
            const isRetreatDest = retreatAreas.has(area.id);
            const isSpecialTarget = specialTargetAreas.has(area.id);
            const isDeployTarget = deployAreas.has(area.id);
            const isCombatTarget = combatTargetAreaId === area.id;
            const isCombatAttacker = combatAttackerAreaIds.includes(area.id);
            const isTutorialFocus = tutorialFocusAreas.has(area.id);
            const isAiHighlight =
              activeAiEvent?.areaId === area.id ||
              activeAiEvent?.toAreaId === area.id ||
              activeAiEvent?.fromAreaId === area.id;

            const fill = getTerrainFill(area.terrain, area.isOrkTerritory);

            let stroke = area.isOrkTerritory ? '#4ade80' : '#64748b';
            let strokeWidth = area.isOrkTerritory ? 1.8 : 1.4;
            let strokeDasharray = area.isOrkTerritory ? '6 4' : undefined;

            if (isSelected) {
              stroke = '#fbbf24';
              strokeWidth = 3.5;
              strokeDasharray = undefined;
            } else if (isReachable) {
              stroke = '#38bdf8';
              strokeWidth = 3.4;
              strokeDasharray = undefined;
            } else if (isRetreatDest || isSpecialTarget || isDeployTarget) {
              stroke = '#facc15';
              strokeWidth = 3.6;
              strokeDasharray = undefined;
            } else if (isCombatTarget) {
              stroke = '#ef4444';
              strokeWidth = 3.8;
              strokeDasharray = undefined;
            } else if (isCombatAttacker) {
              stroke = '#f97316';
              strokeWidth = 3.4;
              strokeDasharray = undefined;
            } else if (isAiHighlight) {
              stroke = '#22c55e';
              strokeWidth = 3.6;
              strokeDasharray = undefined;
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
                  strokeDasharray={strokeDasharray}
                  strokeLinejoin="round"
                />

                {/* Impassable Mountain Hazard Overlay */}
                {area.isImpassable && (
                  <path d={area.svgPath} fill="url(#mtnHatch)" pointerEvents="none" />
                )}

                {/* Highlight tint for interactive targets */}
                {(isReachable || isSpecialTarget || isDeployTarget || isRetreatDest) && (
                  <path
                    d={area.svgPath}
                    fill={isReachable ? '#38bdf8' : '#facc15'}
                    fillOpacity="0.18"
                    pointerEvents="none"
                  />
                )}
                {isCombatTarget && (
                  <path d={area.svgPath} fill="#ef4444" fillOpacity="0.2" pointerEvents="none" />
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

          {/* Named Rivers (Stygies, Diabolus, Skeletus) — Glowing Cyan Borders */}
          <g pointerEvents="none">
            {RIVER_SEGMENTS.map((riv) => (
              <path
                key={riv.id}
                d={riv.svgPath}
                stroke="#38bdf8"
                strokeWidth="5.5"
                strokeLinecap="round"
                fill="none"
                filter="url(#riverGlow)"
                opacity="0.92"
              />
            ))}
            {/* River Name Labels */}
            <text x="165" y="362" fill="#7dd3fc" fontSize="10" fontWeight="800" textAnchor="middle">
              RIVER STYGIES (-1)
            </text>
            <text x="585" y="361" fill="#7dd3fc" fontSize="10" fontWeight="800" textAnchor="middle">
              RIVER DIABOLUS (-1)
            </text>
            <text x="415" y="774" fill="#7dd3fc" fontSize="10" fontWeight="800" textAnchor="middle">
              RIVER SKELETUS (-1)
            </text>
          </g>

          {/* Area Labels, Structure Markers & Stacked Counter Chips */}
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

            // Compute displayed combat stack (excluding pure structures if units exist)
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
                ? '#e2e8f0'
                : '#f59e0b';

            return (
              <g key={`lbl_${area.id}`} pointerEvents="none">
                {/* Area Name */}
                <text
                  x={cx}
                  y={cy - 34}
                  textAnchor="middle"
                  fill={
                    area.isImpassable
                      ? '#f59e0b'
                      : intactHive
                      ? '#fde68a'
                      : area.isOrkTerritory
                      ? '#86efac'
                      : '#cbd5e1'
                  }
                  fontSize={intactHive || area.isImpassable ? '11.5' : '9.8'}
                  fontWeight={intactHive || area.isImpassable ? '900' : '700'}
                >
                  {area.shortName}
                </text>

                {/* Terrain / Supply Tag */}
                {area.isImpassable ? (
                  <text
                    x={cx}
                    y={cy + 6}
                    textAnchor="middle"
                    fill="#fbbf24"
                    fillOpacity="0.8"
                    fontSize="10"
                    fontWeight="800"
                  >
                    ▲ IMPASSABLE ▲
                  </text>
                ) : (
                  <text
                    x={cx}
                    y={cy + 44}
                    textAnchor="middle"
                    fill={
                      area.supplyFaction === 'imperial'
                        ? '#60a5fa'
                        : area.supplyFaction === 'ork'
                        ? '#4ade80'
                        : area.terrain === 'ash_waste'
                        ? '#fb923c'
                        : area.terrain === 'jungle'
                        ? '#86efac'
                        : '#64748b'
                    }
                    fontSize="8.5"
                    fontWeight="800"
                  >
                    {area.supplyFaction
                      ? '★ SUPPLY'
                      : area.terrain === 'ash_waste'
                      ? 'ASH (STOP)'
                      : area.terrain === 'jungle'
                      ? 'JUNGLE (STOP)'
                      : intactHive
                      ? 'HIVE (+2 BP)'
                      : intactFac
                      ? 'FACTORY (+1 BP)'
                      : ruins
                      ? '🔥 RUINS'
                      : ''}
                  </text>
                )}

                {/* Structure Indicator (when no mobile units stacked on top, OR as corner badge) */}
                {(intactHive || intactFac || ruins) && mobileUnits.length === 0 && !area.isImpassable && (
                  <g transform={`translate(${cx - 22}, ${cy - 18})`}>
                    <rect
                      width="44"
                      height="32"
                      rx="6"
                      fill={ruins ? '#291512' : intactHive ? '#78350f' : '#3b2f1e'}
                      stroke={ruins ? '#ea580c' : intactHive ? '#fbbf24' : '#d97706'}
                      strokeWidth="2"
                    />
                    <text
                      x="22"
                      y="14"
                      textAnchor="middle"
                      fill={ruins ? '#fb923c' : '#fef3c7'}
                      fontSize="9"
                      fontWeight="900"
                    >
                      {ruins ? 'RUINS' : intactHive ? 'HIVE' : 'FAC'}
                    </text>
                    <text
                      x="22"
                      y="26"
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="10"
                      fontFamily="monospace"
                      fontWeight="800"
                    >
                      {ruins ? '0-0' : intactHive ? '0-2' : '0-1'}
                    </text>
                  </g>
                )}

                {/* Active Unit Stack Chip on Map */}
                {mobileUnits.length > 0 && faction && (
                  <g transform={`translate(${cx - 32}, ${cy - 22})`}>
                    {/* Stacked Depth Shadow for 2-3 counters */}
                    {stackCount >= 3 && (
                      <rect
                        x="6"
                        y="6"
                        width="64"
                        height="44"
                        rx="6"
                        fill={faction === 'imperial' ? '#1e3a8a' : '#14532d'}
                        stroke="#0f172a"
                        strokeWidth="1.5"
                      />
                    )}
                    {stackCount >= 2 && (
                      <rect
                        x="3"
                        y="3"
                        width="64"
                        height="44"
                        rx="6"
                        fill={faction === 'imperial' ? '#1e40af' : '#166534'}
                        stroke="#0f172a"
                        strokeWidth="1.5"
                      />
                    )}

                    {/* Primary Chip */}
                    <rect
                      width="64"
                      height="44"
                      rx="6"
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
                      strokeWidth={isOos ? '2.8' : '2'}
                    />

                    {/* Top Tribe / Elite Ribbon */}
                    <rect
                      x="2"
                      y="2"
                      width="60"
                      height="6"
                      rx="2"
                      fill={
                        faction === 'ork'
                          ? tribeColor
                          : mobileUnits.some((u) => COUNTER_BY_ID[u.id].isSpaceMarine)
                          ? '#f59e0b'
                          : '#60a5fa'
                      }
                    />

                    {/* Top Unit Short Label */}
                    <text
                      x="32"
                      y="20"
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="9.2"
                      fontWeight="800"
                    >
                      {COUNTER_BY_ID[mobileUnits[0].id].shortName.slice(0, 10)}
                    </text>

                    {/* Aggregate ATK / DEF */}
                    <rect x="4" y="25" width="56" height="15" rx="3" fill="rgba(0,0,0,0.58)" />
                    <text
                      x="32"
                      y="36"
                      textAnchor="middle"
                      fill="#fef08a"
                      fontSize="11.5"
                      fontFamily="monospace"
                      fontWeight="900"
                    >
                      {totalAtk}-{totalDef}
                    </text>

                    {/* Stack Count Pip (1-3) */}
                    <circle cx="62" cy="4" r="9.5" fill="#0f172a" stroke="#f8fafc" strokeWidth="1.5" />
                    <text
                      x="62"
                      y="7.5"
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="10"
                      fontWeight="900"
                    >
                      {stackCount}
                    </text>

                    {/* Special Feature Badges (Fortification, Characters, Structure, OOS) */}
                    {fort && (
                      <g transform="translate(-8, 28)">
                        <rect width="20" height="14" rx="4" fill="#0891b2" stroke="#cffafe" strokeWidth="1" />
                        <text x="10" y="10" textAnchor="middle" fill="#fff" fontSize="8.5" fontWeight="900">
                          ×2
                        </text>
                      </g>
                    )}
                    {(yarrick || dante || ghazg) && (
                      <g transform="translate(-8, -5)">
                        <circle cx="7" cy="7" r="8" fill="#ca8a04" stroke="#fef08a" strokeWidth="1.4" />
                        <text x="7" y="10.5" textAnchor="middle" fill="#0f172a" fontSize="9.5" fontWeight="900">
                          {yarrick ? 'Y' : dante ? 'D' : 'G'}
                        </text>
                      </g>
                    )}
                    {isOos && (
                      <g transform="translate(14, -14)">
                        <rect width="36" height="13" rx="4" fill="#dc2626" stroke="#fecaca" strokeWidth="1" />
                        <text x="18" y="9.5" textAnchor="middle" fill="#fff" fontSize="8" fontWeight="900">
                          OOS!
                        </text>
                      </g>
                    )}
                    {(intactHive || ruins) && (
                      <g transform="translate(46, 30)">
                        <rect
                          width="22"
                          height="13"
                          rx="3"
                          fill={ruins ? '#9a3412' : '#b45309'}
                          stroke="#fde68a"
                          strokeWidth="1"
                        />
                        <text x="11" y="9.5" textAnchor="middle" fill="#fff" fontSize="7.5" fontWeight="900">
                          {ruins ? 'RUIN' : 'HIVE'}
                        </text>
                      </g>
                    )}
                  </g>
                )}
              </g>
            );
          })}

          {/* Combat Attack Arrows (Imperial Live Preview) */}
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
          {activeAiEvent?.fromAreaId && activeAiEvent?.toAreaId && (
            (() => {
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
            })()
          )}
        </svg>
      </div>

      {/* Floating Compact Zoom Controls (Thumb-Friendly Right Edge) */}
      <div className="absolute right-2.5 bottom-3 z-20 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => setScale((s) => Math.min(3.0, +(s + 0.35).toFixed(2)))}
          className="w-9 h-9 rounded-xl bg-slate-900/90 border border-slate-700 text-slate-200 flex items-center justify-center shadow-lg active:scale-95"
          aria-label="Zoom In"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setScale((s) => Math.max(0.85, +(s - 0.35).toFixed(2)))}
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
