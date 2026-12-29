import { useEffect, useState } from 'react';
import type { ContentPack, SaveEnvelope } from '@wow-rl/shared';
import { CheckCircle2, Flame, Map as MapIcon, Shield, Sparkles, Swords, X } from 'lucide-react';
import { ART_BACKDROPS, getBossArtUrl, getLootItemIconUrl } from '../data/art';

interface WorldMapModalProps {
  open: boolean;
  save: SaveEnvelope;
  pack: ContentPack;
  onClose: () => void;
  onSelectBoss: (bossId: string) => void;
}

type WingFilter = 'all' | 'dungeon_5' | 'barrow_deeps' | 'hyjal_summit' | 'onyxia_lair';

const RAID_WINGS = [
  {
    id: 'dungeon_5' as const,
    tabLabel: '🏰 5人经典小本 (4王)',
    title: '🏰 Act 1 · 经典 5 人小副本起家线（死亡矿井 / 血色修道院 / 斯坦索姆 / 黑石塔上层）',
    badge: '5人小队起步',
    accent: 'border-amber-400/55 bg-amber-950/20',
    bossIds: [
      'boss_d5_vc_vancleef',
      'boss_d5_sm_whitemane',
      'boss_d5_strat_baron',
      'boss_d5_ubrs_drakkisath',
    ],
  },
  {
    id: 'barrow_deeps' as const,
    tabLabel: '❄️ 深穴 (9王)',
    title: '❄️ 冬泉谷 · 深穴（10人团本 · 9/9 全首领完整复刻含隐藏老九）',
    badge: '10人全9王',
    accent: 'border-cyan-400/50 bg-cyan-950/25',
    bossIds: [
      'boss_barrow_chillhowl',
      'boss_barrow_tangleclaw',
      'boss_barrow_spiders',
      'boss_barrow_well',
      'boss_barrow_amethrax',
      'boss_barrow_songwood',
      'boss_barrow_ravus_darlissa',
      'boss_barrow_sonia',
      'boss_barrow_umbrinoth',
    ],
  },
  {
    id: 'hyjal_summit' as const,
    tabLabel: '🌿 海加尔峰 (13王)',
    title: '🌿 海加尔峰 · 诺达希尔 13/13 全首领（门神+三支路+终局翼）',
    badge: '20人全13王',
    accent: 'border-emerald-400/50 bg-emerald-950/25',
    bossIds: [
      'boss_hyjal_bandalar',
      'boss_hyjal_gloomlurker',
      'boss_hyjal_gharalis',
      'boss_hyjal_kathris',
      'boss_hyjal_decay_ancient',
      'boss_hyjal_timelost',
      'boss_hyjal_sylvestris',
      'boss_hyjal_anara',
      'boss_hyjal_minderel',
      'boss_hyjal_stillwind',
      'boss_hyjal_thorns_council',
      'boss_hyjal_nythus',
      'boss_hyjal_wild_king',
    ],
  },
  {
    id: 'onyxia_lair' as const,
    tabLabel: '🔥 奥妮克希亚 (1王)',
    title: '🔥 尘泥沼泽 · 奥妮克希亚巢穴（无限服改版）',
    badge: '20人黑龙公主',
    accent: 'border-orange-400/55 bg-orange-950/25',
    bossIds: ['boss_onyxia_revamp'],
  },
] as const;

export function WorldMapModal({
  open,
  save,
  pack,
  onClose,
  onSelectBoss,
}: WorldMapModalProps) {
  const [wingFilter, setWingFilter] = useState<WingFilter>('all');
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const bossById = new Map(pack.bosses.map((b) => [b.id, b]));
  const lootById = new Map(pack.lootTables.map((l) => [l.id, l]));
  const itemById = new Map(pack.items.map((i) => [i.id, i]));
  const defeatedSet = new Set(save.campaign.defeatedBossIds);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-2 backdrop-blur-xs sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="wow-panel flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border-2 border-amber-400/70 shadow-[0_0_60px_rgba(245,158,11,0.28)]">
        {/* 顶部地图横幅 */}
        <div className="relative flex items-center justify-between gap-2 overflow-hidden border-b border-amber-500/35 px-3.5 py-3 sm:px-5 sm:py-3.5">
          <img
            src={ART_BACKDROPS.title}
            alt="艾泽拉斯团本大地图"
            className="absolute inset-0 h-full w-full object-cover opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0e121a]/95 via-[#0e121a]/80 to-amber-950/50" />

          <div className="relative z-10 flex min-w-0 items-center gap-2 sm:gap-2.5">
            <MapIcon className="h-5 w-5 shrink-0 text-amber-300" />
            <div className="min-w-0">
              <h2 className="truncate text-sm font-black text-amber-200 sm:text-base">
                艾泽拉斯无限服 · {pack.bosses.length} 大首领作战沙盘
              </h2>
              <p className="truncate text-[10.5px] text-stone-300 sm:text-[11px]">
                已首杀 {defeatedSet.size} / {pack.bosses.length} 位首领 · 点击任意首领直接锁定开荒目标
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="relative z-10 shrink-0 rounded-full border border-stone-600 bg-black/75 p-1.5 text-stone-200 hover:bg-stone-800 hover:text-white"
            aria-label="关闭副本大地图"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 副本翼快捷切换标签栏 */}
        <div className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto border-b border-stone-800 bg-black/45 px-3 py-2 sm:flex-wrap sm:gap-2 sm:overflow-visible sm:px-5">
          <button
            type="button"
            onClick={() => setWingFilter('all')}
            className={`shrink-0 whitespace-nowrap rounded-lg border px-2.5 py-1 text-xs font-black transition sm:px-3 ${
              wingFilter === 'all'
                ? 'border-amber-400 bg-amber-500/25 text-amber-100'
                : 'border-stone-700 bg-stone-900/70 text-stone-400 hover:text-stone-200'
            }`}
          >
            🌍 全部 ({pack.bosses.length})
          </button>
          {RAID_WINGS.map((w) => (
            <button
              key={w.id}
              type="button"
              onClick={() => setWingFilter(w.id)}
              className={`shrink-0 whitespace-nowrap rounded-lg border px-2.5 py-1 text-xs font-black transition sm:px-3 ${
                wingFilter === w.id
                  ? 'border-amber-400 bg-amber-500/25 text-amber-100'
                  : 'border-stone-700 bg-stone-900/70 text-stone-400 hover:text-stone-200'
              }`}
            >
              {w.tabLabel}
            </button>
          ))}
        </div>

        {/* 三大团本分区路线图 */}
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
          {RAID_WINGS.filter((w) => wingFilter === 'all' || w.id === wingFilter).map((wing) => {
            const wingBosses = wing.bossIds
              .map((id) => bossById.get(id))
              .filter((x): x is NonNullable<typeof x> => Boolean(x));

            return (
              <section
                key={wing.id}
                className={`rounded-xl border p-3.5 ${wing.accent}`}
              >
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-black text-amber-100">{wing.title}</h3>
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-full border border-emerald-400/45 bg-emerald-950/60 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-200">
                      进度 {wingBosses.filter((b) => defeatedSet.has(b.id)).length}/{wingBosses.length}
                    </span>
                    <span className="rounded-full border border-amber-400/40 bg-black/55 px-2.5 py-0.5 text-[10px] font-bold text-amber-200">
                      {wing.badge}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {wingBosses.map((boss) => {
                    const selected = save.campaign.selectedBossId === boss.id;
                    const cleared = defeatedSet.has(boss.id);
                    const table = lootById.get(boss.lootTableId);
                    const previewItems = (table?.entries ?? [])
                      .map((e) => itemById.get(e.itemId))
                      .filter((x): x is NonNullable<typeof x> => Boolean(x))
                      .slice(0, 3);

                    return (
                      <button
                        key={boss.id}
                        type="button"
                        onClick={() => {
                          onSelectBoss(boss.id);
                          onClose();
                        }}
                        className={`group flex flex-col overflow-hidden rounded-xl border-2 bg-[#0d1119]/90 text-left transition ${
                          selected
                            ? 'border-amber-400 shadow-[0_0_24px_rgba(245,158,11,0.4)]'
                            : 'border-stone-700/80 hover:-translate-y-0.5 hover:border-amber-400/65'
                        }`}
                      >
                        <div className="relative h-28 w-full overflow-hidden bg-black">
                          <img
                            src={getBossArtUrl(boss.id)}
                            alt={boss.name}
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#0d1119] via-[#0d1119]/30 to-transparent" />

                          <span className="absolute left-2 top-2 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">
                            {boss.raidSize}人 · {(boss.maxHp / 10000).toFixed(0)}万血
                          </span>

                          {cleared && (
                            <span className="absolute right-2 top-2 inline-flex items-center gap-0.5 rounded bg-emerald-600/90 px-1.5 py-0.5 text-[10px] font-black text-white">
                              <CheckCircle2 className="h-3 w-3" />
                              已首杀
                            </span>
                          )}
                          {!cleared && boss.victoryHpPct > 0 && (
                            <span className="absolute right-2 top-2 inline-flex items-center gap-0.5 rounded bg-sky-700/90 px-1.5 py-0.5 text-[10px] font-black text-sky-100">
                              <Sparkles className="h-3 w-3" />
                              {boss.victoryHpPct}%清醒胜
                            </span>
                          )}
                          {!cleared && boss.id === 'boss_barrow_umbrinoth' && (
                            <span className="absolute right-2 top-2 inline-flex items-center gap-0.5 rounded bg-purple-800/95 px-1.5 py-0.5 text-[10px] font-black text-purple-100">
                              <Flame className="h-3 w-3" />
                              隐藏老九
                            </span>
                          )}

                          <div className="absolute bottom-1.5 left-2.5 right-2.5">
                            <div className="wow-text-outline truncate text-sm font-black text-white">
                              {boss.name}
                            </div>
                            <div className="truncate text-[10px] text-amber-200/90">
                              {boss.subtitle}
                            </div>
                          </div>
                        </div>

                        {/* 核心掉落装备小图标预览 */}
                        <div className="flex flex-1 flex-col justify-between gap-2 p-2.5">
                          <div className="flex items-center gap-1.5">
                            {previewItems.map((it) => (
                              <div
                                key={it.id}
                                title={`[${it.name}] (${it.slot})`}
                                className={`h-8 w-8 overflow-hidden rounded border ${
                                  it.quality === 'legendary'
                                    ? 'border-orange-400'
                                    : it.quality === 'epic'
                                      ? 'border-purple-400'
                                      : 'border-sky-400'
                                }`}
                              >
                                <img
                                  src={getLootItemIconUrl(it)}
                                  alt={it.name}
                                  className="h-full w-full object-cover"
                                />
                              </div>
                            ))}
                            <span className="ml-auto inline-flex items-center gap-1 text-[10px] font-bold text-amber-300">
                              {selected ? (
                                <>
                                  <Shield className="h-3 w-3" /> 当前锁定
                                </>
                              ) : (
                                <>
                                  <Swords className="h-3 w-3" /> 选为目标
                                </>
                              )}
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
