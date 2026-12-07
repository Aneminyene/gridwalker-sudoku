import React from 'react';
import { Trophy, Skull, ArrowRight, Play, X, Sparkles, Compass, AlertTriangle } from 'lucide-react';
import { useGameStore } from '../store/gameStore';

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const Modals: React.FC = () => {
  const mode = useGameStore((s) => s.mode);
  const showHelp = useGameStore((s) => s.showHelp);
  const setShowHelp = useGameStore((s) => s.setShowHelp);
  const startTour = useGameStore((s) => s.startTour);

  // Classic
  const classicStatus = useGameStore((s) => s.classicStatus);
  const classicDifficulty = useGameStore((s) => s.classicDifficulty);
  const classicTimer = useGameStore((s) => s.classicTimer);
  const classicStats = useGameStore((s) => s.classicStats);
  const nextClassicRound = useGameStore((s) => s.nextClassicRound);
  const pendingDifficulty = useGameStore((s) => s.pendingDifficulty);
  const confirmClassicDifficulty = useGameStore((s) => s.confirmClassicDifficulty);
  const cancelClassicDifficulty = useGameStore((s) => s.cancelClassicDifficulty);

  // Roguelike
  const runStatus = useGameStore((s) => s.runStatus);
  const stage = useGameStore((s) => s.stage);
  const shards = useGameStore((s) => s.shards);
  const runTimer = useGameStore((s) => s.runTimer);
  const relics = useGameStore((s) => s.relics);
  const startNewRun = useGameStore((s) => s.startNewRun);

  return (
    <>
      {/* Classic Win / Loss Modal -> Next Round */}
      {mode === 'classic' && (classicStatus === 'won' || classicStatus === 'lost') && (
        <div className="fixed inset-0 z-40 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className="w-full max-w-sm rounded-2xl p-6 shadow-2xl border text-center"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-ui)',
              color: 'var(--text-primary)',
            }}
          >
            <div
              className="mx-auto w-12 h-12 rounded-full flex items-center justify-center mb-3"
              style={{ backgroundColor: 'var(--bg-app)' }}
            >
              {classicStatus === 'won' ? (
                <Trophy className="w-6 h-6 text-amber-500" />
              ) : (
                <Skull className="w-6 h-6 text-red-500" />
              )}
            </div>

            <h2 className="font-editorial text-3xl">
              {classicStatus === 'won'
                ? `Round #${classicStats.round} Complete`
                : `Round #${classicStats.round} Failed`}
            </h2>
            <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
              {classicStatus === 'won'
                ? 'Every digit locked in with precision.'
                : 'You reached 3 mistakes in Strict mode.'}
            </p>

            <div
              className="grid grid-cols-3 gap-2 my-5 p-3 rounded-xl border font-mono-num text-xs"
              style={{
                backgroundColor: 'var(--bg-app)',
                borderColor: 'var(--border-ui)',
              }}
            >
              <div>
                <div className="uppercase text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                  Time
                </div>
                <div className="font-bold text-sm mt-0.5">{formatTime(classicTimer)}</div>
              </div>
              <div>
                <div className="uppercase text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                  Difficulty
                </div>
                <div className="font-bold text-sm mt-0.5 capitalize">{classicDifficulty}</div>
              </div>
              <div>
                <div className="uppercase text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                  Streak
                </div>
                <div className="font-bold text-sm mt-0.5">{classicStats.streak}</div>
              </div>
            </div>

            <button
              onClick={nextClassicRound}
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition shadow-sm"
            >
              <span>Next Round (#{classicStats.round + 1})</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Roguelike Idle Screen */}
      {mode === 'roguelike' && runStatus === 'idle' && (
        <div
          className="my-8 max-w-lg mx-auto p-6 sm:p-8 rounded-2xl border text-center shadow-2xl"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-ui)',
            color: 'var(--text-primary)',
          }}
        >
          <div className="mx-auto w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center mb-4">
            <Sparkles className="w-6 h-6 text-amber-500" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Ascension Run Mode
          </h2>
          <p className="text-sm mt-2 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Conquer 5 escalating Sudoku stages with unique Boss Constraints. Complete rows,
            columns, and 3x3 boxes to generate Energy &amp; Shards, play tactical cards from your
            deck, and draft Relics between stages.
          </p>
          <button
            onClick={startNewRun}
            className="mt-6 px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm inline-flex items-center gap-2 cursor-pointer transition"
          >
            <Play className="w-4 h-4 fill-slate-950" />
            <span>Start New Run</span>
          </button>
        </div>
      )}

      {/* Roguelike Victory / Defeat Modal */}
      {mode === 'roguelike' && (runStatus === 'won' || runStatus === 'lost') && (
        <div className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className="w-full max-w-sm rounded-2xl p-6 shadow-2xl border text-center"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-ui)',
              color: 'var(--text-primary)',
            }}
          >
            <div
              className="mx-auto w-12 h-12 rounded-full flex items-center justify-center mb-3"
              style={{ backgroundColor: 'var(--bg-app)' }}
            >
              {runStatus === 'won' ? (
                <Trophy className="w-6 h-6 text-amber-500" />
              ) : (
                <Skull className="w-6 h-6 text-rose-500" />
              )}
            </div>
            <h2 className="text-2xl font-bold">
              {runStatus === 'won' ? 'Ascension Complete!' : 'Focus Shattered'}
            </h2>
            <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
              {runStatus === 'won'
                ? 'You defeated The Architect and cleared all 5 stages.'
                : `Defeated on Stage ${stage} of 5.`}
            </p>

            <div
              className="grid grid-cols-3 gap-2 my-5 p-3 rounded-xl border font-mono-num text-xs"
              style={{
                backgroundColor: 'var(--bg-app)',
                borderColor: 'var(--border-ui)',
              }}
            >
              <div>
                <div className="uppercase text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                  Stage
                </div>
                <div className="font-bold text-sm mt-0.5">{stage}/5</div>
              </div>
              <div>
                <div className="uppercase text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                  Shards
                </div>
                <div className="font-bold text-sm mt-0.5 text-sky-500">{shards}</div>
              </div>
              <div>
                <div className="uppercase text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                  Relics
                </div>
                <div className="font-bold text-sm mt-0.5">{relics.length}</div>
              </div>
            </div>

            <div className="text-xs mb-4 font-mono-num" style={{ color: 'var(--text-secondary)' }}>
              Run Time: {formatTime(runTimer)}
            </div>

            <button
              onClick={startNewRun}
              className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition"
            >
              <Play className="w-4 h-4 fill-slate-950" />
              <span>Start New Run</span>
            </button>
          </div>
        </div>
      )}

      {/* Difficulty Switch Confirmation Modal */}
      {pendingDifficulty && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className="w-full max-w-sm rounded-2xl p-6 shadow-2xl border text-center"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-ui)',
              color: 'var(--text-primary)',
            }}
          >
            <div className="mx-auto w-12 h-12 rounded-full bg-amber-500/15 border border-amber-500/40 flex items-center justify-center mb-3">
              <AlertTriangle className="w-6 h-6 text-amber-500" />
            </div>
            <h2 className="text-lg font-bold">
              Switch to <span className="capitalize">{pendingDifficulty}</span>?
            </h2>
            <p className="text-xs sm:text-sm mt-1.5" style={{ color: 'var(--text-secondary)' }}>
              Your current progress will be lost and a new game will start.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                onClick={cancelClassicDifficulty}
                className="py-2.5 px-4 rounded-xl border text-xs sm:text-sm font-semibold cursor-pointer hover:opacity-80 transition"
                style={{
                  borderColor: 'var(--border-ui)',
                  backgroundColor: 'var(--bg-app)',
                }}
              >
                Cancel
              </button>
              <button
                onClick={confirmClassicDifficulty}
                className="py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold cursor-pointer transition"
              >
                Start New Game
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Comprehensive How to Play Modal */}
      {showHelp && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className="w-full max-w-2xl rounded-2xl p-5 sm:p-6 shadow-2xl border max-h-[88vh] overflow-y-auto"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-ui)',
              color: 'var(--text-primary)',
            }}
          >
            <div
              className="flex items-center justify-between pb-3 border-b"
              style={{ borderColor: 'var(--border-ui)' }}
            >
              <h2 className="text-lg sm:text-xl font-bold">How to Play GRIDWALKER</h2>
              <div className="flex items-center gap-2">
                <button
                  onClick={startTour}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Replay Tour</span>
                </button>
                <button
                  onClick={() => setShowHelp(false)}
                  className="p-1 rounded hover:opacity-70 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="mt-4 space-y-5 text-xs sm:text-sm leading-relaxed">
              {/* Core Sudoku Rules & Solving Techniques */}
              <section
                className="p-3.5 rounded-xl border"
                style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-ui)' }}
              >
                <h3 className="font-bold text-sm sm:text-base mb-1.5">Core 9×9 Sudoku Rules</h3>
                <ul className="list-disc pl-5 space-y-1" style={{ color: 'var(--text-secondary)' }}>
                  <li><strong>Rows:</strong> Each of the 9 horizontal rows must contain <strong>1 through 9</strong> with no repeats.</li>
                  <li><strong>Columns:</strong> Each of the 9 vertical columns must contain <strong>1 through 9</strong> with no repeats.</li>
                  <li><strong>3×3 Boxes:</strong> Each of the 9 outlined 3×3 blocks must contain <strong>1 through 9</strong> with no repeats.</li>
                  <li><strong>Givens &amp; Uniqueness:</strong> Puzzles start with given clues and have a <strong>single valid solution</strong> found through logic rather than guessing.</li>
                </ul>

                <h4 className="font-bold text-xs sm:text-sm mt-3 mb-1">How to Start Solving</h4>
                <ul className="list-disc pl-5 space-y-1" style={{ color: 'var(--text-secondary)' }}>
                  <li><strong>Scan for missing numbers:</strong> Pick a digit and check rows, columns, and 3×3 boxes that already contain it to see where it cannot go.</li>
                  <li><strong>Find last free or remaining spots:</strong> Look for a row, column, or 3×3 box with only one empty square left, or a digit with only one valid spot inside a region.</li>
                  <li><strong>Use candidate notes:</strong> Use <em>Notes</em> to jot down small possible numbers in empty cells—they automatically cross off as you place new digits.</li>
                </ul>
              </section>

              {/* Top Bar & Shared Grid */}
              <section>
                <h3 className="font-bold text-sm sm:text-base mb-1.5">1. Top Bar &amp; Shared Controls</h3>
                <ul className="list-disc pl-5 space-y-1" style={{ color: 'var(--text-secondary)' }}>
                  <li><strong>Classic / Run Mode Switcher:</strong> Switch between pure Classic 9x9 Sudoku and the 5-stage Roguelike Deckbuilder.</li>
                  <li><strong>Sun / Moon Button:</strong> Toggles between Light and Dark themes across both modes.</li>
                  <li><strong>Compass Button:</strong> Launches the interactive Product Tour.</li>
                  <li><strong>Speaker Button:</strong> Mutes or unmutes synthesized sound effects.</li>
                  <li><strong>9x9 Grid:</strong> Click any cell or use <strong>Arrow Keys / WASD</strong>. Peers (row, col, box) and matching digits highlight automatically.</li>
                  <li><strong>Number Pad (1–9):</strong> Places digits (or presses <strong>1–9</strong>). Completed digits fade to 35% opacity once all 9 are placed.</li>
                  <li><strong>Notes Button (Space or N):</strong> Toggles Pencil Mark mode to jot down 3x3 candidates inside empty cells. Placing a valid digit automatically prunes matching candidates from peers.</li>
                  <li><strong>Erase Button (Backspace / Delete):</strong> Clears any user-entered digit, mistake highlight, or pencil marks from the selected cell.</li>
                </ul>
              </section>

              {/* Classic Mode */}
              <section
                className="p-3.5 rounded-xl border"
                style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-ui)' }}
              >
                <h3 className="font-bold text-sm sm:text-base mb-1.5">2. Classic Mode — Buttons &amp; Rules</h3>
                <ul className="list-disc pl-5 space-y-1" style={{ color: 'var(--text-secondary)' }}>
                  <li><strong>Easy / Medium / Hard:</strong> Selects clue density (38–42, 32–36, or 26–30 clues) and starts a fresh board.</li>
                  <li><strong>Strict (3 ♥) / ZEN Mode:</strong> In <em>Strict</em>, wrong digits are highlighted in red and 3 mistakes end the round. In <em>ZEN</em>, there is no mistake limit.</li>
                  <li><strong>Next Round Button:</strong> Advances immediately to Round #N+1 (also triggered automatically from the Win/Loss summary).</li>
                  <li><strong>Undo / Redo (Ctrl+Z / Ctrl+Y):</strong> Unlimited step-by-step history for digits and pencil marks.</li>
                </ul>
              </section>

              {/* Run Mode */}
              <section
                className="p-3.5 rounded-xl border"
                style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-ui)' }}
              >
                <h3 className="font-bold text-sm sm:text-base mb-1.5">3. Roguelike Run Mode — Sections &amp; Buttons</h3>
                <ul className="list-disc pl-5 space-y-1" style={{ color: 'var(--text-secondary)' }}>
                  <li><strong>Stage &amp; Boss Badge:</strong> Shows your current stage (1–5) and its active Boss Constraint (e.g., <em>Fog of War</em>, <em>Heavy Ink</em>, <em>Fragile Focus</em>, <em>The Architect</em>).</li>
                  <li><strong>Focus (♥), Energy (⚡), Shards (◈):</strong> Wrong digits cost 1 Focus (0 ends the run). Completing any Row, Column, or 3x3 Box restores <strong>+1 Energy</strong> and awards <strong>Shards</strong> multiplied by your Combo.</li>
                  <li><strong>Card Hand (Bottom Dock):</strong> Holds up to 4 cards. Click an <em>Instant</em> card to cast immediately, or click a <em>Targeted</em> card and then tap a highlighted cell/digit/card (press <strong>Esc</strong> or <strong>Cancel</strong> to abort).</li>
                  <li><strong>Draw Pile Button:</strong> Tap <strong>Draw Pile</strong> (or <strong>Show Draw Pile</strong> on mobile) to inspect all cards remaining in your deck before reshuffling.</li>
                  <li><strong>Cycle Hand (-1 ♥):</strong> Spends 1 Focus to discard your current hand and draw 4 fresh cards if stuck.</li>
                  <li><strong>Active Relics &amp; Draft Shop:</strong> Between stages 1–4, visit the Draft Shop to pick 1 of 3 free reward cards, buy cards/Relics with Shards, heal Focus, or thin your deck.</li>
                </ul>
              </section>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
