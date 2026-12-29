import {
  getCommanderOrigin,
  getGuildRouteSpec,
  getTalentPointStatus,
} from '@wow-rl/core';
import type { HealthResponse, SaveEnvelope, WeekPhase } from '@wow-rl/shared';
import {
  BookOpen,
  Coins,
  HardDrive,
  HeartHandshake,
  Music,
  ShieldAlert,
  Sparkles,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useState } from 'react';
import { raidSfx } from '../audio/sfx';
import { ORIGIN_ART_BY_ID, resolveArtUrl } from '../data/art';

interface TopHudBarProps {
  save: SaveEnvelope;
  totalCodexCount: number;
  serverOnline: boolean;
  serverHealth: HealthResponse | null;
  onOpenCodex: () => void;
  onOpenTalents: () => void;
  onOpenGuildHall: () => void;
  onOpenRouteChoice: () => void;
  onOpenSaveModal: () => void;
}

const PHASE_STEPS: Array<{ key: WeekPhase[]; label: string }> = [
  { key: ['PREP_RECRUIT'], label: '1.营地整备' },
  { key: ['RAID_BRIEFING'], label: '2.战前讲本' },
  { key: ['RAID_COMBAT', 'RAID_WIPE_RECOVERY'], label: '3.团本指挥' },
  { key: ['POST_RAID_LOOT'], label: '4.开箱分赃' },
  { key: ['WEEK_SUMMARY'], label: '5.篝火复盘' },
];

export function TopHudBar({
  save,
  totalCodexCount,
  serverOnline,
  serverHealth,
  onOpenCodex,
  onOpenTalents,
  onOpenGuildHall,
  onOpenRouteChoice,
  onOpenSaveModal,
}: TopHudBarProps) {
  const { campaign, profile } = save;
  const r = campaign.resources;
  const [muted, setMuted] = useState(() => raidSfx.isMuted());
  const [bgmOn, setBgmOn] = useState(() => raidSfx.isBgmEnabled());
  const origin = getCommanderOrigin(campaign.commanderOriginId);
  const originImg = ORIGIN_ART_BY_ID[campaign.commanderOriginId] ?? resolveArtUrl(origin.portraitUrl);
  const talentPts = getTalentPointStatus(save);
  const routeSpec = getGuildRouteSpec(campaign.guildRoute);
  const actLabel =
    campaign.storyAct === 1
      ? 'Act1·5人本'
      : campaign.storyAct === 3
        ? 'Act3·25人大团'
        : 'Act2·10人深穴';

  return (
    <header className="wow-panel flex flex-col gap-1.5 rounded-lg px-2.5 py-2 sm:px-3">
      <div className="flex flex-wrap items-center justify-between gap-2 xl:flex-nowrap">
        {/* 团长头像 + 标题与周次（手机端右侧顺手放状态徽章，避免下方按钮栏多出一整行） */}
        <div className="flex w-full min-w-0 items-center justify-between gap-2 xl:w-auto xl:justify-start">
          <div className="flex min-w-0 items-center gap-2">
            <div
              title={`${origin.name} · ${origin.passiveTitle}：${origin.passiveDesc}`}
              className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full border-2 shadow-[0_0_12px_rgba(245,158,11,0.35)]"
              style={{ borderColor: origin.accentColor }}
            >
              <img
                src={originImg}
                alt={origin.name}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex min-w-0 flex-wrap items-center gap-1 sm:flex-nowrap sm:gap-1.5">
              <h1 className="truncate text-xs font-extrabold tracking-wide text-amber-300 sm:text-sm">
                无限服团长模拟器
              </h1>
              <span className="shrink-0 whitespace-nowrap rounded border border-amber-400/50 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">
                {campaign.commanderTitle}
                <span className="hidden sm:inline"> · {origin.classLabel}</span>
              </span>
              <span className="shrink-0 whitespace-nowrap rounded border border-stone-600 bg-stone-800/80 px-1.5 py-0.5 font-mono text-[10px] text-stone-200">
                {campaign.endlessMode
                  ? `无尽W${campaign.week}`
                  : `W${campaign.week}/${campaign.maxSeasonWeeks}`}
              </span>
            </div>
          </div>

          <span
            title={
              serverOnline
                ? `Hono 本地服务在线 (${serverHealth?.narrativeProvider ?? 'template'})`
                : '纯浏览器本地存档模式（无需启动服务端，刷新自动保留进度）'
            }
            className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-semibold sm:hidden ${
              serverOnline
                ? 'border-emerald-400/40 bg-emerald-950/70 text-emerald-200'
                : 'border-sky-400/45 bg-sky-950/70 text-sky-200'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                serverOnline ? 'bg-emerald-400' : 'bg-sky-400'
              }`}
            />
            {serverOnline ? '在线' : '本地存档'}
          </span>
        </div>

        {/* 四大核心资源 */}
        <div className="flex flex-wrap items-center gap-1 text-[11px] xl:flex-nowrap">
          <div
            className={`flex items-center gap-1 whitespace-nowrap rounded border px-1.5 py-1 ${
              r.sanity <= 25
                ? 'animate-pulse border-rose-400 bg-rose-950/80 text-rose-100'
                : 'border-rose-500/35 bg-rose-950/40'
            }`}
          >
            <ShieldAlert className="h-3 w-3 text-rose-300" />
            <span className="text-stone-300">心态</span>
            <span className="font-mono font-bold text-rose-200">{r.sanity}</span>
          </div>

          <div
            className={`flex items-center gap-1 whitespace-nowrap rounded border px-1.5 py-1 ${
              r.gold < 0
                ? 'border-red-400 bg-red-950/70'
                : 'border-amber-500/35 bg-amber-950/40'
            }`}
          >
            <Coins className="h-3 w-3 text-amber-300" />
            <span className="font-mono font-bold text-amber-200">
              {r.gold}G {r.silver}S
            </span>
          </div>

          <div
            title="集结号角：可在酒馆世界频道免费抽卡结交新战友（通关副本掉落！）"
            className="flex items-center gap-1 whitespace-nowrap rounded border border-orange-500/45 bg-orange-950/45 px-1.5 py-1"
          >
            <span>📯</span>
            <span className="font-mono font-bold text-orange-200">
              {campaign.recruitHorns ?? 0}
            </span>
          </div>

          <div className="flex items-center gap-1 whitespace-nowrap rounded border border-emerald-500/35 bg-emerald-950/40 px-1.5 py-1">
            <HeartHandshake className="h-3 w-3 text-emerald-300" />
            <span className="text-stone-300">凝聚</span>
            <span className="font-mono font-bold text-emerald-200">{r.cohesion}</span>
          </div>

          <div className="flex items-center gap-1 whitespace-nowrap rounded border border-sky-500/35 bg-sky-950/40 px-1.5 py-1">
            <Users className="h-3 w-3 text-sky-300" />
            <span className="text-stone-300">口碑</span>
            <span className="font-mono font-bold text-sky-200">{r.reputation}</span>
          </div>
        </div>

        {/* 天赋树、荣誉殿堂、图鉴、BGM/音效、存档与在线状态（手机端自动换行，PC 端紧凑单行） */}
        <div className="flex flex-wrap items-center gap-1 sm:shrink-0 sm:flex-nowrap">
          <button
            type="button"
            onClick={onOpenTalents}
            className={`relative inline-flex items-center gap-1 whitespace-nowrap rounded border px-2 py-1 text-[11px] font-bold transition ${
              talentPts.available > 0
                ? 'animate-pulse border-yellow-300 bg-amber-500/30 text-yellow-100 shadow-[0_0_12px_rgba(250,204,21,0.45)]'
                : 'border-sky-500/45 bg-sky-950/50 text-sky-100 hover:bg-sky-900/60'
            }`}
          >
            <Sparkles className="h-3 w-3" />
            天赋
            {talentPts.available > 0 && (
              <span className="rounded-full bg-yellow-300 px-1 font-mono text-[9.5px] font-black text-stone-950">
                +{talentPts.available}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenGuildHall}
            className="inline-flex items-center gap-1 whitespace-nowrap rounded border border-purple-400/50 bg-purple-950/50 px-2 py-1 text-[11px] font-bold text-purple-100 transition hover:bg-purple-900/60"
          >
            <Trophy className="h-3 w-3 text-amber-300" />
            殿堂
          </button>

          <button
            type="button"
            onClick={onOpenCodex}
            className="inline-flex items-center gap-1 whitespace-nowrap rounded border border-amber-400/55 bg-amber-500/20 px-2 py-1 text-[11px] font-bold text-amber-100 transition hover:bg-amber-500/30"
          >
            <BookOpen className="h-3 w-3" />
            图鉴 {profile.unlockedCodexIds.length}/{totalCodexCount}
          </button>

          <button
            type="button"
            onClick={() => setBgmOn(raidSfx.toggleBgm())}
            title={bgmOn ? '关闭艾泽拉斯合成 BGM' : '开启艾泽拉斯氛围 BGM'}
            aria-label={bgmOn ? '关闭背景音乐' : '开启背景音乐'}
            className={`inline-flex items-center justify-center rounded border p-1 transition ${
              bgmOn
                ? 'border-amber-400 bg-amber-500/25 text-amber-200'
                : 'border-stone-600 bg-stone-800/85 text-stone-400 hover:bg-stone-700'
            }`}
          >
            <Music className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setMuted(raidSfx.toggleMuted())}
            title={muted ? '开启合成音效' : '静音'}
            aria-label={muted ? '开启合成音效' : '静音'}
            className="inline-flex items-center justify-center rounded border border-stone-600 bg-stone-800/85 p-1 text-stone-200 transition hover:bg-stone-700"
          >
            {muted ? (
              <VolumeX className="h-3.5 w-3.5 text-stone-400" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-amber-300" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSaveModal}
            className="inline-flex items-center gap-1 whitespace-nowrap rounded border border-stone-600 bg-stone-800/85 px-2 py-1 text-[11px] font-semibold text-stone-100 transition hover:bg-stone-700"
          >
            <HardDrive className="h-3 w-3 text-amber-300" />
            存档
          </button>

          <span
            title={
              serverOnline
                ? `Hono 本地服务在线 (${serverHealth?.narrativeProvider ?? 'template'})`
                : '纯浏览器本地存档模式（无需启动服务端，刷新自动保留进度）'
            }
            className={`hidden items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-semibold sm:inline-flex ${
              serverOnline
                ? 'border-emerald-400/40 bg-emerald-950/70 text-emerald-200'
                : 'border-sky-400/45 bg-sky-950/70 text-sky-200'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                serverOnline ? 'bg-emerald-400' : 'bg-sky-400'
              }`}
            />
            {serverOnline ? '在线' : '本地存档'}
          </span>
        </div>
      </div>

      {/* 周 CD 阶段条 + 幕次与路线徽章（手机端单行横向滑动不占纵深，PC 端完整舒展） */}
      <div className="flex items-center justify-between gap-2 border-t border-stone-800/90 pt-1.5 text-[11px]">
        <div className="no-scrollbar flex min-w-0 flex-1 flex-nowrap items-center gap-1 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
          <span className="shrink-0 whitespace-nowrap rounded border border-cyan-400/50 bg-cyan-950/60 px-2 py-0.5 font-mono text-[10.5px] font-bold text-cyan-200">
            {actLabel}
          </span>
          {routeSpec ? (
            <button
              type="button"
              onClick={onOpenRouteChoice}
              title={`${routeSpec.name}：${routeSpec.tagline}`}
              className="shrink-0 whitespace-nowrap rounded border border-amber-400/55 bg-black/60 px-2 py-0.5 text-[10.5px] font-bold text-amber-100 hover:border-amber-300"
            >
              {routeSpec.name}
            </button>
          ) : campaign.storyAct >= 2 ? (
            <button
              type="button"
              onClick={onOpenRouteChoice}
              className="shrink-0 animate-pulse whitespace-nowrap rounded border border-fuchsia-400 bg-fuchsia-950/80 px-2 py-0.5 text-[10.5px] font-black text-fuchsia-100"
            >
              🧭 选路线!
            </button>
          ) : null}
          {PHASE_STEPS.map((step) => {
            const active = step.key.includes(campaign.phase);
            return (
              <span
                key={step.label}
                className={`shrink-0 whitespace-nowrap rounded px-2 py-0.5 font-semibold transition ${
                  active
                    ? 'border border-amber-400/60 bg-amber-500/25 text-amber-100 shadow-[0_0_10px_rgba(245,158,11,0.2)]'
                    : 'bg-black/35 text-stone-500'
                }`}
              >
                {step.label}
              </span>
            );
          })}
        </div>
        <div className="hidden shrink-0 font-mono text-[10px] text-stone-400 md:block">
          {campaign.guildName} · 首杀 {profile.totalBossKills} 次 · 灭团 {profile.totalWipes} 次 · 槽位 {save.slotId}
        </div>
      </div>
    </header>
  );
}
