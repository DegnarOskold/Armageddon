export type Faction = 'imperial' | 'ork';

export type OrkTribe = 'goffs' | 'evil_sunz' | 'bad_moons' | 'warlord';

export type UnitCategory =
  | 'guard'
  | 'tank'
  | 'rough_rider'
  | 'hive_gang'
  | 'assault_corps'
  | 'hive_defense'
  | 'titan'
  | 'space_marine'
  | 'character'
  | 'fortification'
  | 'hive'
  | 'factory'
  | 'marker'
  | 'warlord'
  | 'gargant'
  | 'nobz'
  | 'heavy_horde'
  | 'boyz_horde'
  | 'battlewagon'
  | 'warbuggy'
  | 'bikeboyz'
  | 'dread_mob'
  | 'stompas'
  | 'madboyz'
  | 'gretchin';

export interface CounterDef {
  id: string;
  name: string;
  shortName: string;
  faction: Faction | 'neutral';
  tribe?: OrkTribe;
  category: UnitCategory;
  atk: number;
  def: number;
  mov: number;
  countsForStacking: boolean;
  canAbsorbLoss: boolean;
  isFortification?: boolean;
  isHive?: boolean;
  isFactory?: boolean;
  isCharacter?: boolean;
  isSpaceMarine?: boolean;
  isMarker?: boolean;
  buildCost?: number;
  prodTrackBox?: 1 | 2 | 3 | 4;
  flipStats?: {
    name: string;
    shortName: string;
    atk: number;
    def: number;
    mov: number;
  };
  specialRule?: string;
  iconKey: string;
}

export type CounterLocation =
  | 'pool'
  | 'setup_tray'
  | 'eliminated'
  | 'ready'
  | 'box1'
  | 'box2'
  | 'box3'
  | 'box4'
  | 'turn3_reserve'
  | 'track'
  | string; // areaId when deployed on board

export type CampaignSetupMode = 'default' | 'free';

export interface CounterInstance {
  id: string;
  location: CounterLocation;
  flipped: boolean; // Space Marine Detachment OR Smoking Ruins
  movedThisPhase: boolean;
  mpSpent: number;
  stoppedInDifficultTerrain: boolean;
  attackedThisPhase: boolean;
  retreatedThisPhase: boolean;
}

export type TerrainType = 'wasteland' | 'ash_waste' | 'jungle' | 'mountain' | 'sea';

export interface MapNeighbor {
  to: string;
  isRiver?: boolean;
  riverName?: string;
}

export interface MapAreaDef {
  id: string;
  name: string;
  shortName: string;
  terrain: TerrainType;
  isImpassable?: boolean;
  isOrkTerritory?: boolean;
  isBorderArea?: boolean;
  supplyFaction?: Faction;
  initialStructureId?: string;
  neighbors: MapNeighbor[];
  svgPath: string;
  centroid: [number, number];
  labelOffset?: [number, number];
}

export type PhaseType = 'movement' | 'combat' | 'build';

export type StrategyCardId =
  | 'imp_assault'
  | 'imp_breakthrough'
  | 'imp_reinforce'
  | 'imp_consolidate'
  | 'imp_prepare'
  | 'imp_all_out'
  | 'ork_assault'
  | 'ork_breakthrough'
  | 'ork_reinforce'
  | 'ork_consolidate'
  | 'ork_prepare'
  | 'ork_all_out';

export interface StrategyCardDef {
  id: StrategyCardId;
  faction: Faction;
  name: string;
  phases: [PhaseType, PhaseType];
  description: string;
}

export type SpecialCardId =
  | 'imp_drop_pod'
  | 'imp_reconstruction'
  | 'imp_virus_bombs'
  | 'imp_orbital_bombardment'
  | 'imp_blockade_runner'
  | 'imp_imperial_resolve'
  | 'ork_madboyz_frenzy'
  | 'ork_weirdboy_storm'
  | 'ork_great_waaagh'
  | 'ork_kommando_sabotage'
  | 'ork_mekboy_siege'
  | 'ork_rok_drop';

export interface SpecialCardDef {
  id: SpecialCardId;
  faction: Faction;
  name: string;
  timing: 'movement' | 'combat' | 'any' | 'build' | 'supply';
  needsTargetArea?: boolean;
  description: string;
}

export type CRTResult = 'AE' | 'AR' | 'AS' | 'EX' | 'DW' | 'DR' | 'DE';

export type OddsColumn =
  | '1:4'
  | '1:3'
  | '1:2'
  | '1:1'
  | '2:1'
  | '3:1'
  | '4:1'
  | '5:1'
  | '6:1'
  | '7:1';

export type AIDifficulty = 'skirmish' | 'warboss' | 'ghazghkull';

export type TurnSegment =
  | 'setup'
  | 'strategy'
  | 'action_1'
  | 'action_2'
  | 'action_3'
  | 'action_4'
  | 'victory'
  | 'game_over';

export interface ActiveSegmentBuffs {
  imperialResolve?: boolean;
  blockadeRunner?: boolean;
  orbitalBombardmentTarget?: string;
  madboyzFrenzy?: boolean;
  weirdboyStormTarget?: string;
  greatWaaagh?: boolean;
  mekboySiegeTarget?: string;
}

export interface PendingRetreat {
  faction: Faction;
  fromAreaId: string;
  counterIds: string[];
  reason: 'attacker_routed' | 'defender_retreat' | 'sm_detachment_retreat';
}

export interface PendingAdvance {
  faction: Faction;
  toAreaId: string;
  eligibleCounterIds: string[];
  maxCount: number;
}

export interface PendingCasualtyChoice {
  faction: Faction;
  areaId: string;
  eligibleCounterIds: string[];
  count: number;
  role: 'attacker' | 'defender';
}

export interface CombatPreview {
  attackerAreaIds: string[];
  defenderAreaId: string;
  totalAtk: number;
  totalDef: number;
  rawRatio: number;
  oddsColumn: OddsColumn;
  allAcrossRiver: boolean;
  fortificationMultiplier: number;
  modifiers: { label: string; value: number }[];
  netModifier: number;
  hasReroll: boolean;
  rerollOwner?: 'dante' | 'ghazghkull';
  defenderHasYarrick: boolean;
  probabilities: Record<CRTResult, number>;
  outcomesByRoll: { rawRoll: number; modifiedRoll: number; result: CRTResult }[];
}

export interface TurnEvent {
  id: string;
  turn: number;
  segment: TurnSegment;
  faction: Faction | 'system';
  type:
    | 'PHASE_START'
    | 'AI_CARD_REVEAL'
    | 'MOVE'
    | 'SPECIAL_CARD'
    | 'COMBAT_DECLARE'
    | 'DICE_ROLL'
    | 'REROLL'
    | 'CASUALTY'
    | 'RETREAT'
    | 'ADVANCE'
    | 'RUIN_FLIP'
    | 'RUIN_RESTORED'
    | 'BUILD'
    | 'DEPLOY'
    | 'SUPPLY_CHECK'
    | 'TURN_EVENT'
    | 'VICTORY';
  title: string;
  detail: string;
  fromAreaId?: string;
  toAreaId?: string;
  areaId?: string;
  counterIds?: string[];
  diceRoll?: number;
  modifiedRoll?: number;
  crtResult?: CRTResult;
  oddsColumn?: OddsColumn;
}

export interface GameState {
  mode: 'campaign' | 'tutorial';
  tutorialId?: string;
  tutorialStepIndex?: number;
  difficulty: AIDifficulty;
  turn: number; // 1..8
  maxTurns: number;
  segment: TurnSegment;
  initiativeWinner: Faction;
  activeFaction: Faction;
  currentPhaseIndex: 0 | 1; // index into active strategy card's 2 phases
  currentPhase: PhaseType | null;

  // Track counters (synced with the 2 track counter defs)
  buildPoints: number; // 0..20
  buildPointsRemainingThisPhase: number;
  hasShiftedProductionThisPhase: boolean;
  purchasedThisBuildPhase?: string[];
  orkRebuildsRemainingThisPhase: number;

  // Strategy cards chosen this turn
  imperialStrategyOrder: StrategyCardId[];
  orkStrategyOrder: StrategyCardId[];
  revealedCards: {
    action_1?: StrategyCardId;
    action_2?: StrategyCardId;
    action_3?: StrategyCardId;
    action_4?: StrategyCardId;
  };

  // Special card hands & decks
  imperialSpecialDeck: SpecialCardId[];
  imperialSpecialHand: SpecialCardId[];
  imperialSpecialDiscard: SpecialCardId[];
  orkSpecialDeck: SpecialCardId[];
  orkSpecialHand: SpecialCardId[];
  orkSpecialDiscard: SpecialCardId[];
  specialCardPlayedThisSegment: boolean;
  segmentBuffs: ActiveSegmentBuffs;

  // All 145 counter states keyed by counter id
  counters: Record<string, CounterInstance>;

  // Combat tracking in current combat phase
  attackedAreasThisPhase: string[];
  pendingCasualties: PendingCasualtyChoice[];
  pendingRetreats: PendingRetreat[];
  pendingAdvance: PendingAdvance | null;

  // Event history & outcome
  eventLog: TurnEvent[];
  winner: Faction | 'draw' | null;
  victoryReason: string | null;
  turn3Arrived: boolean;
  lastInitiativeRolls?: { imperial: number; ork: number; autoOrkTurn1?: boolean };
}

export interface TutorialStep {
  id: string;
  title: string;
  instruction: string;
  hint: string;
  focusAreaIds?: string[];
  checkCompleted: (state: GameState) => boolean;
}

export interface TutorialScenarioDef {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  duration: string;
  mechanics: string[];
  briefing: string;
  createInitialState: () => GameState;
  steps: TutorialStep[];
}
