import React, { useState } from 'react';
import { Diamond, Heart, Trash2, ArrowRight, Zap } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { CARD_DEFINITIONS, RELIC_DEFINITIONS, STAGE_CONFIGS } from '../engine/roguelikeData';
import { CardRarity } from '../types/game';

const RARITY_BORDER: Record<CardRarity, string> = {
  Common: '#475569',
  Uncommon: '#0EA5E9',
  Rare: '#F59E0B',
};

export const ShopModal: React.FC = () => {
  const mode = useGameStore((s) => s.mode);
  const runStatus = useGameStore((s) => s.runStatus);
  const stage = useGameStore((s) => s.stage);
  const shards = useGameStore((s) => s.shards);
  const focus = useGameStore((s) => s.focus);
  const maxFocus = useGameStore((s) => s.maxFocus);
  const deck = useGameStore((s) => s.deck);

  const shopRewardCards = useGameStore((s) => s.shopRewardCards);
  const shopPickedReward = useGameStore((s) => s.shopPickedReward);
  const shopCardOffers = useGameStore((s) => s.shopCardOffers);
  const shopRelicOffer = useGameStore((s) => s.shopRelicOffer);

  const pickShopReward = useGameStore((s) => s.pickShopReward);
  const skipShopReward = useGameStore((s) => s.skipShopReward);
  const buyShopCard = useGameStore((s) => s.buyShopCard);
  const buyShopRelic = useGameStore((s) => s.buyShopRelic);
  const shopHealFocus = useGameStore((s) => s.shopHealFocus);
  const shopRemoveCard = useGameStore((s) => s.shopRemoveCard);
  const proceedToNextStage = useGameStore((s) => s.proceedToNextStage);

  const [showRemoveDeck, setShowRemoveDeck] = useState(false);

  if (mode !== 'roguelike' || runStatus !== 'shop') return null;

  const nextStageCfg = STAGE_CONFIGS[stage] || STAGE_CONFIGS[4];

  return (
    <div className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-3xl bg-[#161922] border border-slate-700 rounded-2xl p-5 sm:p-6 text-slate-100 shadow-2xl my-auto">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
          <div>
            <span className="text-xs uppercase tracking-widest text-emerald-400 font-semibold">
              Stage {stage} Cleared
            </span>
            <h2 className="text-2xl font-bold mt-0.5">Draft Shop</h2>
          </div>

          <div className="flex items-center gap-4 font-mono-num text-sm">
            <span className="inline-flex items-center gap-1.5 text-rose-400">
              <Heart className="w-4 h-4 fill-rose-500" />
              {focus}/{maxFocus}
            </span>
            <span className="inline-flex items-center gap-1.5 text-sky-400 font-bold">
              <Diamond className="w-4 h-4 fill-sky-400" />
              {shards} Shards
            </span>
          </div>
        </div>

        {/* Step 1: Free Stage Reward */}
        {!shopPickedReward && (
          <div className="mt-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-amber-400 uppercase tracking-wider">
                Pick 1 Free Reward Card
              </h3>
              <button
                onClick={skipShopReward}
                className="text-xs text-slate-400 hover:text-white underline cursor-pointer"
              >
                Skip Reward
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {shopRewardCards.map((cId) => {
                const def = CARD_DEFINITIONS[cId];
                return (
                  <button
                    key={cId}
                    onClick={() => pickShopReward(cId)}
                    className="p-3.5 rounded-xl border-2 bg-slate-900/80 hover:bg-slate-800 text-left flex flex-col justify-between gap-2 transition cursor-pointer"
                    style={{ borderColor: RARITY_BORDER[def.rarity] }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm">{def.name}</span>
                      <span className="inline-flex items-center gap-0.5 text-xs font-mono-num text-amber-400 font-bold">
                        {def.cost}
                        <Zap className="w-3 h-3 fill-amber-400" />
                      </span>
                    </div>
                    <p className="text-xs text-slate-300">{def.description}</p>
                    <span className="text-[10px] uppercase tracking-wider text-slate-500">
                      {def.rarity}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 2: Merchant */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Cards for Sale */}
          <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
              Buy Cards
            </h3>
            <div className="flex flex-col gap-2">
              {shopCardOffers.map((offer, idx) => {
                const def = CARD_DEFINITIONS[offer.cardId];
                const canBuy = !offer.sold && shards >= offer.cost;
                return (
                  <div
                    key={`${offer.cardId}_${idx}`}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-800 bg-slate-900"
                  >
                    <div>
                      <div className="text-sm font-semibold flex items-center gap-2">
                        <span>{def.name}</span>
                        <span className="text-xs font-mono-num text-amber-400">
                          {def.cost}⚡
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400">{def.description}</p>
                    </div>
                    <button
                      onClick={() => buyShopCard(idx)}
                      disabled={!canBuy}
                      className="shrink-0 px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs font-mono-num cursor-pointer disabled:opacity-35"
                    >
                      {offer.sold ? 'Sold' : `${offer.cost} ◈`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Relic & Services */}
          <div className="flex flex-col gap-3">
            {shopRelicOffer && (
              <div className="p-4 rounded-xl bg-slate-900/60 border border-amber-500/30">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-400 mb-2">
                  Relic Offer
                </h3>
                {(() => {
                  const relic = RELIC_DEFINITIONS[shopRelicOffer];
                  return (
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="font-bold text-sm flex items-center gap-1.5">
                          <span>{relic.icon}</span>
                          <span>{relic.name}</span>
                        </div>
                        <p className="text-xs text-slate-300 mt-0.5">{relic.description}</p>
                      </div>
                      <button
                        onClick={buyShopRelic}
                        disabled={shards < relic.cost}
                        className="shrink-0 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs font-mono-num cursor-pointer disabled:opacity-35"
                      >
                        {relic.cost} ◈
                      </button>
                    </div>
                  );
                })()}
              </div>
            )}

            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex flex-col gap-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Sanctuary Services
              </h3>
              <button
                onClick={shopHealFocus}
                disabled={shards < 6 || focus >= maxFocus}
                className="flex items-center justify-between px-3 py-2 rounded-lg border border-slate-700 hover:bg-slate-800 text-xs cursor-pointer disabled:opacity-35"
              >
                <span className="inline-flex items-center gap-2 font-medium">
                  <Heart className="w-4 h-4 text-rose-400" />
                  Restore +1 Focus
                </span>
                <span className="font-mono-num text-sky-400 font-bold">6 ◈</span>
              </button>

              <button
                onClick={() => setShowRemoveDeck(!showRemoveDeck)}
                disabled={shards < 5 || deck.length <= 4}
                className="flex items-center justify-between px-3 py-2 rounded-lg border border-slate-700 hover:bg-slate-800 text-xs cursor-pointer disabled:opacity-35"
              >
                <span className="inline-flex items-center gap-2 font-medium">
                  <Trash2 className="w-4 h-4 text-slate-400" />
                  Remove a Card from Deck ({deck.length} cards)
                </span>
                <span className="font-mono-num text-sky-400 font-bold">5 ◈</span>
              </button>

              {showRemoveDeck && (
                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-800 max-h-32 overflow-y-auto">
                  {deck.map((c) => (
                    <button
                      key={c.uid}
                      onClick={() => {
                        shopRemoveCard(c.uid);
                        setShowRemoveDeck(false);
                      }}
                      className="px-2 py-1 rounded bg-slate-800 hover:bg-rose-500/20 hover:text-rose-300 border border-slate-700 text-[11px] cursor-pointer"
                    >
                      {CARD_DEFINITIONS[c.cardId].name} ×
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Next Stage Footer */}
        <div className="mt-6 pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-400">
            Next: <span className="text-slate-200 font-semibold">{nextStageCfg.title}</span> —{' '}
            <span className="text-amber-400">{nextStageCfg.modifierName}</span>
          </div>
          <button
            onClick={proceedToNextStage}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm cursor-pointer transition"
          >
            <span>Enter Stage {stage + 1}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
