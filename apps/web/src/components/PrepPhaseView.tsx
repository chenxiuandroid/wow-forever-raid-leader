import { useEffect, useMemo, useState } from 'react';
import {
  DUNGEON_5_ALL_4_IDS,
  PREP_SUPPLIES,
  computeCosmeticBonuses,
  computeTalentBonuses,
  evaluateSquadComposition,
  getActProgressionStatus,
  getGuildRouteSpec,
  resolveEffectiveMemberDef,
  type PrepSupplyKey,
} from '@wow-rl/core';
import type {
  ClassDef,
  ContentPack,
  EventDef,
  MemberDef,
  SaveEnvelope,
  TraitDef,
} from '@wow-rl/shared';
import {
  AlertTriangle,
  CheckCircle2,
  Crown,
  Eye,
  Flame,
  Map as MapIcon,
  Mic,
  Search,
  Shield,
  ShoppingBag,
  Sparkles,
  Swords,
  Target,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  ART_BACKDROPS,
  STORY_CG,
  getBossArtUrl,
  getEventArtworkUrl,
  getMemberPortraitUrl,
  resolveArtUrl,
} from '../data/art';
import type { ChatterLine } from '../stores/useGameStore';

interface PrepPhaseViewProps {
  save: SaveEnvelope;
  pack: ContentPack;
  activePrepEvent: EventDef | null;
  lastEventBanner: string | null;
  selectedMemberId: string;
  chatterFeed: ChatterLine[];
  busy: boolean;
  onSelectMember: (id: string) => void;
  onChooseBoss: (bossId: string) => void;
  onAutoFillSquad: () => void;
  onToggleMember: (memberId: string) => void;
  onInspectCandidate: (memberId: string) => void;
  onRecruitCandidate: (memberId: string) => void;
  onBuySupply: (key: PrepSupplyKey) => void;
  onTriggerEvent: () => void;
  onAnswerEvent: (choiceId: string) => void;
  onEnterBriefing: () => void;
  onInspectMember: (memberId: string) => void;
  onOpenWorldMap: () => void;
  onOpenDummyParse: () => void;
  onOpenLegendaryForge: () => void;
  onOpenStable: () => void;
  onOpenGacha: () => void;
  onOpenRouteChoice: () => void;
  onPromoteAct: () => void;
  onFetchFlavor: (
    kind: 'whisper' | 'yy_chatter' | 'nga_post' | 'wipe_comfort',
    memberId?: string,
  ) => void;
}

const ROLE_LABELS: Record<MemberDef['primaryRole'], string> = {
  tank: '坦',
  healer: '奶',
  melee: '近',
  ranged: '远',
};

type CampDrawer = 'none' | 'event' | 'lfg' | 'supplies' | 'roster';

export function PrepPhaseView({
  save,
  pack,
  activePrepEvent,
  lastEventBanner,
  chatterFeed,
  busy,
  onChooseBoss,
  onAutoFillSquad,
  onToggleMember,
  onInspectCandidate,
  onRecruitCandidate,
  onBuySupply,
  onTriggerEvent,
  onAnswerEvent,
  onEnterBriefing,
  onInspectMember,
  onOpenWorldMap,
  onOpenDummyParse,
  onOpenLegendaryForge,
  onOpenStable,
  onOpenGacha,
  onOpenRouteChoice,
  onPromoteAct,
  onFetchFlavor,
}: PrepPhaseViewProps) {
  const { campaign } = save;
  const [drawer, setDrawer] = useState<CampDrawer>('none');
  const [bubbleTick, setBubbleTick] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setBubbleTick((t) => t + 1), 4200);
    return () => window.clearInterval(id);
  }, []);

  const classById = useMemo(
    () => new Map<string, ClassDef>(pack.classes.map((c) => [c.id, c])),
    [pack.classes],
  );
  const traitById = useMemo(
    () => new Map<string, TraitDef>(pack.traits.map((t) => [t.id, t])),
    [pack.traits],
  );
  const memberById = useMemo(
    () => new Map<string, MemberDef>(pack.members.map((m) => [m.id, m])),
    [pack.members],
  );
  const memberByName = useMemo(
    () => new Map<string, MemberDef>(pack.members.map((m) => [m.name, m])),
    [pack.members],
  );

  const squadEval = evaluateSquadComposition(
    pack,
    campaign.activeRosterIds,
    campaign.selectedBossId,
    campaign.prepBuffs,
    save,
  );
  const actStatus = getActProgressionStatus(save);
  const routeSpec = getGuildRouteSpec(campaign.guildRoute);

  const activeMembers = campaign.activeRosterIds
    .map((id) => memberById.get(id))
    .filter((m): m is MemberDef => Boolean(m))
    .map((m) => resolveEffectiveMemberDef(m, save));
  const benchMembers = campaign.benchMemberIds
    .map((id) => memberById.get(id))
    .filter((m): m is MemberDef => Boolean(m))
    .map((m) => resolveEffectiveMemberDef(m, save));
  const lfgCandidates = campaign.lfgCandidateIds
    .map((id) => memberById.get(id))
    .filter((m): m is MemberDef => Boolean(m));

  const inspectedSet = new Set(campaign.inspectedMemberIds);
  const absentSet = new Set(campaign.absentMemberIds);
  const defeatedSet = new Set(campaign.defeatedBossIds);

  const speakerMember = activePrepEvent?.speakerMemberId
    ? memberById.get(activePrepEvent.speakerMemberId)
    : activeMembers[0];

  const bubbleMember =
    activeMembers.length > 0
      ? activeMembers[bubbleTick % activeMembers.length]
      : undefined;
  const bubbleQuote = bubbleMember
    ? (bubbleMember.yyQuotes[bubbleTick % bubbleMember.yyQuotes.length] ?? '').split('\n')[0]
    : '';

  const boughtCount = [
    campaign.prepBuffs.flasked,
    campaign.prepBuffs.resistPotions,
    campaign.prepBuffs.broochReady,
    campaign.prepBuffs.repairBot,
  ].filter(Boolean).length;
  const cosmeticBonus = computeCosmeticBonuses(save);

  return (
    <div className="flex flex-col gap-3">
      {lastEventBanner && (
        <div className="rounded-lg border border-amber-500/40 bg-[#121622]/90 px-3.5 py-2 text-xs font-medium text-amber-100 shadow-sm">
          {lastEventBanner}
        </div>
      )}

      {/* 从零起家幕次引导 & 路线抉择状态横幅 */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-cyan-500/40 bg-gradient-to-r from-[#0e1624]/95 via-[#121828]/95 to-[#1a1326]/95 px-3.5 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded bg-cyan-950/90 px-2 py-0.5 font-mono text-[11px] font-black text-cyan-200">
            {actStatus.currentAct === 1
              ? 'Act 1 · 五人小本草创期'
              : actStatus.currentAct === 2
                ? 'Act 2 · 十人深穴开荒期'
                : 'Act 3 · 20/25人海加尔峰征途'}
          </span>
          <span className="text-stone-200">{actStatus.requirementText}</span>
          {routeSpec && (
            <span className="rounded border border-amber-400/50 bg-black/55 px-2 py-0.5 text-[11px] font-bold text-amber-200">
              路线：{routeSpec.name}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {actStatus.currentAct === 1 && activeMembers.length < 4 && (
            <button
              type="button"
              onClick={onOpenGacha}
              className="animate-pulse rounded-md border border-yellow-300 bg-amber-500/30 px-3 py-1 text-xs font-black text-yellow-100 hover:bg-amber-500/45"
            >
              🎴 去酒馆用免费号角抽卡凑齐 5 人小队！(📯×{campaign.recruitHorns ?? 0})
            </button>
          )}
          {actStatus.canPromote && (
            <button
              type="button"
              onClick={onPromoteAct}
              className="wow-gold-btn animate-pulse rounded-md px-3.5 py-1 text-xs font-black shadow-[0_0_20px_rgba(245,158,11,0.5)]"
            >
              🎺 立即晋级 {actStatus.nextAct === 2 ? 'Act 2 · 10人深穴开荒团' : 'Act 3 · 20/25人海加尔峰大团'}！
            </button>
          )}
          {actStatus.needsRouteChoice && (
            <button
              type="button"
              onClick={onOpenRouteChoice}
              className="animate-pulse rounded-md border border-fuchsia-300 bg-fuchsia-700/45 px-3 py-1 text-xs font-black text-fuchsia-100 shadow-[0_0_18px_rgba(217,70,239,0.45)] hover:bg-fuchsia-700/65"
            >
              🧭 现实十字路口：三选一决定公会路线！
            </button>
          )}
        </div>
      </div>

      {/* 1. 全景交互式艾泽拉斯营地篝火大厅（PC 端悬浮热区，手机端清爽全景 + 拇指快捷面板零重叠） */}
      <section className="relative overflow-hidden rounded-xl border border-amber-500/45 bg-black shadow-[0_18px_45px_rgba(0,0,0,0.65)]">
        <div
          className="relative h-[225px] w-full bg-cover bg-center sm:h-[270px] md:h-[360px]"
          style={{ backgroundImage: `url(${ART_BACKDROPS.camp})` }}
        >
          {/* 氛围暗角与底部过渡 */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080b11] via-[#080b11]/25 to-[#080b11]/55" />

          {/* 左上角营地告示牌 & 公会已装备坐骑/战旗徽章 */}
          <div className="absolute left-2.5 top-2.5 z-20 flex max-w-[calc(100%-1.25rem)] flex-col gap-1 sm:left-3 sm:top-3 sm:max-w-xs sm:gap-1.5">
            <div className="inline-flex w-fit max-w-full items-center gap-1.5 rounded-full border border-amber-400/50 bg-[#0d1119]/88 px-2.5 py-1 text-[11px] font-extrabold text-amber-200 backdrop-blur-md sm:gap-2 sm:px-3 sm:text-xs">
              <Flame className="h-3.5 w-3.5 shrink-0 text-orange-400" />
              <span className="truncate">{campaign.guildName} · 营地</span>
              <span className="shrink-0 rounded bg-amber-500/25 px-1.5 py-0.2 font-mono text-[10px] text-amber-100">
                行动点 {campaign.prepActionsLeft}
              </span>
            </div>
            {(cosmeticBonus.equippedMount || cosmeticBonus.equippedBanner) && (
              <div className="flex flex-wrap gap-1">
                {cosmeticBonus.equippedMount && (
                  <span className="rounded-full border border-sky-400/55 bg-[#0a1622]/90 px-2 py-0.5 text-[10px] font-bold text-sky-200 backdrop-blur-md sm:px-2.5">
                    🐴 {cosmeticBonus.equippedMount.shortLabel}
                  </span>
                )}
                {cosmeticBonus.equippedBanner && (
                  <span className="rounded-full border border-amber-400/65 bg-[#1b1206]/90 px-2 py-0.5 text-[10px] font-bold text-amber-200 backdrop-blur-md sm:px-2.5">
                    🚩 {cosmeticBonus.equippedBanner.shortLabel}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* 手机端专属：居中的清爽主开团传送门 CTA，无其余悬浮胶囊互撞 */}
          <button
            type="button"
            disabled={!squadEval.canLaunch}
            onClick={onEnterBriefing}
            className="absolute left-1/2 top-[40%] z-20 flex max-w-[90%] -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 rounded-full border-2 border-amber-300/90 bg-[#121622]/92 px-3.5 py-2 text-xs font-black text-amber-100 shadow-[0_0_24px_rgba(245,158,11,0.5)] backdrop-blur-md transition active:scale-95 disabled:opacity-50 md:hidden"
          >
            <Swords className="h-4 w-4 shrink-0 text-amber-300" />
            <span className="truncate">
              踏入传送门 · {squadEval.boss.name} ({squadEval.total}/{squadEval.required})
            </span>
          </button>

          {/* 桌面端（md+）5 个直接锚定在原画地标上的交互热区 */}
          {/* 热区 A：副本冰门 -> 直接开团 */}
          <button
            type="button"
            disabled={!squadEval.canLaunch}
            onClick={onEnterBriefing}
            className="group absolute left-1/2 top-[15%] z-20 hidden -translate-x-1/2 items-center gap-2 rounded-full border-2 border-amber-300/90 bg-[#121622]/90 px-4 py-2 text-xs font-black text-amber-100 shadow-[0_0_25px_rgba(245,158,11,0.5)] backdrop-blur-md transition hover:scale-105 hover:bg-amber-500 hover:text-stone-950 disabled:opacity-50 md:flex"
          >
            <Swords className="h-4 w-4 text-amber-300 group-hover:text-stone-950" />
            <span>
              踏入传送门 · {squadEval.boss.name}（{squadEval.total}/{squadEval.required}人）
            </span>
          </button>

          {/* 热区 B：营地篝火叹号 -> 突发事件 */}
          <button
            type="button"
            onClick={() => {
              if (!activePrepEvent && campaign.prepActionsLeft > 0) {
                onTriggerEvent();
              }
              setDrawer('event');
            }}
            className={`absolute left-[38%] top-[46%] z-20 hidden -translate-x-1/2 items-center gap-1.5 rounded-full border-2 px-3.5 py-1.5 text-xs font-black backdrop-blur-md transition hover:scale-105 md:flex ${
              activePrepEvent
                ? 'animate-quest-ring border-yellow-300 bg-amber-500/90 text-stone-950'
                : 'border-amber-400/60 bg-[#121622]/85 text-amber-200 hover:border-amber-300'
            }`}
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-yellow-300 font-mono text-xs font-black text-stone-950">
              !
            </span>
            <span>
              {activePrepEvent ? `营地突发：${activePrepEvent.title.slice(0, 10)}…` : '篝火趣事 / 群聊'}
            </span>
          </button>

          {/* 热区 C：世界频道酒馆抽卡招募大厅 */}
          <button
            type="button"
            onClick={onOpenGacha}
            className="absolute right-[20%] top-[32%] z-20 hidden items-center gap-1.5 rounded-full border-2 border-amber-300/90 bg-[#1d1407]/92 px-3.5 py-1.5 text-xs font-black text-amber-100 shadow-[0_0_22px_rgba(245,158,11,0.5)] backdrop-blur-md transition hover:scale-105 hover:bg-amber-500/35 md:flex"
          >
            <Sparkles className="h-3.5 w-3.5 text-yellow-300" />
            <span>🎴 酒馆抽卡招募（📯×{campaign.recruitHorns ?? 0}）</span>
          </button>

          {/* 热区 D：地精补给车 -> 药水合剂 */}
          <button
            type="button"
            onClick={() => setDrawer('supplies')}
            className="absolute right-[8%] top-[54%] z-20 hidden items-center gap-1.5 rounded-full border-2 border-emerald-400/75 bg-[#0f1f18]/90 px-3.5 py-1.5 text-xs font-extrabold text-emerald-100 shadow-[0_0_18px_rgba(16,185,129,0.35)] backdrop-blur-md transition hover:scale-105 hover:bg-emerald-500/30 md:flex"
          >
            <ShoppingBag className="h-3.5 w-3.5 text-emerald-300" />
            <span>地精补给车 ({boughtCount}/4)</span>
          </button>

          {/* 热区 E：营地首领木桩 -> 30s Details! 实测打榜 */}
          <button
            type="button"
            onClick={onOpenDummyParse}
            className="absolute left-[10%] top-[54%] z-20 hidden items-center gap-1.5 rounded-full border-2 border-orange-400/80 bg-[#1f130a]/90 px-3.5 py-1.5 text-xs font-extrabold text-orange-100 shadow-[0_0_18px_rgba(249,115,22,0.4)] backdrop-blur-md transition hover:scale-105 hover:bg-orange-500/35 md:flex"
          >
            <Target className="h-3.5 w-3.5 text-orange-300" />
            <span>🪵 营地木桩打榜</span>
          </button>

          {/* 营地前景：围炉主力团员手绘头像（手机端单行横向滑动，PC 端与冒泡吐槽同台） */}
          <div className="absolute inset-x-2.5 bottom-2.5 z-20 flex items-end justify-between gap-2 md:inset-x-3 md:bottom-3 md:flex-wrap">
            <div className="no-scrollbar flex w-full flex-nowrap items-end gap-2 overflow-x-auto pt-12 md:w-auto md:flex-wrap md:overflow-visible md:pt-0">
              {activeMembers.slice(0, 10).map((m, mIdx) => {
                const cls = classById.get(m.classId);
                const isSpeaking = bubbleMember?.id === m.id;
                const gearCount = (campaign.memberGear[m.id] ?? []).length;
                const purifiedCount = (campaign.purifiedGear[m.id] ?? []).length;
                const isLegHolder =
                  campaign.legendaryStage === 4 && campaign.legendaryHolderId === m.id;
                return (
                  <div key={m.id} className="relative flex shrink-0 flex-col items-center">
                    {isSpeaking && bubbleQuote && (
                      <div
                        className={`animate-float-slow pointer-events-none absolute -top-11 z-30 hidden w-52 rounded-lg border border-amber-400/75 bg-[#12151e]/95 px-2.5 py-1 text-center text-[10.5px] font-bold text-amber-100 shadow-xl md:block ${
                          mIdx === 0 ? 'left-0' : 'left-1/2 -translate-x-1/2'
                        }`}
                      >
                        <span className="line-clamp-2">{bubbleQuote}</span>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => onInspectMember(m.id)}
                      title={`${m.name}（点击打开暴雪英雄检视纸娃娃 & 5人本净化 / 请喝麦酒）`}
                      className={`relative h-11 w-11 overflow-hidden rounded-full border-2 bg-black shadow-lg transition hover:scale-110 md:h-12 md:w-12 ${
                        isLegHolder
                          ? 'ring-2 ring-orange-400 shadow-[0_0_18px_rgba(251,146,60,0.85)]'
                          : isSpeaking
                            ? 'ring-2 ring-amber-300'
                            : ''
                      }`}
                      style={{ borderColor: isLegHolder ? '#fb923c' : (cls?.colorHex ?? '#fbbf24') }}
                    >
                      <img
                        src={getMemberPortraitUrl(m)}
                        alt={m.name}
                        className={`h-full w-full object-cover ${m.isOfflineMeme ? 'grayscale opacity-75' : ''}`}
                      />
                      {m.castTier === 'streamer_guest' && (
                        <Mic className="absolute bottom-0.5 right-0.5 h-3.5 w-3.5 rounded-full bg-fuchsia-700 p-0.5 text-white" />
                      )}
                      {isLegHolder ? (
                        <span className="absolute bottom-0 left-0 rounded-tr bg-orange-600/95 px-1 font-mono text-[8px] font-black text-yellow-100">
                          🌟橙
                        </span>
                      ) : purifiedCount > 0 ? (
                        <span className="absolute bottom-0 left-0 rounded-tr bg-amber-500/95 px-1 font-mono text-[8px] font-black text-stone-950">
                          ✨{purifiedCount}
                        </span>
                      ) : gearCount > 0 ? (
                        <span className="absolute bottom-0 left-0 rounded-tr bg-purple-700/95 px-1 font-mono text-[8px] font-black text-purple-100">
                          {gearCount}紫
                        </span>
                      ) : null}
                      {m.hasTankBadge && (
                        <Shield className="absolute left-0.5 top-0.5 h-3.5 w-3.5 rounded-full bg-stone-900/90 p-0.5 text-amber-300" />
                      )}
                      {m.hasLeaderCrown && (
                        <Crown className="absolute left-0.5 top-0.5 h-3.5 w-3.5 rounded-full bg-stone-900/90 p-0.5 text-yellow-300" />
                      )}
                    </button>
                    <span
                      className="wow-text-outline mt-0.5 max-w-[56px] truncate text-[10px] font-extrabold md:max-w-[60px]"
                      style={{ color: cls?.colorHex ?? '#fff' }}
                    >
                      {m.name.split(' ')[0]}
                    </span>
                  </div>
                );
              })}
              {activeMembers.length > 10 && (
                <button
                  type="button"
                  onClick={() => setDrawer('roster')}
                  className="flex h-11 shrink-0 items-center rounded-full border border-amber-400/50 bg-black/75 px-3 text-xs font-bold text-amber-200 hover:bg-amber-500/20 md:h-12"
                >
                  +{activeMembers.length - 10} 人
                </button>
              )}
            </div>

            <div className="hidden items-center gap-1.5 md:flex">
              <button
                type="button"
                onClick={onAutoFillSquad}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-400/60 bg-black/75 px-3 py-1.5 text-xs font-bold text-amber-200 backdrop-blur-md hover:bg-amber-500/25"
              >
                <Users className="h-3.5 w-3.5" />
                一键标准编队
              </button>
              <button
                type="button"
                onClick={() => setDrawer('roster')}
                className="inline-flex items-center gap-1 rounded-lg border border-stone-500/80 bg-black/75 px-3 py-1.5 text-xs font-bold text-stone-100 backdrop-blur-md hover:bg-stone-800"
              >
                替补与换人 ({benchMembers.length})
              </button>
            </div>
          </div>
        </div>

        {/* 手机端专属营地快捷控制台（零重叠、大触控热区，完整覆盖 4 地标 + 编队） */}
        <div className="grid grid-cols-2 gap-1.5 border-t border-amber-500/30 bg-[#0b0f18] p-2.5 md:hidden">
          <button
            type="button"
            onClick={onOpenGacha}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-amber-400/85 bg-amber-950/70 px-2.5 py-2 text-xs font-black text-amber-100 active:scale-95"
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-yellow-300" />
            <span className="truncate">酒馆抽卡 (📯{campaign.recruitHorns ?? 0})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (!activePrepEvent && campaign.prepActionsLeft > 0) {
                onTriggerEvent();
              }
              setDrawer('event');
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-black active:scale-95 ${
              activePrepEvent
                ? 'border-yellow-300 bg-amber-500/30 text-yellow-100'
                : 'border-amber-400/50 bg-[#131826] text-amber-200'
            }`}
          >
            <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-yellow-300 font-mono text-[10px] font-black text-stone-950">
              !
            </span>
            <span className="truncate">
              {activePrepEvent ? '营地突发事件' : '篝火趣事 / 群聊'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setDrawer('supplies')}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-emerald-400/65 bg-emerald-950/55 px-2.5 py-2 text-xs font-bold text-emerald-100 active:scale-95"
          >
            <ShoppingBag className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
            <span className="truncate">地精补给 ({boughtCount}/4)</span>
          </button>

          <button
            type="button"
            onClick={onOpenDummyParse}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-orange-400/65 bg-orange-950/55 px-2.5 py-2 text-xs font-bold text-orange-100 active:scale-95"
          >
            <Target className="h-3.5 w-3.5 shrink-0 text-orange-300" />
            <span className="truncate">木桩打榜实测</span>
          </button>

          <button
            type="button"
            onClick={onAutoFillSquad}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-amber-400/50 bg-black/70 px-2.5 py-2 text-xs font-bold text-amber-200 active:scale-95"
          >
            <Users className="h-3.5 w-3.5 shrink-0" />
            <span>一键标准编队</span>
          </button>

          <button
            type="button"
            onClick={() => setDrawer('roster')}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-stone-600 bg-black/70 px-2.5 py-2 text-xs font-bold text-stone-100 active:scale-95"
          >
            <span>替补与换人 ({benchMembers.length})</span>
          </button>
        </div>
      </section>

      {/* 2. 下半区：5 大手绘首领画廊选本 + 小队光环条 */}
      <section className="wow-panel rounded-xl p-3.5">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="flex items-center gap-1.5 text-sm font-black text-amber-300">
              <Swords className="h-4 w-4" />
              选择本周攻坚首领
            </h2>
            {squadEval.synergies.map((syn) => (
              <span
                key={syn.id}
                title={syn.description}
                className="inline-flex items-center gap-1 rounded-full border border-emerald-500/45 bg-emerald-950/60 px-2 py-0.5 text-[10px] font-bold text-emerald-200"
              >
                <Sparkles className="h-3 w-3" />
                {syn.name}
              </span>
            ))}
            {squadEval.warnings.map((w, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-1 rounded-full border border-amber-500/45 bg-amber-950/60 px-2 py-0.5 text-[10px] font-bold text-amber-200"
              >
                <AlertTriangle className="h-3 w-3" />
                {w}
              </span>
            ))}
          </div>

          <div className="grid w-full grid-cols-2 gap-1.5 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:gap-2">
            <button
              type="button"
              onClick={onOpenGacha}
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-yellow-400/85 bg-amber-950/80 px-2.5 py-2 text-[11px] font-black text-yellow-100 shadow-[0_0_14px_rgba(245,158,11,0.3)] transition hover:bg-amber-900/85 sm:px-3 sm:py-1.5 sm:text-xs"
            >
              🎴 酒馆抽卡 (📯{campaign.recruitHorns ?? 0})
            </button>
            <button
              type="button"
              onClick={onOpenStable}
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-400/70 bg-emerald-950/65 px-2.5 py-2 text-[11px] font-black text-emerald-100 transition hover:bg-emerald-900/75 sm:px-3 sm:py-1.5 sm:text-xs"
            >
              🐴 马厩战旗 ({campaign.unlockedCosmeticIds.length}/8)
            </button>
            <button
              type="button"
              onClick={onOpenLegendaryForge}
              className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2.5 py-2 text-[11px] font-black transition sm:px-3 sm:py-1.5 sm:text-xs ${
                campaign.legendaryStage === 4
                  ? 'border-orange-300 bg-orange-600/35 text-orange-100 shadow-[0_0_16px_rgba(251,146,60,0.45)]'
                  : 'border-orange-400/70 bg-orange-950/65 text-orange-100 hover:bg-orange-900/75'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-orange-300" />
              <span className="truncate">
                {campaign.legendaryStage === 4
                  ? '🌟 橙杖已铸成'
                  : `🌟 橙杖 (${campaign.legendaryStage}/4)`}
              </span>
            </button>
            <button
              type="button"
              onClick={onOpenDummyParse}
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-amber-400/70 bg-amber-950/65 px-2.5 py-2 text-[11px] font-black text-amber-100 transition hover:bg-amber-900/75 sm:px-3 sm:py-1.5 sm:text-xs"
            >
              <Target className="h-3.5 w-3.5 shrink-0 text-amber-300" />
              木桩打榜
            </button>
            <button
              type="button"
              onClick={onOpenWorldMap}
              className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-lg border border-sky-400/70 bg-sky-950/65 px-3 py-2 text-xs font-black text-sky-100 transition hover:bg-sky-900/75 sm:col-span-1 sm:py-1.5"
            >
              <MapIcon className="h-3.5 w-3.5 shrink-0 text-sky-300" />
              艾泽拉斯大地图 ({pack.bosses.length}大首领)
            </button>
            <button
              type="button"
              disabled={!squadEval.canLaunch}
              onClick={onEnterBriefing}
              className="wow-gold-btn col-span-2 inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 text-xs font-black transition disabled:opacity-40 sm:col-span-1 sm:py-1.5"
            >
              <Swords className="h-3.5 w-3.5 shrink-0" />
              前往战前布阵 ({squadEval.boss.name}) →
            </button>
          </div>
        </div>

        {/* 5 张精选首领大画选本卡（Act 1 聚焦 4 座 5人经典小本 + 深穴老一预告；Act 2/3 聚焦团本名王） */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {(() => {
            const featuredIds =
              campaign.storyAct === 1
                ? [
                    campaign.selectedBossId,
                    ...DUNGEON_5_ALL_4_IDS,
                    'boss_barrow_chillhowl',
                  ]
                : [
                    campaign.selectedBossId,
                    'boss_barrow_chillhowl',
                    'boss_barrow_spiders',
                    'boss_barrow_umbrinoth',
                    'boss_hyjal_nythus',
                    'boss_onyxia_revamp',
                  ];
            const uniq = Array.from(new Set(featuredIds))
              .map((id) => pack.bosses.find((b) => b.id === id))
              .filter((x): x is NonNullable<typeof x> => Boolean(x))
              .slice(0, 5);
            return uniq;
          })().map((b) => {
            const selected = b.id === campaign.selectedBossId;
            const cleared = defeatedSet.has(b.id);
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => onChooseBoss(b.id)}
                className={`group relative overflow-hidden rounded-lg border-2 text-left transition duration-200 ${
                  selected
                    ? 'border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.38)]'
                    : 'border-stone-700/80 hover:-translate-y-0.5 hover:border-amber-500/55'
                }`}
              >
                <div className="relative h-28 w-full overflow-hidden bg-black">
                  <img
                    src={getBossArtUrl(b.id)}
                    alt={b.name}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0b0e14] via-[#0b0e14]/30 to-transparent" />
                  <span className="absolute left-2 top-2 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">
                    {b.raidSize}人
                  </span>
                  {cleared && (
                    <span className="absolute right-2 top-2 inline-flex items-center gap-0.5 rounded bg-emerald-600/90 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                      <CheckCircle2 className="h-3 w-3" />
                      已首杀
                    </span>
                  )}
                  <div className="absolute bottom-1.5 left-2 right-2">
                    <div className="wow-text-outline truncate text-sm font-black text-white">
                      {b.name}
                    </div>
                    <div className="truncate text-[10px] text-amber-200/90">
                      {b.raidName} · {(b.maxHp / 10000).toFixed(0)}万血
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 营地底部：YY 语音频道 / 团员密语实时动态条 */}
      <section className="wow-panel rounded-xl px-4 py-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-black text-amber-300">
              <Mic className="h-3.5 w-3.5 text-fuchsia-400" />
              YY 语音频道 · 无限服世界频道 & 团员密语
            </span>
            <span className="hidden text-[11px] text-stone-400 sm:inline">
              开团前听两句主播嘉宾与老战友互相整活
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => onFetchFlavor('yy_chatter')}
              className="inline-flex items-center gap-1 rounded border border-fuchsia-400/50 bg-fuchsia-950/50 px-2.5 py-1 text-[11px] font-bold text-fuchsia-100 transition hover:bg-fuchsia-900/60 disabled:opacity-50"
            >
              <Mic className="h-3 w-3" />
              听一句 YY 骚话
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onFetchFlavor('whisper')}
              className="inline-flex items-center gap-1 rounded border border-sky-400/50 bg-sky-950/50 px-2.5 py-1 text-[11px] font-bold text-sky-100 transition hover:bg-sky-900/60 disabled:opacity-50"
            >
              <Sparkles className="h-3 w-3" />
              收一条团员密语
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
          {chatterFeed.slice(0, 3).map((line) => {
            const matched = memberByName.get(line.speaker);
            const avatar = matched ? getMemberPortraitUrl(matched) : resolveArtUrl('/art/cmd-warrior.jpg');
            return (
              <div
                key={line.id}
                className="flex items-start gap-2.5 rounded-lg border border-stone-800 bg-black/45 px-3 py-2 text-xs"
              >
                <img
                  src={avatar}
                  alt={line.speaker}
                  className="mt-0.5 h-9 w-9 shrink-0 rounded-full border-2 object-cover"
                  style={{ borderColor: line.colorHex }}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="truncate font-bold" style={{ color: line.colorHex }}>
                      {line.speaker}
                    </span>
                    <span className="shrink-0 rounded bg-stone-800/90 px-1.5 py-0.5 text-[10px] text-stone-300">
                      {line.channel}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-stone-200">
                    “{line.text}”
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 弹窗 1：绘卷级全画幅剧情 CG + 角色立绘对话事件卡 */}
      {drawer === 'event' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 backdrop-blur-xs sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawer('none');
          }}
        >
          <div className="wow-panel flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border-2 border-amber-400/80 shadow-[0_0_50px_rgba(245,158,11,0.3)]">
            {activePrepEvent ? (
              <>
                {/* 16:9 专属手绘剧情 CG 横幅 + 发言角色立绘徽章 */}
                <div className="relative h-44 w-full shrink-0 overflow-hidden border-b border-amber-500/35 sm:h-52">
                  <img
                    src={getEventArtworkUrl(activePrepEvent)}
                    alt={activePrepEvent.title}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0d1016] via-[#0d1016]/35 to-black/30" />

                  <div className="absolute left-3.5 top-3 inline-flex items-center gap-1.5 rounded-full border border-amber-400/60 bg-black/75 px-3 py-0.5 text-[11px] font-black text-amber-300 backdrop-blur-xs">
                    <Flame className="h-3.5 w-3.5 text-orange-400" />
                    营地突发名场面 · 剩余行动点 {campaign.prepActionsLeft}
                  </div>

                  <button
                    type="button"
                    onClick={() => setDrawer('none')}
                    className="absolute right-3 top-3 rounded-full border border-stone-600 bg-black/75 p-1.5 text-stone-200 hover:bg-stone-800 hover:text-white"
                    aria-label="关闭事件弹窗"
                  >
                    <X className="h-4 w-4" />
                  </button>

                  <div className="absolute bottom-3 left-4 right-4 flex items-end gap-3">
                    {speakerMember && (
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 border-amber-300 shadow-[0_0_20px_rgba(0,0,0,0.8)]">
                        <img
                          src={getMemberPortraitUrl(speakerMember)}
                          alt={speakerMember.name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}
                    <div className="min-w-0">
                      {speakerMember && (
                        <div className="flex items-center gap-1.5 text-xs">
                          <span
                            className="wow-text-outline font-black"
                            style={{ color: classById.get(speakerMember.classId)?.colorHex ?? '#fff' }}
                          >
                            {speakerMember.name}
                          </span>
                          <span className="rounded bg-black/70 px-1.5 py-0.5 text-[10px] text-stone-300">
                            {speakerMember.parodyHint ?? speakerMember.race}
                          </span>
                        </div>
                      )}
                      <h3 className="wow-text-outline mt-0.5 text-xl font-black text-amber-200">
                        {activePrepEvent.title}
                      </h3>
                    </div>
                  </div>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto p-3.5 sm:p-4">
                  <p className="whitespace-pre-line text-xs leading-relaxed text-stone-200">
                    {activePrepEvent.description}
                  </p>

                  <div className="mt-4 space-y-2">
                    {activePrepEvent.choices.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          onAnswerEvent(c.id);
                          setDrawer('none');
                        }}
                        className="w-full rounded-lg border border-amber-400/55 bg-amber-500/15 px-3.5 py-2.5 text-left text-xs transition hover:border-amber-300 hover:bg-amber-500/25"
                      >
                        <div className="font-black text-amber-100">{c.label}</div>
                        <div className="mt-1 flex flex-wrap gap-2 font-mono text-[10px]">
                          {c.effects.sanity !== undefined && (
                            <span className={c.effects.sanity >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                              心态 {c.effects.sanity >= 0 ? `+${c.effects.sanity}` : c.effects.sanity}
                            </span>
                          )}
                          {c.effects.gold !== undefined && (
                            <span className={c.effects.gold >= 0 ? 'text-amber-300' : 'text-rose-300'}>
                              金库 {c.effects.gold >= 0 ? `+${c.effects.gold}G` : `${c.effects.gold}G`}
                            </span>
                          )}
                          {c.effects.cohesion !== undefined && (
                            <span className={c.effects.cohesion >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                              凝聚 {c.effects.cohesion >= 0 ? `+${c.effects.cohesion}` : c.effects.cohesion}
                            </span>
                          )}
                          {c.effects.reputation !== undefined && (
                            <span className={c.effects.reputation >= 0 ? 'text-sky-300' : 'text-rose-300'}>
                              口碑 {c.effects.reputation >= 0 ? `+${c.effects.reputation}` : c.effects.reputation}
                            </span>
                          )}
                          {c.unlockCodexId && <span className="text-amber-300">★ 点亮图鉴画卷</span>}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div>
                <div className="relative h-36 w-full overflow-hidden border-b border-amber-500/30">
                  <img
                    src={STORY_CG.bonfireToast}
                    alt="营地篝火"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0d1016] to-black/25" />
                  <button
                    type="button"
                    onClick={() => setDrawer('none')}
                    className="absolute right-3 top-3 rounded-full bg-black/75 p-1.5 text-stone-200 hover:bg-stone-800"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="p-6 text-center text-xs text-stone-300">
                  <p>篝火旁暂时风平浪静，或者本周整备行动点已用完。</p>
                  {campaign.prepActionsLeft > 0 && (
                    <button
                      type="button"
                      onClick={onTriggerEvent}
                      className="wow-gold-btn mt-3 rounded-lg px-4 py-2 text-xs font-black"
                    >
                      再去营地篝火逛一圈（刷 1 件新名场面）
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 弹窗 2：禁 WCL 集合石盲盒大厅（配集合石手绘 CG 横幅） */}
      {drawer === 'lfg' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 backdrop-blur-xs sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawer('none');
          }}
        >
          <div className="wow-panel flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border-2 border-cyan-400/65">
            <div className="relative h-36 w-full shrink-0 overflow-hidden border-b border-cyan-500/35">
              <img
                src={STORY_CG.meetingStone}
                alt="禁 WCL 集合石盲盒"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0d1016] via-[#0d1016]/40 to-black/20" />
              <button
                type="button"
                onClick={() => setDrawer('none')}
                className="absolute right-3 top-3 rounded-full border border-stone-600 bg-black/75 p-1.5 text-stone-200 hover:bg-stone-800"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="absolute bottom-3 left-4 flex items-center gap-2 text-base font-black text-cyan-200">
                <Search className="h-4 w-4 text-cyan-300" />
                <span className="wow-text-outline">
                  禁 WCL 集合石双向盲盒（剩余行动点：{campaign.prepActionsLeft}）
                </span>
              </div>
            </div>

            <div className="grid flex-1 grid-cols-1 gap-3 overflow-y-auto p-4 sm:grid-cols-2">
              {lfgCandidates.length === 0 ? (
                <p className="col-span-2 py-8 text-center text-xs text-stone-400">
                  本周集合石盲盒已招空，下周刷新新野人！
                </p>
              ) : (
                lfgCandidates.map((cand) => {
                  const cls = classById.get(cand.classId);
                  const inspected = inspectedSet.has(cand.id);
                  return (
                    <div
                      key={cand.id}
                      className="flex gap-3 rounded-xl border border-stone-700 bg-black/55 p-3 text-xs"
                    >
                      <img
                        src={getMemberPortraitUrl(cand)}
                        alt={cand.name}
                        className="h-20 w-20 shrink-0 rounded-lg border object-cover"
                        style={{ borderColor: cls?.colorHex ?? '#64748b' }}
                      />
                      <div className="flex min-w-0 flex-1 flex-col justify-between gap-1.5">
                        <div>
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate font-black" style={{ color: cls?.colorHex ?? '#fff' }}>
                              {cand.name}
                            </span>
                            <span className="shrink-0 rounded bg-stone-800 px-1.5 py-0.5 text-[10px] text-stone-300">
                              {ROLE_LABELS[cand.primaryRole]} · {cand.itemLevel}装
                            </span>
                          </div>
                          <p className="mt-1 line-clamp-2 text-[11px] italic text-fuchsia-200/90">
                            “{cand.whisperLines[0]}”
                          </p>
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {inspected ? (
                              <>
                                <span className="rounded bg-sky-950 px-1.5 py-0.5 font-mono text-[10px] text-sky-200">
                                  手法 {cand.skill}
                                </span>
                                {cand.traitIds.map((tid) => (
                                  <span
                                    key={tid}
                                    className="rounded bg-amber-950 px-1.5 py-0.5 text-[10px] font-bold text-amber-300"
                                  >
                                    {traitById.get(tid)?.name ?? tid}
                                  </span>
                                ))}
                              </>
                            ) : (
                              <span className="rounded border border-stone-700 bg-stone-900 px-1.5 py-0.5 text-[10px] text-stone-400">
                                ??? 隐藏词条未知（禁 WCL）
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex gap-1.5">
                          {!inspected && (
                            <button
                              type="button"
                              disabled={campaign.prepActionsLeft <= 0}
                              onClick={() => onInspectCandidate(cand.id)}
                              className="inline-flex flex-1 items-center justify-center gap-1 rounded border border-sky-400/50 bg-sky-950/70 px-2 py-1 text-[11px] font-bold text-sky-200 hover:bg-sky-900/70 disabled:opacity-40"
                            >
                              <Eye className="h-3 w-3" />
                              查成分
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onRecruitCandidate(cand.id)}
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded border border-emerald-400/50 bg-emerald-950/70 px-2 py-1 text-[11px] font-bold text-emerald-200 hover:bg-emerald-900/70"
                          >
                            <UserPlus className="h-3 w-3" />
                            拉进团队
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* 弹窗 3：地精补给车（配地精炼金补给车手绘 CG 横幅） */}
      {drawer === 'supplies' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 backdrop-blur-xs sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawer('none');
          }}
        >
          <div className="wow-panel flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-xl border-2 border-emerald-400/65">
            <div className="relative h-36 w-full shrink-0 overflow-hidden border-b border-emerald-500/35 sm:h-40">
              <img
                src={STORY_CG.goblinSupplies}
                alt="地精战前补给车"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0d1016] via-[#0d1016]/35 to-black/20" />
              <button
                type="button"
                onClick={() => setDrawer('none')}
                className="absolute right-3 top-3 rounded-full border border-stone-600 bg-black/75 p-1.5 text-stone-200 hover:bg-stone-800"
              >
                <X className="h-4 w-4" />
              </button>
              <h3 className="wow-text-outline absolute bottom-3 left-4 flex items-center gap-1.5 text-base font-black text-emerald-200">
                <ShoppingBag className="h-4 w-4 text-emerald-300" />
                地精战前补给车（当前金库：{campaign.resources.gold}G）
              </h3>
            </div>
            <div className="grid min-h-0 flex-1 grid-cols-1 gap-2.5 overflow-y-auto p-3.5 sm:grid-cols-2 sm:p-4">
              {PREP_SUPPLIES.map((s) => {
                const tb = computeTalentBonuses(save);
                const finalCost = Math.round(s.costGold * (1 - tb.supplyDiscountRate));
                const bought =
                  (s.key === 'flasks' && campaign.prepBuffs.flasked) ||
                  (s.key === 'resistPotions' && campaign.prepBuffs.resistPotions) ||
                  (s.key === 'brooch' && campaign.prepBuffs.broochReady) ||
                  (s.key === 'repairBot' && campaign.prepBuffs.repairBot);
                return (
                  <button
                    key={s.key}
                    type="button"
                    disabled={bought}
                    onClick={() => onBuySupply(s.key)}
                    className={`rounded-lg border p-3 text-left text-xs transition ${
                      bought
                        ? 'border-emerald-400/60 bg-emerald-950/45 text-emerald-200'
                        : 'border-stone-700 bg-black/50 hover:border-amber-400/70'
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span>{s.name}</span>
                      <span className="font-mono text-amber-300">
                        {bought
                          ? '已备齐 ✓'
                          : tb.supplyDiscountRate > 0
                            ? `-${finalCost}G (7折)`
                            : `-${finalCost}G`}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-stone-300">{s.description}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 弹窗 4：主力与替补换人画廊 */}
      {drawer === 'roster' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2 backdrop-blur-xs sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawer('none');
          }}
        >
          <div className="wow-panel flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border-2 border-amber-400/65">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-800 bg-black/50 px-3 py-2.5 sm:px-4 sm:py-3">
              <div className="flex items-center gap-2 text-xs font-black text-amber-300 sm:text-sm">
                <Users className="h-4 w-4 shrink-0" />
                出战阵容与替补（{squadEval.total}/{squadEval.required}人）
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onAutoFillSquad}
                  className="rounded border border-amber-400/60 bg-amber-500/20 px-2.5 py-1 text-xs font-bold text-amber-100 hover:bg-amber-500/35"
                >
                  一键标准编队
                </button>
                <button
                  type="button"
                  onClick={() => setDrawer('none')}
                  className="rounded p-1 text-stone-400 hover:bg-stone-800 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-4">
              <div>
                <h4 className="mb-2 text-xs font-extrabold text-amber-200">
                  主力出战（{activeMembers.length} 人）
                </h4>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {activeMembers.map((m) => {
                    const cls = classById.get(m.classId);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onToggleMember(m.id)}
                        className="flex items-center gap-2 rounded-lg border bg-black/60 p-1.5 text-left transition hover:border-rose-400"
                        style={{ borderColor: `${cls?.colorHex ?? '#fbbf24'}88` }}
                      >
                        <img
                          src={getMemberPortraitUrl(m)}
                          alt={m.name}
                          className="h-10 w-10 shrink-0 rounded-md object-cover"
                        />
                        <div className="min-w-0">
                          <div
                            className="truncate text-xs font-extrabold"
                            style={{ color: cls?.colorHex ?? '#fff' }}
                          >
                            {m.name}
                          </div>
                          <div className="text-[10px] text-stone-400">
                            {ROLE_LABELS[m.primaryRole]} · 羁绊{campaign.rosterBond[m.id] ?? 50}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h4 className="mb-2 text-xs font-extrabold text-stone-300">
                  公会替补与主播嘉宾（{benchMembers.length} 人）
                </h4>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {benchMembers.map((m) => {
                    const cls = classById.get(m.classId);
                    const absent = absentSet.has(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        disabled={absent}
                        onClick={() => onToggleMember(m.id)}
                        className={`flex items-center gap-2 rounded-lg border p-1.5 text-left transition ${
                          absent
                            ? 'border-rose-800/50 bg-rose-950/25 opacity-55'
                            : 'border-stone-700 bg-black/45 hover:border-amber-400'
                        }`}
                      >
                        <img
                          src={getMemberPortraitUrl(m)}
                          alt={m.name}
                          className="h-10 w-10 shrink-0 rounded-md object-cover"
                        />
                        <div className="min-w-0">
                          <div
                            className="truncate text-xs font-extrabold"
                            style={{ color: cls?.colorHex ?? '#fff' }}
                          >
                            {m.name}
                          </div>
                          <div className="truncate text-[10px] text-stone-400">
                            {absent ? '本周已请假' : m.parodyHint ?? `${ROLE_LABELS[m.primaryRole]} · 手法${m.skill}`}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
