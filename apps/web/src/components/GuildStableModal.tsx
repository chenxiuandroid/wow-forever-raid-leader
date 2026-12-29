import { useEffect } from 'react';
import {
  GUILD_COSMETICS,
  computeCosmeticBonuses,
  computeTalentBonuses,
} from '@wow-rl/core';
import type { SaveEnvelope } from '@wow-rl/shared';
import { CheckCircle2, Crown, Flag, Sparkles, Trophy, X } from 'lucide-react';
import { ART_BACKDROPS, resolveArtUrl } from '../data/art';

interface GuildStableModalProps {
  open: boolean;
  save: SaveEnvelope;
  onClose: () => void;
  onSelectCosmetic: (cosmeticId: string) => void;
}

export function GuildStableModal({
  open,
  save,
  onClose,
  onSelectCosmetic,
}: GuildStableModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const tb = computeTalentBonuses(save);
  const cb = computeCosmeticBonuses(save);
  const unlockedSet = new Set(save.campaign.unlockedCosmeticIds);
  const mounts = GUILD_COSMETICS.filter((c) => c.slot === 'mount');
  const banners = GUILD_COSMETICS.filter((c) => c.slot === 'banner');

  const renderCard = (item: (typeof GUILD_COSMETICS)[number]) => {
    const owned = unlockedSet.has(item.id);
    const equipped =
      save.campaign.equippedMountId === item.id ||
      save.campaign.equippedBannerId === item.id;
    const freeEligible = !owned && Boolean(item.isFreeUnlocked?.(save));
    const effectiveCost = Math.round(item.costGold * (1 - tb.supplyDiscountRate));

    return (
      <div
        key={item.id}
        className={`flex flex-col overflow-hidden rounded-xl border-2 transition ${
          equipped
            ? 'border-amber-300 bg-amber-950/25 shadow-[0_0_24px_rgba(251,191,36,0.35)]'
            : owned
              ? 'border-emerald-500/50 bg-black/55'
              : 'border-stone-700/90 bg-black/50'
        }`}
      >
        <div className="relative h-24 w-full overflow-hidden">
          <img
            src={resolveArtUrl(item.artUrl)}
            alt={item.name}
            className={`h-full w-full object-cover ${owned || freeEligible ? '' : 'brightness-75'}`}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0d1017] via-[#0d1017]/35 to-black/25" />

          {equipped ? (
            <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black text-stone-950">
              <CheckCircle2 className="h-3 w-3" />
              已装备生效
            </span>
          ) : owned ? (
            <span className="absolute right-2 top-2 rounded-full bg-emerald-700/90 px-2 py-0.5 text-[10px] font-black text-white">
              已收藏
            </span>
          ) : freeEligible ? (
            <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-black text-stone-950">
              <Trophy className="h-3 w-3" />
              成就可免费领！
            </span>
          ) : null}

          <div
            className="wow-text-outline absolute bottom-2 left-3 right-3 truncate text-sm font-black"
            style={{ color: item.accentHex }}
          >
            {item.name}
          </div>
        </div>

        <div className="flex flex-1 flex-col justify-between gap-2 p-3 text-xs">
          <div>
            <p className="leading-snug text-stone-200">{item.subtitle}</p>
            {item.freeUnlockHint && !owned && (
              <p className="mt-1 text-[10.5px] text-amber-300/90">
                🏆 免费途径：{item.freeUnlockHint}
              </p>
            )}
          </div>

          <button
            type="button"
            disabled={equipped}
            onClick={() => onSelectCosmetic(item.id)}
            className={`w-full rounded-lg border px-3 py-1.5 text-xs font-black transition ${
              equipped
                ? 'cursor-default border-amber-400/50 bg-amber-500/20 text-amber-200'
                : owned
                  ? 'border-emerald-400/70 bg-emerald-600/25 text-emerald-100 hover:bg-emerald-600/40'
                  : freeEligible
                    ? 'border-yellow-300 bg-amber-500 text-stone-950 hover:brightness-110'
                    : 'border-amber-400/65 bg-amber-500/20 text-amber-100 hover:bg-amber-500/35'
            }`}
          >
            {equipped
              ? '当前装备中 ✓'
              : owned
                ? '切换装备'
                : freeEligible
                  ? '🏆 免费领取并装备！'
                  : `✨ 购置并装备 (-${effectiveCost}G)`}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/84 p-2 backdrop-blur-xs sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="wow-panel flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border-2 border-amber-400/75 shadow-[0_0_60px_rgba(245,158,11,0.3)]">
        {/* 顶栏 */}
        <div className="relative shrink-0 overflow-hidden border-b border-amber-500/35">
          <img
            src={ART_BACKDROPS.camp}
            alt="公会荣誉马厩与战旗馆"
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0c1018]/95 via-[#0c1018]/80 to-amber-950/50" />

          <div className="relative z-10 flex flex-col gap-2 p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/70 bg-amber-950/85 px-2.5 py-0.5 text-[10px] font-black text-amber-200">
                  <Crown className="h-3 w-3 text-amber-300" />
                  艾泽拉斯公会排面 · 收藏 {unlockedSet.size} / {GUILD_COSMETICS.length}
                </span>
                {cb.equippedMount && (
                  <span className="rounded-full border border-sky-400/50 bg-sky-950/80 px-2 py-0.5 text-[10px] font-bold text-sky-200">
                    🐴 {cb.equippedMount.shortLabel}
                  </span>
                )}
                {cb.equippedBanner && (
                  <span className="rounded-full border border-orange-400/50 bg-orange-950/80 px-2 py-0.5 text-[10px] font-bold text-orange-200">
                    🚩 {cb.equippedBanner.shortLabel}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={onClose}
                className="shrink-0 rounded-full border border-stone-600 bg-black/80 p-1.5 text-stone-200 hover:bg-stone-800 hover:text-white"
                aria-label="关闭公会马厩"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <h2 className="wow-text-outline text-xl font-black text-amber-200">
                🐴 公会荣誉马厩 & 营地战旗陈列馆
              </h2>
              <p className="text-xs text-stone-300">
                装备坐骑与战旗不仅每周提供士气/口碑与全团光环，战旗更会直接飘扬在营地与 60FPS 团本战场左下角！
              </p>
            </div>
          </div>
        </div>

        {/* 双区陈列 */}
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4">
          <section>
            <h3 className="mb-2.5 flex items-center gap-1.5 text-sm font-black text-sky-300">
              <Sparkles className="h-4 w-4" />
              经典坐骑大队（同时可装备 1 款）
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {mounts.map(renderCard)}
            </div>
          </section>

          <section>
            <h3 className="mb-2.5 flex items-center gap-1.5 text-sm font-black text-amber-300">
              <Flag className="h-4 w-4" />
              公会战旗 & 营地圣物（直接插旗展示于 60FPS 团本战场！）
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {banners.map(renderCard)}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
