import { Faction, MapAreaDef, MapNeighbor, TerrainType } from '../engine/types';
import rawMapDataJson from './mapData.json';

export interface RiverSegment {
  id: string;
  name: string;
  svgPath: string;
  labelPos: [number, number];
  showLabel: boolean;
}

export interface OrkBorderSegment {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface ReferenceImageFrame {
  imageWidth: number;
  imageHeight: number;
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface RawZoneSpec {
  id: string;
  name: string;
  shortName: string;
  terrain: TerrainType;
  isImpassable?: boolean;
  isOrkTerritory?: boolean;
  isBorderArea?: boolean;
  supplyFaction?: Faction;
  initialStructureId?: string;
  ring: string[];
}

export interface RiverEdgeSpec {
  a: string;
  b: string;
  name: string;
}

export interface CustomMarkerSpec {
  id: string;
  type: string;
  label: string;
  u: number;
  v: number;
  note?: string;
}

export interface MapDataJson {
  version: number;
  referenceImageFrame: ReferenceImageFrame;
  vertices: Record<string, [number, number]>;
  zones: RawZoneSpec[];
  riverEdges: RiverEdgeSpec[];
  customMarkers?: CustomMarkerSpec[];
}

const MAP_DATA = rawMapDataJson as unknown as MapDataJson;

/**
 * Shared Planar Mesh Vertices loaded directly from canonical src/data/mapData.json
 * (Original 1992 Battle for Armageddon Board Coordinates u,v in 0..1000).
 *
 * Rotated 90° Clockwise into Portrait iPhone 17 Coordinates via:
 *   x = 1000 - v,  y = u
 * Putting Ork Equatorial Jungle along the TOP, Hades/Diablo/Acheron on the RIGHT,
 * Palidus Mountains vertically down the CENTER, and Helsreach/Tartarus on the LEFT/BOTTOM-LEFT.
 */
export function rotate90CW(u: number, v: number): [number, number] {
  return [Math.round((1000 - v) * 10) / 10, Math.round(u * 10) / 10];
}

function getRotatedPoint(vertexId: string): [number, number] {
  const pt = MAP_DATA.vertices[vertexId];
  if (!pt) {
    throw new Error(`Unknown mapData.json vertex ID: ${vertexId}`);
  }
  return rotate90CW(pt[0], pt[1]);
}

function computePolygonCentroid(pts: [number, number][]): [number, number] {
  let area = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % pts.length];
    const cross = x1 * y2 - x2 * y1;
    area += cross;
    cx += (x1 + x2) * cross;
    cy += (y1 + y2) * cross;
  }
  area *= 0.5;
  if (Math.abs(area) < 1e-4) {
    return [
      Math.round((pts.reduce((s, p) => s + p[0], 0) / pts.length) * 10) / 10,
      Math.round((pts.reduce((s, p) => s + p[1], 0) / pts.length) * 10) / 10,
    ];
  }
  return [Math.round((cx / (6 * area)) * 10) / 10, Math.round((cy / (6 * area)) * 10) / 10];
}

const edgeKey = (a: string, b: string) => `${a}|${b}`;

// Build undirected edge-to-river lookup & stitch contiguous river polylines per river name
const riverEdgeLookup = new Map<string, string>();
const edgesByRiverName = new Map<string, [string, string][]>();

for (const re of MAP_DATA.riverEdges) {
  if (!MAP_DATA.vertices[re.a] || !MAP_DATA.vertices[re.b]) continue;
  const fullName = re.name.startsWith('River ') ? re.name : `River ${re.name}`;
  riverEdgeLookup.set(edgeKey(re.a, re.b), fullName);
  riverEdgeLookup.set(edgeKey(re.b, re.a), fullName);

  const shortRiverName = re.name.replace(/^River\s+/i, '');
  if (!edgesByRiverName.has(shortRiverName)) {
    edgesByRiverName.set(shortRiverName, []);
  }
  edgesByRiverName.get(shortRiverName)!.push([re.a, re.b]);
}

function stitchRiverChains(edges: [string, string][]): string[][] {
  const unused = edges.map(([a, b], idx) => ({ a, b, idx, used: false }));
  const degree = new Map<string, number>();
  for (const e of unused) {
    degree.set(e.a, (degree.get(e.a) ?? 0) + 1);
    degree.set(e.b, (degree.get(e.b) ?? 0) + 1);
  }

  const chains: string[][] = [];

  const extendFrom = (chain: string[], atStart: boolean) => {
    while (true) {
      const tip = atStart ? chain[0] : chain[chain.length - 1];
      const nextEdge = unused.find((e) => !e.used && (e.a === tip || e.b === tip));
      if (!nextEdge) break;
      nextEdge.used = true;
      const other = nextEdge.a === tip ? nextEdge.b : nextEdge.a;
      if (atStart) chain.unshift(other);
      else chain.push(other);
      // Stop extending past a fork junction (degree >= 3) so branches split cleanly
      if ((degree.get(other) ?? 0) >= 3) break;
    }
  };

  // Prefer starting at endpoints (degree === 1) or forks (degree >= 3)
  while (true) {
    const seed =
      unused.find(
        (e) => !e.used && ((degree.get(e.a) ?? 0) !== 2 || (degree.get(e.b) ?? 0) !== 2)
      ) ?? unused.find((e) => !e.used);
    if (!seed) break;
    seed.used = true;
    const chain = [seed.a, seed.b];
    if ((degree.get(seed.b) ?? 0) === 2) extendFrom(chain, false);
    if ((degree.get(seed.a) ?? 0) === 2) extendFrom(chain, true);
    chains.push(chain);
  }

  return chains;
}

export const RIVER_SEGMENTS: RiverSegment[] = [];
let riverSegCounter = 0;

for (const [rName, edges] of edgesByRiverName.entries()) {
  const chains = stitchRiverChains(edges);
  let longestIdx = 0;
  let longestLen = -1;
  chains.forEach((c, idx) => {
    if (c.length > longestLen) {
      longestLen = c.length;
      longestIdx = idx;
    }
  });

  chains.forEach((chain, idx) => {
    const pts = chain.map(getRotatedPoint);
    const midIdx = Math.floor(pts.length / 2);
    const pPrev = pts[Math.max(0, midIdx - 1)];
    const pCur = pts[midIdx];
    const labelPos: [number, number] = [
      Math.round(((pPrev[0] + pCur[0]) / 2) * 10) / 10,
      Math.round(((pPrev[1] + pCur[1]) / 2) * 10) / 10,
    ];
    RIVER_SEGMENTS.push({
      id: `river_${riverSegCounter++}`,
      name: rName,
      svgPath: 'M ' + pts.map(([x, y]) => `${x} ${y}`).join(' L '),
      labelPos,
      showLabel: idx === longestIdx,
    });
  });
}

// Build directed edge ownership table -> automatic 100% symmetric planar adjacency & Ork border!
const directedEdgeOwner = new Map<string, string>();
const rawZoneById = new Map<string, RawZoneSpec>();

for (const zone of MAP_DATA.zones) {
  rawZoneById.set(zone.id, zone);
  for (let i = 0; i < zone.ring.length; i++) {
    const a = zone.ring[i];
    const b = zone.ring[(i + 1) % zone.ring.length];
    directedEdgeOwner.set(edgeKey(a, b), zone.id);
  }
}

const neighborMap: Record<string, Map<string, string | undefined>> = {};
for (const zone of MAP_DATA.zones) {
  neighborMap[zone.id] = new Map();
}

export const ORK_BORDER_SEGMENTS: OrkBorderSegment[] = [];

for (const [key, z1] of directedEdgeOwner.entries()) {
  const [a, b] = key.split('|');
  const z2 = directedEdgeOwner.get(edgeKey(b, a));
  if (!z2 || z1 === z2) continue;

  const rName = riverEdgeLookup.get(key);
  const existing = neighborMap[z1].get(z2);
  if (!neighborMap[z1].has(z2) || (rName && !existing)) {
    neighborMap[z1].set(z2, rName);
  }

  // Record continuous dashed Ork Territory border edge once
  const spec1 = rawZoneById.get(z1)!;
  const spec2 = rawZoneById.get(z2)!;
  if (spec1.isOrkTerritory && !spec2.isOrkTerritory && !spec2.isImpassable) {
    const [x1, y1] = getRotatedPoint(a);
    const [x2, y2] = getRotatedPoint(b);
    ORK_BORDER_SEGMENTS.push({
      id: `ork_bdr_${a}_${b}`,
      x1,
      y1,
      x2,
      y2,
    });
  }
}

export const MAP_AREAS: MapAreaDef[] = MAP_DATA.zones.map((zone) => {
  const pts = zone.ring.map(getRotatedPoint);
  const svgPath = 'M ' + pts.map(([x, y]) => `${x} ${y}`).join(' L ') + ' Z';
  const centroid = computePolygonCentroid(pts);
  const neighbors: MapNeighbor[] = Array.from(neighborMap[zone.id].entries()).map(
    ([to, riverName]) => ({
      to,
      isRiver: Boolean(riverName),
      riverName,
    })
  );

  return {
    id: zone.id,
    name: zone.name,
    shortName: zone.shortName,
    terrain: zone.terrain,
    isImpassable: zone.isImpassable,
    isOrkTerritory: zone.isOrkTerritory,
    isBorderArea: zone.isBorderArea,
    supplyFaction: zone.supplyFaction,
    initialStructureId: zone.initialStructureId,
    neighbors,
    svgPath,
    centroid,
  };
});

export const CUSTOM_MARKERS = (MAP_DATA.customMarkers ?? []).map((m) => ({
  ...m,
  pos: rotate90CW(m.u, m.v),
}));

export const AREA_BY_ID: Record<string, MapAreaDef> = Object.fromEntries(
  MAP_AREAS.map((a) => [a.id, a])
);

export const PLAYABLE_AREA_IDS = MAP_AREAS.filter((a) => !a.isImpassable).map((a) => a.id);

export const IMPERIAL_SUPPLY_AREA_IDS = MAP_AREAS.filter((a) => a.supplyFaction === 'imperial').map(
  (a) => a.id
);

export const ORK_SUPPLY_AREA_IDS = MAP_AREAS.filter((a) => a.supplyFaction === 'ork').map(
  (a) => a.id
);

export const ORK_TERRITORY_AREA_IDS = MAP_AREAS.filter((a) => a.isOrkTerritory).map((a) => a.id);

export const IMPERIAL_BORDER_AREA_IDS = MAP_AREAS.filter((a) => a.isBorderArea).map((a) => a.id);

export function areAdjacent(areaA: string, areaB: string): boolean {
  const def = AREA_BY_ID[areaA];
  if (!def) return false;
  return def.neighbors.some((n) => n.to === areaB);
}

export function isRiverBetween(areaA: string, areaB: string): boolean {
  const def = AREA_BY_ID[areaA];
  if (!def) return false;
  const edge = def.neighbors.find((n) => n.to === areaB);
  return Boolean(edge?.isRiver);
}

export const MAP_VIEWBOX = { width: 1000, height: 1000 };
