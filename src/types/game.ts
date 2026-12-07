export type Digit = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export type GameMode = 'classic' | 'roguelike';
export type ColorScheme = 'light' | 'dark';

export type ClassicDifficulty = 'easy' | 'medium' | 'hard';
export type ClassicRuleMode = 'strict' | 'zen';

export interface CellState {
  index: number; // 0 to 80
  row: number; // 0 to 8
  col: number; // 0 to 8
  box: number; // 0 to 8
  solution: Digit; // Pre-validated unique solution
  value: Digit | null; // Current displayed value
  isGiven: boolean; // True if part of initial puzzle clues
  notes: Digit[]; // Sorted array of pencil mark candidates (serializable for Zustand/localStorage)
  isFogged?: boolean; // Roguelike Boss modifier flag
  parityHint?: 'EVEN' | 'ODD' | null; // From "Scry" card
  isError?: boolean; // Highlighted if wrong in Strict/Roguelike mode
}

export type CardRarity = 'Common' | 'Uncommon' | 'Rare';

export type CardTargetType =
  | 'none' // Immediate global effect
  | 'empty_cell' // Select any empty cell (Pinpoint, Scry)
  | 'box' // Select any cell to target its 3x3 box (Pencil Surge, Box Lock)
  | 'line' // Select any cell + row/col toggle (Row Scan)
  | 'digit' // Select a digit 1-9 (Digit Radar)
  | 'hand_card'; // Select another card in hand (Purge)

export type CardId =
  | 'pinpoint'
  | 'pencil_surge'
  | 'digit_radar'
  | 'second_wind'
  | 'row_scan'
  | 'naked_single'
  | 'clarity'
  | 'echo'
  | 'box_lock'
  | 'overclock'
  | 'scry'
  | 'purge';

export interface CardDefinition {
  id: CardId;
  name: string;
  cost: number;
  rarity: CardRarity;
  description: string;
  targetType: CardTargetType;
}

export interface CardInstance {
  uid: string;
  cardId: CardId;
}

export type RelicId = 'lens' | 'dynamo' | 'aegis' | 'magnet' | 'quill';

export interface RelicDefinition {
  id: RelicId;
  name: string;
  cost: number;
  description: string;
  icon: string;
}

export type BossModifierId =
  | 'standard'
  | 'fog_of_war'
  | 'heavy_ink'
  | 'fragile_focus'
  | 'the_architect';

export interface StageConfig {
  stage: number; // 1 to 5
  title: string;
  modifierId: BossModifierId;
  modifierName: string;
  modifierDescription: string;
  targetClues: number;
}

export interface ClassicStats {
  round: number;
  wins: number;
  losses: number;
  streak: number;
  bestStreak: number;
  bestTimes: Record<ClassicDifficulty, number | null>;
}

export interface HistoryEntry {
  cells: CellState[];
}
