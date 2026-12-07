import React from 'react';
import { HelpCircle, Volume2, VolumeX, RefreshCw, Flame, Heart, Zap, Diamond, Sun, Moon, Compass } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { STAGE_CONFIGS } from '../engine/roguelikeData';
import { ClassicDifficulty } from '../types/game';

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const Header: React.FC = () => {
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
  const setClassicDifficulty = useGameStore((s) => s.setClassicDifficulty);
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

  const stageCfg = STAGE_CONFIGS[stage - 1] || STAGE_CONFIGS[0];
  const overclockSec = overclockDeadline
    ? Math.max(0, Math.ceil((overclockDeadline - Date.now()) / 1000))
    : null;

  return (
    <header
      className="w-full border-b transition-colors duration-250"
      style={{
        borderColor: 'var(--border-ui)',
        backgroundColor: 'var(--bg-surface)',
      }}
    >
      <div className="max-w-5xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2">
        {/* Brand */}
        <div className="flex items-center gap-2.5">
          <span
            className={`text-xl sm:text-2xl tracking-tight ${
              mode === 'classic' ? 'font-editorial italic font-normal' : 'font-bold tracking-wider'
            }`}
          >
            GRIDWALKER
          </span>
          {mode === 'classic' && (
            <span
              className="hidden sm:inline-flex items-center px-2 py-0.5 rounded text-xs font-mono-num font-semibold border"
              style={{ borderColor: 'var(--border-ui)', color: 'var(--text-secondary)' }}
            >
              Round #{classicStats.round}
            </span>
          )}
        </div>

        {/* Mode Switcher */}
        <div
          data-tour="mode-switcher"
          className="flex items-center p-0.5 rounded-lg border text-xs sm:text-sm font-medium"
          style={{ borderColor: 'var(--border-ui)', backgroundColor: 'var(--bg-app)' }}
        >
          <button
            onClick={() => setMode('classic')}
            className={`px-2.5 sm:px-3.5 py-1 rounded-md transition-all cursor-pointer ${
              mode === 'classic'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'opacity-70 hover:opacity-100'
            }`}
          >
            Classic
          </button>
          <button
            onClick={() => setMode('roguelike')}
            className={`px-2.5 sm:px-3.5 py-1 rounded-md transition-all cursor-pointer ${
              mode === 'roguelike'
                ? 'bg-amber-500 text-slate-950 font-semibold shadow-sm'
                : 'opacity-70 hover:opacity-100'
            }`}
          >
            Run Mode
          </button>
        </div>

        {/* Utility Icons */}
        <div className="flex items-center gap-1">
          <button
            onClick={toggleColorScheme}
            title={colorScheme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
            className="p-2 rounded-lg hover:opacity-80 transition cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
          >
            {colorScheme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
          <button
            onClick={startTour}
            title="Start Product Tour"
            className="p-2 rounded-lg hover:opacity-80 transition cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
          >
            <Compass className="w-4 h-4" />
          </button>
          <button
            onClick={toggleMute}
            title={muted ? 'Unmute Sound' : 'Mute Sound'}
            className="p-2 rounded-lg hover:opacity-80 transition cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setShowHelp(true)}
            title="How to Play"
            className="p-2 rounded-lg hover:opacity-80 transition cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Sub-HUD */}
      <div
        data-tour="sub-hud"
        className="border-t transition-colors duration-250"
        style={{ borderColor: 'var(--border-ui)', backgroundColor: 'var(--bg-app)' }}
      >
        <div className="max-w-5xl mx-auto px-3 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
          {mode === 'classic' ? (
            <>
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center rounded-md border overflow-hidden" style={{ borderColor: 'var(--border-ui)' }}>
                  {(['easy', 'medium', 'hard'] as ClassicDifficulty[]).map((d) => (
                    <button
                      key={d}
                      onClick={() => setClassicDifficulty(d)}
                      className={`px-2.5 py-1 capitalize text-xs font-medium cursor-pointer transition ${
                        classicDifficulty === d
                          ? 'bg-blue-600 text-white'
                          : 'hover:bg-black/5'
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
                  className="px-2.5 py-1 rounded-md border text-xs font-medium cursor-pointer transition hover:bg-black/5"
                  style={{ borderColor: 'var(--border-ui)' }}
                  title="Strict: 3 mistakes limit & error highlights. ZEN: No mistake limit."
                >
                  {classicRuleMode === 'strict' ? 'Strict (3 ♥)' : 'ZEN Mode'}
                </button>

                <button
                  onClick={nextClassicRound}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-xs font-medium cursor-pointer transition hover:bg-black/5"
                  style={{ borderColor: 'var(--border-ui)' }}
                  title="Skip to Next Round"
                >
                  <RefreshCw className="w-3 h-3" />
                  Next Round
                </button>
              </div>

              <div className="flex items-center gap-4 font-mono-num text-xs sm:text-sm">
                <span className="sm:hidden font-semibold">R#{classicStats.round}</span>
                {classicStats.streak > 0 && (
                  <span className="inline-flex items-center gap-1 text-amber-600 font-semibold">
                    <Flame className="w-3.5 h-3.5" />
                    {classicStats.streak}
                  </span>
                )}
                {classicRuleMode === 'strict' && (
                  <span
                    className={`font-semibold ${
                      classicMistakes >= 2 ? 'text-red-600' : ''
                    }`}
                  >
                    Mistakes: {classicMistakes}/3
                  </span>
                )}
                <span className="font-semibold">{formatTime(classicTimer)}</span>
              </div>
            </>
          ) : (
            <>
              {runStatus === 'idle' ? (
                <div className="w-full text-center text-xs opacity-75">
                  Ascend 5 Stages • Build Your Deck • Master Boss Constraints
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-sky-400 font-semibold text-xs">
                      {stageCfg.title}
                    </span>
                    <span
                      className="text-xs px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-amber-400"
                      title={stageCfg.modifierDescription}
                    >
                      {stageCfg.modifierName}
                    </span>
                    {overclockSec !== null && (
                      <span className="text-xs px-2 py-0.5 rounded bg-rose-500/20 border border-rose-500/50 text-rose-300 font-mono-num animate-pulse">
                        Overclock: {overclockSec}s
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-4 font-mono-num">
                    <div className="flex items-center gap-1" title="Focus (HP)">
                      {Array.from({ length: maxFocus }).map((_, i) => (
                        <Heart
                          key={i}
                          className={`w-4 h-4 ${
                            i < focus
                              ? 'fill-rose-500 text-rose-500'
                              : 'text-slate-600'
                          }`}
                        />
                      ))}
                    </div>
                    <div className="flex items-center gap-1 text-amber-400 font-bold" title="Energy">
                      <Zap className="w-4 h-4 fill-amber-400" />
                      <span>{energy}</span>
                    </div>
                    <div className="flex items-center gap-1 text-sky-400 font-bold" title="Shards">
                      <Diamond className="w-3.5 h-3.5 fill-sky-400" />
                      <span>{shards}</span>
                    </div>
                    {combo > 0 && (
                      <span className="text-xs text-emerald-400 font-semibold">
                        {combo}x Combo
                      </span>
                    )}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </header>
  );
};
