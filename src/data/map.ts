import { MapAreaDef, MapNeighbor, TerrainType, Faction } from '../engine/types';

export interface RiverSegment {
  id: string;
  name: string;
  fromArea: string;
  toArea: string;
  svgPath: string;
}

interface RawAreaSpec {
  id: string;
  name: string;
  shortName: string;
  terrain: TerrainType;
  isImpassable?: boolean;
  isOrkTerritory?: boolean;
  supplyFaction?: Faction;
  initialStructureId?: string;
  svgPath: string;
  centroid: [number, number];
  labelOffset?: [number, number];
}

/**
 * 38 Hand-Crafted Vector Areas representing Armageddon Secundus (viewBox 0 0 800 980).
 * Designed for crisp portrait readability on iPhone 17 with generous touch targets.
 */
const RAW_AREAS: RawAreaSpec[] = [
  // ==================== ROW 0: NORTHERN ORK STAGING & SUPPLY (6 Areas) ====================
  {
    id: 'ork_supply_west',
    name: 'Ork Drop Zone West',
    shortName: 'Ork Sup W',
    terrain: 'open',
    isOrkTerritory: true,
    supplyFaction: 'ork',
    svgPath: 'M 24 26 L 154 22 L 160 128 L 28 134 Z',
    centroid: [92, 78],
  },
  {
    id: 'ork_north_west',
    name: 'Red Sunz Encampment',
    shortName: 'Sunz Camp',
    terrain: 'open',
    isOrkTerritory: true,
    svgPath: 'M 154 22 L 284 20 L 280 126 L 160 128 Z',
    centroid: [219, 74],
  },
  {
    id: 'ork_supply_central',
    name: 'Ork Drop Zone Central',
    shortName: 'Ork Sup C',
    terrain: 'open',
    isOrkTerritory: true,
    supplyFaction: 'ork',
    svgPath: 'M 284 20 L 414 22 L 408 128 L 280 126 Z',
    centroid: [347, 74],
  },
  {
    id: 'ork_north_central',
    name: "Ghazghkull's Warcamp",
    shortName: 'Goff Camp',
    terrain: 'open',
    isOrkTerritory: true,
    svgPath: 'M 414 22 L 542 20 L 534 126 L 408 128 Z',
    centroid: [474, 74],
  },
  {
    id: 'ork_north_east',
    name: 'Bad Moon Mekyards',
    shortName: 'Moon Camp',
    terrain: 'open',
    isOrkTerritory: true,
    svgPath: 'M 542 20 L 664 24 L 656 130 L 534 126 Z',
    centroid: [599, 75],
  },
  {
    id: 'ork_supply_east',
    name: 'Ork Drop Zone East',
    shortName: 'Ork Sup E',
    terrain: 'open',
    isOrkTerritory: true,
    supplyFaction: 'ork',
    svgPath: 'M 664 24 L 776 30 L 772 136 L 656 130 Z',
    centroid: [718, 80],
  },

  // ==================== ROW 1: EQUATORIAL JUNGLE (6 Areas — Stop on Entry) ====================
  {
    id: 'jungle_west',
    name: 'Equatorial Jungle West',
    shortName: 'Jungle W',
    terrain: 'jungle',
    isOrkTerritory: true,
    svgPath: 'M 28 134 L 160 128 L 152 246 L 34 252 Z',
    centroid: [94, 190],
  },
  {
    id: 'jungle_stygies',
    name: 'Stygies Headwaters Jungle',
    shortName: 'Stygies Jgl',
    terrain: 'jungle',
    isOrkTerritory: true,
    svgPath: 'M 160 128 L 280 126 L 286 242 L 152 246 Z',
    centroid: [219, 185],
  },
  {
    id: 'jungle_pass',
    name: 'Equatorial Jungle Pass',
    shortName: 'Jungle Pass',
    terrain: 'jungle',
    isOrkTerritory: true,
    svgPath: 'M 280 126 L 408 128 L 412 244 L 286 242 Z',
    centroid: [346, 185],
  },
  {
    id: 'jungle_central',
    name: 'Equatorial Jungle Central',
    shortName: 'Jungle C',
    terrain: 'jungle',
    isOrkTerritory: true,
    svgPath: 'M 408 128 L 534 126 L 538 242 L 412 244 Z',
    centroid: [473, 185],
  },
  {
    id: 'jungle_diabolus',
    name: 'Diabolus Headwaters',
    shortName: 'Diab. Jgl',
    terrain: 'jungle',
    isOrkTerritory: true,
    svgPath: 'M 534 126 L 656 130 L 652 246 L 538 242 Z',
    centroid: [595, 186],
  },
  {
    id: 'jungle_east',
    name: 'Equatorial Jungle East',
    shortName: 'Jungle E',
    terrain: 'jungle',
    isOrkTerritory: true,
    svgPath: 'M 656 130 L 772 136 L 766 254 L 652 246 Z',
    centroid: [712, 191],
  },

  // ==================== ROW 2: NORTHERN IMPERIAL CORDON (5 Areas) ====================
  {
    id: 'stygies_works',
    name: 'Stygies Works',
    shortName: 'Stygies Wks',
    terrain: 'open',
    initialStructureId: 'struct_fac_stygies_works',
    svgPath: 'M 34 252 L 152 246 L 178 368 L 42 374 Z',
    centroid: [102, 310],
  },
  {
    id: 'stygies_ford',
    name: 'Stygies Approaches',
    shortName: 'Stygies Frd',
    terrain: 'open',
    svgPath: 'M 152 246 L 286 242 L 310 364 L 178 368 Z',
    centroid: [232, 305],
  },
  {
    id: 'mannheim_line',
    name: 'Mannheim Border Line',
    shortName: 'Mannheim',
    terrain: 'open',
    svgPath: 'M 286 242 L 456 243 L 452 366 L 310 364 Z',
    centroid: [376, 304],
  },
  {
    id: 'diabolus_refinery',
    name: 'Diabolus Refinery',
    shortName: 'Diab. Ref',
    terrain: 'open',
    initialStructureId: 'struct_fac_diabolus_refinery',
    svgPath: 'M 456 243 L 614 245 L 604 368 L 452 366 Z',
    centroid: [531, 305],
  },
  {
    id: 'hades_approaches',
    name: 'Hades Northern Plain',
    shortName: 'Hades N.',
    terrain: 'open',
    svgPath: 'M 614 245 L 766 254 L 760 374 L 604 368 Z',
    centroid: [686, 310],
  },

  // ==================== ROW 3: UPPER SECUNDUS — HELSREACH, PALIDUS, HADES (6 Areas) ====================
  {
    id: 'helsreach_hive',
    name: 'Helsreach Hive (Port)',
    shortName: 'HELSREACH',
    terrain: 'open',
    supplyFaction: 'imperial',
    initialStructureId: 'struct_hive_helsreach',
    svgPath: 'M 42 374 L 178 368 L 166 510 L 48 512 Z',
    centroid: [108, 442],
  },
  {
    id: 'helsreach_docks',
    name: 'Helsreach Docks',
    shortName: 'H. Docks',
    terrain: 'open',
    initialStructureId: 'struct_fac_helsreach_docks',
    svgPath: 'M 178 368 L 310 364 L 288 504 L 166 510 Z',
    centroid: [235, 437],
  },
  {
    id: 'palidus_mountains',
    name: 'Palidus Mountains',
    shortName: 'PALIDUS MTS',
    terrain: 'mountain',
    isImpassable: true,
    svgPath: 'M 310 364 L 418 365 L 404 504 L 288 504 Z',
    centroid: [355, 434],
  },
  {
    id: 'palidus_foundry',
    name: 'Palidus Foundry',
    shortName: 'Palidus Fdy',
    terrain: 'open',
    initialStructureId: 'struct_fac_palidus_foundry',
    svgPath: 'M 418 365 L 534 367 L 522 506 L 404 504 Z',
    centroid: [470, 436],
  },
  {
    id: 'hades_hive',
    name: 'Hades Hive',
    shortName: 'HADES HIVE',
    terrain: 'open',
    initialStructureId: 'struct_hive_hades',
    svgPath: 'M 534 367 L 656 370 L 648 508 L 522 506 Z',
    centroid: [590, 438],
  },
  {
    id: 'hades_annex',
    name: 'Hades Annex Factory',
    shortName: 'Hades Anx',
    terrain: 'open',
    initialStructureId: 'struct_fac_hades_annex',
    svgPath: 'M 656 370 L 760 374 L 754 510 L 648 508 Z',
    centroid: [705, 441],
  },

  // ==================== ROW 4: MID SECUNDUS — ASH WASTES, DIABLO RIDGE, INFERNUS (6 Areas) ====================
  {
    id: 'west_ash_wastes',
    name: 'Western Ash Wastes',
    shortName: 'West Ash',
    terrain: 'ash_waste',
    svgPath: 'M 48 512 L 166 510 L 178 650 L 58 654 Z',
    centroid: [113, 582],
  },
  {
    id: 'central_ash_wastes',
    name: 'Palidus Ash Wastes',
    shortName: 'Palidus Ash',
    terrain: 'ash_waste',
    svgPath: 'M 166 510 L 316 504 L 314 646 L 178 650 Z',
    centroid: [243, 578],
  },
  {
    id: 'diablo_ridge',
    name: 'Mt. Eschatus / Diablo Ridge',
    shortName: 'DIABLO RIDGE',
    terrain: 'mountain',
    isImpassable: true,
    svgPath: 'M 316 504 L 424 504 L 434 642 L 314 646 Z',
    centroid: [372, 574],
  },
  {
    id: 'infernus_smelters',
    name: 'Infernus Smelters',
    shortName: 'Inf. Smelt',
    terrain: 'open',
    initialStructureId: 'struct_fac_infernus_smelters',
    svgPath: 'M 424 504 L 544 506 L 540 644 L 434 642 Z',
    centroid: [486, 574],
  },
  {
    id: 'infernus_hive',
    name: 'Infernus Hive',
    shortName: 'INFERNUS',
    terrain: 'open',
    initialStructureId: 'struct_hive_infernus',
    svgPath: 'M 544 506 L 664 508 L 654 648 L 540 644 Z',
    centroid: [601, 576],
  },
  {
    id: 'ash_belt_plant',
    name: 'Ash Belt Manufactorum',
    shortName: 'Ash Belt',
    terrain: 'ash_waste',
    initialStructureId: 'struct_fac_ash_belt_plant',
    svgPath: 'M 664 508 L 754 510 L 748 652 L 654 648 Z',
    centroid: [705, 580],
  },

  // ==================== ROW 5: RIVER SKELETUS APPROACHES (5 Areas) ====================
  {
    id: 'tempest_coast',
    name: 'Tempest Coast Plain',
    shortName: 'Tempest Pln',
    terrain: 'open',
    svgPath: 'M 58 654 L 194 650 L 204 784 L 74 788 Z',
    centroid: [132, 719],
  },
  {
    id: 'tartarus_approaches',
    name: 'Tartarus Causeway',
    shortName: 'Tart. Way',
    terrain: 'open',
    svgPath: 'M 194 650 L 344 645 L 348 780 L 204 784 Z',
    centroid: [272, 715],
  },
  {
    id: 'skeletus_crossing',
    name: 'Skeletus Ash Corridor',
    shortName: 'Skel. Ash',
    terrain: 'ash_waste',
    svgPath: 'M 344 645 L 486 643 L 482 780 L 348 780 Z',
    centroid: [415, 712],
  },
  {
    id: 'skeletus_arsenal',
    name: 'Skeletus Arsenal',
    shortName: 'Skel. Ars',
    terrain: 'open',
    initialStructureId: 'struct_fac_skeletus_arsenal',
    svgPath: 'M 486 643 L 620 647 L 616 782 L 482 780 Z',
    centroid: [551, 713],
  },
  {
    id: 'east_ash_plains',
    name: 'Eastern Badlands',
    shortName: 'East Plains',
    terrain: 'open',
    svgPath: 'M 620 647 L 748 652 L 736 786 L 616 782 Z',
    centroid: [680, 717],
  },

  // ==================== ROW 6: SOUTHERN STRONGHOLDS — TARTARUS & ACHERON (4 Areas) ====================
  {
    id: 'tartarus_hive',
    name: 'Tartarus Hive',
    shortName: 'TARTARUS',
    terrain: 'open',
    supplyFaction: 'imperial',
    initialStructureId: 'struct_hive_tartarus',
    svgPath: 'M 74 788 L 242 783 L 234 934 L 96 926 Z',
    centroid: [162, 858],
  },
  {
    id: 'tartarus_manufactorum',
    name: 'Tartarus Manufactorum',
    shortName: 'Tart. Fac',
    terrain: 'open',
    initialStructureId: 'struct_fac_tartarus_manufactorum',
    svgPath: 'M 242 783 L 414 780 L 410 940 L 234 934 Z',
    centroid: [325, 859],
  },
  {
    id: 'acheron_shipyards',
    name: 'Acheron Shipyards',
    shortName: 'Ach. Yards',
    terrain: 'open',
    initialStructureId: 'struct_fac_acheron_shipyards',
    svgPath: 'M 414 780 L 578 781 L 572 938 L 410 940 Z',
    centroid: [494, 860],
  },
  {
    id: 'acheron_hive',
    name: 'Acheron Hive',
    shortName: 'ACHERON',
    terrain: 'open',
    supplyFaction: 'imperial',
    initialStructureId: 'struct_hive_acheron',
    svgPath: 'M 578 781 L 736 786 L 714 928 L 572 938 Z',
    centroid: [650, 858],
  },
];

/**
 * Undirected edges between playable areas.
 * Edges crossing Rivers Stygies, Diabolus, or Skeletus are explicitly tagged with riverName
 * and exact SVG river segments for visual clarity.
 */
const EDGE_SPECS: [string, string, string?, string?][] = [
  // Row 0 horizontal
  ['ork_supply_west', 'ork_north_west'],
  ['ork_north_west', 'ork_supply_central'],
  ['ork_supply_central', 'ork_north_central'],
  ['ork_north_central', 'ork_north_east'],
  ['ork_north_east', 'ork_supply_east'],

  // Row 0 -> Row 1
  ['ork_supply_west', 'jungle_west'],
  ['ork_north_west', 'jungle_stygies'],
  ['ork_supply_central', 'jungle_pass'],
  ['ork_north_central', 'jungle_central'],
  ['ork_north_east', 'jungle_diabolus'],
  ['ork_supply_east', 'jungle_east'],

  // Row 1 horizontal
  ['jungle_west', 'jungle_stygies'],
  ['jungle_stygies', 'jungle_pass'],
  ['jungle_pass', 'jungle_central'],
  ['jungle_central', 'jungle_diabolus'],
  ['jungle_diabolus', 'jungle_east'],

  // Row 1 -> Row 2
  ['jungle_west', 'stygies_works'],
  ['jungle_stygies', 'stygies_works'],
  ['jungle_stygies', 'stygies_ford'],
  ['jungle_pass', 'stygies_ford'],
  ['jungle_pass', 'mannheim_line'],
  ['jungle_central', 'mannheim_line'],
  ['jungle_central', 'diabolus_refinery'],
  ['jungle_diabolus', 'diabolus_refinery'],
  ['jungle_diabolus', 'hades_approaches'],
  ['jungle_east', 'hades_approaches'],

  // Row 2 horizontal
  ['stygies_works', 'stygies_ford'],
  ['stygies_ford', 'mannheim_line'],
  ['mannheim_line', 'diabolus_refinery'],
  ['diabolus_refinery', 'hades_approaches'],

  // Row 2 -> Row 3 (RIVER STYGIES in West, RIVER DIABOLUS in East!)
  ['stygies_works', 'helsreach_hive', 'River Stygies', 'M 42 374 L 178 368'],
  ['stygies_ford', 'helsreach_docks', 'River Stygies', 'M 178 368 L 310 364'],
  ['mannheim_line', 'palidus_foundry', 'River Diabolus', 'M 418 365 L 452 366'],
  ['diabolus_refinery', 'palidus_foundry', 'River Diabolus', 'M 452 366 L 534 367'],
  ['diabolus_refinery', 'hades_hive', 'River Diabolus', 'M 534 367 L 604 368'],
  ['hades_approaches', 'hades_hive', 'River Diabolus', 'M 604 368 L 656 370'],
  ['hades_approaches', 'hades_annex', 'River Diabolus', 'M 656 370 L 760 374'],

  // Row 3 horizontal (Palidus Mountains splits West & East!)
  ['helsreach_hive', 'helsreach_docks'],
  ['palidus_foundry', 'hades_hive'],
  ['hades_hive', 'hades_annex'],

  // Row 3 -> Row 4
  ['helsreach_hive', 'west_ash_wastes'],
  ['helsreach_docks', 'central_ash_wastes'],
  ['palidus_foundry', 'infernus_smelters'],
  ['hades_hive', 'infernus_smelters'],
  ['hades_hive', 'infernus_hive'],
  ['hades_annex', 'infernus_hive'],
  ['hades_annex', 'ash_belt_plant'],

  // Row 4 horizontal (Diablo Ridge splits West & East!)
  ['west_ash_wastes', 'central_ash_wastes'],
  ['infernus_smelters', 'infernus_hive'],
  ['infernus_hive', 'ash_belt_plant'],

  // Row 4 -> Row 5
  ['west_ash_wastes', 'tempest_coast'],
  ['central_ash_wastes', 'tempest_coast'],
  ['central_ash_wastes', 'tartarus_approaches'],
  ['infernus_smelters', 'skeletus_crossing'],
  ['infernus_smelters', 'skeletus_arsenal'],
  ['infernus_hive', 'skeletus_arsenal'],
  ['infernus_hive', 'east_ash_plains'],
  ['ash_belt_plant', 'east_ash_plains'],

  // Row 5 horizontal (South of Diablo Ridge, East & West reconnect!)
  ['tempest_coast', 'tartarus_approaches'],
  ['tartarus_approaches', 'skeletus_crossing'],
  ['skeletus_crossing', 'skeletus_arsenal'],
  ['skeletus_arsenal', 'east_ash_plains'],

  // Row 5 -> Row 6 (RIVER SKELETUS!)
  ['tempest_coast', 'tartarus_hive', 'River Skeletus', 'M 74 788 L 204 784'],
  ['tartarus_approaches', 'tartarus_hive', 'River Skeletus', 'M 204 784 L 242 783'],
  ['tartarus_approaches', 'tartarus_manufactorum', 'River Skeletus', 'M 242 783 L 348 780'],
  ['skeletus_crossing', 'tartarus_manufactorum', 'River Skeletus', 'M 348 780 L 414 780'],
  ['skeletus_crossing', 'acheron_shipyards', 'River Skeletus', 'M 414 780 L 482 780'],
  ['skeletus_arsenal', 'acheron_shipyards', 'River Skeletus', 'M 482 780 L 578 781'],
  ['skeletus_arsenal', 'acheron_hive', 'River Skeletus', 'M 578 781 L 616 782'],
  ['east_ash_plains', 'acheron_hive', 'River Skeletus', 'M 616 782 L 736 786'],

  // Row 6 horizontal
  ['tartarus_hive', 'tartarus_manufactorum'],
  ['tartarus_manufactorum', 'acheron_shipyards'],
  ['acheron_shipyards', 'acheron_hive'],
];

const neighborMap: Record<string, MapNeighbor[]> = {};
RAW_AREAS.forEach((a) => {
  neighborMap[a.id] = [];
});

export const RIVER_SEGMENTS: RiverSegment[] = [];

EDGE_SPECS.forEach(([a, b, riverName, svgPath], idx) => {
  const isRiver = Boolean(riverName);
  neighborMap[a].push({ to: b, isRiver, riverName });
  neighborMap[b].push({ to: a, isRiver, riverName });
  if (isRiver && svgPath && riverName) {
    RIVER_SEGMENTS.push({
      id: `river_${idx}`,
      name: riverName,
      fromArea: a,
      toArea: b,
      svgPath,
    });
  }
});

export const MAP_AREAS: MapAreaDef[] = RAW_AREAS.map((area) => ({
  ...area,
  neighbors: neighborMap[area.id],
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

export const MAP_VIEWBOX = { width: 800, height: 970 };
