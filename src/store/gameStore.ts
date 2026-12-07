import { create } from 'zustand';
import {
  CardId,
  CardInstance,
  CellState,
  ClassicDifficulty,
  ClassicRuleMode,
  ClassicStats,
  ColorScheme,
  Digit,
  HistoryEntry,
  RelicId,
  GameMode,
} from '../types/game';
import {
  findLogicalHint,
  generateSudokuBoard,
  getTargetCluesForDifficulty,
  getValidCandidates,
  hasPeerConflict,
  isBoardComplete,
  isBoxComplete,
  isColComplete,
  isRowComplete,
} from '../engine/sudoku';
import { createSeededRng, shuffleWithRng } from '../engine/prng';
import {
  ALL_CARD_IDS,
  CARD_DEFINITIONS,
  RELIC_DEFINITIONS,
  STAGE_CONFIGS,
  STARTER_DECK_IDS,
} from '../engine/roguelikeData';
import { sfx } from '../utils/audio';

const STORAGE_KEY = 'gridwalker_save_v1';

let uidCounter = 1;
function makeCardUid(): string {
  return `c_${Date.now().toString(36)}_${uidCounter++}`;
}

function getAdjacentCellsToBox(box: number): number[] {
  const startR = Math.floor(box / 3) * 3;
  const startC = (box % 3) * 3;
  const adj: number[] = [];
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const inBox = r >= startR && r < startR + 3 && c >= startC && c < startC + 3;
      if (inBox) continue;
      // Adjacent to box if within 1 row or col of box perimeter and sharing col/row range
      const nearRow = r >= startR - 1 && r <= startR + 3 && c >= startC && c < startC + 3;
      const nearCol = c >= startC - 1 && c <= startC + 3 && r >= startR && r < startR + 3;
      if (nearRow || nearCol) {
        adj.push(r * 9 + c);
      }
    }
  }
  return adj;
}

function applyFogToBoard(cells: CellState[], foggedBoxes: number[]): CellState[] {
  const fogSet = new Set(foggedBoxes);
  return cells.map((c) => ({
    ...c,
    isFogged: fogSet.has(c.box) && c.isGiven,
  }));
}

function createClassicBoard(difficulty: ClassicDifficulty, seed: number): CellState[] {
  const rng = createSeededRng(seed);
  const clues = getTargetCluesForDifficulty(difficulty, rng);
  return generateSudokuBoard(seed, clues);
}

interface GameStore {
  // Global UI
  mode: GameMode;
  colorScheme: ColorScheme;
  isPaused: boolean;
  selectedCell: number | null;
  notesMode: boolean;
  muted: boolean;
  showHelp: boolean;
  showTour: boolean;
  tourStep: number;
  hasSeenTour: boolean;
  showDrawPileModal: boolean;
  ripplingCells: number[];

  // Classic Mode
  classicDifficulty: ClassicDifficulty;
  classicRuleMode: ClassicRuleMode;
  classicSeed: number;
  classicCells: CellState[];
  classicHistory: HistoryEntry[];
  classicRedo: HistoryEntry[];
  classicTimer: number;
  classicMistakes: number;
  classicHintsUsed: number;
  classicStatus: 'playing' | 'won' | 'lost';
  classicStats: ClassicStats;
  pendingDifficulty: ClassicDifficulty | null;

  // Roguelike Mode
  runStatus: 'idle' | 'playing' | 'shop' | 'won' | 'lost';
  runSeed: number;
  stage: number;
  focus: number;
  maxFocus: number;
  energy: number;
  shards: number;
  combo: number;
  runTimer: number;
  runCells: CellState[];
  completedUnits: string[];
  foggedBoxes: number[];
  lockedRows: Record<number, number>;
  overclockDeadline: number | null;
  radarHighlightCells: number[];
  bannerMessage: string | null;

  // Deck & Cards
  deck: CardInstance[];
  drawPile: CardInstance[];
  hand: CardInstance[];
  discardPile: CardInstance[];
  activeCardUid: string | null;
  echoPending: boolean;
  lineTargetAxis: 'row' | 'col';
  lastPlayedCardId: CardId | null;
  relics: RelicId[];

  // Shop
  shopRewardCards: CardId[];
  shopPickedReward: boolean;
  shopCardOffers: { cardId: CardId; cost: number; sold: boolean }[];
  shopRelicOffer: RelicId | null;

  // Actions
  setMode: (mode: GameMode) => void;
  toggleColorScheme: () => void;
  togglePause: () => void;
  setSelectedCell: (index: number | null) => void;
  moveSelection: (dr: number, dc: number) => void;
  toggleNotesMode: () => void;
  toggleMute: () => void;
  setShowHelp: (show: boolean) => void;
  startTour: () => void;
  nextTourStep: (totalSteps: number) => void;
  prevTourStep: () => void;
  closeTour: () => void;
  setShowDrawPileModal: (show: boolean) => void;
  tickTimer: () => void;

  // Classic Actions
  requestClassicDifficulty: (diff: ClassicDifficulty) => void;
  confirmClassicDifficulty: () => void;
  cancelClassicDifficulty: () => void;
  setClassicDifficulty: (diff: ClassicDifficulty) => void;
  setClassicRuleMode: (rule: ClassicRuleMode) => void;
  nextClassicRound: () => void;
  classicInputDigit: (digit: Digit) => void;
  classicErase: () => void;
  classicUndo: () => void;
  classicRedoAction: () => void;
  classicHint: () => void;

  // Roguelike Actions
  startNewRun: () => void;
  runInputDigit: (digit: Digit) => void;
  runErase: () => void;
  redrawHand: () => void;
  selectCardToPlay: (uid: string) => void;
  cancelCardTargeting: () => void;
  setLineTargetAxis: (axis: 'row' | 'col') => void;
  executeTargetedCell: (cellIndex: number) => void;
  executeDigitRadar: (digit: Digit) => void;
  executePurgeHandCard: (targetUid: string) => void;

  // Shop Actions
  pickShopReward: (cardId: CardId) => void;
  skipShopReward: () => void;
  buyShopCard: (offerIndex: number) => void;
  buyShopRelic: () => void;
  shopHealFocus: () => void;
  shopRemoveCard: (uid: string) => void;
  proceedToNextStage: () => void;
}

const DEFAULT_CLASSIC_STATS: ClassicStats = {
  round: 1,
  wins: 0,
  losses: 0,
  streak: 0,
  bestStreak: 0,
  bestTimes: { easy: null, medium: null, hard: null },
};

function loadSavedState(): Partial<GameStore> | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function saveStateToStorage(state: GameStore): void {
  try {
    const toSave = {
      mode: state.mode,
      colorScheme: state.colorScheme,
      hasSeenTour: state.hasSeenTour,
      muted: state.muted,
      classicDifficulty: state.classicDifficulty,
      classicRuleMode: state.classicRuleMode,
      classicSeed: state.classicSeed,
      classicCells: state.classicCells,
      classicTimer: state.classicTimer,
      classicMistakes: state.classicMistakes,
      classicHintsUsed: state.classicHintsUsed,
      classicStatus: state.classicStatus,
      classicStats: state.classicStats,
      runStatus: state.runStatus,
      runSeed: state.runSeed,
      stage: state.stage,
      focus: state.focus,
      maxFocus: state.maxFocus,
      energy: state.energy,
      shards: state.shards,
      combo: state.combo,
      runTimer: state.runTimer,
      runCells: state.runCells,
      completedUnits: state.completedUnits,
      foggedBoxes: state.foggedBoxes,
      deck: state.deck,
      drawPile: state.drawPile,
      hand: state.hand,
      discardPile: state.discardPile,
      lastPlayedCardId: state.lastPlayedCardId,
      relics: state.relics,
      shopRewardCards: state.shopRewardCards,
      shopPickedReward: state.shopPickedReward,
      shopCardOffers: state.shopCardOffers,
      shopRelicOffer: state.shopRelicOffer,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
  } catch {
    // ignore quota errors
  }
}

function drawUpToFour(
  drawPile: CardInstance[],
  hand: CardInstance[],
  discardPile: CardInstance[],
  rng: () => number
): { drawPile: CardInstance[]; hand: CardInstance[]; discardPile: CardInstance[] } {
  let d = [...drawPile];
  const h = [...hand];
  let disc = [...discardPile];

  while (h.length < 4) {
    if (d.length === 0) {
      if (disc.length === 0) break;
      d = shuffleWithRng(disc, rng);
      disc = [];
    }
    const next = d.shift();
    if (next) h.push(next);
  }
  return { drawPile: d, hand: h, discardPile: disc };
}

function setupStageBoard(
  stage: number,
  runSeed: number,
  relics: RelicId[]
): {
  cells: CellState[];
  foggedBoxes: number[];
} {
  const config = STAGE_CONFIGS[stage - 1] || STAGE_CONFIGS[0];
  const stageSeed = runSeed + stage * 7919;
  const rng = createSeededRng(stageSeed);
  let cells = generateSudokuBoard(stageSeed, config.targetClues);

  let foggedBoxes: number[] = [];
  if (config.modifierId === 'fog_of_war') {
    foggedBoxes = shuffleWithRng([0, 1, 2, 3, 4, 5, 6, 7, 8], rng).slice(0, 2);
    cells = applyFogToBoard(cells, foggedBoxes);
  } else if (config.modifierId === 'the_architect') {
    foggedBoxes = shuffleWithRng([0, 1, 2, 3, 4, 5, 6, 7, 8], rng).slice(0, 1);
    cells = applyFogToBoard(cells, foggedBoxes);
  }

  // Tactical Lens relic: scry 3 random empty cells
  if (relics.includes('lens')) {
    const empties = shuffleWithRng(
      cells.filter((c) => c.value === null).map((c) => c.index),
      rng
    ).slice(0, 3);
    cells = cells.map((c) =>
      empties.includes(c.index)
        ? { ...c, parityHint: c.solution % 2 === 0 ? 'EVEN' : 'ODD' }
        : c
    );
  }

  return { cells, foggedBoxes };
}

const saved = loadSavedState();
const initialSeed = Date.now() % 100000000;
const initialClassicDiff: ClassicDifficulty = saved?.classicDifficulty || 'medium';
const initialClassicCells =
  saved?.classicCells && saved.classicCells.length === 81
    ? saved.classicCells
    : createClassicBoard(initialClassicDiff, initialSeed);

export const useGameStore = create<GameStore>((set, get) => {
  let rippleTimeout: ReturnType<typeof setTimeout> | null = null;
  let bannerTimeout: ReturnType<typeof setTimeout> | null = null;

  const triggerRipple = (indices: number[]) => {
    if (indices.length === 0) return;
    if (rippleTimeout) clearTimeout(rippleTimeout);
    set({ ripplingCells: indices });
    rippleTimeout = setTimeout(() => {
      set({ ripplingCells: [] });
    }, 500);
  };

  const showBanner = (msg: string) => {
    if (bannerTimeout) clearTimeout(bannerTimeout);
    set({ bannerMessage: msg });
    bannerTimeout = setTimeout(() => {
      set({ bannerMessage: null });
    }, 2800);
  };

  const applyCardEffect = (
    cardId: CardId,
    target: { cellIndex?: number; digit?: Digit; handUid?: string }
  ) => {
    const state = get();
    const cells = state.runCells.map((c) => ({ ...c, notes: [...c.notes] }));
    let energy = state.energy;
    let focus = state.focus;
    let overclockDeadline = state.overclockDeadline;
    let radarHighlightCells = state.radarHighlightCells;
    let deck = [...state.deck];
    let hand = [...state.hand];
    let discardPile = [...state.discardPile];

    if (cardId === 'pinpoint' && target.cellIndex !== undefined) {
      const cell = cells[target.cellIndex];
      if (cell && cell.value === null) {
        cell.value = cell.solution;
        cell.notes = [];
        cell.isError = false;
        cell.parityHint = null;
        // Auto-prune if allowed
        const cfg = STAGE_CONFIGS[state.stage - 1];
        if (cfg.modifierId !== 'heavy_ink' && cfg.modifierId !== 'the_architect') {
          for (const peer of cells) {
            if (peer.row === cell.row || peer.col === cell.col || peer.box === cell.box) {
              peer.notes = peer.notes.filter((n) => n !== cell.solution);
            }
          }
        }
      }
    } else if (cardId === 'pencil_surge' && target.cellIndex !== undefined) {
      const box = cells[target.cellIndex].box;
      for (const c of cells) {
        if (c.box === box && c.value === null) {
          c.notes = getValidCandidates(cells, c.index);
        }
      }
    } else if (cardId === 'digit_radar' && target.digit !== undefined) {
      const d = target.digit;
      radarHighlightCells = cells
        .filter((c) => c.value === null && c.solution === d)
        .map((c) => c.index);
      showBanner(`Digit Radar: Highlighted ${radarHighlightCells.length} cells for ${d}`);
    } else if (cardId === 'second_wind') {
      focus = Math.min(state.maxFocus, focus + 1);
      showBanner('Second Wind: +1 Focus restored');
    } else if (cardId === 'row_scan' && target.cellIndex !== undefined) {
      const targetCell = cells[target.cellIndex];
      const lineCells = cells.filter((c) =>
        state.lineTargetAxis === 'row'
          ? c.row === targetCell.row && c.value === null
          : c.col === targetCell.col && c.value === null
      );
      const rng = createSeededRng(Date.now());
      const picks = shuffleWithRng(lineCells, rng).slice(0, 2);
      for (const p of picks) {
        p.value = p.solution;
        p.notes = [];
        p.isError = false;
      }
      showBanner(`Row Scan: Revealed ${picks.length} cell(s)`);
    } else if (cardId === 'naked_single') {
      let filled = 0;
      for (const c of cells) {
        if (c.value === null) {
          const candidates = getValidCandidates(cells, c.index);
          if (candidates.length === 1) {
            c.value = c.solution;
            c.notes = [];
            c.isError = false;
            filled++;
          }
        }
      }
      showBanner(
        filled > 0 ? `Naked Single: Solved ${filled} cell(s)` : 'Naked Single: No single-candidate cells found'
      );
    } else if (cardId === 'clarity') {
      let removed = 0;
      for (const c of cells) {
        if (c.value === null && c.notes.length > 0) {
          const before = c.notes.length;
          c.notes = c.notes.filter((n) => n === c.solution);
          removed += before - c.notes.length;
        }
      }
      showBanner(`Clarity: Cleared ${removed} incorrect pencil mark(s)`);
    } else if (cardId === 'box_lock' && target.cellIndex !== undefined) {
      const box = cells[target.cellIndex].box;
      const boxCells = cells.filter((c) => c.box === box);
      const filledCount = boxCells.filter((c) => c.value !== null && c.value === c.solution).length;
      if (filledCount < 5) {
        showBanner('Box Lock requires a 3x3 box at least 50% complete (5/9 cells)');
        return false;
      }
      for (const c of boxCells) {
        if (c.value === null) {
          c.value = c.solution;
          c.notes = [];
          c.isError = false;
        }
      }
    } else if (cardId === 'overclock') {
      energy += 2;
      overclockDeadline = Date.now() + 60_000;
      showBanner('Overclock: +2 Energy! Complete a line or box within 60s');
    } else if (cardId === 'scry' && target.cellIndex !== undefined) {
      const c = cells[target.cellIndex];
      if (c && c.value === null) {
        c.parityHint = c.solution % 2 === 0 ? 'EVEN' : 'ODD';
      }
    } else if (cardId === 'purge' && target.handUid) {
      deck = deck.filter((c) => c.uid !== target.handUid);
      hand = hand.filter((c) => c.uid !== target.handUid);
      discardPile = discardPile.filter((c) => c.uid !== target.handUid);
      energy += 2;
      showBanner('Purge: Exhausted card permanently for +2 Energy');
    }

    // Check unit completions & fog lift & stage win
    const completedUnits = [...state.completedUnits];
    const rippleSet = new Set<number>();
    let newlyCompletedUnits = 0;

    for (let r = 0; r < 9; r++) {
      const key = `r${r}`;
      if (!completedUnits.includes(key) && isRowComplete(cells, r)) {
        completedUnits.push(key);
        newlyCompletedUnits++;
        for (let c = 0; c < 9; c++) rippleSet.add(r * 9 + c);
      }
    }
    for (let c = 0; c < 9; c++) {
      const key = `c${c}`;
      if (!completedUnits.includes(key) && isColComplete(cells, c)) {
        completedUnits.push(key);
        newlyCompletedUnits++;
        for (let r = 0; r < 9; r++) rippleSet.add(r * 9 + c);
      }
    }
    for (let b = 0; b < 9; b++) {
      const key = `b${b}`;
      if (!completedUnits.includes(key) && isBoxComplete(cells, b)) {
        completedUnits.push(key);
        newlyCompletedUnits++;
        const sr = Math.floor(b / 3) * 3;
        const sc = (b % 3) * 3;
        for (let dr = 0; dr < 3; dr++) {
          for (let dc = 0; dc < 3; dc++) {
            rippleSet.add((sr + dr) * 9 + (sc + dc));
          }
        }
      }
    }

    let shards = state.shards;
    let combo = state.combo;
    if (newlyCompletedUnits > 0) {
      energy += newlyCompletedUnits;
      combo += newlyCompletedUnits;
      overclockDeadline = null;
      const baseShards = newlyCompletedUnits * (2 + Math.floor(combo / 2));
      const mult = state.relics.includes('magnet') ? 1.5 : 1;
      shards += Math.ceil(baseShards * mult);
      sfx.unitComplete();
      triggerRipple(Array.from(rippleSet));
    }

    // Archivist Quill relic: +1 Shard per card played
    if (state.relics.includes('quill')) {
      shards += 1;
    }

    // Fog check
    let foggedBoxes = [...state.foggedBoxes];
    if (foggedBoxes.length > 0) {
      const stillFogged: number[] = [];
      for (const box of foggedBoxes) {
        const adjIndices = getAdjacentCellsToBox(box);
        const solvedAdj = adjIndices.filter(
          (idx) => cells[idx].value !== null && cells[idx].value === cells[idx].solution
        ).length;
        if (solvedAdj >= 3) {
          for (const c of cells) {
            if (c.box === box) c.isFogged = false;
          }
          showBanner(`Fog lifted from Sector ${box + 1}!`);
        } else {
          stillFogged.push(box);
        }
      }
      foggedBoxes = stillFogged;
    }

    set({
      runCells: cells,
      energy,
      focus,
      overclockDeadline,
      radarHighlightCells,
      completedUnits,
      foggedBoxes,
      shards,
      combo,
      deck,
      hand,
      discardPile,
    });

    // Check stage win
    if (isBoardComplete(cells)) {
      handleStageCleared();
    } else {
      saveStateToStorage(get());
    }
    return true;
  };

  const handleStageCleared = () => {
    const state = get();
    sfx.victory();
    if (state.stage >= 5) {
      set({ runStatus: 'won', overclockDeadline: null, activeCardUid: null });
      saveStateToStorage(get());
      return;
    }

    // Generate Shop offers
    const rng = createSeededRng(state.runSeed + state.stage * 313);
    const rewardCards = shuffleWithRng(ALL_CARD_IDS, rng).slice(0, 3);
    const offerIds = shuffleWithRng(ALL_CARD_IDS, rng).slice(0, 3);
    const shopCardOffers = offerIds.map((cardId) => {
      const rarity = CARD_DEFINITIONS[cardId].rarity;
      const cost = rarity === 'Rare' ? 12 : rarity === 'Uncommon' ? 8 : 5;
      return { cardId, cost, sold: false };
    });

    const unownedRelics = (Object.keys(RELIC_DEFINITIONS) as RelicId[]).filter(
      (r) => !state.relics.includes(r)
    );
    const shopRelicOffer =
      unownedRelics.length > 0 ? shuffleWithRng(unownedRelics, rng)[0] : null;

    set({
      runStatus: 'shop',
      overclockDeadline: null,
      activeCardUid: null,
      echoPending: false,
      shopRewardCards: rewardCards,
      shopPickedReward: false,
      shopCardOffers,
      shopRelicOffer,
    });
    saveStateToStorage(get());
  };

  return {
    mode: saved?.mode || 'classic',
    colorScheme: saved?.colorScheme || 'light',
    isPaused: false,
    selectedCell: null,
    notesMode: false,
    muted: saved?.muted || false,
    showHelp: false,
    showTour: saved?.hasSeenTour ? false : true,
    tourStep: 0,
    hasSeenTour: saved?.hasSeenTour || false,
    showDrawPileModal: false,
    ripplingCells: [],

    classicDifficulty: initialClassicDiff,
    classicRuleMode: saved?.classicRuleMode || 'strict',
    classicSeed: saved?.classicSeed || initialSeed,
    classicCells: initialClassicCells,
    classicHistory: [],
    classicRedo: [],
    classicTimer: saved?.classicTimer || 0,
    classicMistakes: saved?.classicMistakes || 0,
    classicHintsUsed: saved?.classicHintsUsed || 0,
    classicStatus: saved?.classicStatus || 'playing',
    classicStats: saved?.classicStats || DEFAULT_CLASSIC_STATS,
    pendingDifficulty: null,

    runStatus: saved?.runStatus || 'idle',
    runSeed: saved?.runSeed || initialSeed,
    stage: saved?.stage || 1,
    focus: saved?.focus ?? 3,
    maxFocus: saved?.maxFocus ?? 3,
    energy: saved?.energy ?? 3,
    shards: saved?.shards ?? 0,
    combo: saved?.combo ?? 0,
    runTimer: saved?.runTimer ?? 0,
    runCells: saved?.runCells || [],
    completedUnits: saved?.completedUnits || [],
    foggedBoxes: saved?.foggedBoxes || [],
    lockedRows: {},
    overclockDeadline: null,
    radarHighlightCells: [],
    bannerMessage: null,

    deck: saved?.deck || [],
    drawPile: saved?.drawPile || [],
    hand: saved?.hand || [],
    discardPile: saved?.discardPile || [],
    activeCardUid: null,
    echoPending: false,
    lineTargetAxis: 'row',
    lastPlayedCardId: saved?.lastPlayedCardId || null,
    relics: saved?.relics || [],

    shopRewardCards: saved?.shopRewardCards || [],
    shopPickedReward: saved?.shopPickedReward || false,
    shopCardOffers: saved?.shopCardOffers || [],
    shopRelicOffer: saved?.shopRelicOffer || null,

    setMode: (mode) => {
      sfx.click();
      set({ mode, isPaused: false, selectedCell: null, activeCardUid: null, echoPending: false, showDrawPileModal: false });
      saveStateToStorage(get());
    },

    toggleColorScheme: () => {
      sfx.click();
      const next: ColorScheme = get().colorScheme === 'light' ? 'dark' : 'light';
      set({ colorScheme: next });
      saveStateToStorage(get());
    },

    togglePause: () => {
      sfx.click();
      set((s) => ({ isPaused: !s.isPaused }));
    },

    setSelectedCell: (index) => {
      set({ selectedCell: index });
    },

    moveSelection: (dr, dc) => {
      const cur = get().selectedCell;
      if (cur === null) {
        set({ selectedCell: 40 });
        return;
      }
      const r = Math.max(0, Math.min(8, Math.floor(cur / 9) + dr));
      const c = Math.max(0, Math.min(8, (cur % 9) + dc));
      set({ selectedCell: r * 9 + c });
    },

    toggleNotesMode: () => {
      sfx.click();
      set((s) => ({ notesMode: !s.notesMode }));
    },

    toggleMute: () => {
      const next = !get().muted;
      sfx.muted = next;
      set({ muted: next });
      saveStateToStorage(get());
    },

    setShowHelp: (show) => set({ showHelp: show }),

    startTour: () => {
      sfx.click();
      set({ showTour: true, tourStep: 0, showHelp: false });
    },

    nextTourStep: (totalSteps) => {
      sfx.click();
      const cur = get().tourStep;
      if (cur + 1 >= totalSteps) {
        set({ showTour: false, tourStep: 0, hasSeenTour: true });
        saveStateToStorage(get());
      } else {
        set({ tourStep: cur + 1 });
      }
    },

    prevTourStep: () => {
      sfx.click();
      set((s) => ({ tourStep: Math.max(0, s.tourStep - 1) }));
    },

    closeTour: () => {
      sfx.click();
      set({ showTour: false, tourStep: 0, hasSeenTour: true });
      saveStateToStorage(get());
    },

    setShowDrawPileModal: (show) => set({ showDrawPileModal: show }),

    tickTimer: () => {
      const state = get();
      if (state.isPaused) return;
      if (state.mode === 'classic' && state.classicStatus === 'playing') {
        set({ classicTimer: state.classicTimer + 1 });
      } else if (state.mode === 'roguelike' && state.runStatus === 'playing') {
        const now = Date.now();
        let focus = state.focus;
        let overclockDeadline = state.overclockDeadline;
        let runStatus: GameStore['runStatus'] = state.runStatus;

        if (overclockDeadline && now >= overclockDeadline) {
          overclockDeadline = null;
          focus = Math.max(0, focus - 1);
          sfx.error();
          showBanner('Overclock Expired: Took 1 Focus damage!');
          if (focus <= 0) {
            runStatus = 'lost';
          }
        }

        // Clean expired row locks
        const lockedRows: Record<number, number> = {};
        for (const [rKey, until] of Object.entries(state.lockedRows)) {
          if (until > now) lockedRows[Number(rKey)] = until;
        }

        set({
          runTimer: state.runTimer + 1,
          focus,
          overclockDeadline,
          runStatus,
          lockedRows,
        });
      }
    },

    requestClassicDifficulty: (diff) => {
      const state = get();
      if (diff === state.classicDifficulty) return;
      sfx.click();
      set({ pendingDifficulty: diff });
    },

    confirmClassicDifficulty: () => {
      const pending = get().pendingDifficulty;
      if (!pending) return;
      get().setClassicDifficulty(pending);
      set({ pendingDifficulty: null });
    },

    cancelClassicDifficulty: () => {
      sfx.click();
      set({ pendingDifficulty: null });
    },

    setClassicDifficulty: (diff) => {
      const seed = (Date.now() ^ Math.floor(Math.random() * 1e7)) >>> 0;
      const cells = createClassicBoard(diff, seed);
      sfx.click();
      set({
        classicDifficulty: diff,
        classicSeed: seed,
        classicCells: cells,
        classicHistory: [],
        classicRedo: [],
        classicTimer: 0,
        classicMistakes: 0,
        classicHintsUsed: 0,
        classicStatus: 'playing',
        isPaused: false,
        selectedCell: null,
        pendingDifficulty: null,
      });
      saveStateToStorage(get());
    },

    setClassicRuleMode: (rule) => {
      sfx.click();
      set({ classicRuleMode: rule });
      saveStateToStorage(get());
    },

    nextClassicRound: () => {
      const state = get();
      const seed = (Date.now() ^ Math.floor(Math.random() * 1e7)) >>> 0;
      const cells = createClassicBoard(state.classicDifficulty, seed);
      const nextRound = state.classicStats.round + 1;
      sfx.click();
      set({
        classicSeed: seed,
        classicCells: cells,
        classicHistory: [],
        classicRedo: [],
        classicTimer: 0,
        classicMistakes: 0,
        classicHintsUsed: 0,
        classicStatus: 'playing',
        isPaused: false,
        selectedCell: null,
        classicStats: {
          ...state.classicStats,
          round: nextRound,
        },
      });
      saveStateToStorage(get());
    },

    classicInputDigit: (digit) => {
      const state = get();
      if (state.isPaused || state.classicStatus !== 'playing' || state.selectedCell === null) return;
      const cell = state.classicCells[state.selectedCell];
      if (!cell || cell.isGiven) return;

      const snapshot: HistoryEntry = {
        cells: state.classicCells.map((c) => ({ ...c, notes: [...c.notes] })),
      };
      const nextCells = state.classicCells.map((c) => ({ ...c, notes: [...c.notes] }));
      const target = nextCells[state.selectedCell];

      if (state.notesMode) {
        if (target.value !== null) return;
        const exists = target.notes.includes(digit);
        target.notes = exists
          ? target.notes.filter((d) => d !== digit)
          : ([...target.notes, digit].sort((a, b) => a - b) as Digit[]);
        sfx.note();
        set({
          classicCells: nextCells,
          classicHistory: [...state.classicHistory, snapshot],
          classicRedo: [],
        });
        saveStateToStorage(get());
        return;
      }

      if (target.value === digit && !target.isError) return;

      const isWrong = digit !== target.solution;
      target.value = digit;
      target.notes = [];

      if (state.classicRuleMode === 'strict') {
        target.isError = isWrong;
      } else {
        // In ZEN mode, highlight direct row/col/box rule repeats without mistake penalty
        for (const c of nextCells) {
          if (!c.isGiven && c.value !== null) {
            c.isError = hasPeerConflict(nextCells, c.index, c.value);
          }
        }
      }

      let mistakes = state.classicMistakes;
      let status: GameStore['classicStatus'] = state.classicStatus;
      const stats = { ...state.classicStats, bestTimes: { ...state.classicStats.bestTimes } };

      if (isWrong && state.classicRuleMode === 'strict') {
        mistakes += 1;
        sfx.error();
        if (mistakes >= 3) {
          status = 'lost';
          stats.losses += 1;
          stats.streak = 0;
        }
      } else {
        sfx.place();
        // Auto-prune pencil marks in peers if correct (or in zen mode)
        if (!isWrong) {
          for (const peer of nextCells) {
            if (peer.row === target.row || peer.col === target.col || peer.box === target.box) {
              peer.notes = peer.notes.filter((n) => n !== digit);
            }
          }
          // Check row/col/box ripple
          const ripple: number[] = [];
          if (isRowComplete(nextCells, target.row)) {
            for (let c = 0; c < 9; c++) ripple.push(target.row * 9 + c);
          }
          if (isColComplete(nextCells, target.col)) {
            for (let r = 0; r < 9; r++) ripple.push(r * 9 + target.col);
          }
          if (isBoxComplete(nextCells, target.box)) {
            const sr = Math.floor(target.box / 3) * 3;
            const sc = (target.box % 3) * 3;
            for (let dr = 0; dr < 3; dr++) {
              for (let dc = 0; dc < 3; dc++) {
                ripple.push((sr + dr) * 9 + (sc + dc));
              }
            }
          }
          if (ripple.length > 0) {
            sfx.unitComplete();
            triggerRipple(ripple);
          }
        }
      }

      if (status === 'playing' && isBoardComplete(nextCells)) {
        status = 'won';
        sfx.victory();
        stats.wins += 1;
        stats.streak += 1;
        stats.bestStreak = Math.max(stats.bestStreak, stats.streak);
        const prevBest = stats.bestTimes[state.classicDifficulty];
        if (prevBest === null || state.classicTimer < prevBest) {
          stats.bestTimes[state.classicDifficulty] = state.classicTimer;
        }
      }

      set({
        classicCells: nextCells,
        classicHistory: [...state.classicHistory, snapshot],
        classicRedo: [],
        classicMistakes: mistakes,
        classicStatus: status,
        classicStats: stats,
      });
      saveStateToStorage(get());
    },

    classicErase: () => {
      const state = get();
      if (state.isPaused || state.classicStatus !== 'playing' || state.selectedCell === null) return;
      const cell = state.classicCells[state.selectedCell];
      if (!cell || cell.isGiven) return;
      if (cell.value === null && cell.notes.length === 0) return;

      const snapshot: HistoryEntry = {
        cells: state.classicCells.map((c) => ({ ...c, notes: [...c.notes] })),
      };
      const nextCells = state.classicCells.map((c) => ({ ...c, notes: [...c.notes] }));
      nextCells[state.selectedCell].value = null;
      nextCells[state.selectedCell].notes = [];
      nextCells[state.selectedCell].isError = false;
      if (state.classicRuleMode === 'zen') {
        for (const c of nextCells) {
          if (!c.isGiven && c.value !== null) {
            c.isError = hasPeerConflict(nextCells, c.index, c.value);
          }
        }
      }
      sfx.click();

      set({
        classicCells: nextCells,
        classicHistory: [...state.classicHistory, snapshot],
        classicRedo: [],
      });
      saveStateToStorage(get());
    },

    classicUndo: () => {
      const state = get();
      if (state.isPaused || state.classicStatus !== 'playing' || state.classicHistory.length === 0) return;
      const prev = state.classicHistory[state.classicHistory.length - 1];
      const currentSnapshot: HistoryEntry = {
        cells: state.classicCells.map((c) => ({ ...c, notes: [...c.notes] })),
      };
      sfx.click();
      set({
        classicCells: prev.cells,
        classicHistory: state.classicHistory.slice(0, -1),
        classicRedo: [...state.classicRedo, currentSnapshot],
      });
      saveStateToStorage(get());
    },

    classicRedoAction: () => {
      const state = get();
      if (state.isPaused || state.classicStatus !== 'playing' || state.classicRedo.length === 0) return;
      const next = state.classicRedo[state.classicRedo.length - 1];
      const currentSnapshot: HistoryEntry = {
        cells: state.classicCells.map((c) => ({ ...c, notes: [...c.notes] })),
      };
      sfx.click();
      set({
        classicCells: next.cells,
        classicHistory: [...state.classicHistory, currentSnapshot],
        classicRedo: state.classicRedo.slice(0, -1),
      });
      saveStateToStorage(get());
    },

    classicHint: () => {
      const state = get();
      if (state.isPaused || state.classicStatus !== 'playing') return;
      if (state.classicHintsUsed >= 3) {
        sfx.error();
        showBanner('Hint limit reached (3/3 used this round)');
        return;
      }
      const hint = findLogicalHint(state.classicCells);
      if (!hint) return;

      const snapshot: HistoryEntry = {
        cells: state.classicCells.map((c) => ({ ...c, notes: [...c.notes] })),
      };
      const nextCells = state.classicCells.map((c) => ({ ...c, notes: [...c.notes] }));
      const target = nextCells[hint.cellIndex];
      target.value = hint.digit;
      target.notes = [];
      target.isError = false;

      for (const peer of nextCells) {
        if (peer.row === target.row || peer.col === target.col || peer.box === target.box) {
          peer.notes = peer.notes.filter((n) => n !== hint.digit);
        }
      }

      const ripple: number[] = [];
      if (isRowComplete(nextCells, target.row)) {
        for (let c = 0; c < 9; c++) ripple.push(target.row * 9 + c);
      }
      if (isColComplete(nextCells, target.col)) {
        for (let r = 0; r < 9; r++) ripple.push(r * 9 + target.col);
      }
      if (isBoxComplete(nextCells, target.box)) {
        const sr = Math.floor(target.box / 3) * 3;
        const sc = (target.box % 3) * 3;
        for (let dr = 0; dr < 3; dr++) {
          for (let dc = 0; dc < 3; dc++) {
            ripple.push((sr + dr) * 9 + (sc + dc));
          }
        }
      }
      if (ripple.length > 0) {
        sfx.unitComplete();
        triggerRipple(ripple);
      } else {
        sfx.cardPlay();
      }

      let status: GameStore['classicStatus'] = state.classicStatus;
      const stats = { ...state.classicStats, bestTimes: { ...state.classicStats.bestTimes } };
      if (isBoardComplete(nextCells)) {
        status = 'won';
        sfx.victory();
        stats.wins += 1;
        stats.streak += 1;
        stats.bestStreak = Math.max(stats.bestStreak, stats.streak);
        const prevBest = stats.bestTimes[state.classicDifficulty];
        if (prevBest === null || state.classicTimer < prevBest) {
          stats.bestTimes[state.classicDifficulty] = state.classicTimer;
        }
      }

      showBanner(`${hint.technique}: Placed ${hint.digit} (${2 - state.classicHintsUsed} hints left)`);
      set({
        selectedCell: hint.cellIndex,
        classicCells: nextCells,
        classicHistory: [...state.classicHistory, snapshot],
        classicRedo: [],
        classicHintsUsed: state.classicHintsUsed + 1,
        classicStatus: status,
        classicStats: stats,
      });
      saveStateToStorage(get());
    },

    // ==================== ROGUELIKE MODE ====================
    startNewRun: () => {
      const runSeed = (Date.now() ^ Math.floor(Math.random() * 1e7)) >>> 0;
      const rng = createSeededRng(runSeed);
      const deck: CardInstance[] = STARTER_DECK_IDS.map((cardId) => ({
        uid: makeCardUid(),
        cardId,
      }));
      const shuffled = shuffleWithRng(deck, rng);
      const { drawPile, hand, discardPile } = drawUpToFour(shuffled, [], [], rng);
      const { cells, foggedBoxes } = setupStageBoard(1, runSeed, []);
      sfx.cardPlay();

      set({
        mode: 'roguelike',
        runStatus: 'playing',
        runSeed,
        stage: 1,
        focus: 3,
        maxFocus: 3,
        energy: 3,
        shards: 0,
        combo: 0,
        runTimer: 0,
        runCells: cells,
        completedUnits: [],
        foggedBoxes,
        lockedRows: {},
        overclockDeadline: null,
        radarHighlightCells: [],
        bannerMessage: null,
        deck,
        drawPile,
        hand,
        discardPile,
        activeCardUid: null,
        echoPending: false,
        lastPlayedCardId: null,
        relics: [],
        selectedCell: null,
      });
      saveStateToStorage(get());
    },

    runInputDigit: (digit) => {
      const state = get();
      if (state.isPaused || state.runStatus !== 'playing' || state.selectedCell === null) return;

      // If Digit Radar is waiting, use input digit directly? No, Digit Radar uses dedicated buttons or numpad
      const cell = state.runCells[state.selectedCell];
      if (!cell || cell.isGiven) return;

      // Check Fragile Focus row lock
      const now = Date.now();
      if (state.lockedRows[cell.row] && state.lockedRows[cell.row] > now) {
        showBanner(`Row ${cell.row + 1} is locked!`);
        sfx.error();
        return;
      }

      const nextCells = state.runCells.map((c) => ({ ...c, notes: [...c.notes] }));
      const target = nextCells[state.selectedCell];

      if (state.notesMode) {
        if (target.value !== null) return;
        const exists = target.notes.includes(digit);
        target.notes = exists
          ? target.notes.filter((d) => d !== digit)
          : ([...target.notes, digit].sort((a, b) => a - b) as Digit[]);
        sfx.note();
        set({ runCells: nextCells });
        saveStateToStorage(get());
        return;
      }

      if (target.value === digit && !target.isError) return;

      const stageCfg = STAGE_CONFIGS[state.stage - 1];
      const isWrong = digit !== target.solution;

      if (isWrong) {
        sfx.error();
        const nextFocus = Math.max(0, state.focus - 1);
        const lockedRows = { ...state.lockedRows };

        // Stage 4 Fragile Focus: duplicate in row locks that row for 15s
        if (stageCfg.modifierId === 'fragile_focus') {
          const rowHasDigit = nextCells.some((c) => c.row === target.row && c.value === digit);
          if (rowHasDigit) {
            lockedRows[target.row] = now + 15_000;
            showBanner(`Fragile Focus: Row ${target.row + 1} locked for 15s!`);
          }
        }

        target.value = digit;
        target.isError = true;
        target.notes = [];

        set({
          runCells: nextCells,
          focus: nextFocus,
          lockedRows,
          runStatus: nextFocus <= 0 ? 'lost' : 'playing',
        });
        saveStateToStorage(get());
        return;
      }

      // Correct placement!
      sfx.place();
      target.value = digit;
      target.isError = false;
      target.notes = [];
      target.parityHint = null;
      target.isFogged = false;

      // Clear radar highlight on that cell
      const radarHighlightCells = state.radarHighlightCells.filter((i) => i !== target.index);

      // Auto-prune unless Heavy Ink or The Architect
      if (stageCfg.modifierId !== 'heavy_ink' && stageCfg.modifierId !== 'the_architect') {
        for (const peer of nextCells) {
          if (peer.row === target.row || peer.col === target.col || peer.box === target.box) {
            peer.notes = peer.notes.filter((n) => n !== digit);
          }
        }
      }

      // Check completions
      const completedUnits = [...state.completedUnits];
      const rippleSet = new Set<number>();
      let newlyCompleted = 0;

      if (!completedUnits.includes(`r${target.row}`) && isRowComplete(nextCells, target.row)) {
        completedUnits.push(`r${target.row}`);
        newlyCompleted++;
        for (let c = 0; c < 9; c++) rippleSet.add(target.row * 9 + c);
      }
      if (!completedUnits.includes(`c${target.col}`) && isColComplete(nextCells, target.col)) {
        completedUnits.push(`c${target.col}`);
        newlyCompleted++;
        for (let r = 0; r < 9; r++) rippleSet.add(r * 9 + target.col);
      }
      if (!completedUnits.includes(`b${target.box}`) && isBoxComplete(nextCells, target.box)) {
        completedUnits.push(`b${target.box}`);
        newlyCompleted++;
        const sr = Math.floor(target.box / 3) * 3;
        const sc = (target.box % 3) * 3;
        for (let dr = 0; dr < 3; dr++) {
          for (let dc = 0; dc < 3; dc++) {
            rippleSet.add((sr + dr) * 9 + (sc + dc));
          }
        }
      }

      let energy = state.energy;
      let shards = state.shards;
      let combo = state.combo;
      let overclockDeadline = state.overclockDeadline;

      if (newlyCompleted > 0) {
        energy += newlyCompleted;
        combo += newlyCompleted;
        overclockDeadline = null;
        const baseShards = newlyCompleted * (2 + Math.floor(combo / 2));
        const mult = state.relics.includes('magnet') ? 1.5 : 1;
        shards += Math.ceil(baseShards * mult);
        sfx.unitComplete();
        triggerRipple(Array.from(rippleSet));
      }

      // Check fog lift
      let foggedBoxes = [...state.foggedBoxes];
      if (foggedBoxes.length > 0) {
        const stillFogged: number[] = [];
        for (const box of foggedBoxes) {
          const adj = getAdjacentCellsToBox(box);
          const solvedAdj = adj.filter(
            (idx) => nextCells[idx].value !== null && nextCells[idx].value === nextCells[idx].solution
          ).length;
          if (solvedAdj >= 3) {
            for (const c of nextCells) {
              if (c.box === box) c.isFogged = false;
            }
            showBanner(`Fog lifted from Sector ${box + 1}!`);
          } else {
            stillFogged.push(box);
          }
        }
        foggedBoxes = stillFogged;
      }

      set({
        runCells: nextCells,
        completedUnits,
        energy,
        shards,
        combo,
        overclockDeadline,
        foggedBoxes,
        radarHighlightCells,
      });

      if (isBoardComplete(nextCells)) {
        handleStageCleared();
      } else {
        saveStateToStorage(get());
      }
    },

    runErase: () => {
      const state = get();
      if (state.isPaused || state.runStatus !== 'playing' || state.selectedCell === null) return;
      const cell = state.runCells[state.selectedCell];
      if (!cell || cell.isGiven) return;
      // Only allow erasing error values or notes (correctly placed digits lock in)
      if (cell.value !== null && !cell.isError) return;

      const nextCells = state.runCells.map((c) => ({ ...c, notes: [...c.notes] }));
      nextCells[state.selectedCell].value = null;
      nextCells[state.selectedCell].isError = false;
      nextCells[state.selectedCell].notes = [];
      sfx.click();
      set({ runCells: nextCells });
      saveStateToStorage(get());
    },

    redrawHand: () => {
      const state = get();
      if (state.runStatus !== 'playing' || state.focus <= 1) {
        if (state.focus <= 1) showBanner('Cannot cycle hand at 1 Focus!');
        return;
      }
      const rng = createSeededRng(Date.now());
      const discarded = [...state.discardPile, ...state.hand];
      const { drawPile, hand, discardPile } = drawUpToFour(state.drawPile, [], discarded, rng);
      sfx.cardPlay();
      set({
        focus: state.focus - 1,
        drawPile,
        hand,
        discardPile,
        activeCardUid: null,
        echoPending: false,
      });
      showBanner('Cycled hand (-1 Focus)');
      saveStateToStorage(get());
    },

    selectCardToPlay: (uid) => {
      const state = get();
      if (state.runStatus !== 'playing') return;

      // If Purge is currently targeting a hand card:
      if (state.activeCardUid) {
        const activeCard = state.hand.find((c) => c.uid === state.activeCardUid);
        if (activeCard && activeCard.cardId === 'purge' && uid !== state.activeCardUid) {
          get().executePurgeHandCard(uid);
          return;
        }
      }

      const card = state.hand.find((c) => c.uid === uid);
      if (!card) return;
      const def = CARD_DEFINITIONS[card.cardId];

      if (state.energy < def.cost) {
        sfx.error();
        showBanner(`Need ${def.cost} Energy to play ${def.name}`);
        return;
      }

      // Special handling for Echo
      if (card.cardId === 'echo') {
        if (!state.lastPlayedCardId) {
          sfx.error();
          showBanner('Echo: Play another card first this stage!');
          return;
        }
        const echoTargetDef = CARD_DEFINITIONS[state.lastPlayedCardId];
        // Consume Echo
        const rng = createSeededRng(Date.now());
        const remainingHand = state.hand.filter((c) => c.uid !== uid);
        const nextDiscard = [...state.discardPile, card];
        const drawn = drawUpToFour(state.drawPile, remainingHand, nextDiscard, rng);

        set({
          energy: state.energy - def.cost,
          hand: drawn.hand,
          drawPile: drawn.drawPile,
          discardPile: drawn.discardPile,
        });

        if (echoTargetDef.targetType === 'none') {
          sfx.cardPlay();
          applyCardEffect(echoTargetDef.id, {});
        } else {
          sfx.click();
          set({ echoPending: true, activeCardUid: null });
          showBanner(`Echo: Select target for free ${echoTargetDef.name}`);
        }
        return;
      }

      if (def.targetType === 'none') {
        const rng = createSeededRng(Date.now());
        const remainingHand = state.hand.filter((c) => c.uid !== uid);
        const nextDiscard = [...state.discardPile, card];
        const drawn = drawUpToFour(state.drawPile, remainingHand, nextDiscard, rng);

        set({
          energy: state.energy - def.cost,
          hand: drawn.hand,
          drawPile: drawn.drawPile,
          discardPile: drawn.discardPile,
          lastPlayedCardId: card.cardId,
          activeCardUid: null,
        });
        sfx.cardPlay();
        applyCardEffect(card.cardId, {});
        return;
      }

      // Toggle targeting off if clicking same card
      if (state.activeCardUid === uid) {
        set({ activeCardUid: null });
        return;
      }

      sfx.click();
      set({ activeCardUid: uid, echoPending: false });
    },

    cancelCardTargeting: () => {
      set({ activeCardUid: null, echoPending: false });
    },

    setLineTargetAxis: (axis) => set({ lineTargetAxis: axis }),

    executeTargetedCell: (cellIndex) => {
      const state = get();
      if (state.runStatus !== 'playing') return;

      if (state.echoPending && state.lastPlayedCardId) {
        const cardId = state.lastPlayedCardId;
        const cell = state.runCells[cellIndex];
        if (!cell) return;
        const def = CARD_DEFINITIONS[cardId];
        if (def.targetType === 'empty_cell' && cell.value !== null) return;

        const ok = applyCardEffect(cardId, { cellIndex });
        if (ok) {
          sfx.cardPlay();
          set({ echoPending: false });
        }
        return;
      }

      if (!state.activeCardUid) return;
      const card = state.hand.find((c) => c.uid === state.activeCardUid);
      if (!card) return;
      const def = CARD_DEFINITIONS[card.cardId];
      const cell = state.runCells[cellIndex];
      if (!cell) return;

      if (def.targetType === 'empty_cell' && cell.value !== null) {
        showBanner('Select an empty cell');
        return;
      }

      if (card.cardId === 'box_lock') {
        const boxCells = state.runCells.filter((c) => c.box === cell.box);
        const filled = boxCells.filter((c) => c.value !== null && c.value === c.solution).length;
        if (filled < 5) {
          sfx.error();
          showBanner('Box Lock needs a 3x3 box at least 50% solved (5+ cells)');
          return;
        }
      }

      // Consume card & draw replacement
      const rng = createSeededRng(Date.now());
      const remainingHand = state.hand.filter((c) => c.uid !== card.uid);
      const nextDiscard = [...state.discardPile, card];
      const drawn = drawUpToFour(state.drawPile, remainingHand, nextDiscard, rng);

      set({
        energy: state.energy - def.cost,
        hand: drawn.hand,
        drawPile: drawn.drawPile,
        discardPile: drawn.discardPile,
        lastPlayedCardId: card.cardId,
        activeCardUid: null,
      });

      sfx.cardPlay();
      applyCardEffect(card.cardId, { cellIndex });
    },

    executeDigitRadar: (digit) => {
      const state = get();
      if (state.echoPending && state.lastPlayedCardId === 'digit_radar') {
        sfx.cardPlay();
        applyCardEffect('digit_radar', { digit });
        set({ echoPending: false });
        return;
      }

      if (!state.activeCardUid) return;
      const card = state.hand.find((c) => c.uid === state.activeCardUid);
      if (!card || card.cardId !== 'digit_radar') return;

      const def = CARD_DEFINITIONS[card.cardId];
      const rng = createSeededRng(Date.now());
      const remainingHand = state.hand.filter((c) => c.uid !== card.uid);
      const nextDiscard = [...state.discardPile, card];
      const drawn = drawUpToFour(state.drawPile, remainingHand, nextDiscard, rng);

      set({
        energy: state.energy - def.cost,
        hand: drawn.hand,
        drawPile: drawn.drawPile,
        discardPile: drawn.discardPile,
        lastPlayedCardId: card.cardId,
        activeCardUid: null,
      });
      sfx.cardPlay();
      applyCardEffect('digit_radar', { digit });
    },

    executePurgeHandCard: (targetUid) => {
      const state = get();
      if (!state.activeCardUid) return;
      const purgeCard = state.hand.find((c) => c.uid === state.activeCardUid);
      if (!purgeCard || purgeCard.cardId !== 'purge') return;
      if (targetUid === purgeCard.uid) return;

      const def = CARD_DEFINITIONS.purge;
      const rng = createSeededRng(Date.now());
      const remainingHand = state.hand.filter((c) => c.uid !== purgeCard.uid && c.uid !== targetUid);
      const nextDiscard = [...state.discardPile, purgeCard];
      const drawn = drawUpToFour(state.drawPile, remainingHand, nextDiscard, rng);

      set({
        energy: state.energy - def.cost,
        hand: drawn.hand,
        drawPile: drawn.drawPile,
        discardPile: drawn.discardPile,
        lastPlayedCardId: 'purge',
        activeCardUid: null,
      });
      sfx.cardPlay();
      applyCardEffect('purge', { handUid: targetUid });
    },

    // ==================== SHOP ACTIONS ====================
    pickShopReward: (cardId) => {
      const state = get();
      if (state.shopPickedReward) return;
      const newCard: CardInstance = { uid: makeCardUid(), cardId };
      sfx.cardPlay();
      set({
        deck: [...state.deck, newCard],
        shopPickedReward: true,
      });
      saveStateToStorage(get());
    },

    skipShopReward: () => {
      sfx.click();
      set({ shopPickedReward: true });
      saveStateToStorage(get());
    },

    buyShopCard: (offerIndex) => {
      const state = get();
      const offer = state.shopCardOffers[offerIndex];
      if (!offer || offer.sold || state.shards < offer.cost) return;
      const newCard: CardInstance = { uid: makeCardUid(), cardId: offer.cardId };
      const nextOffers = state.shopCardOffers.map((o, i) =>
        i === offerIndex ? { ...o, sold: true } : o
      );
      sfx.cardPlay();
      set({
        shards: state.shards - offer.cost,
        deck: [...state.deck, newCard],
        shopCardOffers: nextOffers,
      });
      saveStateToStorage(get());
    },

    buyShopRelic: () => {
      const state = get();
      if (!state.shopRelicOffer) return;
      const relic = RELIC_DEFINITIONS[state.shopRelicOffer];
      if (state.shards < relic.cost) return;

      let maxFocus = state.maxFocus;
      let focus = state.focus;
      if (relic.id === 'aegis') {
        maxFocus += 1;
        focus += 1;
      }

      sfx.victory();
      set({
        shards: state.shards - relic.cost,
        relics: [...state.relics, relic.id],
        shopRelicOffer: null,
        maxFocus,
        focus,
      });
      saveStateToStorage(get());
    },

    shopHealFocus: () => {
      const state = get();
      if (state.shards < 6 || state.focus >= state.maxFocus) return;
      sfx.cardPlay();
      set({
        shards: state.shards - 6,
        focus: state.focus + 1,
      });
      saveStateToStorage(get());
    },

    shopRemoveCard: (uid) => {
      const state = get();
      if (state.shards < 5 || state.deck.length <= 4) return;
      sfx.click();
      set({
        shards: state.shards - 5,
        deck: state.deck.filter((c) => c.uid !== uid),
      });
      saveStateToStorage(get());
    },

    proceedToNextStage: () => {
      const state = get();
      const nextStage = state.stage + 1;
      const rng = createSeededRng(state.runSeed + nextStage * 997);
      const shuffled = shuffleWithRng(state.deck, rng);
      const { drawPile, hand, discardPile } = drawUpToFour(shuffled, [], [], rng);
      const { cells, foggedBoxes } = setupStageBoard(nextStage, state.runSeed, state.relics);
      const baseEnergy = state.relics.includes('dynamo') ? 4 : 3;

      sfx.cardPlay();
      set({
        runStatus: 'playing',
        stage: nextStage,
        energy: baseEnergy,
        combo: 0,
        runCells: cells,
        completedUnits: [],
        foggedBoxes,
        lockedRows: {},
        overclockDeadline: null,
        radarHighlightCells: [],
        drawPile,
        hand,
        discardPile,
        activeCardUid: null,
        echoPending: false,
        lastPlayedCardId: null,
        selectedCell: null,
      });
      saveStateToStorage(get());
    },
  };
});
