import { SpecialCardDef, SpecialCardId, StrategyCardDef, StrategyCardId } from '../engine/types';

/**
 * 12 Strategy Cards (6 Imperial + 6 Ork)
 * Each player holds all 6 permanently and secretly chooses 2 per Strategy Segment.
 */
export const STRATEGY_CARDS: StrategyCardDef[] = [
  // Imperial Strategy Cards (6)
  {
    id: 'imp_assault',
    faction: 'imperial',
    name: 'Assault',
    phases: ['movement', 'combat'],
    description: 'Move forces into position, then launch attacks against Ork stacks.',
  },
  {
    id: 'imp_breakthrough',
    faction: 'imperial',
    name: 'Breakthrough',
    phases: ['combat', 'movement'],
    description: 'Strike first to shatter enemy lines, then exploit gaps with movement.',
  },
  {
    id: 'imp_reinforce',
    faction: 'imperial',
    name: 'Reinforce',
    phases: ['build', 'movement'],
    description: 'Muster & deploy fresh Manufactorum reinforcements, then march to the front.',
  },
  {
    id: 'imp_consolidate',
    faction: 'imperial',
    name: 'Consolidate',
    phases: ['movement', 'build'],
    description: 'Reposition divisions and secure Hives, then spend Build Points to reinforce.',
  },
  {
    id: 'imp_prepare',
    faction: 'imperial',
    name: 'Prepare Offensive',
    phases: ['build', 'combat'],
    description: 'Deploy ready reserves and fortifications, then unleash a counter-attack.',
  },
  {
    id: 'imp_all_out',
    faction: 'imperial',
    name: 'All-Out Attack',
    phases: ['combat', 'combat'],
    description: 'Press relentless twin combat phases to crush Ghazghkull’s spearhead.',
  },

  // Ork Strategy Cards (6)
  {
    id: 'ork_assault',
    faction: 'ork',
    name: 'Waaagh! Charge',
    phases: ['movement', 'combat'],
    description: 'Surge forward into Imperial lines and smash into combat.',
  },
  {
    id: 'ork_breakthrough',
    faction: 'ork',
    name: 'Kunnin’ Breakthrough',
    phases: ['combat', 'movement'],
    description: 'Smash defenders first, then race Battlewagons and Bikeboyz behind enemy lines.',
  },
  {
    id: 'ork_reinforce',
    faction: 'ork',
    name: 'More Boyz!',
    phases: ['build', 'movement'],
    description: 'Rally eliminated mobs from Smoking Ruins & Supply Areas, then advance.',
  },
  {
    id: 'ork_consolidate',
    faction: 'ork',
    name: 'Loot & Muster',
    phases: ['movement', 'build'],
    description: 'Seize territory and Smoking Ruins, then raise fresh mobs.',
  },
  {
    id: 'ork_prepare',
    faction: 'ork',
    name: 'Get Stuck In',
    phases: ['build', 'combat'],
    description: 'Bring up fresh mobs, then launch a brutal assault.',
  },
  {
    id: 'ork_all_out',
    faction: 'ork',
    name: 'All-Out Waaagh!',
    phases: ['combat', 'combat'],
    description: 'Double Combat Phase to overwhelm fortified Hives in one savage wave.',
  },
];

/**
 * 12 Special Cards (6 Imperial + 6 Ork)
 * Each player starts with 2, draws 1 per Strategy Segment, plays max 1 per Action Segment.
 */
export const SPECIAL_CARDS: SpecialCardDef[] = [
  // Imperial Special Cards (6)
  {
    id: 'imp_drop_pod',
    faction: 'imperial',
    name: 'Space Marine Drop Pod',
    timing: 'any',
    needsTargetArea: true,
    description:
      'Deploy any Space Marine Chapters & Dante from READY (or redeploy from any area) directly into any passable land area free of Ork counters.',
  },
  {
    id: 'imp_reconstruction',
    faction: 'imperial',
    name: 'Reconstruction',
    timing: 'any',
    needsTargetArea: true,
    description:
      'Flip any 1 Imperial-controlled Smoking Ruins (Hive or Factory) back to intact face-up, restoring +2 (Hive) or +1 (Factory) Build Points.',
  },
  {
    id: 'imp_virus_bombs',
    faction: 'imperial',
    name: "Von Strab's Virus Bombs",
    timing: 'combat',
    needsTargetArea: true,
    description:
      'Target 1 Ork-occupied area in your Combat Phase: roll 1D6 per Ork unit (not Ghazghkull); on 4+ that counter is eliminated (Ghazghkull dies if left alone).',
  },
  {
    id: 'imp_orbital_bombardment',
    faction: 'imperial',
    name: 'Orbital Bombardment',
    timing: 'combat',
    needsTargetArea: true,
    description:
      'Target 1 Ork stack in your Combat Phase: resolve a risk-free 3:1 orbital strike (AE/AR/AS/EX deal no Imperial losses; EX still hurts Orks).',
  },
  {
    id: 'imp_blockade_runner',
    faction: 'imperial',
    name: 'Blockade Runner Resupply',
    timing: 'any',
    needsTargetArea: false,
    description:
      'All Imperial stacks automatically count as In Supply at the end of this Action Segment regardless of cut supply lines.',
  },
  {
    id: 'imp_imperial_resolve',
    faction: 'imperial',
    name: 'Imperial Resolve',
    timing: 'combat',
    needsTargetArea: false,
    description: 'Add +1 to all Imperial CRT dice rolls during this Action Segment.',
  },

  // Ork Special Cards (6)
  {
    id: 'ork_madboyz_frenzy',
    faction: 'ork',
    name: 'Madboyz Frenzy',
    timing: 'combat',
    needsTargetArea: false,
    description: 'Add +2 to CRT rolls for all Ork attacks that include a Madboyz counter this Combat Phase.',
  },
  {
    id: 'ork_weirdboy_storm',
    faction: 'ork',
    name: 'Weirdboy Psychic Storm',
    timing: 'combat',
    needsTargetArea: true,
    description: 'Target 1 Imperial area: nullify its Fortification ×2 bonus and add +1 to the Ork CRT roll against it.',
  },
  {
    id: 'ork_great_waaagh',
    faction: 'ork',
    name: 'Great Waaagh!',
    timing: 'combat',
    needsTargetArea: false,
    description: 'All Ork tribes may combine attacks against the same Imperial stack during this Combat Phase.',
  },
  {
    id: 'ork_kommando_sabotage',
    faction: 'ork',
    name: 'Kommando Sabotage',
    timing: 'any',
    needsTargetArea: true,
    description: 'Target 1 Imperial stack with a Fortification: destroy the Fortification counter immediately.',
  },
  {
    id: 'ork_mekboy_siege',
    faction: 'ork',
    name: 'Mekboy Siege Engines',
    timing: 'combat',
    needsTargetArea: true,
    description: 'For one Ork attack against a Hive or Factory area, ignore River (-1) penalties and add +2 to the CRT roll.',
  },
  {
    id: 'ork_rok_drop',
    faction: 'ork',
    name: 'Rok Drop Reinforcements',
    timing: 'any',
    needsTargetArea: false,
    description: 'Immediately return up to 2 eliminated Ork counters (excluding Ghazghkull) onto Ork Supply Areas or garrisoned Smoking Ruins.',
  },
];

export const STRATEGY_CARD_BY_ID: Record<StrategyCardId, StrategyCardDef> = Object.fromEntries(
  STRATEGY_CARDS.map((c) => [c.id, c])
) as Record<StrategyCardId, StrategyCardDef>;

export const SPECIAL_CARD_BY_ID: Record<SpecialCardId, SpecialCardDef> = Object.fromEntries(
  SPECIAL_CARDS.map((c) => [c.id, c])
) as Record<SpecialCardId, SpecialCardDef>;

export const IMPERIAL_STRATEGY_CARDS = STRATEGY_CARDS.filter((c) => c.faction === 'imperial');
export const ORK_STRATEGY_CARDS = STRATEGY_CARDS.filter((c) => c.faction === 'ork');
export const IMPERIAL_SPECIAL_CARD_IDS: SpecialCardId[] = SPECIAL_CARDS.filter(
  (c) => c.faction === 'imperial'
).map((c) => c.id);
export const ORK_SPECIAL_CARD_IDS: SpecialCardId[] = SPECIAL_CARDS.filter((c) => c.faction === 'ork').map(
  (c) => c.id
);
