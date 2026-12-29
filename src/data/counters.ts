import { CounterDef, OrkTribe, UnitCategory } from '../engine/types';

function impUnit(
  id: string,
  name: string,
  shortName: string,
  category: UnitCategory,
  atk: number,
  def: number,
  mov: number,
  buildCost: number | undefined,
  prodTrackBox: 1 | 2 | 3 | 4 | undefined,
  iconKey: string,
  extra?: Partial<CounterDef>
): CounterDef {
  return {
    id,
    name,
    shortName,
    faction: 'imperial',
    category,
    atk,
    def,
    mov,
    countsForStacking: true,
    canAbsorbLoss: true,
    buildCost,
    prodTrackBox,
    iconKey,
    ...extra,
  };
}

function orkUnit(
  id: string,
  name: string,
  shortName: string,
  tribe: OrkTribe,
  category: UnitCategory,
  atk: number,
  def: number,
  mov: number,
  iconKey: string,
  extra?: Partial<CounterDef>
): CounterDef {
  return {
    id,
    name,
    shortName,
    faction: 'ork',
    tribe,
    category,
    atk,
    def,
    mov,
    countsForStacking: true,
    canAbsorbLoss: true,
    iconKey,
    ...extra,
  };
}

const ORDINALS = [
  '1st',
  '2nd',
  '3rd',
  '4th',
  '5th',
  '6th',
  '7th',
  '8th',
  '9th',
  '10th',
  '11th',
  '12th',
  '13th',
  '14th',
  '15th',
  '16th',
  '17th',
  '18th',
  '19th',
  '20th',
];

function buildImperialCounters(): CounterDef[] {
  const list: CounterDef[] = [];

  // 1. Imperial Guard (20 counters) — Cost 2 BP, Box 2
  const guardStats: [number, number, number][] = [
    [4, 5, 1], // 1st Army
    [3, 4, 1], [3, 4, 1], [3, 4, 1], [3, 4, 1], [3, 4, 1], [3, 4, 1], // 2nd-7th
    [2, 4, 1], [2, 4, 1], [2, 4, 1], [2, 4, 1], [2, 4, 1], [2, 4, 1], [2, 4, 1], // 8th-14th
    [2, 3, 1], [2, 3, 1], [2, 3, 1], [2, 3, 1], [2, 3, 1], [2, 3, 1], // 15th-20th
  ];
  guardStats.forEach(([atk, def, mov], idx) => {
    const ord = ORDINALS[idx];
    list.push(
      impUnit(`imp_guard_${idx + 1}`, `${ord} Imperial Guard`, `${ord} IG`, 'guard', atk, def, mov, 2, 2, 'guard')
    );
  });

  // 2. Tank Divisions (7 counters) — Cost 3 BP, Box 3
  const tankStats: [number, number, number][] = [
    [8, 5, 2], // 1st
    [7, 4, 2], // 2nd
    [6, 4, 2], [6, 4, 2], [6, 4, 2], [6, 4, 2], // 3rd-6th
    [5, 3, 2], // 7th
  ];
  tankStats.forEach(([atk, def, mov], idx) => {
    const ord = ORDINALS[idx];
    list.push(
      impUnit(`imp_tank_${idx + 1}`, `${ord} Tank Division`, `${ord} Tank`, 'tank', atk, def, mov, 3, 3, 'tank')
    );
  });

  // 3. Rough Riders (7 counters incl. Light Brigade) — Cost 1 BP, Box 2
  const rrDefs: { id: string; name: string; short: string; atk: number; def: number; mov: number }[] = [
    { id: 'imp_rr_1', name: '1st Rough Riders', short: '1st RR', atk: 3, def: 2, mov: 3 },
    { id: 'imp_rr_2', name: '2nd Rough Riders', short: '2nd RR', atk: 3, def: 2, mov: 3 },
    { id: 'imp_rr_3', name: '3rd Rough Riders', short: '3rd RR', atk: 2, def: 2, mov: 3 },
    { id: 'imp_rr_4', name: '4th Rough Riders', short: '4th RR', atk: 2, def: 2, mov: 3 },
    { id: 'imp_rr_5', name: '5th Rough Riders', short: '5th RR', atk: 1, def: 2, mov: 3 },
    { id: 'imp_rr_6', name: '6th Rough Riders', short: '6th RR', atk: 1, def: 2, mov: 3 },
    { id: 'imp_rr_light', name: 'Light Brigade', short: 'Lt Brig', atk: 1, def: 1, mov: 4 },
  ];
  rrDefs.forEach((d) => {
    list.push(impUnit(d.id, d.name, d.short, 'rough_rider', d.atk, d.def, d.mov, 1, 2, 'rough_rider'));
  });

  // 4. Hive Gangs (10 counters) — Cost 2 BP, Box 1 (Immediate!)
  for (let i = 0; i < 10; i++) {
    const ord = ORDINALS[i];
    const [atk, def] = i < 5 ? [2, 3] : [1, 2];
    list.push(
      impUnit(`imp_gang_${i + 1}`, `${ord} Hive Gang`, `${ord} Gang`, 'hive_gang', atk, def, 1, 2, 1, 'hive_gang')
    );
  }

  // 5. Assault Corps (5 counters) — Cost 2 BP, Box 2
  for (let i = 0; i < 5; i++) {
    const ord = ORDINALS[i];
    const [atk, def] = i < 2 ? [4, 3] : [3, 2];
    list.push(
      impUnit(
        `imp_assault_${i + 1}`,
        `${ord} Assault Corps`,
        `${ord} Aslt`,
        'assault_corps',
        atk,
        def,
        2,
        2,
        2,
        'assault_corps'
      )
    );
  }

  // 6. Hive Defense Force (5 counters) — Cost 3 BP, Box 3
  for (let i = 0; i < 5; i++) {
    const ord = ORDINALS[i];
    list.push(
      impUnit(
        `imp_hdf_${i + 1}`,
        `${ord} Hive Defense Force`,
        `${ord} HDF`,
        'hive_defense',
        2,
        5,
        0,
        3,
        3,
        'hive_defense',
        { specialRule: 'Move 0 — destroyed if forced to retreat unless stacked with Yarrick.' }
      )
    );
  }

  // 7. Titan Orders (3 counters) — Cost 5 BP, Box 4
  const titans: { id: string; name: string; short: string; atk: number; def: number }[] = [
    { id: 'imp_titan_1', name: '1st Titan Order (Iron Skulls)', short: 'Iron Skulls', atk: 9, def: 7 },
    { id: 'imp_titan_2', name: '2nd Titan Order', short: '2nd Titan', atk: 8, def: 6 },
    { id: 'imp_titan_3', name: '3rd Titan Order', short: '3rd Titan', atk: 7, def: 5 },
  ];
  titans.forEach((t) => {
    list.push(impUnit(t.id, t.name, t.short, 'titan', t.atk, t.def, 1, 5, 4, 'titan'));
  });

  // 8. Space Marine Chapters (3 counters) — Turn 3 READY, non-rebuildable, flip to Detachment
  const chapters: { id: string; name: string; short: string; atk: number; def: number }[] = [
    { id: 'imp_sm_blood_angels', name: 'Blood Angels Chapter', short: 'Blood Ang.', atk: 8, def: 7 },
    { id: 'imp_sm_salamanders', name: 'Salamanders Chapter', short: 'Salamand.', atk: 7, def: 8 },
    { id: 'imp_sm_ultramarines', name: 'Ultramarines Chapter', short: 'Ultramar.', atk: 8, def: 8 },
  ];
  chapters.forEach((c) => {
    list.push(
      impUnit(c.id, c.name, c.short, 'space_marine', c.atk, c.def, 2, undefined, undefined, 'space_marine', {
        isSpaceMarine: true,
        flipStats: {
          name: `${c.name.replace(' Chapter', '')} Detachment`,
          shortName: `${c.short} Det`,
          atk: 4,
          def: 4,
          mov: 2,
        },
        specialRule:
          'Arrives Turn 3 READY. Cannot be rebuilt. On 1st elimination, flips to Detachment (4-4-2) and retreats 1 area if DE.',
      })
    );
  });

  // 9. Imperial Characters (2 counters) — Zero-stacking, cannot absorb "lose 1"
  list.push(
    impUnit('imp_yarrick', 'Commissar Yarrick', 'Yarrick', 'character', 0, 0, 2, undefined, undefined, 'yarrick', {
      countsForStacking: false,
      canAbsorbLoss: false,
      isCharacter: true,
      specialRule:
        'Zero-stacking. All counters stacked with Yarrick MUST ignore retreat results (saving Hives & Fortifications). Dies only if entire stack is eliminated or attacked alone.',
    })
  );
  list.push(
    impUnit('imp_dante', 'Commander Dante', 'Dante', 'character', 0, 0, 2, undefined, undefined, 'dante', {
      countsForStacking: false,
      canAbsorbLoss: false,
      isCharacter: true,
      specialRule:
        'Arrives Turn 3 READY. Zero-stacking. May reroll 1 CRT die roll per combat for any stack he is in.',
    })
  );

  // 10. Fortifications (8 counters) — Cost 2 BP, Box 1 (Immediate!), zero-stacking, x2 Defense
  for (let i = 1; i <= 8; i++) {
    list.push(
      impUnit(
        `imp_fort_${i}`,
        `Fortification ${i}`,
        `Fort ${i}`,
        'fortification',
        0,
        0,
        0,
        2,
        1,
        'fortification',
        {
          countsForStacking: false,
          canAbsorbLoss: false,
          isFortification: true,
          specialRule: 'Zero-stacking. Doubles Defense of entire stack (including Hive/Factory). Destroyed on retreat.',
        }
      )
    );
  }

  return list; // 70 exact
}

function buildStructureAndMarkerCounters(): CounterDef[] {
  const list: CounterDef[] = [];

  // 5 Imperial Hives (0-2-0 / Smoking Ruins 0-0-0)
  const hives: [string, string, string][] = [
    ['struct_hive_hades', 'Hades Hive', 'Hades'],
    ['struct_hive_infernus', 'Infernus Hive', 'Infernus'],
    ['struct_hive_helsreach', 'Helsreach Hive', 'Helsreach'],
    ['struct_hive_acheron', 'Acheron Hive', 'Acheron'],
    ['struct_hive_tartarus', 'Tartarus Hive', 'Tartarus'],
  ];
  hives.forEach(([id, name, shortName]) => {
    list.push({
      id,
      name,
      shortName,
      faction: 'imperial',
      category: 'hive',
      atk: 0,
      def: 2,
      mov: 0,
      countsForStacking: false,
      canAbsorbLoss: false,
      isHive: true,
      iconKey: 'hive',
      flipStats: {
        name: `${shortName} Ruins`,
        shortName: 'Ruins',
        atk: 0,
        def: 0,
        mov: 0,
      },
      specialRule: '+2 Build Points while intact. Flips to Smoking Ruins if forced to retreat (-2 BP).',
    });
  });

  // 10 Imperial Factories (0-1-0 / Smoking Ruins 0-0-0)
  const factories: [string, string, string][] = [
    ['struct_fac_helsreach_docks', 'Helsreach Docks Factory', 'H.Docks'],
    ['struct_fac_stygies_works', 'Stygies Works', 'Stygies'],
    ['struct_fac_palidus_foundry', 'Palidus Foundry', 'Palidus'],
    ['struct_fac_hades_annex', 'Hades Annex Factory', 'H.Annex'],
    ['struct_fac_diabolus_refinery', 'Diabolus Refinery', 'Diab.Ref'],
    ['struct_fac_infernus_smelters', 'Infernus Smelters', 'Inf.Smlt'],
    ['struct_fac_ash_belt_plant', 'Ash Belt Manufactorum', 'Ash Plt'],
    ['struct_fac_tartarus_manufactorum', 'Tartarus Manufactorum', 'Tart.Fac'],
    ['struct_fac_skeletus_arsenal', 'Skeletus Arsenal', 'Skel.Ars'],
    ['struct_fac_acheron_shipyards', 'Acheron Shipyards', 'Ach.Yard'],
  ];
  factories.forEach(([id, name, shortName]) => {
    list.push({
      id,
      name,
      shortName,
      faction: 'imperial',
      category: 'factory',
      atk: 0,
      def: 1,
      mov: 0,
      countsForStacking: false,
      canAbsorbLoss: false,
      isFactory: true,
      iconKey: 'factory',
      flipStats: {
        name: `${shortName} Ruins`,
        shortName: 'Ruins',
        atk: 0,
        def: 0,
        mov: 0,
      },
      specialRule: '+1 Build Point while intact. Flips to Smoking Ruins if forced to retreat (-1 BP).',
    });
  });

  // 2 Game Track Markers
  list.push({
    id: 'marker_turn',
    name: 'Turn Counter',
    shortName: 'Turn',
    faction: 'neutral',
    category: 'marker',
    atk: 0,
    def: 0,
    mov: 0,
    countsForStacking: false,
    canAbsorbLoss: false,
    isMarker: true,
    iconKey: 'marker_turn',
    specialRule: 'Tracks the current game turn from Turn 1 to Turn 8.',
  });
  list.push({
    id: 'marker_build_points',
    name: 'Imperial Build Points Counter',
    shortName: 'BP Track',
    faction: 'neutral',
    category: 'marker',
    atk: 0,
    def: 0,
    mov: 0,
    countsForStacking: false,
    canAbsorbLoss: false,
    isMarker: true,
    iconKey: 'marker_bp',
    specialRule: 'Tracks Imperial Build Points (starts at 20: 5 Hives × 2 + 10 Factories × 1).',
  });

  return list; // 17 exact
}

function buildOrkCounters(): CounterDef[] {
  const list: CounterDef[] = [];

  // 1. Supreme Warlord Ghazghkull Thraka (1 counter)
  list.push(
    orkUnit(
      'ork_ghazghkull',
      'Warlord Ghazghkull Thraka',
      'Ghazghkull',
      'warlord',
      'warlord',
      0,
      0,
      2,
      'ghazghkull',
      {
        countsForStacking: false,
        canAbsorbLoss: false,
        isCharacter: true,
        specialRule:
          'Zero-stacking. May stack with ANY Ork tribe. May reroll 1 CRT result per combat. Cannot be rebuilt; must be eliminated for Imperial Victory.',
      }
    )
  );

  // 2. Goffs Tribe (19 counters — Black/White Check)
  const goffs: [string, string, string, UnitCategory, number, number, number, string][] = [
    ['ork_goff_gargant_1', 'Goff Gargant Big Mob I', 'Gargant', 'gargant', 8, 6, 1, 'gargant'],
    ['ork_goff_gargant_2', 'Goff Gargant Big Mob II', 'Gargant', 'gargant', 7, 5, 1, 'gargant'],
    ['ork_goff_nobz_1', 'Goff Nobz I', 'Nobz', 'nobz', 6, 5, 2, 'nobz'],
    ['ork_goff_nobz_2', 'Goff Nobz II', 'Nobz', 'nobz', 6, 4, 2, 'nobz'],
    ['ork_goff_heavy_1', 'Goff Heavy Horde I', 'Hvy Hrd', 'heavy_horde', 6, 4, 1, 'ork_horde'],
    ['ork_goff_heavy_2', 'Goff Heavy Horde II', 'Hvy Hrd', 'heavy_horde', 6, 4, 1, 'ork_horde'],
    ['ork_goff_heavy_3', 'Goff Heavy Horde III', 'Hvy Hrd', 'heavy_horde', 5, 4, 1, 'ork_horde'],
    ['ork_goff_boyz_1', 'Goff Boyz Horde I', 'Boyz', 'boyz_horde', 4, 3, 1, 'ork_boyz'],
    ['ork_goff_boyz_2', 'Goff Boyz Horde II', 'Boyz', 'boyz_horde', 4, 3, 1, 'ork_boyz'],
    ['ork_goff_boyz_3', 'Goff Boyz Horde III', 'Boyz', 'boyz_horde', 3, 3, 1, 'ork_boyz'],
    ['ork_goff_bw_1', 'Goff Battlewagons I', 'B-Wagon', 'battlewagon', 5, 3, 3, 'battlewagon'],
    ['ork_goff_bw_2', 'Goff Battlewagons II', 'B-Wagon', 'battlewagon', 4, 3, 3, 'battlewagon'],
    ['ork_goff_buggy_1', 'Goff Warbuggies I', 'Buggies', 'warbuggy', 3, 2, 3, 'warbuggy'],
    ['ork_goff_buggy_2', 'Goff Warbuggies II', 'Buggies', 'warbuggy', 2, 2, 3, 'warbuggy'],
    ['ork_goff_dread_1', 'Goff Dread Mob', 'Dreads', 'dread_mob', 5, 5, 1, 'dread_mob'],
    ['ork_goff_madboyz_1', 'Goff Madboyz', 'Madboyz', 'madboyz', 3, 2, 2, 'madboyz'],
    ['ork_goff_gretchin_1', 'Goff Gretchin I', 'Grots', 'gretchin', 1, 2, 1, 'gretchin'],
    ['ork_goff_gretchin_2', 'Goff Gretchin II', 'Grots', 'gretchin', 1, 1, 1, 'gretchin'],
    ['ork_goff_gretchin_3', 'Goff Gretchin III', 'Grots', 'gretchin', 1, 1, 1, 'gretchin'],
  ];
  goffs.forEach(([id, name, short, cat, atk, def, mov, icon]) => {
    list.push(orkUnit(id, name, short, 'goffs', cat, atk, def, mov, icon));
  });

  // 3. Evil Sunz Tribe (19 counters — Red)
  const evilSunz: [string, string, string, UnitCategory, number, number, number, string][] = [
    ['ork_sunz_gargant_1', 'Evil Sunz Gargant Big Mob', 'Gargant', 'gargant', 7, 5, 1, 'gargant'],
    ['ork_sunz_nobz_1', 'Evil Sunz Nobz I', 'Nobz', 'nobz', 5, 4, 2, 'nobz'],
    ['ork_sunz_nobz_2', 'Evil Sunz Nobz II', 'Nobz', 'nobz', 5, 4, 2, 'nobz'],
    ['ork_sunz_heavy_1', 'Evil Sunz Heavy Horde I', 'Hvy Hrd', 'heavy_horde', 5, 3, 1, 'ork_horde'],
    ['ork_sunz_heavy_2', 'Evil Sunz Heavy Horde II', 'Hvy Hrd', 'heavy_horde', 5, 3, 1, 'ork_horde'],
    ['ork_sunz_boyz_1', 'Evil Sunz Boyz Horde I', 'Boyz', 'boyz_horde', 4, 3, 1, 'ork_boyz'],
    ['ork_sunz_boyz_2', 'Evil Sunz Boyz Horde II', 'Boyz', 'boyz_horde', 4, 3, 1, 'ork_boyz'],
    ['ork_sunz_boyz_3', 'Evil Sunz Boyz Horde III', 'Boyz', 'boyz_horde', 3, 3, 1, 'ork_boyz'],
    ['ork_sunz_bw_1', 'Evil Sunz Battlewagons I', 'B-Wagon', 'battlewagon', 5, 3, 3, 'battlewagon'],
    ['ork_sunz_bw_2', 'Evil Sunz Battlewagons II', 'B-Wagon', 'battlewagon', 5, 3, 3, 'battlewagon'],
    ['ork_sunz_bw_3', 'Evil Sunz Battlewagons III', 'B-Wagon', 'battlewagon', 4, 3, 3, 'battlewagon'],
    ['ork_sunz_bw_4', 'Evil Sunz Battlewagons IV', 'B-Wagon', 'battlewagon', 4, 3, 3, 'battlewagon'],
    ['ork_sunz_bike_1', 'Evil Sunz Bikeboyz I', 'Bikes', 'bikeboyz', 3, 2, 4, 'bikeboyz'],
    ['ork_sunz_bike_2', 'Evil Sunz Bikeboyz II', 'Bikes', 'bikeboyz', 3, 2, 4, 'bikeboyz'],
    ['ork_sunz_bike_3', 'Evil Sunz Bikeboyz III', 'Bikes', 'bikeboyz', 2, 2, 3, 'bikeboyz'],
    ['ork_sunz_madboyz_1', 'Evil Sunz Madboyz', 'Madboyz', 'madboyz', 3, 2, 2, 'madboyz'],
    ['ork_sunz_gretchin_1', 'Evil Sunz Gretchin I', 'Grots', 'gretchin', 1, 2, 1, 'gretchin'],
    ['ork_sunz_gretchin_2', 'Evil Sunz Gretchin II', 'Grots', 'gretchin', 1, 1, 1, 'gretchin'],
    ['ork_sunz_gretchin_3', 'Evil Sunz Gretchin III', 'Grots', 'gretchin', 1, 1, 1, 'gretchin'],
  ];
  evilSunz.forEach(([id, name, short, cat, atk, def, mov, icon]) => {
    list.push(orkUnit(id, name, short, 'evil_sunz', cat, atk, def, mov, icon));
  });

  // 4. Bad Moons Tribe (19 counters — Yellow)
  const badMoons: [string, string, string, UnitCategory, number, number, number, string][] = [
    ['ork_moons_gargant_1', 'Bad Moon Gargant Big Mob I', 'Gargant', 'gargant', 8, 6, 1, 'gargant'],
    ['ork_moons_gargant_2', 'Bad Moon Gargant Big Mob II', 'Gargant', 'gargant', 7, 5, 1, 'gargant'],
    ['ork_moons_nobz_1', 'Bad Moon Nobz I', 'Nobz', 'nobz', 6, 5, 2, 'nobz'],
    ['ork_moons_nobz_2', 'Bad Moon Nobz II', 'Nobz', 'nobz', 5, 4, 2, 'nobz'],
    ['ork_moons_heavy_1', 'Bad Moon Heavy Horde I', 'Hvy Hrd', 'heavy_horde', 5, 4, 1, 'ork_horde'],
    ['ork_moons_heavy_2', 'Bad Moon Heavy Horde II', 'Hvy Hrd', 'heavy_horde', 5, 4, 1, 'ork_horde'],
    ['ork_moons_boyz_1', 'Bad Moon Boyz Horde I', 'Boyz', 'boyz_horde', 4, 3, 1, 'ork_boyz'],
    ['ork_moons_boyz_2', 'Bad Moon Boyz Horde II', 'Boyz', 'boyz_horde', 4, 3, 1, 'ork_boyz'],
    ['ork_moons_boyz_3', 'Bad Moon Boyz Horde III', 'Boyz', 'boyz_horde', 3, 3, 1, 'ork_boyz'],
    ['ork_moons_bw_1', 'Bad Moon Battlewagons I', 'B-Wagon', 'battlewagon', 5, 4, 3, 'battlewagon'],
    ['ork_moons_bw_2', 'Bad Moon Battlewagons II', 'B-Wagon', 'battlewagon', 5, 3, 3, 'battlewagon'],
    ['ork_moons_bw_3', 'Bad Moon Battlewagons III', 'B-Wagon', 'battlewagon', 4, 3, 3, 'battlewagon'],
    ['ork_moons_buggy_1', 'Bad Moon Warbuggies I', 'Buggies', 'warbuggy', 3, 2, 3, 'warbuggy'],
    ['ork_moons_buggy_2', 'Bad Moon Warbuggies II', 'Buggies', 'warbuggy', 2, 2, 3, 'warbuggy'],
    ['ork_moons_stompa_1', 'Bad Moon Stompas', 'Stompas', 'stompas', 5, 4, 1, 'stompas'],
    ['ork_moons_madboyz_1', 'Bad Moon Madboyz', 'Madboyz', 'madboyz', 3, 2, 2, 'madboyz'],
    ['ork_moons_gretchin_1', 'Bad Moon Gretchin I', 'Grots', 'gretchin', 1, 2, 1, 'gretchin'],
    ['ork_moons_gretchin_2', 'Bad Moon Gretchin II', 'Grots', 'gretchin', 1, 1, 1, 'gretchin'],
    ['ork_moons_gretchin_3', 'Bad Moon Gretchin III', 'Grots', 'gretchin', 1, 1, 1, 'gretchin'],
  ];
  badMoons.forEach(([id, name, short, cat, atk, def, mov, icon]) => {
    list.push(orkUnit(id, name, short, 'bad_moons', cat, atk, def, mov, icon));
  });

  return list; // 1 + 19 + 19 + 19 = 58 exact
}

/**
 * Complete 1992 Battle for Armageddon Base-Box 145-Counter Roster:
 * 70 Imperial + 17 Structures/Markers + 58 Orks = 145 Counters Exact.
 */
export const ALL_COUNTERS: CounterDef[] = [
  ...buildImperialCounters(),
  ...buildStructureAndMarkerCounters(),
  ...buildOrkCounters(),
];

export const COUNTER_BY_ID: Record<string, CounterDef> = Object.fromEntries(
  ALL_COUNTERS.map((c) => [c.id, c])
);

export const HIVE_IDS = [
  'struct_hive_hades',
  'struct_hive_infernus',
  'struct_hive_helsreach',
  'struct_hive_acheron',
  'struct_hive_tartarus',
];

export const FACTORY_IDS = [
  'struct_fac_helsreach_docks',
  'struct_fac_stygies_works',
  'struct_fac_palidus_foundry',
  'struct_fac_hades_annex',
  'struct_fac_diabolus_refinery',
  'struct_fac_infernus_smelters',
  'struct_fac_ash_belt_plant',
  'struct_fac_tartarus_manufactorum',
  'struct_fac_skeletus_arsenal',
  'struct_fac_acheron_shipyards',
];

export const SPACE_MARINE_IDS = [
  'imp_sm_blood_angels',
  'imp_sm_salamanders',
  'imp_sm_ultramarines',
];

export const IMPERIAL_BUILD_CATEGORIES: {
  category: UnitCategory;
  label: string;
  cost: number;
  box: 1 | 2 | 3 | 4;
  sampleStats: string;
}[] = [
  { category: 'rough_rider', label: 'Rough Riders', cost: 1, box: 2, sampleStats: '1–3 / 1–2 / 3–4' },
  { category: 'hive_gang', label: 'Hive Gangs', cost: 2, box: 1, sampleStats: '1–2 / 2–3 / 1 (READY)' },
  { category: 'fortification', label: 'Fortification', cost: 2, box: 1, sampleStats: '×2 DEF / 0 (READY)' },
  { category: 'guard', label: 'Imperial Guard', cost: 2, box: 2, sampleStats: '2–4 / 3–5 / 1' },
  { category: 'assault_corps', label: 'Assault Corps', cost: 2, box: 2, sampleStats: '3–4 / 2–3 / 2' },
  { category: 'tank', label: 'Tank Division', cost: 3, box: 3, sampleStats: '5–8 / 3–5 / 2' },
  { category: 'hive_defense', label: 'Hive Defense', cost: 3, box: 3, sampleStats: '2 / 5 / 0' },
  { category: 'titan', label: 'Titan Order', cost: 5, box: 4, sampleStats: '7–9 / 5–7 / 1' },
];

export function getEffectiveStats(def: CounterDef, flipped: boolean): {
  name: string;
  shortName: string;
  atk: number;
  def: number;
  mov: number;
} {
  if (flipped && def.flipStats) {
    return def.flipStats;
  }
  return {
    name: def.name,
    shortName: def.shortName,
    atk: def.atk,
    def: def.def,
    mov: def.mov,
  };
}
