import { useMemo, useState } from 'react';
import {
  COMMANDER_ORIGINS,
  DEFAULT_STARTER_10,
  MIXED_FUN_10,
  STREAMER_ALLSTAR_10,
  evaluateSquadComposition,
} from '@wow-rl/core';
import type {
  CommanderOriginId,
  ContentPack,
  MemberDef,
  SaveSlotMeta,
} from '@wow-rl/shared';
import {
  ArrowRight,
  Check,
  Crown,
  Flame,
  FolderOpen,
  Mic,
  Shield,
  Sparkles,
  Swords,
  Users,
  X,
} from 'lucide-react';
import { ART_BACKDROPS, getMemberPortraitUrl, resolveArtUrl } from '../data/art';

interface CharacterCreateViewProps {
  pack: ContentPack;
  availableSlots: SaveSlotMeta[];
  onStartZeroToHero: (params: {
    commanderTitle: string;
    guildName: string;
    originId: CommanderOriginId;
  }) => void;
  onComplete: (params: {
    commanderTitle: string;
    guildName: string;
    originId: CommanderOriginId;
    starterRosterIds: string[];
  }) => void;
  onLoadExistingSlot: (slotId: string) => void;
}

type RosterFilter = 'all' | 'streamer_guest' | 'regular' | 'pug_blindbox';

const ROLE_BADGE: Record<MemberDef['primaryRole'], { text: string; color: string }> = {
  tank: { text: '坦克', color: 'bg-amber-900/90 text-amber-200 border-amber-500/50' },
  healer: { text: '治疗', color: 'bg-emerald-900/90 text-emerald-200 border-emerald-500/50' },
  melee: { text: '近战', color: 'bg-rose-900/90 text-rose-200 border-rose-500/50' },
  ranged: { text: '远程', color: 'bg-sky-900/90 text-sky-200 border-sky-500/50' },
};

export function CharacterCreateView({
  pack,
  availableSlots,
  onStartZeroToHero,
  onComplete,
  onLoadExistingSlot,
}: CharacterCreateViewProps) {
  const [step, setStep] = useState<'origin' | 'draft'>('origin');
  const [originId, setOriginId] = useState<CommanderOriginId>('iron_warrior');
  const [commanderTitle, setCommanderTitle] = useState('狗团');
  const [guildName, setGuildName] = useState('长生寓深穴开荒大队');
  const [draftIds, setDraftIds] = useState<string[]>(() =>
    MIXED_FUN_10.filter((id) => pack.members.some((m) => m.id === id)),
  );
  const [filter, setFilter] = useState<RosterFilter>('all');

  const classById = useMemo(
    () => new Map(pack.classes.map((c) => [c.id, c])),
    [pack.classes],
  );
  const traitById = useMemo(
    () => new Map(pack.traits.map((t) => [t.id, t])),
    [pack.traits],
  );
  const memberById = useMemo(
    () => new Map(pack.members.map((m) => [m.id, m])),
    [pack.members],
  );

  const selectedOrigin =
    COMMANDER_ORIGINS.find((o) => o.id === originId) ?? COMMANDER_ORIGINS[0]!;

  const squadEval = useMemo(
    () => evaluateSquadComposition(pack, draftIds, 'boss_barrow_chillhowl'),
    [pack, draftIds],
  );

  const filteredMembers = useMemo(() => {
    const list = pack.members.filter((m) => {
      if (m.isPlayerAvatar) return false;
      if (filter === 'all') return true;
      if (filter === 'regular') {
        return m.castTier === 'regular' || m.castTier === 'featured_support';
      }
      return m.castTier === filter;
    });
    // 主播嘉宾与人气配角置顶，视觉一眼吸睛
    return [...list].sort((a, b) => {
      const rank = (m: MemberDef) =>
        m.castTier === 'streamer_guest'
          ? 0
          : m.castTier === 'featured_support'
            ? 1
            : m.isStarterCore
              ? 2
              : 3;
      return rank(a) - rank(b);
    });
  }, [pack.members, filter]);

  const toggleDraft = (id: string) => {
    setDraftIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 10) return prev;
      return [...prev, id];
    });
  };

  const applyPreset = (ids: string[]) => {
    setDraftIds(ids.filter((id) => memberById.has(id)).slice(0, 10));
  };

  const latestSlot = availableSlots[0];

  return (
    <div className="relative min-h-screen min-h-[100dvh] w-full overflow-x-clip pb-[max(1rem,env(safe-area-inset-bottom))]">
      {/* 全屏魔兽史诗背景画 */}
      <div
        className="pointer-events-none fixed inset-0 z-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${ART_BACKDROPS.title})` }}
      />
      <div className="pointer-events-none fixed inset-0 z-0 bg-gradient-to-b from-[#070a10]/80 via-[#080b12]/72 to-[#06080c]/95" />

      <div className="relative z-10 mx-auto flex min-h-screen min-h-[100dvh] max-w-[1440px] flex-col gap-3 px-2.5 py-3 sm:gap-4 sm:px-4 sm:py-4 md:px-6">
        {/* 顶栏：史诗标题 + 步进标签 + 继续旧档 */}
        <header className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-amber-500/35 bg-[#0d1119]/80 px-3.5 py-2.5 backdrop-blur-md sm:gap-3 sm:px-5 sm:py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg border-2 border-amber-400/80 bg-gradient-to-b from-amber-500/30 to-amber-950/80 shadow-[0_0_20px_rgba(245,158,11,0.35)]">
              <Crown className="h-6 w-6 text-amber-300" />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-wide text-amber-300 drop-shadow md:text-2xl">
                魔兽世界无限服 · 团长模拟器
              </h1>
              <p className="text-xs text-stone-300">
                永久 60 级 · {pack.bosses.length}/{pack.bosses.length} 全首领大满贯 ·{' '}
                {pack.codex.length} 幅油画图鉴 · {pack.members.length} 位战友与魔兽热门主播集结
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-lg border border-amber-500/35 bg-black/55 p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setStep('origin')}
                className={`rounded-md px-3 py-1.5 transition ${
                  step === 'origin'
                    ? 'bg-amber-500/30 text-amber-100'
                    : 'text-stone-400 hover:text-white'
                }`}
              >
                ① 捏狗团出身
              </button>
              <button
                type="button"
                onClick={() => setStep('draft')}
                className={`rounded-md px-3 py-1.5 transition ${
                  step === 'draft'
                    ? 'bg-amber-500/30 text-amber-100'
                    : 'text-stone-400 hover:text-white'
                }`}
              >
                ② 酒馆选 10 人班底 ({draftIds.length}/10)
              </button>
            </div>

            {latestSlot && (
              <button
                type="button"
                onClick={() => onLoadExistingSlot(latestSlot.slotId)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/55 bg-emerald-950/75 px-3.5 py-2 text-xs font-bold text-emerald-100 shadow-lg transition hover:bg-emerald-900/80"
              >
                <FolderOpen className="h-4 w-4 text-emerald-300" />
                继续旧档（第 {latestSlot.week} 周 · 图鉴 {latestSlot.codexCount}）
              </button>
            )}
          </div>
        </header>

        {/* STEP 1: 4 大团长出身视觉大卡 */}
        {step === 'origin' && (
          <section className="flex flex-1 flex-col justify-between gap-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {COMMANDER_ORIGINS.map((origin) => {
                const active = origin.id === originId;
                return (
                  <button
                    key={origin.id}
                    type="button"
                    onClick={() => setOriginId(origin.id)}
                    className={`group relative flex flex-col overflow-hidden rounded-xl border-2 text-left transition duration-200 ${
                      active
                        ? 'scale-[1.01] border-amber-400 bg-[#141822]/95 shadow-[0_0_32px_rgba(245,158,11,0.38)]'
                        : 'border-stone-700/80 bg-[#0d1119]/85 hover:-translate-y-1 hover:border-amber-500/60'
                    }`}
                  >
                    {/* 手绘团长英雄立绘 */}
                    <div className="relative aspect-square w-full overflow-hidden bg-black">
                      <img
                        src={resolveArtUrl(origin.portraitUrl)}
                        alt={origin.name}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#121620] via-[#121620]/60 to-transparent" />
                      <span
                        className="absolute left-3 top-3 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold backdrop-blur-sm"
                        style={{
                          borderColor: origin.accentColor,
                          color: origin.accentColor,
                          backgroundColor: 'rgba(10,12,18,0.8)',
                        }}
                      >
                        {origin.classLabel}
                      </span>
                      {active && (
                        <span className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-amber-400 text-stone-950 shadow-lg">
                          <Check className="h-4 w-4 stroke-[3]" />
                        </span>
                      )}
                      <div className="absolute bottom-2 left-3 right-3">
                        <h2 className="wow-text-outline text-lg font-black text-white">
                          {origin.name}
                        </h2>
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col justify-between gap-2.5 p-3.5">
                      <p className="text-xs leading-relaxed text-stone-300">
                        {origin.subtitle}
                      </p>

                      <div className="rounded-lg border border-amber-500/35 bg-amber-950/30 px-2.5 py-2 text-xs">
                        <div className="font-extrabold text-amber-300">
                          ✦ {origin.passiveTitle}
                        </div>
                        <p className="mt-0.5 text-[11px] text-amber-100/85">
                          {origin.passiveDesc}
                        </p>
                      </div>

                      <div className="grid grid-cols-4 gap-1 text-center font-mono text-[11px]">
                        <div className="rounded bg-black/45 py-1">
                          <div className="text-[9px] text-stone-400">心态</div>
                          <div className="font-bold text-rose-300">
                            {origin.startingResources.sanity}
                          </div>
                        </div>
                        <div className="rounded bg-black/45 py-1">
                          <div className="text-[9px] text-stone-400">金库</div>
                          <div className="font-bold text-amber-300">
                            {origin.startingResources.gold}G
                          </div>
                        </div>
                        <div className="rounded bg-black/45 py-1">
                          <div className="text-[9px] text-stone-400">凝聚</div>
                          <div className="font-bold text-emerald-300">
                            {origin.startingResources.cohesion}
                          </div>
                        </div>
                        <div className="rounded bg-black/45 py-1">
                          <div className="text-[9px] text-stone-400">口碑</div>
                          <div className="font-bold text-sky-300">
                            {origin.startingResources.reputation}
                          </div>
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* 底部团长自定义名称栏 + 进入选人画廊 */}
            <div className="flex flex-col gap-3 rounded-xl border border-amber-500/40 bg-[#0d1119]/90 px-3.5 py-3.5 backdrop-blur-md sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-4 sm:px-5 sm:py-4">
              <div className="grid w-full grid-cols-1 gap-3 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:gap-4">
                <label className="flex w-full flex-col gap-1 text-xs font-bold text-amber-200 sm:w-auto">
                  团长尊称（团员将这样喊你）
                  <input
                    type="text"
                    value={commanderTitle}
                    maxLength={12}
                    onChange={(e) => setCommanderTitle(e.target.value)}
                    className="w-full rounded-md border border-amber-500/40 bg-black/60 px-3 py-2 text-sm font-bold text-white focus:border-amber-300 focus:outline-none sm:w-40 sm:py-1.5"
                  />
                </label>
                <label className="flex w-full flex-col gap-1 text-xs font-bold text-amber-200 sm:w-auto">
                  公会 / 固定团名号
                  <input
                    type="text"
                    value={guildName}
                    maxLength={20}
                    onChange={(e) => setGuildName(e.target.value)}
                    className="w-full rounded-md border border-amber-500/40 bg-black/60 px-3 py-2 text-sm font-bold text-white focus:border-amber-300 focus:outline-none sm:w-56 sm:py-1.5"
                  />
                </label>
                <div className="hidden text-xs text-stone-300 xl:block">
                  已选出身：
                  <strong style={{ color: selectedOrigin.accentColor }}>
                    {selectedOrigin.name}
                  </strong>
                </div>
              </div>

              <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    onStartZeroToHero({
                      commanderTitle,
                      guildName,
                      originId,
                    })
                  }
                  className="wow-gold-btn order-1 inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3 text-xs font-black shadow-[0_0_25px_rgba(245,158,11,0.45)] transition hover:scale-[1.01] sm:order-2 sm:w-auto sm:px-6 sm:text-sm"
                >
                  🔥 独自 1 人启程（领 6 号角酒馆抽卡组 5 人队！）
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={() => setStep('draft')}
                  className="order-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-stone-500/80 bg-black/65 px-4 py-2.5 text-xs font-bold text-stone-200 transition hover:border-amber-400 hover:text-amber-100 sm:order-1 sm:w-auto sm:py-3"
                >
                  ⚡ 跳过前期 · 直接酒馆选 10 人直通深穴
                </button>
              </div>
            </div>
          </section>
        )}

        {/* STEP 2: 视觉酒馆选人画廊（老战友 + 9 位魔兽热门主播致敬嘉宾） */}
        {step === 'draft' && (
          <section className="flex flex-1 flex-col gap-3">
            {/* 顶部 10 人已选头像编队栏 */}
            <div className="rounded-xl border border-amber-500/40 bg-[#0d1119]/92 p-3.5 backdrop-blur-md">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex items-center gap-1.5 text-sm font-extrabold text-amber-300">
                    <Users className="h-4 w-4" />
                    首发开荒班底（{draftIds.length} / 10）
                  </span>
                  <span className="rounded bg-black/60 px-2 py-0.5 font-mono text-xs text-stone-200">
                    坦 {squadEval.tanks} · 奶 {squadEval.healers} · 近 {squadEval.melee} · 远{' '}
                    {squadEval.ranged}
                  </span>
                  {squadEval.synergies.map((syn) => (
                    <span
                      key={syn.id}
                      className="inline-flex items-center gap-1 rounded-full border border-emerald-400/45 bg-emerald-950/60 px-2 py-0.5 text-[11px] font-bold text-emerald-200"
                    >
                      <Sparkles className="h-3 w-3" />
                      {syn.name}
                    </span>
                  ))}
                </div>

                {/* 一键预设流派 */}
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => applyPreset(MIXED_FUN_10)}
                    className="rounded-md border border-amber-400/60 bg-amber-500/20 px-2.5 py-1 font-bold text-amber-100 hover:bg-amber-500/35"
                  >
                    🔥 战友+主播爆笑混搭
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset(STREAMER_ALLSTAR_10)}
                    className="rounded-md border border-fuchsia-400/60 bg-fuchsia-500/20 px-2.5 py-1 font-bold text-fuchsia-100 hover:bg-fuchsia-500/35"
                  >
                    🎙️ 主播全明星整活团
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset(DEFAULT_STARTER_10)}
                    className="rounded-md border border-sky-400/60 bg-sky-500/20 px-2.5 py-1 font-bold text-sky-100 hover:bg-sky-500/35"
                  >
                    🛡️ 御用老班底
                  </button>
                </div>
              </div>

              {/* 10 个圆形手绘头像槽位 */}
              <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
                {Array.from({ length: 10 }).map((_, idx) => {
                  const id = draftIds[idx];
                  const m = id ? memberById.get(id) : undefined;
                  const cls = m ? classById.get(m.classId) : undefined;
                  return m ? (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => toggleDraft(m.id)}
                      title={`点击移除 ${m.name}`}
                      className="group relative flex flex-col items-center rounded-lg border bg-black/55 p-1.5 transition hover:border-rose-400"
                      style={{ borderColor: `${cls?.colorHex ?? '#f59e0b'}99` }}
                    >
                      <div className="relative h-12 w-12 overflow-hidden rounded-full border-2" style={{ borderColor: cls?.colorHex }}>
                        <img
                          src={getMemberPortraitUrl(m)}
                          alt={m.name}
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute inset-0 hidden items-center justify-center bg-black/65 text-rose-300 group-hover:flex">
                          <X className="h-5 w-5" />
                        </span>
                      </div>
                      <span
                        className="mt-1 max-w-full truncate text-[10px] font-extrabold"
                        style={{ color: cls?.colorHex ?? '#fff' }}
                      >
                        {m.name}
                      </span>
                      <span className="text-[9px] text-stone-400">
                        {ROLE_BADGE[m.primaryRole].text}
                      </span>
                    </button>
                  ) : (
                    <div
                      key={idx}
                      className="flex h-[84px] flex-col items-center justify-center rounded-lg border border-dashed border-stone-700 bg-black/30 text-[10px] text-stone-500"
                    >
                      <span>空位 #{idx + 1}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 筛选标签栏 + 发车按钮 */}
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-0.5 text-xs font-bold sm:flex-wrap sm:overflow-visible sm:pb-0">
                {(
                  [
                    ['all', `🌟 全部英雄 (${pack.members.length})`],
                    [
                      'streamer_guest',
                      `🎙️ 魔兽热门主播致敬 (${pack.members.filter((m) => m.castTier === 'streamer_guest').length})`,
                    ],
                    [
                      'regular',
                      `🛡️ 御用老战友 (${pack.members.filter((m) => m.castTier === 'regular' || m.castTier === 'featured_support').length})`,
                    ],
                    [
                      'pug_blindbox',
                      `📦 集合石野人 (${pack.members.filter((m) => m.castTier === 'pug_blindbox').length})`,
                    ],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setFilter(key)}
                    className={`shrink-0 whitespace-nowrap rounded-lg border px-3 py-1.5 transition ${
                      filter === key
                        ? 'border-amber-400 bg-amber-500/30 text-amber-100'
                        : 'border-stone-700 bg-[#0d1119]/85 text-stone-300 hover:border-stone-500'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={!squadEval.canLaunch}
                onClick={() =>
                  onComplete({
                    commanderTitle,
                    guildName,
                    originId,
                    starterRosterIds: draftIds,
                  })
                }
                className="wow-gold-btn inline-flex w-full items-center justify-center gap-2 rounded-lg px-6 py-2.5 text-sm font-black transition disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
              >
                <Swords className="h-4 w-4" />
                组建完毕 · 踏入无限服营地！
              </button>
            </div>

            {/* 酒馆角色大画幅立绘卡片网 */}
            <div className="grid grid-cols-2 gap-2.5 pr-0.5 sm:max-h-[58vh] sm:grid-cols-2 sm:gap-3 sm:overflow-y-auto sm:pr-1 lg:grid-cols-4 xl:grid-cols-5">
              {filteredMembers.map((m) => {
                const cls = classById.get(m.classId);
                const picked = draftIds.includes(m.id);
                const isStreamer = m.castTier === 'streamer_guest';
                const isFeatured = m.castTier === 'featured_support';
                const roleBadge = ROLE_BADGE[m.primaryRole];

                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => toggleDraft(m.id)}
                    className={`group relative flex flex-col overflow-hidden rounded-xl border-2 text-left transition duration-150 ${
                      picked
                        ? 'border-amber-400 bg-[#171d29]/95 shadow-[0_0_20px_rgba(245,158,11,0.32)]'
                        : 'border-stone-700/80 bg-[#0d1119]/90 hover:-translate-y-0.5 hover:border-amber-500/55'
                    }`}
                  >
                    {/* 大画幅独立手绘立绘 */}
                    <div className="relative h-44 w-full overflow-hidden bg-black">
                      <img
                        src={getMemberPortraitUrl(m)}
                        alt={m.name}
                        className="h-full w-full object-cover object-top transition duration-300 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0d1119] via-[#0d1119]/25 to-transparent" />

                      {/* 左上角身份徽章 */}
                      <div className="absolute left-2 top-2 flex items-center gap-1">
                        <span className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${roleBadge.color}`}>
                          {roleBadge.text}
                        </span>
                        {isStreamer && (
                          <span className="inline-flex items-center gap-0.5 rounded border border-fuchsia-400/70 bg-fuchsia-950/90 px-1.5 py-0.5 text-[10px] font-extrabold text-fuchsia-200">
                            <Mic className="h-2.5 w-2.5" />
                            主播嘉宾
                          </span>
                        )}
                        {isFeatured && (
                          <span className="inline-flex items-center gap-0.5 rounded border border-orange-400/70 bg-orange-950/90 px-1.5 py-0.5 text-[10px] font-extrabold text-orange-200">
                            <Flame className="h-2.5 w-2.5" />
                            人气配角
                          </span>
                        )}
                      </div>

                      {/* 右上角选中勾 */}
                      {picked && (
                        <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-amber-400 text-stone-950 shadow">
                          <Check className="h-3.5 w-3.5 stroke-[3]" />
                        </span>
                      )}

                      {/* 底部角色大名 */}
                      <div className="absolute bottom-1.5 left-2.5 right-2.5">
                        <div className="flex items-center gap-1">
                          {m.hasTankBadge && <Shield className="h-3.5 w-3.5 shrink-0 text-amber-300" />}
                          {m.hasLeaderCrown && <Crown className="h-3.5 w-3.5 shrink-0 text-yellow-300" />}
                          <span
                            className="wow-text-outline truncate text-sm font-black"
                            style={{ color: cls?.colorHex ?? '#fff' }}
                          >
                            {m.name}
                          </span>
                        </div>
                        <div className="text-[10px] text-stone-300">
                          {m.race} · {cls?.name} · {m.parodyHint ?? `参考秒伤 ${m.referenceDps}`}
                        </div>
                      </div>
                    </div>

                    {/* 紧凑可视化数值条 + 梗词条 */}
                    <div className="flex flex-1 flex-col justify-between gap-2 p-2.5">
                      <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                        <div>
                          <div className="flex justify-between text-stone-400">
                            <span>手法</span>
                            <span className="font-mono font-bold text-amber-200">{m.skill}</span>
                          </div>
                          <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-stone-800">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-300"
                              style={{ width: `${m.skill}%` }}
                            />
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between text-stone-400">
                            <span>稳健</span>
                            <span className="font-mono font-bold text-emerald-200">{m.temper}</span>
                          </div>
                          <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-stone-800">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-300"
                              style={{ width: `${m.temper}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1">
                        {m.traitIds.slice(0, 2).map((tid) => {
                          const tr = traitById.get(tid);
                          if (!tr) return null;
                          return (
                            <span
                              key={tid}
                              className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                tr.category === 'heartwarming'
                                  ? 'bg-emerald-950/90 text-emerald-300'
                                  : tr.category === 'meme'
                                    ? 'bg-amber-950/90 text-amber-300'
                                    : 'bg-sky-950/90 text-sky-300'
                              }`}
                            >
                              {tr.name}
                            </span>
                          );
                        })}
                      </div>

                      <p className="line-clamp-1 text-[10.5px] italic text-stone-300">
                        “{m.whisperLines[0]?.split('\n')[0]}”
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
