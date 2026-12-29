import { useState } from 'react';
import {
  RAID_COMMAND_SPECS,
  RAID_DIFFICULTIES,
  evaluatePartyTactics,
  evaluateSquadComposition,
  resolveEffectiveMemberDef,
  type ReadyCheckReport,
} from '@wow-rl/core';
import type { ContentPack, LootRule, RaidDifficulty, SaveEnvelope } from '@wow-rl/shared';
import {
  ArrowLeft,
  ArrowLeftRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  GraduationCap,
  HelpCircle,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import { ORIGIN_ART_BY_ID, getBossArtUrl, getMemberPortraitUrl } from '../data/art';

interface BriefingPhaseViewProps {
  save: SaveEnvelope;
  pack: ContentPack;
  readyCheckReport: ReadyCheckReport | null;
  lastEventBanner: string | null;
  onBackToPrep: () => void;
  onChangeLootRule: (rule: LootRule) => void;
  onChangeDifficulty: (diff: RaidDifficulty) => void;
  onSwapPartySlots: (indexA: number, indexB: number) => void;
  onToggleCoachMode: () => void;
  onResetBossTutorials: () => void;
  onRunReadyCheck: () => void;
  onWaitReadyCheck: () => void;
  onLaunchCombat: () => void;
}

const LOOT_RULES: Array<{
  id: LootRule;
  title: string;
  desc: string;
  tag: string;
}> = [
  {
    id: 'equal_split',
    title: '纯均分团（用爱发电）',
    desc: '拍卖全员平分，狗团零补贴但凝聚力 +10、口碑 +8，稳定解锁用爱发电图鉴。',
    tag: '最受散人欢迎',
  },
  {
    id: 'leader_subsidy',
    title: '团长微补贴团（抽 12%）',
    desc: '总拍抽 12% 补公修金库，大幅缓解开荒药剂与修理费压力，小幅降口碑。',
    tag: '金库续命',
  },
  {
    id: 'roll_friends',
    title: '亲友全需 / Roll 点团',
    desc: '不拍 G 直接 1–100 拼人品，无金库进账但心态 +12、凝聚力 +14。',
    tag: '温情氛围拉满',
  },
];

export function BriefingPhaseView({
  save,
  pack,
  readyCheckReport,
  lastEventBanner,
  onBackToPrep,
  onChangeLootRule,
  onChangeDifficulty,
  onSwapPartySlots,
  onToggleCoachMode,
  onResetBossTutorials,
  onRunReadyCheck,
  onWaitReadyCheck,
  onLaunchCombat,
}: BriefingPhaseViewProps) {
  const { campaign } = save;
  const [swapPickIdx, setSwapPickIdx] = useState<number | null>(null);
  const [expandedMechId, setExpandedMechId] = useState<string | null>(null);
  const classById = new Map(pack.classes.map((c) => [c.id, c]));
  const memberById = new Map(pack.members.map((m) => [m.id, m]));
  const squadEval = evaluateSquadComposition(
    pack,
    campaign.activeRosterIds,
    campaign.selectedBossId,
    campaign.prepBuffs,
    save,
  );
  const partyTactics = evaluatePartyTactics(pack, campaign.activeRosterIds);
  const readyById = new Map(
    (readyCheckReport?.results ?? []).map((r) => [r.memberId, r]),
  );
  const { boss } = squadEval;
  const diffSpec = RAID_DIFFICULTIES[campaign.raidDifficulty ?? 'standard'];
  const previewHpWan = ((boss.maxHp * diffSpec.bossHpMult) / 10000).toFixed(1);
  const previewEnrage = Math.round(boss.enrageSec * diffSpec.enrageMult);
  const bossArt = getBossArtUrl(boss.id);
  const coachEnabled = campaign.coachModeEnabled ?? true;
  const taughtSet = new Set(campaign.taughtMechanicIds ?? []);
  const learnedCount = boss.mechanics.filter((m) => taughtSet.has(m.id)).length;

  const handleSlotClick = (globalIdx: number) => {
    if (swapPickIdx === null) {
      setSwapPickIdx(globalIdx);
      return;
    }
    if (swapPickIdx === globalIdx) {
      setSwapPickIdx(null);
      return;
    }
    onSwapPartySlots(swapPickIdx, globalIdx);
    setSwapPickIdx(null);
  };

  return (
    <div className="flex flex-col gap-3">
      {lastEventBanner && (
        <div className="rounded border border-amber-500/40 bg-amber-950/35 px-3.5 py-2 text-xs text-amber-100">
          {lastEventBanner}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        {/* 左：Boss 原画横幅与机制攻略对照表 */}
        <section className="wow-panel flex flex-col overflow-hidden rounded-lg lg:col-span-5">
          {/* Boss 史诗立绘横幅 */}
          <div className="relative h-44 w-full overflow-hidden border-b border-amber-500/30">
            <img
              src={bossArt}
              alt={boss.name}
              className="h-full w-full object-cover object-center transition duration-700 hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0d1016] via-[#0d1016]/55 to-black/25" />

            <button
              type="button"
              onClick={onBackToPrep}
              className="absolute right-3 top-3 inline-flex items-center gap-1 rounded border border-stone-500/70 bg-black/70 px-2.5 py-1 text-xs font-semibold text-stone-100 backdrop-blur-xs hover:bg-stone-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              返回营地换人
            </button>

            <div className="absolute bottom-3 left-3 right-3">
              <div className="flex items-center gap-1.5">
                <span className="rounded border border-rose-400/50 bg-rose-950/85 px-2 py-0.5 text-[10px] font-bold text-rose-200">
                  {boss.raidName}
                </span>
                <span className="rounded border border-amber-400/40 bg-black/70 px-2 py-0.5 font-mono text-[10px] text-amber-200">
                  狂暴 {previewEnrage}s · HP {previewHpWan}万
                </span>
              </div>
              <h2 className="mt-1 text-xl font-black text-amber-200 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
                {boss.name}
              </h2>
              <p className="text-xs text-stone-300">{boss.subtitle}</p>
            </div>
          </div>

          <div className="flex flex-1 flex-col gap-3 p-4">
            {boss.tacticsTip && (
              <div className="rounded border border-sky-500/35 bg-sky-950/35 p-3 text-xs leading-relaxed text-sky-100">
                <strong className="text-sky-300">{campaign.commanderTitle}战术口诀：</strong>
                {boss.tacticsTip}
              </div>
            )}

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <h3 className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                  <BookOpen className="h-3.5 w-3.5" />
                  实战机制精讲黑板（已学 {learnedCount}/{boss.mechanics.length}）
                </h3>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onToggleCoachMode}
                    title="开启后，打新王首次触发每个关键机制时自动战术暂停，详讲原理与坦/奶/DPS分工"
                    className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10.5px] font-bold transition ${
                      coachEnabled
                        ? 'border-emerald-400/80 bg-emerald-950/75 text-emerald-200'
                        : 'border-stone-700 bg-black/50 text-stone-400 hover:text-stone-200'
                    }`}
                  >
                    <GraduationCap className="h-3 w-3" />
                    {coachEnabled ? '首遇自动暂停教学:开' : '首遇自动暂停教学:关'}
                  </button>
                  {learnedCount > 0 && (
                    <button
                      type="button"
                      onClick={onResetBossTutorials}
                      title="清空本首领的已学记录，下次开怪将重新逐个暂停详解每个技能机制"
                      className="inline-flex items-center gap-1 rounded border border-sky-400/60 bg-sky-950/60 px-2 py-0.5 text-[10.5px] font-bold text-sky-200 hover:bg-sky-900/70"
                    >
                      <RotateCcw className="h-3 w-3" />
                      重置本王教学
                    </button>
                  )}
                </div>
              </div>

              {boss.mechanics.map((m) => {
                const cmdSpec = RAID_COMMAND_SPECS[m.recommendedCommand];
                const learned = taughtSet.has(m.id);
                const expanded = expandedMechId === m.id;
                return (
                  <div
                    key={m.id}
                    className={`rounded border p-2.5 text-xs transition ${
                      expanded
                        ? 'border-sky-400/80 bg-sky-950/25'
                        : 'border-stone-700/80 bg-black/45'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span className="truncate font-bold text-amber-200">{m.name}</span>
                        <span
                          className={`shrink-0 rounded px-1.5 py-0.5 text-[9.5px] font-bold ${
                            learned
                              ? 'bg-emerald-950/90 text-emerald-300'
                              : 'bg-sky-950/90 text-sky-300'
                          }`}
                        >
                          {learned ? '已学会' : '首遇精讲'}
                        </span>
                      </div>
                      <span className="shrink-0 rounded border border-amber-400/50 bg-amber-500/20 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-100">
                        按 [{cmdSpec.keyHint}] {cmdSpec.shortLabel}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-stone-300">{m.warnText}</p>

                    {m.guide && (
                      <>
                        <button
                          type="button"
                          onClick={() => setExpandedMechId(expanded ? null : m.id)}
                          className="mt-1.5 inline-flex items-center gap-1 text-[10.5px] font-bold text-sky-300 hover:text-sky-200"
                        >
                          {expanded ? (
                            <>
                              <ChevronUp className="h-3 w-3" />
                              收起坦/奶/DPS 详细机制教学
                            </>
                          ) : (
                            <>
                              <ChevronDown className="h-3 w-3" />
                              展开坦/奶/DPS 详细机制教学与坑点
                            </>
                          )}
                        </button>

                        {expanded && (
                          <div className="mt-2 space-y-1.5 rounded border border-stone-700/80 bg-[#080c14]/90 p-2.5 text-[11px] leading-relaxed">
                            <p className="text-rose-200">
                              <strong className="text-rose-300">🔴 机制原理：</strong>
                              {m.guide.mechanicDetail}
                            </p>
                            <p className="text-sky-200">
                              <strong className="text-sky-300">🛡️ 坦克职责：</strong>
                              {m.guide.tankTask}
                            </p>
                            <p className="text-emerald-200">
                              <strong className="text-emerald-300">💚 治疗职责：</strong>
                              {m.guide.healerTask}
                            </p>
                            <p className="text-amber-100">
                              <strong className="text-amber-300">⚔️ DPS 职责：</strong>
                              {m.guide.dpsTask}
                            </p>
                            <p className="rounded bg-amber-950/55 px-2 py-1 text-yellow-200">
                              <strong>⚠️ 野团坑点：</strong>
                              {m.guide.wipeTrap}
                            </p>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 右：难度词缀 + 分配规则 + 4队排班与 /rc + /dbm pull 3 开怪 */}
        <section className="wow-panel flex flex-col gap-3 rounded-lg p-4 lg:col-span-7">
          <div>
            <h2 className="text-sm font-bold text-amber-300">
              0. 选择团本挑战词缀（复刻无限服热修前/后难度与竞速模式）
            </h2>
            <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {(['standard', 'launch_day_hell', 'speedrun_challenge'] as const).map((dKey) => {
                const dSpec = RAID_DIFFICULTIES[dKey];
                const active = (campaign.raidDifficulty ?? 'standard') === dKey;
                return (
                  <button
                    key={dKey}
                    type="button"
                    onClick={() => onChangeDifficulty(dKey)}
                    className={`rounded-md border p-2 text-left transition ${
                      active
                        ? dKey === 'launch_day_hell'
                          ? 'border-rose-400 bg-rose-950/50 shadow-[0_0_16px_rgba(244,63,94,0.3)]'
                          : dKey === 'speedrun_challenge'
                            ? 'border-sky-400 bg-sky-950/50 shadow-[0_0_16px_rgba(56,189,248,0.28)]'
                            : 'border-amber-400 bg-amber-500/20'
                        : 'border-stone-700 bg-black/40 hover:border-stone-500'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-xs font-black text-white">
                      <span className="truncate">{dSpec.name}</span>
                    </div>
                    <span className="mt-0.5 inline-block rounded bg-stone-800 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                      {dSpec.badge}
                    </span>
                    <p className="mt-1 text-[10.5px] leading-snug text-stone-300">
                      {dSpec.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <h2 className="text-sm font-bold text-amber-300">
              1. 进本前喊清分配制度（避免打完上 NGA 风纪区）
            </h2>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {LOOT_RULES.map((rule) => {
                const active = campaign.lootRule === rule.id;
                return (
                  <button
                    key={rule.id}
                    type="button"
                    onClick={() => onChangeLootRule(rule.id)}
                    className={`rounded-md border p-2.5 text-left transition ${
                      active
                        ? 'border-amber-400 bg-amber-500/20 shadow-[0_0_16px_rgba(245,158,11,0.18)]'
                        : 'border-stone-700 bg-black/40 hover:border-stone-500'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-xs font-bold text-white">
                      <span>{rule.title}</span>
                    </div>
                    <span className="mt-1 inline-block rounded bg-stone-800 px-1.5 py-0.5 text-[10px] text-amber-300">
                      {rule.tag}
                    </span>
                    <p className="mt-1.5 text-[11px] leading-snug text-stone-300">
                      {rule.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 暴雪经典 5 人小队编排器 + /rc 就位确认 */}
          <div className="flex-1 rounded-md border border-stone-700/80 bg-black/40 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-1.5 text-sm font-bold text-amber-300">
                  <ArrowLeftRight className="h-4 w-4 text-amber-300" />
                  2. 暴雪小队排班器 & 就位确认（/rc Ready Check）
                </h2>
                <p className="text-[11px] text-stone-400">
                  点击任意两名团员互换小队：把萨满放进近战队激活⚡风怒、把牧/骑放进 1 队主坦激活🛡️防恐结界！
                </p>
              </div>
              <button
                type="button"
                onClick={onRunReadyCheck}
                className="inline-flex shrink-0 items-center gap-1.5 rounded border border-sky-400/60 bg-sky-600/25 px-3 py-1.5 text-xs font-bold text-sky-100 hover:bg-sky-600/35"
              >
                <ShieldCheck className="h-4 w-4" />
                发送 /rc 就位确认
              </button>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {partyTactics.groups.map((grp, gIdx) => (
                <div
                  key={grp.groupIndex}
                  className="rounded-lg border border-stone-700/90 bg-[#0c1018]/90 p-2"
                >
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1 border-b border-stone-800 pb-1">
                    <span className="font-mono text-[11px] font-black text-amber-200">
                      {grp.label}
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {grp.activeBuffs.length > 0 ? (
                        grp.activeBuffs.map((bf) => (
                          <span
                            key={bf.id}
                            className="inline-flex items-center gap-0.5 rounded bg-emerald-950/90 px-1.5 py-0.5 text-[9.5px] font-bold text-emerald-300"
                          >
                            <Sparkles className="h-2.5 w-2.5" />
                            {bf.label}
                          </span>
                        ))
                      ) : (
                        <span className="text-[9.5px] text-stone-500">可点击调换激活光环</span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1">
                    {grp.memberIds.map((id, localIdx) => {
                      const globalIdx = gIdx * 5 + localIdx;
                      const rawM = memberById.get(id);
                      if (!rawM) return null;
                      const m = resolveEffectiveMemberDef(rawM, save);
                      const color = classById.get(m.classId)?.colorHex ?? '#fff';
                      const portrait = m.isPlayerAvatar
                        ? ORIGIN_ART_BY_ID[campaign.commanderOriginId]
                        : getMemberPortraitUrl(m);
                      const rc = readyById.get(id);
                      const picked = swapPickIdx === globalIdx;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => handleSlotClick(globalIdx)}
                          title={
                            rc
                              ? `${m.name}（${rc.remark}）· 点击互换小队站位`
                              : `${m.name} · 点击选择互换小队站位`
                          }
                          className={`flex w-full items-center gap-2 rounded border px-2 py-1 text-left text-[11px] transition ${
                            picked
                              ? 'border-yellow-300 bg-amber-500/30 ring-1 ring-yellow-300'
                              : rc?.status === 'ready'
                                ? 'border-emerald-500/45 bg-emerald-950/30 hover:border-amber-400/70'
                                : rc?.status === 'afk'
                                  ? 'border-amber-400/70 bg-amber-950/45'
                                  : rc?.status === 'offline'
                                    ? 'border-stone-600 bg-stone-800/80 opacity-80 grayscale'
                                    : 'border-stone-800 bg-black/45 hover:border-amber-400/70'
                          }`}
                        >
                          <img
                            src={portrait}
                            alt={m.name}
                            className="h-6 w-6 shrink-0 rounded-full border object-cover"
                            style={{ borderColor: color }}
                          />
                          <span className="min-w-0 flex-1 truncate font-bold" style={{ color }}>
                            {m.name}
                          </span>
                          <span className="shrink-0 rounded bg-stone-900 px-1 py-0.5 text-[9.5px] text-stone-300">
                            {m.primaryRole === 'tank'
                              ? '坦'
                              : m.primaryRole === 'healer'
                                ? '奶'
                                : m.primaryRole === 'melee'
                                  ? '近'
                                  : '远'}
                          </span>
                          {picked ? (
                            <span className="shrink-0 rounded bg-yellow-400 px-1 font-mono text-[9px] font-black text-stone-950">
                              选位中
                            </span>
                          ) : rc ? (
                            <span className="shrink-0">
                              {rc.status === 'ready' && (
                                <Check className="h-3.5 w-3.5 text-emerald-400" />
                              )}
                              {rc.status === 'afk' && (
                                <HelpCircle className="h-3.5 w-3.5 text-amber-300" />
                              )}
                              {rc.status === 'offline' && (
                                <WifiOff className="h-3.5 w-3.5 text-rose-400" />
                              )}
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {readyCheckReport && !readyCheckReport.allReady && (
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded border border-amber-500/40 bg-amber-950/35 px-3 py-2 text-xs text-amber-100">
                <span>
                  发现 {readyCheckReport.offlineCount} 人离线、{readyCheckReport.afkCount}{' '}
                  人未点确认！
                  {readyCheckReport.results
                    .filter((x) => x.status !== 'ready')
                    .map((x) => `${x.name}（${x.remark}）`)
                    .join('；')}
                </span>
                <button
                  type="button"
                  onClick={onWaitReadyCheck}
                  className="inline-flex shrink-0 items-center gap-1 rounded border border-amber-400 bg-amber-500/25 px-2.5 py-1 font-bold text-amber-100 hover:bg-amber-500/35"
                >
                  <Clock className="h-3.5 w-3.5" />
                  催人重连并起门拉人（心态 -2）
                </button>
              </div>
            )}
          </div>

          {/* 终极开怪按钮 */}
          <div className="flex flex-col gap-2.5 border-t border-stone-800 pt-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3">
            <div className="text-xs text-stone-300">
              团队增益：DPS +{(squadEval.totalDpsBonus * 100).toFixed(0)}% · 治疗 +
              {(squadEval.totalHpsBonus * 100).toFixed(0)}% · 减伤 +
              {(squadEval.totalMitigationBonus * 100).toFixed(0)}%
            </div>
            <button
              type="button"
              onClick={onLaunchCombat}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-rose-300/80 bg-gradient-to-r from-rose-700 via-red-600 to-amber-600 px-5 py-3 text-sm font-extrabold text-white shadow-[0_0_24px_rgba(239,68,68,0.45)] transition hover:brightness-110 sm:w-auto sm:px-6 sm:py-2.5"
            >
              <Play className="h-4 w-4 shrink-0 fill-current" />
              /dbm pull 3 — 倒数开怪，迎战 {boss.name}！
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
