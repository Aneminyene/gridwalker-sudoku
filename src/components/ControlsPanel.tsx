import React from 'react';
import { Undo2, Redo2, Eraser, Pencil, RefreshCw, X, Lightbulb, Pause, Play } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { CARD_DEFINITIONS, RELIC_DEFINITIONS } from '../engine/roguelikeData';
import { Digit } from '../types/game';

const DIGITS: Digit[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];

export const ControlsPanel: React.FC = () => {
  const mode = useGameStore((s) => s.mode);
  const isPaused = useGameStore((s) => s.isPaused);
  const togglePause = useGameStore((s) => s.togglePause);
  const cells = useGameStore((s) => (s.mode === 'classic' ? s.classicCells : s.runCells));
  const notesMode = useGameStore((s) => s.notesMode);
  const toggleNotesMode = useGameStore((s) => s.toggleNotesMode);

  // Classic
  const classicInputDigit = useGameStore((s) => s.classicInputDigit);
  const classicErase = useGameStore((s) => s.classicErase);
  const classicUndo = useGameStore((s) => s.classicUndo);
  const classicRedoAction = useGameStore((s) => s.classicRedoAction);
  const classicHint = useGameStore((s) => s.classicHint);
  const classicHintsUsed = useGameStore((s) => s.classicHintsUsed);
  const canUndo = useGameStore((s) => s.classicHistory.length > 0);
  const canRedo = useGameStore((s) => s.classicRedo.length > 0);

  // Roguelike
  const runInputDigit = useGameStore((s) => s.runInputDigit);
  const runErase = useGameStore((s) => s.runErase);
  const redrawHand = useGameStore((s) => s.redrawHand);
  const focus = useGameStore((s) => s.focus);
  const relics = useGameStore((s) => s.relics);
  const activeCardUid = useGameStore((s) => s.activeCardUid);
  const echoPending = useGameStore((s) => s.echoPending);
  const lastPlayedCardId = useGameStore((s) => s.lastPlayedCardId);
  const hand = useGameStore((s) => s.hand);
  const lineTargetAxis = useGameStore((s) => s.lineTargetAxis);
  const setLineTargetAxis = useGameStore((s) => s.setLineTargetAxis);
  const executeDigitRadar = useGameStore((s) => s.executeDigitRadar);
  const cancelCardTargeting = useGameStore((s) => s.cancelCardTargeting);

  const selectedCell = useGameStore((s) => s.selectedCell);
  const selectedObj = selectedCell !== null ? cells[selectedCell] : null;
  const selectedValue = selectedObj && !selectedObj.isFogged ? selectedObj.value : null;

  // Count remaining instances for each digit 1..9 (matching visible non-error placements)
  const remainingCounts: Record<number, number> = {};
  for (const d of DIGITS) {
    const placedCount = cells.filter(
      (c) => !c.isFogged && !c.isError && c.value === d
    ).length;
    remainingCounts[d] = Math.max(0, 9 - placedCount);
  }

  // Check if Digit Radar or Row Scan targeting is active
  let activeCardId = null;
  if (mode === 'roguelike') {
    if (echoPending && lastPlayedCardId) {
      activeCardId = lastPlayedCardId;
    } else if (activeCardUid) {
      const c = hand.find((h) => h.uid === activeCardUid);
      if (c) activeCardId = c.cardId;
    }
  }

  const isDigitRadar = activeCardId === 'digit_radar';
  const isRowScan = activeCardId === 'row_scan';

  const handleDigitClick = (d: Digit) => {
    if (mode === 'classic') {
      classicInputDigit(d);
    } else if (isDigitRadar) {
      executeDigitRadar(d);
    } else {
      runInputDigit(d);
    }
  };

  return (
    <div className="w-full max-w-[min(94vw,440px)] sm:max-w-[min(90vw,460px)] lg:w-[280px] flex flex-col gap-3">
      {/* Contextual Targeting Banner */}
      {mode === 'roguelike' && activeCardId && (
        <div className="p-2.5 rounded-lg border border-amber-500/50 bg-amber-500/10 text-amber-300 text-xs flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold">
              Targeting: {CARD_DEFINITIONS[activeCardId].name}
            </span>
            <button
              onClick={cancelCardTargeting}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
            >
              <X className="w-3 h-3" /> Cancel
            </button>
          </div>
          {isDigitRadar && (
            <p className="opacity-90">Tap any digit (1–9) below to highlight its cells.</p>
          )}
          {isRowScan && (
            <div className="flex items-center justify-between gap-2">
              <span className="opacity-90">Scan axis:</span>
              <div className="flex rounded overflow-hidden border border-amber-500/40">
                <button
                  onClick={() => setLineTargetAxis('row')}
                  className={`px-2 py-0.5 cursor-pointer ${
                    lineTargetAxis === 'row' ? 'bg-amber-500 text-slate-950 font-semibold' : ''
                  }`}
                >
                  Row
                </button>
                <button
                  onClick={() => setLineTargetAxis('col')}
                  className={`px-2 py-0.5 cursor-pointer ${
                    lineTargetAxis === 'col' ? 'bg-amber-500 text-slate-950 font-semibold' : ''
                  }`}
                >
                  Col
                </button>
              </div>
            </div>
          )}
          {activeCardId === 'purge' && (
            <p className="opacity-90">Click another card in your hand to exhaust it.</p>
          )}
          {!isDigitRadar && activeCardId !== 'purge' && (
            <p className="opacity-90">Click a highlighted cell on the grid.</p>
          )}
        </div>
      )}

      {/* Pause / Resume Button Above Number Pad */}
      <button
        onClick={togglePause}
        className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg border text-xs font-semibold transition cursor-pointer hover:brightness-95"
        style={{
          borderColor: isPaused ? 'var(--color-accent)' : 'var(--border-ui)',
          backgroundColor: isPaused ? 'var(--bg-selected)' : 'var(--bg-surface)',
          color: 'var(--text-primary)',
        }}
        title={isPaused ? 'Resume game and timer' : 'Pause timer and hide board numbers'}
      >
        {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
        <span>{isPaused ? 'Resume Game' : 'Pause Game'}</span>
      </button>

      {/* Number Pad */}
      <div data-tour="numpad" className="grid grid-cols-9 lg:grid-cols-3 gap-1 sm:gap-2">
        {DIGITS.map((d) => {
          const left = remainingCounts[d];
          const isDone = left === 0 && !isDigitRadar;
          const isMatched = selectedValue === d;
          return (
            <button
              key={d}
              onClick={() => handleDigitClick(d)}
              className="flex items-center justify-center py-2.5 sm:py-3 lg:py-3.5 rounded-lg border transition cursor-pointer hover:brightness-95 active:scale-95"
              style={{
                borderColor: isDigitRadar
                  ? '#F59E0B'
                  : isMatched
                  ? 'var(--color-accent)'
                  : 'var(--border-ui)',
                backgroundColor: isMatched ? 'var(--bg-selected)' : 'var(--bg-surface)',
                opacity: isDone ? 0.35 : 1,
              }}
              title={isDone ? `All 9 ${d}s placed` : `Place ${d} (${left} left)`}
            >
              <span className="font-mono-num text-lg sm:text-xl font-semibold leading-none">
                {d}
              </span>
            </button>
          );
        })}
      </div>

      {/* Action Buttons */}
      <div data-tour="notes-erase" className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-1.5 sm:gap-2">
        {mode === 'classic' && (
          <>
            <button
              onClick={classicUndo}
              disabled={!canUndo}
              className="flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg border text-xs font-medium transition cursor-pointer disabled:opacity-35"
              style={{
                borderColor: 'var(--border-ui)',
                backgroundColor: 'var(--bg-surface)',
              }}
            >
              <Undo2 className="w-4 h-4" />
              <span>Undo</span>
            </button>
            <button
              onClick={classicRedoAction}
              disabled={!canRedo}
              className="flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg border text-xs font-medium transition cursor-pointer disabled:opacity-35"
              style={{
                borderColor: 'var(--border-ui)',
                backgroundColor: 'var(--bg-surface)',
              }}
            >
              <Redo2 className="w-4 h-4" />
              <span>Redo</span>
            </button>
          </>
        )}

        <button
          onClick={mode === 'classic' ? classicErase : runErase}
          className="flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg border text-xs font-medium transition cursor-pointer hover:brightness-95"
          style={{
            borderColor: 'var(--border-ui)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          <Eraser className="w-4 h-4" />
          <span>Erase</span>
        </button>

        <button
          onClick={toggleNotesMode}
          className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg border text-xs font-medium transition cursor-pointer ${
            notesMode ? 'ring-2 ring-sky-500' : ''
          }`}
          style={{
            borderColor: notesMode ? 'var(--color-accent)' : 'var(--border-ui)',
            backgroundColor: notesMode ? 'var(--bg-selected)' : 'var(--bg-surface)',
          }}
          title="Toggle Pencil Marks (N or Space)"
        >
          <Pencil className="w-4 h-4" />
          <span>Notes {notesMode ? 'ON' : 'OFF'}</span>
        </button>

        {mode === 'classic' && (
          <button
            onClick={classicHint}
            disabled={classicHintsUsed >= 3 || isPaused}
            className="col-span-2 sm:col-span-4 lg:col-span-2 flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg border text-xs font-medium transition cursor-pointer hover:brightness-95 disabled:opacity-35"
            style={{
              borderColor: 'var(--border-ui)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--color-energy)',
            }}
            title="Apply a logical Sudoku technique (max 3 per round)"
          >
            <Lightbulb className="w-4 h-4" />
            <span>Logic Hint ({Math.max(0, 3 - classicHintsUsed)}/3)</span>
          </button>
        )}

        {mode === 'roguelike' && (
          <button
            onClick={redrawHand}
            disabled={focus <= 1}
            className="col-span-2 flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg border border-rose-500/40 bg-rose-500/10 text-xs font-medium transition cursor-pointer hover:bg-rose-500/20 disabled:opacity-35"
            style={{ color: 'var(--color-focus)' }}
            title="Spend 1 Focus to discard hand and draw 4 fresh cards"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Cycle Hand (-1 ♥)</span>
          </button>
        )}
      </div>

      {/* Active Relics in Roguelike */}
      {mode === 'roguelike' && (
        <div
          className="p-3 rounded-lg border text-xs"
          style={{
            borderColor: 'var(--border-ui)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          <div className="font-semibold uppercase tracking-wider text-[10px] mb-2 opacity-60">
            Active Relics ({relics.length})
          </div>
          {relics.length === 0 ? (
            <p className="opacity-50 text-xs">None yet — visit the Draft Shop after Stage 1.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {relics.map((rId) => {
                const relic = RELIC_DEFINITIONS[rId];
                return (
                  <span
                    key={rId}
                    title={relic.description}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded border"
                    style={{
                      backgroundColor: 'var(--bg-app)',
                      borderColor: 'var(--border-ui)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <span>{relic.icon}</span>
                    <span className="font-medium">{relic.name}</span>
                  </span>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
