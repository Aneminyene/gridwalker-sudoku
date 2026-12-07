import { CellState, ClassicDifficulty, Digit } from '../types/game';
import { createSeededRng, shuffleWithRng } from './prng';

const ALL_DIGITS: Digit[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];

export function getRow(index: number): number {
  return Math.floor(index / 9);
}

export function getCol(index: number): number {
  return index % 9;
}

export function getBox(row: number, col: number): number {
  return Math.floor(row / 3) * 3 + Math.floor(col / 3);
}

/**
 * Fast bitmask backtracking solver to count solutions up to `limit` (usually 2).
 */
export function countSolutions(board: number[], limit = 2): number {
  const rowMask = new Int32Array(9);
  const colMask = new Int32Array(9);
  const boxMask = new Int32Array(9);
  const empties: number[] = [];

  for (let i = 0; i < 81; i++) {
    const val = board[i];
    if (val === 0) {
      empties.push(i);
    } else {
      const r = Math.floor(i / 9);
      const c = i % 9;
      const b = Math.floor(r / 3) * 3 + Math.floor(c / 3);
      const bit = 1 << val;
      if ((rowMask[r] & bit) || (colMask[c] & bit) || (boxMask[b] & bit)) {
        return 0;
      }
      rowMask[r] |= bit;
      colMask[c] |= bit;
      boxMask[b] |= bit;
    }
  }

  let solutions = 0;

  function solve(step: number): void {
    if (solutions >= limit) return;
    if (step === empties.length) {
      solutions++;
      return;
    }

    // MRV heuristic: pick empty cell with fewest candidates among remaining
    let bestIdx = step;
    let bestCount = 10;
    let bestMask = 0;

    for (let k = step; k < empties.length; k++) {
      const idx = empties[k];
      const r = Math.floor(idx / 9);
      const c = idx % 9;
      const b = Math.floor(r / 3) * 3 + Math.floor(c / 3);
      const used = rowMask[r] | colMask[c] | boxMask[b];
      const avail = (~used) & 0x3fe; // bits 1..9
      if (avail === 0) return;

      // popcount for 9 bits
      let count = 0;
      let tmp = avail;
      while (tmp) {
        tmp &= tmp - 1;
        count++;
      }
      if (count < bestCount) {
        bestCount = count;
        bestIdx = k;
        bestMask = avail;
        if (count === 1) break;
      }
    }

    // Swap chosen cell into `step`
    const chosen = empties[bestIdx];
    empties[bestIdx] = empties[step];
    empties[step] = chosen;

    const r = Math.floor(chosen / 9);
    const c = chosen % 9;
    const b = Math.floor(r / 3) * 3 + Math.floor(c / 3);

    let mask = bestMask;
    while (mask && solutions < limit) {
      const bit = mask & -mask;
      mask ^= bit;
      rowMask[r] |= bit;
      colMask[c] |= bit;
      boxMask[b] |= bit;
      solve(step + 1);
      rowMask[r] ^= bit;
      colMask[c] ^= bit;
      boxMask[b] ^= bit;
    }

    // Restore swap
    empties[bestIdx] = empties[step];
    empties[step] = chosen;
  }

  solve(0);
  return solutions;
}

/**
 * Generates a complete valid 9x9 Sudoku solution grid using diagonal box seeding
 * followed by randomized backtracking.
 */
function generateFullSolution(rng: () => number): Digit[] {
  const grid = new Array<number>(81).fill(0);
  const rowMask = new Int32Array(9);
  const colMask = new Int32Array(9);
  const boxMask = new Int32Array(9);

  // Fill the three diagonal 3x3 boxes independently (boxes 0, 4, 8)
  for (const boxIdx of [0, 4, 8]) {
    const digits = shuffleWithRng(ALL_DIGITS, rng);
    const startR = Math.floor(boxIdx / 3) * 3;
    const startC = (boxIdx % 3) * 3;
    let dIdx = 0;
    for (let dr = 0; dr < 3; dr++) {
      for (let dc = 0; dc < 3; dc++) {
        const r = startR + dr;
        const c = startC + dc;
        const val = digits[dIdx++];
        const bit = 1 << val;
        grid[r * 9 + c] = val;
        rowMask[r] |= bit;
        colMask[c] |= bit;
        boxMask[boxIdx] |= bit;
      }
    }
  }

  const empties: number[] = [];
  for (let i = 0; i < 81; i++) {
    if (grid[i] === 0) empties.push(i);
  }

  function fill(step: number): boolean {
    if (step === empties.length) return true;
    const idx = empties[step];
    const r = Math.floor(idx / 9);
    const c = idx % 9;
    const b = Math.floor(r / 3) * 3 + Math.floor(c / 3);
    const used = rowMask[r] | colMask[c] | boxMask[b];

    const candidates = shuffleWithRng(ALL_DIGITS, rng);
    for (const d of candidates) {
      const bit = 1 << d;
      if (used & bit) continue;
      grid[idx] = d;
      rowMask[r] |= bit;
      colMask[c] |= bit;
      boxMask[b] |= bit;
      if (fill(step + 1)) return true;
      grid[idx] = 0;
      rowMask[r] ^= bit;
      colMask[c] ^= bit;
      boxMask[b] ^= bit;
    }
    return false;
  }

  fill(0);
  return grid as Digit[];
}

export function getTargetCluesForDifficulty(
  difficulty: ClassicDifficulty,
  rng: () => number
): number {
  switch (difficulty) {
    case 'easy':
      return 38 + Math.floor(rng() * 5); // 38–42
    case 'medium':
      return 32 + Math.floor(rng() * 5); // 32–36
    case 'hard':
      return 26 + Math.floor(rng() * 5); // 26–30
  }
}

/**
 * Generates a unique-solution Sudoku board with symmetrical digging.
 */
export function generateSudokuBoard(seed: number, targetClues: number): CellState[] {
  const rng = createSeededRng(seed);
  const solution = generateFullSolution(rng);
  const puzzle = [...solution] as number[];

  // Build list of symmetric cell pairs (i, 80 - i) for 0..40
  const pairs: [number, number][] = [];
  for (let i = 0; i <= 40; i++) {
    pairs.push([i, 80 - i]);
  }
  const shuffledPairs = shuffleWithRng(pairs, rng);

  let cluesRemaining = 81;
  for (const [a, b] of shuffledPairs) {
    if (cluesRemaining <= targetClues) break;
    const prevA = puzzle[a];
    const prevB = puzzle[b];
    if (prevA === 0 && prevB === 0) continue;

    const removeCount = a === b ? 1 : 2;
    if (cluesRemaining - removeCount < targetClues - 1) continue;

    puzzle[a] = 0;
    puzzle[b] = 0;

    if (countSolutions(puzzle, 2) === 1) {
      cluesRemaining -= removeCount;
    } else {
      puzzle[a] = prevA;
      puzzle[b] = prevB;
    }
  }

  return Array.from({ length: 81 }, (_, index) => {
    const row = getRow(index);
    const col = getCol(index);
    const box = getBox(row, col);
    const isGiven = puzzle[index] !== 0;
    return {
      index,
      row,
      col,
      box,
      solution: solution[index],
      value: isGiven ? (puzzle[index] as Digit) : null,
      isGiven,
      notes: [],
      isFogged: false,
      parityHint: null,
      isError: false,
    };
  });
}

/**
 * Computes all valid pencil mark candidates (1-9) for a given empty cell based on current grid values.
 */
export function getValidCandidates(cells: CellState[], cellIndex: number): Digit[] {
  const target = cells[cellIndex];
  if (!target || target.value !== null) return [];

  const used = new Set<Digit>();
  for (const c of cells) {
    if (c.value !== null) {
      if (c.row === target.row || c.col === target.col || c.box === target.box) {
        used.add(c.value);
      }
    }
  }
  return ALL_DIGITS.filter((d) => !used.has(d));
}

export function isBoardComplete(cells: CellState[]): boolean {
  return cells.every((c) => c.value !== null && c.value === c.solution);
}

export function isRowComplete(cells: CellState[], row: number): boolean {
  for (let c = 0; c < 9; c++) {
    const cell = cells[row * 9 + c];
    if (cell.value === null || cell.value !== cell.solution) return false;
  }
  return true;
}

export function isColComplete(cells: CellState[], col: number): boolean {
  for (let r = 0; r < 9; r++) {
    const cell = cells[r * 9 + col];
    if (cell.value === null || cell.value !== cell.solution) return false;
  }
  return true;
}

export function isBoxComplete(cells: CellState[], box: number): boolean {
  const startR = Math.floor(box / 3) * 3;
  const startC = (box % 3) * 3;
  for (let dr = 0; dr < 3; dr++) {
    for (let dc = 0; dc < 3; dc++) {
      const cell = cells[(startR + dr) * 9 + (startC + dc)];
      if (cell.value === null || cell.value !== cell.solution) return false;
    }
  }
  return true;
}
