import { Faction, MapAreaDef, MapNeighbor, TerrainType } from '../engine/types';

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

/**
 * Shared Planar Mesh Vertices in Original 1992 Battle for Armageddon Board Coordinates:
 * u: 0..1000 (West/Left Ork Jungle -> East/Right Build Points Track)
 * v: 0..1000 (North/Top Hades Sea -> South/Bottom Helsreach & Tartarus Sea)
 *
 * Rotated 90° Clockwise into Portrait iPhone 17 Coordinates via:
 *   x = 1000 - v,  y = u
 * Putting Ork Equatorial Jungle along the TOP, Hades/Diablo/Acheron on the RIGHT,
 * Palidus Mountains vertically down the CENTER, and Helsreach/Tartarus on the LEFT/BOTTOM-LEFT.
 */
const MESH_VERTICES: Record<string, [number, number]> = {
  // Far West Edge (u = 0)
  w0: [0, 140],
  w1: [0, 225],
  w2: [0, 265],
  w3: [0, 355],
  w4: [0, 380],
  w5: [0, 465],
  w6: [0, 555],
  w7: [0, 645],
  w8: [0, 750],
  w9: [0, 895],

  // Inner Equatorial Jungle Rim (u ~ 78..105)
  j0: [78, 155],
  j1: [82, 225],
  j2: [84, 270],
  j3: [88, 355],
  j4: [95, 385],
  j5: [98, 465],
  j6: [95, 555],
  j7: [98, 645],
  j8: [102, 745],
  j9: [105, 875],

  // River Minos & Western Tip of Palidus (u ~ 115..172)
  m0: [115, 130],
  m1: [148, 235],
  m2: [130, 355],
  m3: [168, 415],
  m4: [165, 470],
  m5: [172, 520],

  // Continuous Dashed Ork / Imperial Border & River Styx (u ~ 185..225)
  b0: [218, 95],
  b1: [205, 195],
  b2: [185, 315],
  b4: [195, 615],
  b5: [212, 730],
  b6: [225, 845],

  // River Diabolus, Palidus Mid & Styx East Column (u ~ 282..350)
  d0: [332, 78],
  d1: [350, 178],
  d2: [348, 285],
  p1: [308, 312],
  p2: [305, 405],
  p3: [282, 515],
  p4: [285, 622],
  p5: [335, 705],
  p6: [305, 825],

  // Diablo West Rim, Palidus East Shoulder, Helsreach Peninsula (u ~ 330..458)
  c0: [435, 58],
  c1: [392, 130],
  c2: [405, 222],
  c3: [408, 295],
  c4: [405, 395],
  c5: [385, 518],
  c6: [380, 612],
  c7: [385, 725],
  c8: [362, 855],
  c9: [330, 955],
  c10: [458, 975],
  c11: [455, 865],

  // Hades, Diablo East Rim, Infernus & River Stygies Spine (u ~ 452..518)
  h0: [515, 18],
  h1: [512, 105],
  h2: [515, 195],
  h3: [508, 275],
  h4: [502, 375],
  h5: [495, 455],
  h6: [518, 495],
  h7: [488, 565],
  h8: [458, 622],
  h9: [452, 725],

  // River Eumenides West, Central Ash Wastes & Stygies East Bank (u ~ 538..635)
  e0: [605, 18],
  e1: [582, 108],
  e2: [565, 220],
  e3: [578, 285],
  e4: [615, 335],
  e5: [558, 415],
  e6: [635, 442],
  e7: [602, 572],
  e8: [565, 698],
  e9: [538, 848],

  // NE Ash Wastes, Acheron West, Plutus & River Skeletus (u ~ 678..758)
  f0: [705, 20],
  f1: [688, 85],
  f2: [685, 218],
  f3: [758, 85],
  f4: [755, 230],
  f5: [735, 340],
  f6: [755, 458],
  f7: [725, 615],
  f8: [678, 720],
  f9: [688, 835],
  f10: [695, 930],
  f11: [695, 985],

  // Far East Rim: Eumenides East, Acheron East, Hemlock, SE Coast & Tartarus (u ~ 772..905)
  r0: [825, 22],
  r1: [855, 118],
  r2: [858, 245],
  r3: [865, 370],
  r4: [862, 465],
  r5: [845, 560],
  r6: [835, 695],
  r7: [818, 818],
  r8: [775, 918],
  r9: [772, 985],
  r10: [895, 985],
  r11: [888, 868],
  r12: [905, 785],

  // Far Right Edge of Original Board (u = 1000, touching Build Points Track 20..0)
  x0: [1000, 22],
  x1: [1000, 128],
  x2: [1000, 275],
  x3: [1000, 445],
  x4: [1000, 555],
  x5: [1000, 700],
  x6: [1000, 785],
  x7: [1000, 985],
};

function rotate90CW(u: number, v: number): [number, number] {
  return [1000 - v, u];
}

function getRotatedPoint(vertexId: string): [number, number] {
  const [u, v] = MESH_VERTICES[vertexId];
  return rotate90CW(u, v);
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
      pts.reduce((s, p) => s + p[0], 0) / pts.length,
      pts.reduce((s, p) => s + p[1], 0) / pts.length,
    ];
  }
  return [Math.round((cx / (6 * area)) * 10) / 10, Math.round((cy / (6 * area)) * 10) / 10];
}

interface RawZoneSpec {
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

/**
 * All 64 Authentic 1992 Battle for Armageddon Zones:
 * - 6 Equatorial Jungle Ork Supply Areas + 8 Ork Wasteland Staging Areas (14 Ork Territory)
 * - 2 Impassable Volcanic Mountain Massifs (Mount Diablo & Palidus Mountains)
 * - 8 Cratered Ash Waste Zones across 4 Pockets (including 2 Ash Waste Factories)
 * - 5 Imperial Hives (Hades, Infernus, Acheron, Helsreach, Tartarus)
 * - 10 Imperial Factories (2 inside Ash Wastes + 8 in Wastelands)
 * - 5 Imperial Supply Areas (Helsreach, SE Coast East, Tartarus, Mid-East, Far-NE)
 * - 6 Imperial Border Areas directly adjacent to the dashed Ork Territory boundary
 * - 1 South-Central Coastal Jungle patch
 */
const RAW_ZONES: RawZoneSpec[] = [
  // ==================== 6 ORK EQUATORIAL JUNGLE ZONES (ALL 6 ORK SUPPLY) ====================
  {
    id: 'ork_j1',
    name: 'Equatorial Jungle I',
    shortName: 'Jungle 1',
    terrain: 'jungle',
    isOrkTerritory: true,
    supplyFaction: 'ork',
    ring: ['w0', 'j0', 'j1', 'w1'],
  },
  {
    id: 'ork_j2',
    name: 'Equatorial Jungle II',
    shortName: 'Jungle 2',
    terrain: 'jungle',
    isOrkTerritory: true,
    supplyFaction: 'ork',
    ring: ['w2', 'j2', 'j3', 'w3'],
  },
  {
    id: 'ork_j3',
    name: 'Equatorial Jungle III',
    shortName: 'Jungle 3',
    terrain: 'jungle',
    isOrkTerritory: true,
    supplyFaction: 'ork',
    ring: ['w4', 'j4', 'j5', 'w5'],
  },
  {
    id: 'ork_j4',
    name: 'Equatorial Jungle IV',
    shortName: 'Jungle 4',
    terrain: 'jungle',
    isOrkTerritory: true,
    supplyFaction: 'ork',
    ring: ['w5', 'j5', 'j6', 'w6'],
  },
  {
    id: 'ork_j5',
    name: 'Equatorial Jungle V',
    shortName: 'Jungle 5',
    terrain: 'jungle',
    isOrkTerritory: true,
    supplyFaction: 'ork',
    ring: ['w7', 'j7', 'j8', 'w8'],
  },
  {
    id: 'ork_j6',
    name: 'Equatorial Jungle VI',
    shortName: 'Jungle 6',
    terrain: 'jungle',
    isOrkTerritory: true,
    supplyFaction: 'ork',
    ring: ['w8', 'j8', 'j9', 'w9'],
  },

  // ==================== 8 ORK WASTELAND STAGING ZONES (DASHED BORDER) ====================
  {
    id: 'ork_w1',
    name: 'Minos West Staging',
    shortName: 'Minos W',
    terrain: 'wasteland',
    isOrkTerritory: true,
    ring: ['w1', 'j1', 'j0', 'm1', 'j2', 'w2'],
  },
  {
    id: 'ork_w2',
    name: 'NW Coast Ork Staging',
    shortName: 'NW Ork',
    terrain: 'wasteland',
    isOrkTerritory: true,
    ring: ['j0', 'm0', 'b0', 'b1', 'm1'],
  },
  {
    id: 'ork_w3',
    name: 'Upper Minos West',
    shortName: 'Ork Mid-N',
    terrain: 'wasteland',
    isOrkTerritory: true,
    ring: ['w3', 'j3', 'j2', 'm1', 'm2', 'j4', 'w4'],
  },
  {
    id: 'ork_w4',
    name: 'Minos East Staging',
    shortName: 'Minos E',
    terrain: 'wasteland',
    isOrkTerritory: true,
    ring: ['m1', 'b1', 'b2', 'm3', 'm2'],
  },
  {
    id: 'ork_w4b',
    name: 'Palidus West Staging',
    shortName: 'Pal. W Ork',
    terrain: 'wasteland',
    isOrkTerritory: true,
    ring: ['j4', 'm2', 'm3', 'm4', 'm5', 'j6', 'j5'],
  },
  {
    id: 'ork_w5',
    name: 'Upper Styx Ork Plain',
    shortName: 'Styx Ork N',
    terrain: 'wasteland',
    isOrkTerritory: true,
    ring: ['w6', 'j6', 'm5', 'b4', 'j7', 'w7'],
  },
  {
    id: 'ork_w6',
    name: 'Mid Styx Ork Plain',
    shortName: 'Styx Ork M',
    terrain: 'wasteland',
    isOrkTerritory: true,
    ring: ['j7', 'b4', 'b5', 'j8'],
  },
  {
    id: 'ork_w7',
    name: 'SW Coast Ork Plain',
    shortName: 'SW Ork',
    terrain: 'wasteland',
    isOrkTerritory: true,
    ring: ['j8', 'b5', 'b6', 'j9'],
  },

  // ==================== 2 IMPASSABLE VOLCANIC MOUNTAIN MASSIFS ====================
  {
    id: 'diablo_mountains',
    name: 'Mount Diablo',
    shortName: 'DIABLO',
    terrain: 'mountain',
    isImpassable: true,
    ring: ['c1', 'h1', 'h2', 'c2'],
  },
  {
    id: 'palidus_mountains',
    name: 'Palidus Mountains',
    shortName: 'PALIDUS MTS',
    terrain: 'mountain',
    isImpassable: true,
    ring: ['m3', 'p2', 'c4', 'h5', 'c5', 'p3', 'm5', 'm4'],
  },

  // ==================== 6 IMPERIAL BORDER AREAS (NEXT TO ORK TERRITORY) ====================
  {
    id: 'imp_b1',
    name: 'NW Coast Border',
    shortName: 'NW Border',
    terrain: 'wasteland',
    isBorderArea: true,
    ring: ['b0', 'd0', 'd1', 'b1'],
  },
  {
    id: 'imp_b2',
    name: 'Diabolus West Border',
    shortName: 'Diab. W',
    terrain: 'wasteland',
    isBorderArea: true,
    ring: ['b1', 'd1', 'd2', 'p1', 'b2'],
  },
  {
    id: 'ash_palidus_w',
    name: 'Palidus North Ash W',
    shortName: 'Pal. Ash W',
    terrain: 'ash_waste',
    isBorderArea: true,
    ring: ['b2', 'p1', 'p2', 'm3'],
  },
  {
    id: 'imp_b4',
    name: 'Palidus SW Border',
    shortName: 'Pal. SW',
    terrain: 'wasteland',
    isBorderArea: true,
    ring: ['m5', 'p3', 'p4', 'b4'],
  },
  {
    id: 'imp_b5',
    name: 'Styx Mid Border',
    shortName: 'Styx Mid',
    terrain: 'wasteland',
    isBorderArea: true,
    ring: ['b4', 'p4', 'p5', 'b5'],
  },
  {
    id: 'imp_b6',
    name: 'Styx Estuary Border',
    shortName: 'Styx Bay',
    terrain: 'wasteland',
    isBorderArea: true,
    ring: ['b5', 'p5', 'p6', 'b6'],
  },

  // ==================== NORTH & NORTH-CENTRAL (HADES, DIABLO, INFERNUS) ====================
  {
    id: 'north_bay_w',
    name: 'Diabolus Estuary',
    shortName: 'Diab. Bay',
    terrain: 'wasteland',
    ring: ['d0', 'c0', 'c1', 'd1'],
  },
  {
    id: 'hades_west',
    name: 'Hades West Coast',
    shortName: 'Hades W',
    terrain: 'wasteland',
    ring: ['c0', 'h0', 'h1', 'c1'],
  },
  {
    id: 'hades_hive',
    name: 'Hades Hive',
    shortName: 'HADES',
    terrain: 'wasteland',
    initialStructureId: 'struct_hive_hades',
    ring: ['h0', 'e0', 'e1', 'h1'],
  },
  {
    id: 'diabolus_mid',
    name: 'Diablo West Plain',
    shortName: 'Diab. Pln',
    terrain: 'wasteland',
    ring: ['d1', 'c1', 'c2', 'c3', 'd2'],
  },
  {
    id: 'ash_palidus_e',
    name: 'Palidus North Ash E',
    shortName: 'Pal. Ash E',
    terrain: 'ash_waste',
    ring: ['p1', 'd2', 'c3', 'c4', 'p2'],
  },
  {
    id: 'fac_south_diablo',
    name: 'Diablo South Factory',
    shortName: 'Diab. Fac',
    terrain: 'wasteland',
    initialStructureId: 'struct_fac_south_diablo',
    ring: ['c2', 'h2', 'h3', 'h4', 'c4', 'c3'],
  },
  {
    id: 'diablo_east',
    name: 'Hades-Diablo Pass',
    shortName: 'Hades Pass',
    terrain: 'wasteland',
    ring: ['h1', 'e1', 'e2', 'e3', 'h3', 'h2'],
  },
  {
    id: 'palidus_ne_pass',
    name: 'Infernus North Pass',
    shortName: 'Inf. Pass',
    terrain: 'wasteland',
    ring: ['c4', 'h4', 'e5', 'h6', 'h5'],
  },
  {
    id: 'infernus_hive',
    name: 'Infernus Hive',
    shortName: 'INFERNUS',
    terrain: 'wasteland',
    initialStructureId: 'struct_hive_infernus',
    ring: ['h5', 'h6', 'h7', 'c5'],
  },

  // ==================== NE ASH WASTES, CENTRAL ASH WASTES, ACHERON & FAR-NE ====================
  {
    id: 'eumenides_north_coast',
    name: 'Eumenides North Coast',
    shortName: 'Eum. Coast',
    terrain: 'wasteland',
    ring: ['e0', 'f0', 'r0', 'r1', 'f3', 'f1', 'e1'],
  },
  {
    id: 'far_ne_corner',
    name: 'Northeast Headland',
    shortName: 'NE Cape',
    terrain: 'wasteland',
    ring: ['r0', 'x0', 'x1', 'r1'],
  },
  {
    id: 'ash_ne_w',
    name: 'NE Ash Waste Factory',
    shortName: 'NE Ash Fac',
    terrain: 'ash_waste',
    initialStructureId: 'struct_fac_ne_ash',
    ring: ['e1', 'f1', 'f2', 'e2'],
  },
  {
    id: 'ash_ne_c',
    name: 'NE Ash Waste Center',
    shortName: 'NE Ash C',
    terrain: 'ash_waste',
    ring: ['f1', 'f3', 'f4', 'f2'],
  },
  {
    id: 'ash_ne_e',
    name: 'NE Ash Waste East',
    shortName: 'NE Ash E',
    terrain: 'ash_waste',
    ring: ['f3', 'r1', 'r2', 'f4'],
  },
  {
    id: 'fac_far_ne',
    name: 'Far-NE Supply Factory',
    shortName: 'NE Sup Fac',
    terrain: 'wasteland',
    initialStructureId: 'struct_fac_far_ne',
    supplyFaction: 'imperial',
    ring: ['r1', 'x1', 'x2', 'r2'],
  },
  {
    id: 'eumenides_south_bank',
    name: 'Acheron NW Plain',
    shortName: 'Ach. NW',
    terrain: 'wasteland',
    ring: ['e2', 'f2', 'f4', 'f5', 'e4', 'e3'],
  },
  {
    id: 'ash_central_nw',
    name: 'Central Ash Waste W',
    shortName: 'Cent. Ash W',
    terrain: 'ash_waste',
    ring: ['h3', 'e3', 'e4', 'e5', 'h4'],
  },
  {
    id: 'ash_central_se',
    name: 'Central Ash Factory',
    shortName: 'Cent. Fac',
    terrain: 'ash_waste',
    initialStructureId: 'struct_fac_central_ash',
    ring: ['e4', 'f5', 'e6', 'e5'],
  },
  {
    id: 'acheron_hive',
    name: 'Acheron Hive',
    shortName: 'ACHERON',
    terrain: 'wasteland',
    initialStructureId: 'struct_hive_acheron',
    ring: ['f4', 'r2', 'r3', 'f5'],
  },
  {
    id: 'acheron_east_plain',
    name: 'Hemlock North-East',
    shortName: 'Hem. NE',
    terrain: 'wasteland',
    ring: ['r2', 'x2', 'x3', 'r4', 'r3'],
  },
  {
    id: 'acheron_south_plain',
    name: 'Plutus North Plain',
    shortName: 'Plutus N',
    terrain: 'wasteland',
    ring: ['f5', 'r3', 'r4', 'f6', 'e6'],
  },

  // ==================== SOUTHWEST & HELSREACH CORRIDOR (WEST OF STYGIES) ====================
  {
    id: 'ash_palidus_s',
    name: 'Palidus South Ash',
    shortName: 'Pal. Ash S',
    terrain: 'ash_waste',
    ring: ['p3', 'c5', 'c6', 'p4'],
  },
  {
    id: 'infernus_south',
    name: 'Infernus South Plain',
    shortName: 'Inf. South',
    terrain: 'wasteland',
    ring: ['c5', 'h7', 'h8', 'c6'],
  },
  {
    id: 'fac_south_palidus',
    name: 'Palidus South Factory',
    shortName: 'Pal. S Fac',
    terrain: 'wasteland',
    initialStructureId: 'struct_fac_south_palidus',
    ring: ['p4', 'c6', 'h8', 'h9', 'c7', 'p5'],
  },
  {
    id: 'styx_east_plain',
    name: 'Helsreach NW Plain',
    shortName: 'Hels. NW',
    terrain: 'wasteland',
    ring: ['p5', 'c7', 'c8', 'p6'],
  },
  {
    id: 'helsreach_north',
    name: 'Stygies Lower West',
    shortName: 'Stygies W',
    terrain: 'wasteland',
    ring: ['c7', 'h9', 'c11', 'c8'],
  },
  {
    id: 'helsreach_hive',
    name: 'Helsreach Hive (Port)',
    shortName: 'HELSREACH',
    terrain: 'wasteland',
    initialStructureId: 'struct_hive_helsreach',
    supplyFaction: 'imperial',
    ring: ['c8', 'c11', 'c10', 'c9'],
  },

  // ==================== CENTRAL SPINE & SOUTH-CENTRAL (EAST OF STYGIES) ====================
  {
    id: 'stygies_central_n',
    name: 'Stygies Central Plain',
    shortName: 'Stygies C',
    terrain: 'wasteland',
    ring: ['h6', 'e5', 'e6', 'e7', 'h7'],
  },
  {
    id: 'stygies_central_mid',
    name: 'Stygies Mid-East',
    shortName: 'Stygies M',
    terrain: 'wasteland',
    ring: ['h7', 'e7', 'e8', 'h9', 'h8'],
  },
  {
    id: 'stygies_lower_e',
    name: 'Helsreach East Plain',
    shortName: 'Hels. East',
    terrain: 'wasteland',
    ring: ['h9', 'e8', 'e9', 'c11'],
  },
  {
    id: 'fac_central_east',
    name: 'Central-East Factory',
    shortName: 'Cent-E Fac',
    terrain: 'wasteland',
    initialStructureId: 'struct_fac_central_east',
    ring: ['e6', 'f6', 'r5', 'f7', 'e7'],
  },
  {
    id: 'skeletus_west_plain',
    name: 'Central-South Plain',
    shortName: 'Cent-S Pln',
    terrain: 'wasteland',
    ring: ['e7', 'f7', 'f8', 'e8'],
  },
  {
    id: 'fac_south_central',
    name: 'South-Central Factory',
    shortName: 'S-Cent Fac',
    terrain: 'wasteland',
    initialStructureId: 'struct_fac_south_central',
    ring: ['e8', 'f8', 'f9', 'e9'],
  },

  // ==================== EASTERN & SOUTHEASTERN HEARTLAND (MID-EAST, SE COAST, TARTARUS) ====================
  {
    id: 'hemlock_south_e',
    name: 'Hemlock South-East',
    shortName: 'Hemlock SE',
    terrain: 'wasteland',
    ring: ['f6', 'r4', 'x3', 'x4', 'r5'],
  },
  {
    id: 'east_interior_n',
    name: 'East Central Plain',
    shortName: 'East Pln',
    terrain: 'wasteland',
    ring: ['f7', 'r5', 'r6', 'f8'],
  },
  {
    id: 'fac_mid_east',
    name: 'Mid-East Supply Factory',
    shortName: 'Mid-E Sup',
    terrain: 'wasteland',
    initialStructureId: 'struct_fac_mid_east',
    supplyFaction: 'imperial',
    ring: ['r5', 'x4', 'x5', 'r6'],
  },
  {
    id: 'skeletus_east_plain',
    name: 'Skeletus East Plain',
    shortName: 'Skel. East',
    terrain: 'wasteland',
    ring: ['f8', 'r6', 'r7', 'f9'],
  },
  {
    id: 'tartarus_north',
    name: 'Tartarus North Plain',
    shortName: 'Tart. N',
    terrain: 'wasteland',
    ring: ['r6', 'x5', 'x6', 'r12', 'r11', 'r7'],
  },
  {
    id: 'coastal_jungle',
    name: 'South Coastal Jungle',
    shortName: 'S. Jungle',
    terrain: 'jungle',
    ring: ['f10', 'r8', 'r9', 'f11'],
  },
  {
    id: 'fac_se_coast_w',
    name: 'SE Coast Factory West',
    shortName: 'SE Fac W',
    terrain: 'wasteland',
    initialStructureId: 'struct_fac_se_coast_w',
    ring: ['f9', 'r7', 'r11', 'r8', 'f10'],
  },
  {
    id: 'fac_se_coast_e',
    name: 'SE Coast Supply Factory',
    shortName: 'SE Sup Fac',
    terrain: 'wasteland',
    initialStructureId: 'struct_fac_se_coast_e',
    supplyFaction: 'imperial',
    ring: ['r8', 'r11', 'r10', 'r9'],
  },
  {
    id: 'tartarus_hive',
    name: 'Tartarus Hive',
    shortName: 'TARTARUS',
    terrain: 'wasteland',
    initialStructureId: 'struct_hive_tartarus',
    supplyFaction: 'imperial',
    ring: ['r12', 'x6', 'x7', 'r10', 'r11'],
  },
];

/**
 * Exact Named Rivers defined as chains of shared planar mesh vertex IDs.
 * Both adjacency `isRiver` flags AND glowing SVG river polylines derive from this single source of truth.
 */
const RIVER_CHAINS: { name: string; chain: string[]; showLabel?: boolean }[] = [
  { name: 'Minos', chain: ['j0', 'm1', 'm2', 'm3'], showLabel: true },
  { name: 'Styx', chain: ['m5', 'b4', 'b5', 'b6'], showLabel: true },
  { name: 'Diabolus', chain: ['d0', 'd1', 'd2'], showLabel: true },
  { name: 'Eumenides', chain: ['e0', 'e1', 'f1', 'f3', 'r1', 'r2'], showLabel: true },
  { name: 'Eumenides', chain: ['e1', 'e2', 'e3', 'e4', 'e5'], showLabel: false },
  { name: 'Stygies', chain: ['e6', 'e5', 'h6', 'h7', 'h8', 'h9', 'c11'], showLabel: true },
  { name: 'Plutus', chain: ['e6', 'f6'], showLabel: true },
  { name: 'Hemlock', chain: ['f6', 'r4', 'x3'], showLabel: true },
  { name: 'Skeletus', chain: ['r5', 'f7', 'f8', 'f9'], showLabel: true },
  { name: 'Skeletus', chain: ['r12', 'r11', 'r10'], showLabel: false },
];

// Build undirected edge-to-river lookup
const riverEdgeLookup = new Map<string, string>();
const edgeKey = (a: string, b: string) => `${a}|${b}`;

export const RIVER_SEGMENTS: RiverSegment[] = RIVER_CHAINS.map((rc, idx) => {
  const pts = rc.chain.map(getRotatedPoint);
  for (let i = 0; i < rc.chain.length - 1; i++) {
    const a = rc.chain[i];
    const b = rc.chain[i + 1];
    riverEdgeLookup.set(edgeKey(a, b), `River ${rc.name}`);
    riverEdgeLookup.set(edgeKey(b, a), `River ${rc.name}`);
  }
  const midIdx = Math.floor(pts.length / 2);
  const pPrev = pts[Math.max(0, midIdx - 1)];
  const pCur = pts[midIdx];
  const labelPos: [number, number] = [
    Math.round(((pPrev[0] + pCur[0]) / 2) * 10) / 10,
    Math.round(((pPrev[1] + pCur[1]) / 2) * 10) / 10,
  ];
  return {
    id: `river_${idx}`,
    name: rc.name,
    svgPath: 'M ' + pts.map(([x, y]) => `${x} ${y}`).join(' L '),
    labelPos,
    showLabel: Boolean(rc.showLabel),
  };
});

// Build directed edge ownership table -> automatic 100% symmetric planar adjacency & Ork border!
const directedEdgeOwner = new Map<string, string>();
const rawZoneById = new Map<string, RawZoneSpec>();

for (const zone of RAW_ZONES) {
  rawZoneById.set(zone.id, zone);
  for (let i = 0; i < zone.ring.length; i++) {
    const a = zone.ring[i];
    const b = zone.ring[(i + 1) % zone.ring.length];
    directedEdgeOwner.set(edgeKey(a, b), zone.id);
  }
}

const neighborMap: Record<string, Map<string, string | undefined>> = {};
for (const zone of RAW_ZONES) {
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

export const MAP_AREAS: MapAreaDef[] = RAW_ZONES.map((zone) => {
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
