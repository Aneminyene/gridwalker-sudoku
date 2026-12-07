import React, { useState } from 'react';
import {
  HelpCircle,
  Volume2,
  VolumeX,
  RefreshCw,
  Flame,
  Heart,
  Zap,
  Diamond,
  Sun,
  Moon,
  Compass,
  Menu,
  X,
  Play,
} from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { STAGE_CONFIGS } from '../engine/roguelikeData';
import { ClassicDifficulty } from '../types/game';

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const Header: React.FC = () => {
  const [menuOpen, setMenuOpen] = useState(false);

  const mode = useGameStore((s) => s.mode);
  const setMode = useGameStore((s) => s.setMode);
  const colorScheme = useGameStore((s) => s.colorScheme);
  const toggleColorScheme = useGameStore((s) => s.toggleColorScheme);
  const muted = useGameStore((s) => s.muted);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const setShowHelp = useGameStore((s) => s.setShowHelp);
  const startTour = useGameStore((s) => s.startTour);

  // Classic
  const classicDifficulty = useGameStore((s) => s.classicDifficulty);
  const requestClassicDifficulty = useGameStore((s) => s.requestClassicDifficulty);
  const classicRuleMode = useGameStore((s) => s.classicRuleMode);
  const setClassicRuleMode = useGameStore((s) => s.setClassicRuleMode);
  const classicTimer = useGameStore((s) => s.classicTimer);
  const classicMistakes = useGameStore((s) => s.classicMistakes);
  const classicStats = useGameStore((s) => s.classicStats);
  const nextClassicRound = useGameStore((s) => s.nextClassicRound);

  // Roguelike
  const runStatus = useGameStore((s) => s.runStatus);
  const stage = useGameStore((s) => s.stage);
  const focus = useGameStore((s) => s.focus);
  const maxFocus = useGameStore((s) => s.maxFocus);
  const energy = useGameStore((s) => s.energy);
  const shards = useGameStore((s) => s.shards);
  const combo = useGameStore((s) => s.combo);
  const overclockDeadline = useGameStore((s) => s.overclockDeadline);
  const startNewRun = useGameStore((s) => s.startNewRun);

  const stageCfg = STAGE_CONFIGS[stage - 1] || STAGE_CONFIGS[0];
  const overclockSec = overclockDeadline
    ? Math.max(0, Math.ceil((overclockDeadline - Date.now()) / 1000))
    : null;

  return (
    <header
      className="sticky top-0 z-30 w-full border-b transition-colors duration-250 backdrop-blur-md"
      style={{
        borderColor: 'var(--border-ui)',
        backgroundColor: 'var(--bg-surface)',
      }}
    >
      {/* Main Sticky Navbar: ONLY Brand + Light/Dark Toggle + Menu Button */}
      <div className="max-w-5xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2">
        <span
          className={`text-xl sm:text-2xl tracking-tight ${
            mode === 'classic' ? 'font-editorial italic font-normal' : 'font-bold tracking-wider'
          }`}
        >
          GRIDWALKER
        </span>

        <div className="flex items-center gap-1.5">
          <button
            data-tour="theme-toggle"
            onClick={toggleColorScheme}
            title={colorScheme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
            className="p-2 rounded-lg border transition cursor-pointer hover:opacity-80"
            style={{
              borderColor: 'var(--border-ui)',
              backgroundColor: 'var(--bg-app)',
              color: 'var(--text-primary)',
            }}
          >
            {colorScheme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>

          <button
            data-tour="menu-button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-label="Toggle Menu Bar"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition cursor-pointer hover:opacity-85"
            style={{
              borderColor: 'var(--border-ui)',
              backgroundColor: menuOpen ? 'var(--bg-selected)' : 'var(--bg-app)',
              color: 'var(--text-primary)',
            }}
          >
            {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            <span>Menu</span>
          </button>
        </div>
      </div>

      {/* Collapsible Menu Bar */}
      {menuOpen && (
        <div
          className="border-t transition-colors duration-200"
          style={{ borderColor: 'var(--border-ui)', backgroundColor: 'var(--bg-surface)' }}
        >
          <div className="max-w-5xl mx-auto px-3 sm:px-6 py-3 flex flex-col gap-3">
            {/* Row 1: Mode Switcher + Global Utilities */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                data-tour="mode-switcher"
                className="flex items-center p-0.5 rounded-lg border text-xs sm:text-sm font-medium"
                style={{ borderColor: 'var(--border-ui)', backgroundColor: 'var(--bg-app)' }}
              >
                <button
                  onClick={() => {
                    setMode('classic');
                    setMenuOpen(false);
                  }}
                  className={`px-3 py-1.5 rounded-md transition-all cursor-pointer ${
                    mode === 'classic'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'opacity-75 hover:opacity-100'
                  }`}
                >
                  Classic Mode
                </button>
                <button
                  onClick={() => {
                    setMode('roguelike');
                    setMenuOpen(false);
                  }}
                  className={`px-3 py-1.5 rounded-md transition-all cursor-pointer ${
                    mode === 'roguelike'
                      ? 'bg-amber-500 text-slate-950 font-semibold shadow-sm'
                      : 'opacity-75 hover:opacity-100'
                  }`}
                >
                  Run Mode
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    startTour();
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer hover:opacity-80"
                  style={{ borderColor: 'var(--border-ui)', backgroundColor: 'var(--bg-app)' }}
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Tour</span>
                </button>
                <button
                  onClick={toggleMute}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer hover:opacity-80"
                  style={{ borderColor: 'var(--border-ui)', backgroundColor: 'var(--bg-app)' }}
                >
                  {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  <span>{muted ? 'Muted' : 'Sound'}</span>
                </button>
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    setShowHelp(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer hover:opacity-80"
                  style={{ borderColor: 'var(--border-ui)', backgroundColor: 'var(--bg-app)' }}
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>How to Play</span>
                </button>
              </div>
            </div>

            {/* Row 2: Mode-Specific Controls */}
            <div
              className="pt-2.5 border-t flex flex-wrap items-center justify-between gap-2"
              style={{ borderColor: 'var(--border-ui)' }}
            >
              {mode === 'classic' ? (
                <div className="flex flex-wrap items-center gap-2">
                  <div
                    className="flex items-center rounded-md border overflow-hidden"
                    style={{ borderColor: 'var(--border-ui)' }}
                  >
                    {(['easy', 'medium', 'hard'] as ClassicDifficulty[]).map((d) => (
                      <button
                        key={d}
                        onClick={() => {
                          requestClassicDifficulty(d);
                          setMenuOpen(false);
                        }}
                        className={`px-2.5 py-1 capitalize text-xs font-medium cursor-pointer transition ${
                          classicDifficulty === d ? 'bg-blue-600 text-white' : 'hover:opacity-80'
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() =>
                      setClassicRuleMode(classicRuleMode === 'strict' ? 'zen' : 'strict')
                    }
                    className="px-2.5 py-1 rounded-md border text-xs font-medium cursor-pointer transition hover:opacity-80"
                    style={{ borderColor: 'var(--border-ui)', backgroundColor: 'var(--bg-app)' }}
                  >
                    {classicRuleMode === 'strict' ? 'Strict (3 ♥)' : 'ZEN Mode'}
                  </button>

                  <button
                    onClick={() => {
                      nextClassicRound();
                      setMenuOpen(false);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-xs font-medium cursor-pointer transition hover:opacity-80"
                    style={{ borderColor: 'var(--border-ui)', backgroundColor: 'var(--bg-app)' }}
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Next Round</span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between w-full gap-2">
                  <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {stageCfg.modifierName}: {stageCfg.modifierDescription}
                  </span>
                  <button
                    onClick={() => {
                      startNewRun();
                      setMenuOpen(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-slate-950" />
                    <span>New Run</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Compact Live Status Strip */}
      <div
        data-tour="sub-hud"
        className="border-t transition-colors duration-250"
        style={{ borderColor: 'var(--border-ui)', backgroundColor: 'var(--bg-app)' }}
      >
        <div className="max-w-5xl mx-auto px-3 sm:px-6 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
          {mode === 'classic' ? (
            <>
              <div className="flex items-center gap-2 font-mono-num">
                <span className="font-semibold">Round #{classicStats.round}</span>
                <span
                  className="capitalize px-1.5 py-0.5 rounded text-[11px] border"
                  style={{ borderColor: 'var(--border-ui)', color: 'var(--text-secondary)' }}
                >
                  {classicDifficulty} • {classicRuleMode === 'strict' ? 'Strict' : 'ZEN'}
                </span>
              </div>

              <div className="flex items-center gap-3 sm:gap-4 font-mono-num">
                {classicStats.streak > 0 && (
                  <span className="inline-flex items-center gap-1 text-amber-500 font-semibold">
                    <Flame className="w-3.5 h-3.5" />
                    {classicStats.streak}
                  </span>
                )}
                {classicRuleMode === 'strict' && (
                  <span className={`font-semibold ${classicMistakes >= 2 ? 'text-red-500' : ''}`}>
                    Mistakes: {classicMistakes}/3
                  </span>
                )}
                <span className="font-semibold">{formatTime(classicTimer)}</span>
              </div>
            </>
          ) : runStatus === 'idle' ? (
            <div className="w-full text-center text-xs" style={{ color: 'var(--text-secondary)' }}>
              Ascend 5 Stages • Build Your Deck • Master Boss Constraints
            </div>
          ) : (
            <>
              <div className="flex items-center gap-1.5 flex-wrap">
                <span
                  className="px-2 py-0.5 rounded border font-semibold text-[11px] sm:text-xs"
                  style={{
                    borderColor: 'var(--border-ui)',
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--color-accent)',
                  }}
                >
                  Stage {stage}/5
                </span>
                <span
                  className="text-[11px] sm:text-xs px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/35 text-amber-500 font-medium"
                  title={stageCfg.modifierDescription}
                >
                  {stageCfg.modifierName}
                </span>
                {overclockSec !== null && (
                  <span className="text-[11px] px-2 py-0.5 rounded bg-rose-500/20 border border-rose-500/50 text-rose-400 font-mono-num animate-pulse">
                    {overclockSec}s
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3 font-mono-num">
                <div className="flex items-center gap-0.5" title="Focus (HP)">
                  {Array.from({ length: maxFocus }).map((_, i) => (
                    <Heart
                      key={i}
                      className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
                        i < focus ? 'fill-rose-500 text-rose-500' : 'opacity-30'
                      }`}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-0.5 text-amber-500 font-bold" title="Energy">
                  <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-amber-500" />
                  <span>{energy}</span>
                </div>
                <div className="flex items-center gap-0.5 text-sky-500 font-bold" title="Shards">
                  <Diamond className="w-3.5 h-3.5 fill-sky-500" />
                  <span>{shards}</span>
                </div>
                {combo > 0 && (
                  <span className="text-[11px] text-emerald-500 font-semibold">{combo}x</span>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
