import React from 'react';
import { Zap, Layers, X } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { CARD_DEFINITIONS } from '../engine/roguelikeData';
import { CardRarity } from '../types/game';

const RARITY_BORDER: Record<CardRarity, string> = {
  Common: '#475569',
  Uncommon: '#0EA5E9',
  Rare: '#F59E0B',
};

export const CardHand: React.FC = () => {
  const mode = useGameStore((s) => s.mode);
  const runStatus = useGameStore((s) => s.runStatus);
  const hand = useGameStore((s) => s.hand);
  const drawPile = useGameStore((s) => s.drawPile);
  const discardPile = useGameStore((s) => s.discardPile);
  const energy = useGameStore((s) => s.energy);
  const activeCardUid = useGameStore((s) => s.activeCardUid);
  const selectCardToPlay = useGameStore((s) => s.selectCardToPlay);
  const showDrawPileModal = useGameStore((s) => s.showDrawPileModal);
  const setShowDrawPileModal = useGameStore((s) => s.setShowDrawPileModal);

  if (mode !== 'roguelike' || runStatus !== 'playing') return null;

  return (
    <section className="w-full max-w-[min(94vw,440px)] sm:max-w-[min(90vw,460px)] lg:max-w-4xl mx-auto mt-1 sm:mt-2">
      {/* Pile Info & Mobile Draw Pile Button */}
      <div className="flex items-center justify-between text-xs mb-2 font-mono-num">
        <button
          onClick={() => setShowDrawPileModal(true)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-semibold cursor-pointer transition hover:opacity-80 md:border-transparent md:px-0 md:py-0"
          style={{
            borderColor: 'var(--border-ui)',
            backgroundColor: 'var(--bg-surface)',
            color: 'var(--text-primary)',
          }}
          title="View cards remaining in your Draw Pile"
        >
          <Layers className="w-3.5 h-3.5 text-sky-500" />
          <span>Draw Pile ({drawPile.length})</span>
        </button>

        <span style={{ color: 'var(--text-secondary)' }}>Hand ({hand.length}/4)</span>
        <span style={{ color: 'var(--text-secondary)' }}>Discard: {discardPile.length}</span>
      </div>

      {/* Mobile-only prominent Draw Pile button */}
      <div className="md:hidden mb-2.5">
        <button
          onClick={() => setShowDrawPileModal(true)}
          className="w-full py-2 px-3 rounded-xl border flex items-center justify-center gap-2 text-xs font-semibold cursor-pointer transition active:scale-[0.99]"
          style={{
            borderColor: 'var(--border-ui)',
            backgroundColor: 'var(--bg-surface)',
            color: 'var(--text-primary)',
          }}
        >
          <Layers className="w-4 h-4 text-sky-500" />
          <span>Show Draw Pile ({drawPile.length} cards)</span>
        </button>
      </div>

      {/* 4-Card Hand Dock (2x2 grid on mobile, flexible row on sm+) */}
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-stretch gap-2 sm:gap-2.5 pb-2 justify-center">
        {hand.map((card) => {
          const def = CARD_DEFINITIONS[card.cardId];
          const isActive = activeCardUid === card.uid;
          const canAfford = energy >= def.cost;
          const borderColor = isActive ? '#F59E0B' : RARITY_BORDER[def.rarity];

          return (
            <button
              key={card.uid}
              onClick={() => selectCardToPlay(card.uid)}
              className={`w-full sm:w-[170px] p-2.5 sm:p-3 rounded-xl border-2 text-left flex flex-col justify-between gap-1.5 sm:gap-2 transition-all cursor-pointer ${
                isActive
                  ? '-translate-y-1.5 shadow-lg shadow-amber-500/20'
                  : 'hover:-translate-y-1'
              } ${!canAfford && !isActive ? 'opacity-50' : ''}`}
              style={{
                borderColor,
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
              }}
            >
              <div className="flex items-start justify-between gap-1">
                <span className="font-bold text-xs sm:text-sm leading-tight">
                  {def.name}
                </span>
                <span className="shrink-0 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-500 font-mono-num text-xs font-bold">
                  {def.cost}
                  <Zap className="w-3 h-3 fill-amber-500" />
                </span>
              </div>

              <p className="text-[11px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                {def.description}
              </p>

              <div
                className="flex items-center justify-between text-[10px] uppercase tracking-wider"
                style={{ color: 'var(--text-secondary)' }}
              >
                <span>{def.rarity}</span>
                <span>{def.targetType === 'none' ? 'Instant' : 'Targeted'}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Draw Pile Modal (Mobile & Desktop) */}
      {showDrawPileModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl border p-5 shadow-2xl max-h-[80vh] flex flex-col"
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
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-sky-500" />
                <h3 className="font-bold text-base">Draw Pile ({drawPile.length})</h3>
              </div>
              <button
                onClick={() => setShowDrawPileModal(false)}
                className="p-1 rounded-lg hover:opacity-70 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-3 overflow-y-auto space-y-2 pr-1">
              {drawPile.length === 0 ? (
                <p className="text-xs py-6 text-center" style={{ color: 'var(--text-secondary)' }}>
                  Draw Pile is empty. Your Discard Pile ({discardPile.length}) will reshuffle automatically on your next draw.
                </p>
              ) : (
                drawPile.map((card, idx) => {
                  const def = CARD_DEFINITIONS[card.cardId];
                  return (
                    <div
                      key={`${card.uid}_${idx}`}
                      className="p-3 rounded-xl border flex items-start justify-between gap-3"
                      style={{
                        borderColor: RARITY_BORDER[def.rarity],
                        backgroundColor: 'var(--bg-app)',
                      }}
                    >
                      <div>
                        <div className="font-bold text-sm">{def.name}</div>
                        <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                          {def.description}
                        </p>
                        <span
                          className="inline-block mt-1 text-[10px] uppercase tracking-wider"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {def.rarity} • {def.targetType === 'none' ? 'Instant' : 'Targeted'}
                        </span>
                      </div>
                      <span className="shrink-0 inline-flex items-center gap-0.5 px-2 py-0.5 rounded bg-amber-500/20 text-amber-500 font-mono-num text-xs font-bold">
                        {def.cost}
                        <Zap className="w-3 h-3 fill-amber-500" />
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
