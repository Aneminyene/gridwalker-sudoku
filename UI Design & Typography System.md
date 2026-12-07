# UI Design & Typography System: **GRIDWALKER**
**Aesthetic Direction:** *"Tactile Swiss Print meets Modern Tactical Card Game."*
The interface bridges two distinct moods using a unified spatial layout: a warm, low-glare editorial paper aesthetic for **Classic Mode**, and a high-contrast obsidian-and-amber tactical aesthetic for **Roguelike Run Mode**.

---

## 1. Typography System

### Font Pairings (Google Fonts / Self-Hosted WOFF2)
1. **Grid Digits & Numeric HUD — `JetBrains Mono` (or `IBM Plex Mono`)**
   * **Why:** True monospaced figures (`tabular-nums`) guarantee zero horizontal jitter when toggling between single digits and 3x3 micro-grids of pencil marks. Distinct glyph shapes prevent `1`/`7` or `6`/`8` confusion during speed-solving.
   * **Weights:** `400` (Pencil marks), `500` (User-entered digits), `700` (Given clues & Card costs).
2. **UI Controls, Card Text & Headings — `Plus Jakarta Sans` (or `Inter`)**
   * **Why:** Clean geometric humanist sans-serif with generous x-height, making small card descriptions effortless to scan in a 4-card hand.
   * **Weights:** `500` (Labels/Buttons), `600` (Card Titles), `700` (Stage Headers).
3. **Editorial / Mode Display Accent — `Instrument Serif` (Optional for Classic Header)**
   * **Why:** Gives Classic Mode a refined, NYT-inspired print newspaper authority without affecting gameplay legibility.

### Type Scale & Hierarchy
| Token | Font Family | Size (Desktop / Mobile) | Weight | Line Height | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `--type-display` | `Instrument Serif` | `32px` / `24px` | `400` | `1.1` | Game Title & Stage Banner |
| `--type-cell-main` | `JetBrains Mono` | `26px` / `20px` | `500` / `700` | `1.0` | Primary 9x9 cell digits |
| `--type-cell-note` | `JetBrains Mono` | `10px` / `8px` | `500` | `1.0` | 3x3 mini pencil marks inside cell |
| `--type-card-title`| `Plus Jakarta Sans`| `14px` / `13px` | `700` | `1.2` | Modifier card header |
| `--type-card-body` | `Plus Jakarta Sans`| `12px` / `11px` | `400` | `1.35` | Card effect description |
| `--type-hud-stat` | `JetBrains Mono` | `16px` / `14px` | `700` | `1.0` | Timer, Energy (`3/3`), Focus, Shards |

---

## 2. Dual-Theme Color Palette

The application uses semantic CSS custom properties so switching between **Classic Mode** and **Roguelike Mode** smoothly transitions the entire atmosphere in `250ms`.

### Theme A: Classic Mode ("Archival Paper")
* **Canvas Background (`--bg-app`):** `#F7F5F0` (Warm alabaster paper—eliminates eye strain)
* **Grid Surface (`--bg-grid`):** `#FFFFFF` (Crisp white cell interior)
* **Primary Ink / Given Clues (`--text-given`):** `#18181B` (Deep charcoal)
* **User-Entered Digits (`--text-user`):** `#2563EB` (Fountain-pen cobalt blue—instant visual separation from given clues)
* **Pencil Marks (`--text-note`):** `#64748B` (Muted slate)
* **Active Cell Highlight (`--bg-selected`):** `#DBEAFE` (Soft sky tint)
* **Peer Highlight (Row/Col/Box) (`--bg-peer`):** `#F1F5F9` (Subtle cool gray)
* **Matching Digit Highlight (`--bg-match`):** `#BFDBFE` (Highlights all other instances of the selected number)
* **Error State (`--color-error`):** `#DC2626` (Crimson text + `#FEE2E2` cell fill)

### Theme B: Roguelike Mode ("Obsidian Vault")
* **Canvas Background (`--bg-app`):** `#0E1015` (Deep slate-obsidian)
* **Grid Surface (`--bg-grid`):** `#161922` (Elevated dark surface)
* **Primary Ink / Given Clues (`--text-given`):** `#F8FAFC` (Crisp off-white)
* **User-Entered Digits (`--text-user`):** `#38BDF8` (Luminous cyan)
* **Pencil Marks (`--text-note`):** `#64748B` (Subdued steel)
* **Active Cell Highlight (`--bg-selected`):** `rgba(56, 189, 248, 0.22)`
* **Peer Highlight (`--bg-peer`):** `#1E222E`
* **Matching Digit Highlight (`--bg-match`):** `rgba(56, 189, 248, 0.35)`
* **Accent / Energy (`--color-energy`):** `#F59E0B` (Warm amber gold)
* **Focus / Health (`--color-focus`):** `#F43F5E` (Ruby rose)
* **Card Rarity Borders:**
  * *Common:* `#475569` (Steel)
  * *Uncommon:* `#0EA5E9` (Cobalt)
  * *Rare:* `#F59E0B` (Gold)

---

## 3. Spatial Layout & Wireframe Architecture

### Desktop Layout (`1280px+`)
```text
+-----------------------------------------------------------------------+
|  [GRIDWALKER]        ( Classic Mode  |  Roguelike Run )      [⚙] [?]  |
+-----------------------------------------------------------------------+
|                                                                       |
|   [Stage 2: Fog of War]   Focus: ♥ ♥ ♥   Energy: ⚡ 3/3   Shards: ◈ 14 |
|                                                                       |
|          +-------+-------+-------+       +-------------------------+  |
|          | 5 3 . | . 7 . | . . . |       |    NUMBER PAD (1–9)     |  |
|          | 6 . . | 1 9 5 | . . . |       |   [ 1 ] [ 2 ] [ 3 ]     |  |
|          | . 9 8 | . . . | . 6 . |       |   [ 4 ] [ 5 ] [ 6 ]     |  |
|          +-------+-------+-------+       |   [ 7 ] [ 8 ] [ 9 ]     |  |
|          | 8 . . | . 6 . | . . 3 |       +-------------------------+  |
|          | 4 . . | 8 . 3 | . . 1 |       | [Undo] [Erase] [Notes]  |  |
|          | 7 . . | . 2 . | . . 6 |       +-------------------------+  |
|          +-------+-------+-------+       | ACTIVE RELICS:          |  |
|          | . 6 . | . . . | 2 8 . |       | [🔍 Lens] [⚡ Dynamo]    |  |
|          | . . . | 4 1 9 | . . 5 |       +-------------------------+  |
|          | . . . | . 8 . | . 7 9 |                                    |
|          +-------+-------+-------+                                    |
|                                                                       |
|   [Draw: 8]   +----------+ +----------+ +----------+ +----------+     |
|               | [1⚡]    | | [1⚡]    | | [0⚡]    | | [2⚡]    |     |
|               | Pinpoint | | Clarity  | | Naked    | | Row Scan |     |
|               |          | |          | | Single   | |          |     |
|               +----------+ +----------+ +----------+ +----------+     |
+-----------------------------------------------------------------------+
```
*(Note: In **Classic Mode**, the bottom Card Hand and top Focus/Energy bars smoothly collapse, centering the 9x9 grid and Numpad cleanly.)*

### Mobile Responsive Layout (`< 768px`)
* **Top Bar (`48px`):** Compact mode pill switcher + Focus hearts & Energy counter.
* **The 9x9 Grid (`100vw - 24px`):** Square aspect ratio (`aspect-square`), maximizing touch target size (~`40px` per cell).
* **Compact Card Strip (Roguelike Mode):** Horizontal scrollable/fanning dock of 4 mini-cards (`height: 96px`) directly beneath the grid. Tapping a card expands it slightly and prompts you to tap a target cell/row on the grid (with a clear `"Cancel"` pill).
* **Bottom Numpad (`56px`):** Single-row `1` through `9` buttons with remaining count badges underneath each digit (e.g., showing `3` left to place) + `Notes` and `Undo` icons.

---

## 4. Grid Geometry & Micro-Interactions

### Border Hierarchy (Crucial for Sudoku Readability)
* **Outer Grid Border:** `2.5px solid` (`#18181B` in Classic / `#94A3B8` in Roguelike)
* **3x3 Box Dividers:** `2px solid` (Same high-contrast stroke as outer border)
* **Internal Cell Borders:** `1px solid` (`#E2E8F0` in Classic / `#262B38` in Roguelike)

### Key Micro-Interactions
1. **Line / Box Completion Wave:** When the 9th digit of a row, column, or 3x3 box is placed correctly, trigger a `350ms` sequential ripple highlight across those 9 cells—visually reinforcing the `+1 Energy` and `+Shards` payout in Roguelike mode.
2. **Card Targeting Flow:**
   * *Global Cards* (e.g., **Clarity**, **Naked Single**): Drag upward or double-tap to cast immediately.
   * *Targeted Cards* (e.g., **Pinpoint**, **Row Scan**): Clicking the card highlights valid target cells/rows on the grid with a dashed amber outline (`2px dashed #F59E0B`). Clicking a target cell executes the card; pressing `Esc` or right-clicking cancels.
3. **Digit Completion State:** Once all nine instances of a digit (e.g., all nine `7`s) are validly placed on the grid, fade its Numpad button to `35%` opacity so the player no longer wastes mental energy scanning for that number.