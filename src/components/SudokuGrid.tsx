import React from 'react';
import { EyeOff, Lock, Play } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { CARD_DEFINITIONS } from '../engine/roguelikeData';
import { Digit } from '../types/game';

const MINI_DIGITS: Digit[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];

export const SudokuGrid: React.FC = () => {
  const mode = useGameStore((s) => s.mode);
  const isPaused = useGameStore((s) => s.isPaused);
  const togglePause = useGameStore((s) => s.togglePause);
  const cells = useGameStore((s) => (s.mode === 'classic' ? s.classicCells : s.runCells));
  const selectedCell = useGameStore((s) => s.selectedCell);
  const setSelectedCell = useGameStore((s) => s.setSelectedCell);
  const ripplingCells = useGameStore((s) => s.ripplingCells);
  const radarHighlightCells = useGameStore((s) => s.radarHighlightCells);
  const lockedRows = useGameStore((s) => s.lockedRows);
  const activeCardUid = useGameStore((s) => s.activeCardUid);
  const echoPending = useGameStore((s) => s.echoPending);
  const lastPlayedCardId = useGameStore((s) => s.lastPlayedCardId);
  const hand = useGameStore((s) => s.hand);
  const executeTargetedCell = useGameStore((s) => s.executeTargetedCell);

  if (cells.length !== 81) return null;

  const selectedObj = selectedCell !== null ? cells[selectedCell] : null;
  const selectedValue = selectedObj && !selectedObj.isFogged ? selectedObj.value : null;

  // Determine if a cell-targeting card is currently active
  let targetingType: string | null = null;
  if (mode === 'roguelike') {
    if (echoPending && lastPlayedCardId) {
      targetingType = CARD_DEFINITIONS[lastPlayedCardId].targetType;
    } else if (activeCardUid) {
      const c = hand.find((h) => h.uid === activeCardUid);
      if (c) targetingType = CARD_DEFINITIONS[c.cardId].targetType;
    }
  }

  const isCellTargeting =
    targetingType === 'empty_cell' || targetingType === 'box' || targetingType === 'line';

  const now = Date.now();

  return (
    <div data-tour="sudoku-grid" className="relative select-none">
      <div
        className="w-[min(94vw,440px)] sm:w-[min(90vw,460px)] aspect-square grid grid-cols-9 grid-rows-9 rounded-sm overflow-hidden shadow-md"
        style={{
          border: '2.5px solid var(--border-outer)',
          backgroundColor: 'var(--bg-grid)',
        }}
      >
        {cells.map((cell) => {
          const isSelected = selectedCell === cell.index;
          const isPeer =
            selectedObj !== null &&
            !isSelected &&
            (cell.row === selectedObj.row ||
              cell.col === selectedObj.col ||
              cell.box === selectedObj.box);
          const isMatch =
            selectedValue !== null &&
            !cell.isFogged &&
            cell.value === selectedValue &&
            !isSelected;
          const isRippling = ripplingCells.includes(cell.index);
          const isRadar = mode === 'roguelike' && radarHighlightCells.includes(cell.index);
          const isRowLocked =
            mode === 'roguelike' &&
            lockedRows[cell.row] !== undefined &&
            lockedRows[cell.row] > now;

          const isValidTarget =
            isCellTargeting &&
            (targetingType === 'empty_cell' ? cell.value === null : true);

          // Border hierarchy
          const borderRight =
            cell.col === 8
              ? 'none'
              : cell.col % 3 === 2
              ? '2px solid var(--border-box)'
              : '1px solid var(--border-cell)';
          const borderBottom =
            cell.row === 8
              ? 'none'
              : cell.row % 3 === 2
              ? '2px solid var(--border-box)'
              : '1px solid var(--border-cell)';

          let bg = 'var(--bg-grid)';
          if (!isPaused) {
            if (cell.isError) bg = 'var(--bg-error)';
            else if (isSelected) bg = 'var(--bg-selected)';
            else if (isMatch) bg = 'var(--bg-match)';
            else if (isPeer) bg = 'var(--bg-peer)';
          }

          return (
            <button
              key={cell.index}
              type="button"
              disabled={isPaused}
              onClick={() => {
                if (isPaused) return;
                if (isCellTargeting) {
                  executeTargetedCell(cell.index);
                } else {
                  setSelectedCell(cell.index);
                }
              }}
              className={`relative flex items-center justify-center focus:outline-none transition-colors duration-100 ${
                isPaused ? 'cursor-default' : 'cursor-pointer'
              } ${isRippling && !isPaused ? 'cell-ripple' : ''}`}
              style={{
                backgroundColor: bg,
                borderRight,
                borderBottom,
                outline:
                  !isPaused && isValidTarget
                    ? '2px dashed #F59E0B'
                    : !isPaused && isRadar
                    ? '2px solid #F59E0B'
                    : undefined,
                outlineOffset: !isPaused && (isValidTarget || isRadar) ? '-3px' : undefined,
              }}
            >
              {isPaused ? null : (
                <>
                  {/* Row lock indicator */}
                  {isRowLocked && (
                    <div className="absolute inset-0 bg-rose-500/15 pointer-events-none flex items-start justify-end p-0.5">
                      <Lock className="w-2.5 h-2.5 text-rose-400" />
                    </div>
                  )}

                  {/* Fogged Given Cell */}
                  {cell.isFogged ? (
                    <div className="flex flex-col items-center justify-center opacity-55">
                      <EyeOff className="w-4 h-4 text-slate-400" />
                    </div>
                  ) : cell.value !== null ? (
                    <span
                      className="font-mono-num text-lg sm:text-2xl leading-none"
                      style={{
                        fontWeight: cell.isGiven ? 700 : 500,
                        color: cell.isError
                          ? 'var(--color-error)'
                          : cell.isGiven
                          ? 'var(--text-given)'
                          : 'var(--text-user)',
                      }}
                    >
                      {cell.value}
                    </span>
                  ) : cell.notes.length > 0 ? (
                    <div className="grid grid-cols-3 grid-rows-3 w-full h-full p-0.5 pointer-events-none">
                      {MINI_DIGITS.map((d) => (
                        <span
                          key={d}
                          className="flex items-center justify-center font-mono-num text-[8px] sm:text-[10px] leading-none font-medium"
                          style={{
                            color: 'var(--text-note)',
                            opacity: cell.notes.includes(d) ? 1 : 0,
                          }}
                        >
                          {d}
                        </span>
                      ))}
                    </div>
                  ) : null}

                  {/* Scry Parity Hint */}
                  {mode === 'roguelike' && cell.value === null && cell.parityHint && (
                    <span
                      className={`absolute top-0.5 left-0.5 text-[8px] font-mono-num font-bold px-1 rounded ${
                        cell.parityHint === 'EVEN'
                          ? 'bg-sky-500/25 text-sky-300'
                          : 'bg-amber-500/25 text-amber-300'
                      }`}
                    >
                      {cell.parityHint === 'EVEN' ? 'E' : 'O'}
                    </span>
                  )}
                </>
              )}
            </button>
          );
        })}
      </div>

      {/* Paused Overlay */}
      {isPaused && (
        <div
          className="absolute inset-0 rounded-sm flex flex-col items-center justify-center gap-3 backdrop-blur-[2px]"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.25)' }}
        >
          <span
            className="px-3 py-1 rounded-full text-xs font-mono-num font-bold uppercase tracking-widest border shadow-sm"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-ui)',
              color: 'var(--text-primary)',
            }}
          >
            Game Paused
          </span>
          <button
            onClick={togglePause}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-lg cursor-pointer transition"
          >
            <Play className="w-4 h-4 fill-white" />
            <span>Resume</span>
          </button>
        </div>
      )}
    </div>
  );
};
