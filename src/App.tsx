import React, { useEffect } from 'react';
import { useGameStore } from './store/gameStore';
import { Header } from './components/Header';
import { SudokuGrid } from './components/SudokuGrid';
import { ControlsPanel } from './components/ControlsPanel';
import { CardHand } from './components/CardHand';
import { ShopModal } from './components/ShopModal';
import { Modals } from './components/Modals';
import { ProductTour } from './components/ProductTour';
import { Digit } from './types/game';

export const App: React.FC = () => {
  const mode = useGameStore((s) => s.mode);
  const colorScheme = useGameStore((s) => s.colorScheme);
  const runStatus = useGameStore((s) => s.runStatus);
  const bannerMessage = useGameStore((s) => s.bannerMessage);
  const tickTimer = useGameStore((s) => s.tickTimer);

  // Timer tick
  useEffect(() => {
    const id = setInterval(() => {
      tickTimer();
    }, 1000);
    return () => clearInterval(id);
  }, [tickTimer]);

  // Keyboard navigation & shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const state = useGameStore.getState();

      if (e.key === 'Escape') {
        if (state.activeCardUid || state.echoPending) {
          state.cancelCardTargeting();
        } else if (state.showHelp) {
          state.setShowHelp(false);
        } else {
          state.setSelectedCell(null);
        }
        return;
      }

      if (state.showHelp || state.isPaused || state.pendingDifficulty) return;
      if (state.mode === 'roguelike' && state.runStatus !== 'playing') return;
      if (state.mode === 'classic' && state.classicStatus !== 'playing') return;

      // Undo / Redo in Classic
      if (state.mode === 'classic' && (e.ctrlKey || e.metaKey)) {
        if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
          e.preventDefault();
          state.classicUndo();
          return;
        }
        if (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey)) {
          e.preventDefault();
          state.classicRedoAction();
          return;
        }
      }

      // Notes toggle
      if (e.key === ' ' || e.key.toLowerCase() === 'n') {
        e.preventDefault();
        state.toggleNotesMode();
        return;
      }

      // Navigation (Arrows + WASD)
      if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') {
        e.preventDefault();
        state.moveSelection(-1, 0);
        return;
      }
      if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') {
        e.preventDefault();
        state.moveSelection(1, 0);
        return;
      }
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
        e.preventDefault();
        state.moveSelection(0, -1);
        return;
      }
      if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
        e.preventDefault();
        state.moveSelection(0, 1);
        return;
      }

      // Erase
      if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        e.preventDefault();
        if (state.mode === 'classic') state.classicErase();
        else state.runErase();
        return;
      }

      // Digits 1-9
      if (/^[1-9]$/.test(e.key)) {
        const digit = Number(e.key) as Digit;
        if (state.mode === 'classic') {
          state.classicInputDigit(digit);
        } else {
          state.runInputDigit(digit);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const showBoard = mode === 'classic' || (mode === 'roguelike' && runStatus !== 'idle');

  const themeClass = `theme-${mode}-${colorScheme}`;

  // Sync root <html> class, color-scheme, and theme-color meta tags across browsers (Chrome, Samsung Internet, Safari)
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove(
      'theme-classic-light',
      'theme-classic-dark',
      'theme-roguelike-light',
      'theme-roguelike-dark'
    );
    root.classList.add(themeClass);
    root.style.colorScheme = colorScheme === 'light' ? 'only light' : 'dark';

    const metaScheme = document.querySelector('meta[name="color-scheme"]');
    if (metaScheme) {
      metaScheme.setAttribute('content', colorScheme === 'light' ? 'only light' : 'dark');
    }

    const themeColors: Record<string, string> = {
      'theme-classic-light': '#F7F5F0',
      'theme-classic-dark': '#111318',
      'theme-roguelike-light': '#EEF2F6',
      'theme-roguelike-dark': '#0E1015',
    };
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', themeColors[themeClass] || '#F7F5F0');
    }
  }, [themeClass, colorScheme]);

  return (
    <div className={`app-shell ${themeClass} flex flex-col overflow-x-hidden`}>
      <Header />

      {/* Toast / Banner */}
      {bannerMessage && (
        <div className="fixed top-28 left-1/2 -translate-x-1/2 z-30 px-4 py-2 rounded-full bg-amber-500 text-slate-950 font-semibold text-xs shadow-lg pointer-events-none">
          {bannerMessage}
        </div>
      )}

      <main className="flex-1 w-full max-w-5xl mx-auto px-3 sm:px-6 py-4 sm:py-6 flex flex-col items-center justify-center gap-4">
        {showBoard && (
          <div className="w-full flex flex-col lg:flex-row items-center lg:items-start justify-center gap-5 lg:gap-8">
            <SudokuGrid />
            <ControlsPanel />
          </div>
        )}

        <CardHand />
      </main>

      <ShopModal />
      <Modals />
      <ProductTour />
    </div>
  );
};

export default App;
