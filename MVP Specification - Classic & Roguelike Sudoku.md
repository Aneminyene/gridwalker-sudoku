# Product & Technical MVP Specification: **GRIDWALKER**
**Concept:** A minimalist, high-craft web puzzle game combining a pure **Classic 9x9 Sudoku** mode with a **Roguelike Deckbuilder** mode ("Run Mode") built on a single shared puzzle engine.

---

## 1. Product Vision & Core Pillars
* **Zero-Friction Onboarding:** Players can immediately play a clean, ad-free Classic 9x9 board without reading a single tutorial, or switch tabs into Run Mode when they want strategic depth.
* **Tactile Precision:** Keyboard-first and touch-friendly controls with instant visual feedback, smart pencil-mark pruning, and crisp state transitions.
* **Deterministic Fairness:** Every board—even in Roguelike mode—is mathematically guaranteed to have a single, unique valid solution. Cards manipulate visibility, energy, and deduction speed rather than creating unsolvable states.

---

## 2. Mode Breakdown & Core Loops

### Mode A: Classic Mode (The Foundation)
* **Grid:** Standard 9x9 (81 cells, nine 3x3 boxes).
* **Difficulties:** Easy (38–42 clues), Medium (32–36 clues), Hard (26–30 clues).
* **Daily Challenge:** A deterministic daily seed (`YYYY-MM-DD`) so all players solve the exact same board each day, generating a shareable emoji completion card.
* **Core Features:**
  * Normal input vs. Pencil Mark (Candidate) toggle (`Space` or `N` key).
  * Auto-pruning of pencil marks in the same row, column, and 3x3 box upon placing a digit.
  * Unlimited Undo/Redo history stack.
  * Optional mistake highlighting (toggleable between "Strict" and "ZEN" mode).

### Mode B: Roguelike Deckbuilder ("Run Mode")
* **Run Structure:** A 5-Stage "Ascension" ladder. Each stage presents a 9x9 board with escalating difficulty and a **Boss Constraint**.
* **Player Resources:**
  * **Focus (HP):** Starts at `3/3`. Placing an incorrect digit costs `1 Focus`. Reaching `0` ends the run.
  * **Energy (AP):** Starts at `3` per turn/cycle. Spent to play cards from your hand.
  * **Shards (Currency):** Earned by completing rows, columns, and 3x3 boxes; spent at the between-stage **Draft Shop** to add/remove cards or buy passive Relics.
* **Turn & Energy Cycle:**
  * Players draw up to **4 cards** into their hand.
  * Completing any **Row, Column, or 3x3 Box** restores `+1 Energy` and triggers a **Combo Multiplier** for Shards.
  * Players can spend `1 Focus` to discard their hand and draw 4 fresh cards if stuck.

---

## 3. Initial MVP Card Pool (12 Cards)
Keep the v1 card pool tightly scoped to cards that safely read or reveal the underlying `solutionGrid` without breaking uniqueness:

| Card Name | Cost | Rarity | Effect |
| :--- | :--- | :--- | :--- |
| **Pinpoint** | 1 Energy | Common | Reveals the exact digit of any 1 selected empty cell. |
| **Pencil Surge** | 1 Energy | Common | Auto-fills all valid pencil candidates for a selected 3x3 box. |
| **Digit Radar** | 1 Energy | Common | Highlights every cell on the board where a chosen digit (1–9) belongs. |
| **Second Wind** | 2 Energy | Uncommon | Restores `+1 Focus` (cannot exceed max Focus). |
| **Row Scan** | 2 Energy | Uncommon | Reveals 2 random empty cells within a selected row or column. |
| **Naked Single** | 0 Energy | Common | Automatically fills all cells on the board that currently have only 1 possible candidate. |
| **Clarity** | 1 Energy | Common | Removes all incorrect user-placed pencil marks across the entire grid. |
| **Echo** | 1 Energy | Uncommon | Duplicates the last card you played this stage (costs 0 on the copy). |
| **Box Lock** | 3 Energy | Rare | Solves the remaining empty cells in a 3x3 box that is already at least 50% complete. |
| **Overclock** | 0 Energy | Uncommon | Gain `+2 Energy` immediately; take `1 Focus` damage if you don't complete a row/box within 60 seconds. |
| **Scry** | 1 Energy | Common | Reveals whether a selected cell's digit is Even or Odd. |
| **Purge** | 1 Energy | Rare | Exhausts a card from your hand permanently for the rest of the run and grants `+2 Energy`. |

### Boss Constraints (Stages 1–5)
1. **Stage 1 (Standard):** No modifier—warm-up stage to build initial deck synergy.
2. **Stage 2 (Fog of War):** Two random 3x3 boxes hide their given clues until you solve at least 3 adjacent border cells.
3. **Stage 3 (Heavy Ink):** Pencil marks cost `1 Energy` to toggle on for 30 seconds, or candidate auto-pruning is disabled.
4. **Stage 4 (Fragile Focus):** Mistake penalty increases; placing a duplicate digit in a row locks that row for 15 seconds.
5. **Stage 5 (The Architect):** Combines **Fog of War** (1 box) + **No Auto-Pruning**, requiring deliberate card synergy to clear.

---

## 4. Technical Architecture & Data Structures

### Recommended Tech Stack
* **Framework:** React 19 + TypeScript (Vite) for instant bundling and strict type safety on board state.
* **Styling:** Tailwind CSS + CSS Variables for instant theme switching (Classic Paper vs. Roguelike Dark/Slate).
* **State Management:** Zustand (lightweight, atomic selectors prevent all 81 cells from re-rendering when a single cell is hovered).
* **Persistence:** `localStorage` for Classic stats/streaks and active Roguelike run serialization.

### Core Board & Cell State Schema
```typescript
export type Digit = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export interface CellState {
  index: number;           // 0 to 80
  row: number;             // 0 to 8
  col: number;             // 0 to 8
  box: number;             // 0 to 8
  solution: Digit;         // Pre-validated unique solution
  value: Digit | null;     // Current displayed value
  isGiven: boolean;        // True if part of initial puzzle clues
  notes: Set<Digit>;       // Pencil mark candidates
  isFogged?: boolean;      // Roguelike Boss modifier flag
  parityHint?: 'EVEN' | 'ODD' | null; // From "Scry" card
}
```

### Puzzle Generation Pipeline
1. **Seeded PRNG:** Use `mulberry32` seeded by date (Daily) or run seed (Roguelike).
2. **Complete Grid Generation:** Fill diagonal 3x3 boxes randomly, then run randomized backtracking to fill the remaining 54 cells.
3. **Symmetrical Digging & Uniqueness Check:** Remove pairs of cells symmetrically; after each removal, run a fast solver (`Dancing Links / Algorithm X` or bitmask backtracking) to verify `solutionCount === 1`. Stop once target clue count is reached.

---

## 5. Phased MVP Delivery Roadmap
* **Milestone 1 (Days 1–4): Core Engine & Classic Mode**
  * Puzzle generator + unique-solution validator.
  * 9x9 interactive grid, keyboard navigation (WASD/Arrows), digit highlighting, pencil marks, and Undo stack.
* **Milestone 2 (Days 5–8): Roguelike State Layer**
  * Deck, Draw Pile, Hand, and Discard Pile state slice.
  * Focus/Energy economy, line/box completion triggers, and all 12 MVP cards.
* **Milestone 3 (Days 9–11): Draft Shop & Boss Modifiers**
  * Post-stage card reward selection screen (pick 1 of 3) + 5-stage Boss progression.
* **Milestone 4 (Days 12–14): Polish, Audio & Persistence**
  * Subtle synthesized Web Audio API clicks/chimes (zero external MP3 bloat), local run saving, and responsive mobile layout.