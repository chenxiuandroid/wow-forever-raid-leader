import { useEffect, useState } from 'react';
import {
  ALL_23_GRAND_SLAM_IDS,
  BARROW_DEEPS_ALL_9_IDS,
  GUILD_COSMETICS,
  HYJAL_SUMMIT_ALL_13_IDS,
  getMemberEffectiveItemLevel,
} from '@wow-rl/core';
import type { ContentPack, SaveEnvelope } from '@wow-rl/shared';
import {
  BarChart3,
  Camera,
  CheckCircle2,
  Crown,
  History,
  Medal,
  Shield,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import {
  getBossArtUrl,
  getLootItemIconUrl,
  getMemberPortraitUrl,
} from '../data/art';

interface GuildHallModalProps {
  open: boolean;
  save: SaveEnvelope;
  pack: ContentPack;
  onClose: () => void;
  onInspectMember: (memberId: string) => void;
  onSelectBoss: (bossId: string) => void;
  onOpenPoster: () => void;
}

type GuildTab = 'dashboard' | 'armory' | 'trophies' | 'history';

export function GuildHallModal({
  open,
  save,
  pack,
  onClose,
  onInspectMember,
  onSelectBoss,
  onOpenPoster,
}: GuildHallModalProps) {
  const [tab, setTab] = useState<GuildTab>('dashboard');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const classById = new Map(pack.classes.map((c) => [c.id, c]));
  const itemById = new Map(pack.items.map((i) => [i.id, i]));
  const defeatedSet = new Set(save.campaign.defeatedBossIds);
  const ownedSet = new Set([
    ...save.campaign.activeRosterIds,
    ...save.campaign.benchMemberIds,
  ]);

  const rankedHeroes = pack.members
    .filter((m) => ownedSet.has(m.id))
    .map((m) => ({
      member: m,
      effectiveIlvl: getMemberEffectiveItemLevel(m, save, pack),
      gearIds: save.campaign.memberGear[m.id] ?? [],
      stats: save.campaign.memberStats[m.id] ?? {
        kills: 0,
        peakDps: m.referenceDps,
        goldSpent: 0,
        deaths: 0,
      },
      bond: save.campaign.rosterBond[m.id] ?? 55,
    }))
    .sort(
      (a, b) =>
        b.effectiveIlvl - a.effectiveIlvl ||
        b.gearIds.length - a.gearIds.length ||
        b.stats.peakDps - a.stats.peakDps,
    );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-2 backdrop-blur-xs sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="wow-panel flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border-2 border-amber-400/70 shadow-[0_0_55px_rgba(245,158,11,0.28)]">
        {/* 顶栏 */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/30 bg-black/60 px-3.5 py-2.5 sm:px-5 sm:py-3">
          <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            <Trophy className="h-5 w-5 shrink-0 text-amber-300" />
            <div className="min-w-0">
              <h2 className="truncate text-sm font-black text-amber-200 sm:text-base">
                {save.campaign.guildName} · 公会荣誉殿堂
              </h2>
              <p className="truncate text-[10.5px] text-stone-400 sm:text-[11px]">
                首杀 {defeatedSet.size}/{pack.bosses.length} · 紫/橙装{' '}
                {Object.values(save.campaign.memberGear).reduce((s, a) => s + a.length, 0)} · 净化{' '}
                {Object.values(save.campaign.purifiedGear).reduce((s, a) => s + a.length, 0)}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenPoster();
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-sky-400/70 bg-sky-950/70 px-2.5 py-1.5 text-[11px] font-black text-sky-100 hover:bg-sky-900/75 sm:gap-1.5 sm:px-3 sm:text-xs"
            >
              <Camera className="h-3.5 w-3.5 text-sky-300" />
              <span>战报海报</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-stone-600 bg-black/75 p-1.5 text-stone-200 hover:bg-stone-800 hover:text-white"
              aria-label="关闭公会荣誉殿堂"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 选项卡 */}
        <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto border-b border-stone-800 bg-black/30 px-3 py-2 sm:flex-wrap sm:gap-2 sm:overflow-visible sm:px-5 sm:py-2.5">
          <button
            type="button"
            onClick={() => setTab('dashboard')}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-bold transition sm:px-3 ${
              tab === 'dashboard'
                ? 'border-amber-400 bg-amber-500/25 text-amber-100'
                : 'border-stone-700 bg-stone-900/70 text-stone-400 hover:text-stone-200'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            赛季总览
          </button>
          <button
            type="button"
            onClick={() => setTab('armory')}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-bold transition sm:px-3 ${
              tab === 'armory'
                ? 'border-amber-400 bg-amber-500/25 text-amber-100'
                : 'border-stone-700 bg-stone-900/70 text-stone-400 hover:text-stone-200'
            }`}
          >
            <Crown className="h-3.5 w-3.5" />
            装等战力榜 ({rankedHeroes.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('trophies')}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-bold transition sm:px-3 ${
              tab === 'trophies'
                ? 'border-amber-400 bg-amber-500/25 text-amber-100'
                : 'border-stone-700 bg-stone-900/70 text-stone-400 hover:text-stone-200'
            }`}
          >
            <Medal className="h-3.5 w-3.5" />
            首杀纪念碑 ({defeatedSet.size}/{pack.bosses.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-bold transition sm:px-3 ${
              tab === 'history'
                ? 'border-amber-400 bg-amber-500/25 text-amber-100'
                : 'border-stone-700 bg-stone-900/70 text-stone-400 hover:text-stone-200'
            }`}
          >
            <History className="h-3.5 w-3.5" />
            周历编年史 ({save.campaign.weekHistory.length})
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {tab === 'dashboard' && (() => {
            const barrowCleared = BARROW_DEEPS_ALL_9_IDS.filter((id) => defeatedSet.has(id)).length;
            const hyjalCleared = HYJAL_SUMMIT_ALL_13_IDS.filter((id) => defeatedSet.has(id)).length;
            const onyxiaCleared = defeatedSet.has('boss_onyxia_revamp') ? 1 : 0;
            const nextUnclearedId = ALL_23_GRAND_SLAM_IDS.find((id) => !defeatedSet.has(id));
            const nextUnclearedBoss = nextUnclearedId
              ? pack.bosses.find((b) => b.id === nextUnclearedId)
              : null;
            const unlockedSet = new Set(save.profile.unlockedCodexIds);
            const volumes = [
              { key: 'meme', label: '无限服槽点志', color: 'from-amber-500 to-yellow-300' },
              { key: 'heartwarming', label: '艾泽拉斯温情录', color: 'from-emerald-500 to-teal-300' },
              { key: 'raid_moment', label: '团本名场面', color: 'from-rose-500 to-orange-400' },
              { key: 'ending', label: '命运结局卷', color: 'from-purple-500 to-fuchsia-400' },
            ] as const;

            const wingBars = [
              { label: '❄️ 深穴（10人全9王）', cur: barrowCleared, max: 9, grad: 'from-cyan-500 to-sky-300' },
              { label: '🌿 海加尔峰（20人全13王）', cur: hyjalCleared, max: 13, grad: 'from-emerald-500 to-lime-300' },
              { label: '🔥 奥妮克希亚巢穴（黑龙改版）', cur: onyxiaCleared, max: 1, grad: 'from-orange-500 to-amber-300' },
            ];

            return (
              <div className="space-y-4">
                {/* 顶行 4 KPI 大卡 */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl border border-amber-500/40 bg-black/55 p-3">
                    <div className="text-[11px] text-stone-400">23/23 大满贯进度</div>
                    <div className="mt-1 font-mono text-2xl font-black text-amber-300">
                      {defeatedSet.size} / {pack.bosses.length}
                    </div>
                  </div>
                  <div className="rounded-xl border border-purple-500/40 bg-black/55 p-3">
                    <div className="text-[11px] text-stone-400">已穿紫橙 / 圣光净化</div>
                    <div className="mt-1 font-mono text-2xl font-black text-purple-200">
                      {Object.values(save.campaign.memberGear).reduce((s, a) => s + a.length, 0)} /{' '}
                      <span className="text-amber-300">
                        {Object.values(save.campaign.purifiedGear).reduce((s, a) => s + a.length, 0)}
                      </span>
                    </div>
                  </div>
                  <div className="rounded-xl border border-orange-500/40 bg-black/55 p-3">
                    <div className="text-[11px] text-stone-400">传说橙杖 / 马厩收藏</div>
                    <div className="mt-1 font-mono text-2xl font-black text-orange-300">
                      {save.campaign.legendaryStage}/4 · {save.campaign.unlockedCosmeticIds.length}/{GUILD_COSMETICS.length}
                    </div>
                  </div>
                  <div className="rounded-xl border border-sky-500/40 bg-black/55 p-3">
                    <div className="text-[11px] text-stone-400">80 幅回忆录图鉴</div>
                    <div className="mt-1 font-mono text-2xl font-black text-sky-300">
                      {save.profile.unlockedCodexIds.length} / {pack.codex.length}
                    </div>
                  </div>
                </div>

                {/* 左右两栏：三大团本进度条 + 四卷图鉴完成度 */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-3 rounded-xl border border-stone-800 bg-black/50 p-4">
                    <h3 className="text-xs font-black text-amber-300">
                      🗺️ 三大团本首杀制霸进度
                    </h3>
                    {wingBars.map((wb) => (
                      <div key={wb.label}>
                        <div className="mb-1 flex justify-between text-xs">
                          <span className="font-bold text-stone-200">{wb.label}</span>
                          <span className="font-mono font-black text-amber-200">
                            {wb.cur} / {wb.max}
                          </span>
                        </div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-stone-900">
                          <div
                            className={`h-full rounded-full bg-gradient-to-r ${wb.grad} transition-all`}
                            style={{ width: `${Math.round((wb.cur / wb.max) * 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}

                    {nextUnclearedBoss && (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectBoss(nextUnclearedBoss.id);
                          onClose();
                        }}
                        className="wow-gold-btn mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-black"
                      >
                        <Swords className="h-3.5 w-3.5" />
                        一键锁定下一位未首杀首领：{nextUnclearedBoss.name}
                      </button>
                    )}
                  </div>

                  <div className="space-y-3 rounded-xl border border-stone-800 bg-black/50 p-4">
                    <h3 className="text-xs font-black text-amber-300">
                      📖 《无限服百态回忆录》四卷收集进度
                    </h3>
                    {volumes.map((v) => {
                      const allV = pack.codex.filter((c) => c.volume === v.key);
                      const gotV = allV.filter((c) => unlockedSet.has(c.id)).length;
                      return (
                        <div key={v.key}>
                          <div className="mb-1 flex justify-between text-xs">
                            <span className="font-bold text-stone-200">{v.label}</span>
                            <span className="font-mono font-black text-stone-200">
                              {gotV} / {allV.length}
                            </span>
                          </div>
                          <div className="h-2.5 overflow-hidden rounded-full bg-stone-900">
                            <div
                              className={`h-full rounded-full bg-gradient-to-r ${v.color} transition-all`}
                              style={{
                                width: `${allV.length > 0 ? Math.round((gotV / allV.length) * 100) : 0}%`,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })()}

          {tab === 'armory' && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {rankedHeroes.map((row, idx) => {
                const cls = classById.get(row.member.classId);
                const ilvlGain = row.effectiveIlvl - row.member.itemLevel;
                return (
                  <button
                    key={row.member.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onInspectMember(row.member.id);
                    }}
                    className="flex items-center gap-3 rounded-xl border border-stone-700/80 bg-black/50 p-2.5 text-left transition hover:border-amber-400/80 hover:bg-amber-950/20"
                  >
                    <span className="w-6 shrink-0 text-center font-mono text-xs font-black text-amber-300">
                      #{idx + 1}
                    </span>
                    <img
                      src={getMemberPortraitUrl(row.member)}
                      alt={row.member.name}
                      className="h-11 w-11 shrink-0 rounded-full border-2 object-cover"
                      style={{ borderColor: cls?.colorHex ?? '#fbbf24' }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="truncate text-xs font-black"
                          style={{ color: cls?.colorHex ?? '#fff' }}
                        >
                          {row.member.name}
                        </span>
                        <span className="shrink-0 rounded bg-purple-950/90 px-1.5 py-0.5 font-mono text-[10.5px] font-black text-purple-200">
                          装等 {row.effectiveIlvl}
                          {ilvlGain > 0 ? ` (+${ilvlGain})` : ''}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-2 text-[10px] text-stone-400">
                        <span>
                          峰值 {row.stats.peakDps} DPS · 首杀 {row.stats.kills} · 羁绊 {row.bond}
                        </span>
                        <div className="flex items-center gap-1">
                          {row.gearIds.slice(0, 4).map((gid) => {
                            const it = itemById.get(gid);
                            if (!it) return null;
                            const isPur = (save.campaign.purifiedGear[row.member.id] ?? []).includes(gid);
                            return (
                              <img
                                key={gid}
                                src={getLootItemIconUrl(it)}
                                alt={it.name}
                                title={isPur ? `✨已净化·${it.name}` : it.name}
                                className={`h-5 w-5 rounded border object-cover ${
                                  isPur
                                    ? 'border-amber-300 shadow-[0_0_8px_rgba(251,191,36,0.7)]'
                                    : 'border-purple-400'
                                }`}
                              />
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {tab === 'trophies' && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {pack.bosses.map((boss) => {
                const cleared = defeatedSet.has(boss.id);
                return (
                  <div
                    key={boss.id}
                    className={`overflow-hidden rounded-xl border-2 ${
                      cleared
                        ? 'border-emerald-400/75 bg-emerald-950/20 shadow-[0_0_20px_rgba(16,185,129,0.2)]'
                        : 'border-stone-800 bg-black/50 opacity-70'
                    }`}
                  >
                    <div className="relative h-28 w-full overflow-hidden bg-black">
                      <img
                        src={getBossArtUrl(boss.id)}
                        alt={boss.name}
                        className={`h-full w-full object-cover ${cleared ? '' : 'brightness-40 grayscale'}`}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-black/25" />
                      {cleared ? (
                        <span className="absolute right-2 top-2 inline-flex items-center gap-0.5 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-black text-white">
                          <CheckCircle2 className="h-3 w-3" />
                          已首杀
                        </span>
                      ) : (
                        <span className="absolute right-2 top-2 inline-flex items-center gap-0.5 rounded-full bg-stone-800/90 px-2 py-0.5 text-[10px] font-bold text-stone-300">
                          <Shield className="h-3 w-3" />
                          待攻克
                        </span>
                      )}
                      <div className="absolute bottom-2 left-2.5 right-2.5">
                        <div className="wow-text-outline truncate text-xs font-black text-white">
                          {boss.name}
                        </div>
                        <div className="truncate text-[10px] text-amber-200/85">
                          {boss.raidName}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'history' && (
            <div className="space-y-2">
              {save.campaign.weekHistory.length === 0 ? (
                <p className="py-10 text-center text-xs text-stone-400">
                  尚未完成首个团本 CD，击败第一位首领后将在此刻录公会传奇编年史！
                </p>
              ) : (
                save.campaign.weekHistory.map((h, i) => (
                  <div
                    key={`${h.week}-${i}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-800 bg-black/50 px-4 py-3 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-amber-500/20 px-2 py-0.5 font-mono text-[11px] font-black text-amber-300">
                          第 {h.week} 周
                        </span>
                        <span className="font-black text-white">{h.bossName}</span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            h.outcome === 'kill'
                              ? 'bg-emerald-950 text-emerald-300'
                              : 'bg-rose-950 text-rose-300'
                          }`}
                        >
                          {h.outcome === 'kill' ? '成功击杀' : '遗憾散团'}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-stone-300">{h.ngaHeadline}</p>
                    </div>
                    <div className="font-mono text-[11px] text-stone-400">
                      总拍 {h.lootPotGold}G · 灭团 {h.wipes} 次 · 榜一 {h.topDpsName} ({h.topDpsValue})
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
