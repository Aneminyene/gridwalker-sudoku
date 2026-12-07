# GRIDWALKER — Classic & Roguelike Sudoku

**GRIDWALKER** is a minimalist, tactile web puzzle game combining a pure **Classic 9×9 Sudoku** mode with a **5-Stage Roguelike Deckbuilder ("Run Mode")**, built on a shared deterministic puzzle engine.

---

## Features

### Mode A: Classic Mode
- **Next Round Progression:** Endless round-based play (`Round #1, #2, ...`)—completing a board or reaching the mistake limit advances seamlessly to the next round.
- **3 Difficulties:** Easy (38–42 clues), Medium (32–36 clues), and Hard (26–30 clues).
- **Strict vs. ZEN Rules:** Play **Strict** (3-mistake limit with error highlighting) or **ZEN** (unlimited mistakes).
- **Precision Controls:** Unlimited Undo/Redo (`Ctrl+Z` / `Ctrl+Y`), Pencil Marks / Notes (`Space` or `N`) with automatic peer pruning, and Erase (`Backspace` / `Delete`).

### Mode B: Roguelike Deckbuilder ("Run Mode")
- **5-Stage Ascension Ladder:** Escalating puzzle difficulty paired with unique **Boss Constraints**:
  1. **Stage 1 — Standard Protocol:** Warm-up stage.
  2. **Stage 2 — Fog of War:** Two 3×3 sectors hide their given clues until you solve 3 adjacent border cells.
  3. **Stage 3 — Heavy Ink:** Automatic pencil-mark pruning is disabled.
  4. **Stage 4 — Fragile Focus:** Placing a duplicate digit in a row locks that row for 15 seconds.
  5. **Stage 5 — The Architect:** Combines Fog of War and No Auto-Pruning.
- **Tactical Resource Loop:**
  - **Focus (HP):** Starts at `3/3`. Wrong digits cost `1 Focus`.
  - **Energy (AP) & Shards:** Completing any Row, Column, or 3×3 Box triggers a completion ripple, restores `+1 Energy`, and awards **Shards** multiplied by your Combo.
  - **Cycle Hand:** Spend `1 Focus` to discard your hand and draw 4 fresh cards.
- **12-Card Pool & Draft Shop:** Includes *Pinpoint*, *Pencil Surge*, *Digit Radar*, *Second Wind*, *Row Scan*, *Naked Single*, *Clarity*, *Echo*, *Box Lock*, *Overclock*, *Scry*, and *Purge*. Between stages 1–4, visit the **Draft Shop** to pick reward cards, buy cards or passive **Relics**, heal Focus, or thin your deck.

### Interface, Themes & Accessibility
- **Light & Dark Mode Toggle:** Smooth `250ms` transitions across both Classic (*Archival Paper* / *Midnight Ink*) and Run Mode (*Obsidian Vault* / *Daylight Vault*).
- **Interactive Product Tour & Guide:** First-run spotlight tour (replayable anytime) and a detailed **How to Play** modal documenting every button and section.
- **Responsive Mobile Support:** Touch-friendly 9×9 grid, compact numpad with remaining-digit badges, and a dedicated **Show Draw Pile** button/drawer on mobile screens.
- **Synthesized Web Audio:** Lightweight Web Audio API sound effects with a header mute toggle.

---

## Tech Stack
- **React 19** + **TypeScript** + **Vite**
- **Tailwind CSS v4** + CSS Custom Properties
- **Zustand** for atomic state management & `localStorage` persistence
- **Lucide React** icons

---

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Type-check and build for production
npm run build
```

## Keyboard Shortcuts
- **Arrow Keys / WASD:** Move cell selection
- **1–9:** Place digit (or toggle candidate in Notes mode)
- **Space / N:** Toggle Pencil Marks (Notes)
- **Backspace / Delete:** Erase cell value or notes
- **Ctrl+Z / Ctrl+Y:** Undo / Redo (Classic Mode)
- **Esc:** Cancel card targeting or clear selection
