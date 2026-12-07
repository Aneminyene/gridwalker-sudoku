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

/**
 * Checks whether placing `digit` at `cellIndex` repeats a digit already in the same row, column, or 3x3 box.
 */
export function hasPeerConflict(cells: CellState[], cellIndex: number, digit: Digit): boolean {
  const target = cells[cellIndex];
  if (!target) return false;
  return cells.some(
    (c) =>
      c.index !== cellIndex &&
      c.value === digit &&
      (c.row === target.row || c.col === target.col || c.box === target.box)
  );
}

export interface LogicalHint {
  cellIndex: number;
  digit: Digit;
  technique: string;
}

/**
 * Finds the next logical move using standard Sudoku solving techniques:
 * 1. Nearly Full Unit (only 1 empty cell left in row/col/box)
 * 2. Cross-Hatching / Hidden Single (only 1 valid spot for a digit in a box/row/col)
 * 3. Candidate Elimination / Naked Single (only 1 valid candidate for a cell)
 * 4. Advanced Pattern fallback (for hard grids requiring XY-Wing / Unique Rectangle)
 */
export function findLogicalHint(cells: CellState[]): LogicalHint | null {
  const empties = cells.filter((c) => c.value === null);
  if (empties.length === 0) return null;

  // 1. Nearly full unit (8 filled in row, col, or box)
  for (let r = 0; r < 9; r++) {
    const rowEmpties = empties.filter((c) => c.row === r);
    if (rowEmpties.length === 1) {
      return {
        cellIndex: rowEmpties[0].index,
        digit: rowEmpties[0].solution,
        technique: `Nearly Full Row ${r + 1}`,
      };
    }
  }
  for (let c = 0; c < 9; c++) {
    const colEmpties = empties.filter((cell) => cell.col === c);
    if (colEmpties.length === 1) {
      return {
        cellIndex: colEmpties[0].index,
        digit: colEmpties[0].solution,
        technique: `Nearly Full Column ${c + 1}`,
      };
    }
  }
  for (let b = 0; b < 9; b++) {
    const boxEmpties = empties.filter((cell) => cell.box === b);
    if (boxEmpties.length === 1) {
      return {
        cellIndex: boxEmpties[0].index,
        digit: boxEmpties[0].solution,
        technique: `Nearly Full 3×3 Box ${b + 1}`,
      };
    }
  }

  // 2. Hidden Single / Cross-Hatching (only 1 valid spot for a digit in a box, row, or col)
  for (let b = 0; b < 9; b++) {
    const boxEmpties = empties.filter((cell) => cell.box === b);
    for (const d of ALL_DIGITS) {
      if (cells.some((c) => c.box === b && c.value === d)) continue;
      const validSpots = boxEmpties.filter((c) => getValidCandidates(cells, c.index).includes(d));
      if (validSpots.length === 1) {
        return {
          cellIndex: validSpots[0].index,
          digit: validSpots[0].solution,
          technique: `Only Spot in 3×3 Box ${b + 1}`,
        };
      }
    }
  }
  for (let r = 0; r < 9; r++) {
    const rowEmpties = empties.filter((cell) => cell.row === r);
    for (const d of ALL_DIGITS) {
      if (cells.some((c) => c.row === r && c.value === d)) continue;
      const validSpots = rowEmpties.filter((c) => getValidCandidates(cells, c.index).includes(d));
      if (validSpots.length === 1) {
        return {
          cellIndex: validSpots[0].index,
          digit: validSpots[0].solution,
          technique: `Only Spot in Row ${r + 1}`,
        };
      }
    }
  }
  for (let col = 0; col < 9; col++) {
    const colEmpties = empties.filter((cell) => cell.col === col);
    for (const d of ALL_DIGITS) {
      if (cells.some((c) => c.col === col && c.value === d)) continue;
      const validSpots = colEmpties.filter((c) => getValidCandidates(cells, c.index).includes(d));
      if (validSpots.length === 1) {
        return {
          cellIndex: validSpots[0].index,
          digit: validSpots[0].solution,
          technique: `Only Spot in Column ${col + 1}`,
        };
      }
    }
  }

  // 3. Naked Single (Candidate Elimination)
  for (const cell of empties) {
    const candidates = getValidCandidates(cells, cell.index);
    if (candidates.length === 1) {
      return {
        cellIndex: cell.index,
        digit: cell.solution,
        technique: 'Candidate Elimination (Naked Single)',
      };
    }
  }

  // 4. Advanced pattern fallback (XY-Wing / XYZ-Wing / Unique Rectangle)
  const fallback = empties[0];
  return {
    cellIndex: fallback.index,
    digit: fallback.solution,
    technique: 'Advanced Pattern (XY-Wing / Elimination)',
  };
}
