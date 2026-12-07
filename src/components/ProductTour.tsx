import React, { useEffect, useState } from 'react';
import { X, ArrowRight, ArrowLeft, Sparkles } from 'lucide-react';
import { useGameStore } from '../store/gameStore';

interface TourStepConfig {
  target: string;
  title: string;
  body: string;
}

const TOUR_STEPS: TourStepConfig[] = [
  {
    target: 'menu-button',
    title: 'Menu Bar & Light/Dark Toggle',
    body: 'Open the Menu Bar to switch between Classic Mode and Roguelike Run Mode, change difficulty, start the Next Round, replay this Tour, or open How to Play. Use the Sun/Moon button beside it to toggle Light and Dark themes.',
  },
  {
    target: 'sub-hud',
    title: 'Live Status Bar',
    body: 'Tracks your current Classic Round, difficulty, mistakes, and timer—or in Run Mode, your Stage, Boss Constraint, Focus (HP), Energy, and Shards.',
  },
  {
    target: 'sudoku-grid',
    title: 'The 9x9 Tactical Grid',
    body: 'Click any cell or use Arrow Keys / WASD to move. Peers (row, column, 3x3 box) and matching digits highlight automatically. Completing any row, column, or box triggers a ripple.',
  },
  {
    target: 'numpad',
    title: 'Number Pad (1–9)',
    body: 'Tap digits 1–9 (or press 1–9 on your keyboard) to fill cells. The small badge shows how many of each digit remain—once all 9 are placed, the button fades.',
  },
  {
    target: 'notes-erase',
    title: 'Notes & Erase',
    body: 'Notes (Space or N) toggles 3x3 pencil candidates inside empty cells—placing a digit automatically prunes matching notes in the same row, column, and box. Erase (Backspace/Delete) clears any user-entered digit, mistake, or pencil marks from the selected cell.',
  },
];

export const ProductTour: React.FC = () => {
  const showTour = useGameStore((s) => s.showTour);
  const tourStep = useGameStore((s) => s.tourStep);
  const nextTourStep = useGameStore((s) => s.nextTourStep);
  const prevTourStep = useGameStore((s) => s.prevTourStep);
  const closeTour = useGameStore((s) => s.closeTour);

  const [rect, setRect] = useState<DOMRect | null>(null);

  const current = TOUR_STEPS[tourStep];

  useEffect(() => {
    if (!showTour || !current) return;

    const updateRect = () => {
      const el = document.querySelector(`[data-tour="${current.target}"]`);
      if (el) {
        const r = el.getBoundingClientRect();
        setRect(r);
      } else {
        setRect(null);
      }
    };

    const el = document.querySelector(`[data-tour="${current.target}"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    updateRect();
    const timer = setTimeout(updateRect, 150);

    window.addEventListener('resize', updateRect);
    window.addEventListener('scroll', updateRect, true);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', updateRect);
      window.removeEventListener('scroll', updateRect, true);
    };
  }, [showTour, tourStep, current]);

  if (!showTour || !current) return null;

  const isLast = tourStep === TOUR_STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-50 pointer-events-auto">
      {/* Subtle backdrop */}
      <div className="absolute inset-0 bg-black/55" onClick={closeTour} />

      {/* Highlight ring around target */}
      {rect && (
        <div
          className="fixed rounded-xl pointer-events-none transition-all duration-200"
          style={{
            top: Math.max(4, rect.top - 5),
            left: Math.max(4, rect.left - 5),
            width: rect.width + 10,
            height: rect.height + 10,
            border: '2.5px solid #F59E0B',
            boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.35), 0 0 18px rgba(245, 158, 11, 0.45)',
          }}
        />
      )}

      {/* Tour Card (bottom-centered on mobile, smartly positioned on desktop) */}
      <div
        className="fixed bottom-4 left-1/2 -translate-x-1/2 sm:bottom-6 w-[calc(100vw-24px)] max-w-md rounded-2xl border p-4 sm:p-5 shadow-2xl z-50"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-ui)',
          color: 'var(--text-primary)',
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-500/20 text-amber-500">
              <Sparkles className="w-3.5 h-3.5" />
            </span>
            <span className="text-xs font-mono-num font-semibold uppercase tracking-wider opacity-70">
              Tour {tourStep + 1} / {TOUR_STEPS.length}
            </span>
          </div>
          <button
            onClick={closeTour}
            className="p-1 rounded-lg hover:opacity-70 cursor-pointer"
            title="Skip Tour"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <h3 className="text-base sm:text-lg font-bold mt-2">{current.title}</h3>
        <p className="text-xs sm:text-sm mt-1.5 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          {current.body}
        </p>

        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            onClick={closeTour}
            className="text-xs underline opacity-70 hover:opacity-100 cursor-pointer"
          >
            Skip Tour
          </button>

          <div className="flex items-center gap-2">
            {tourStep > 0 && (
              <button
                onClick={prevTourStep}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer hover:opacity-80"
                style={{ borderColor: 'var(--border-ui)' }}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back
              </button>
            )}
            <button
              onClick={() => nextTourStep(TOUR_STEPS.length)}
              className="inline-flex items-center gap-1 px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer transition"
            >
              <span>{isLast ? 'Finish' : 'Next'}</span>
              {!isLast && <ArrowRight className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
