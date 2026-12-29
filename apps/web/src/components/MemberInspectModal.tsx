import { useEffect } from 'react';
import {
  PURIFY_GEAR_ILVL_BONUS,
  RARITY_META,
  computeTalentBonuses,
  getGuildRouteSpec,
  getItemLevelBonus,
  getMemberEffectiveItemLevel,
  getPurifyDungeonForItem,
  resolveEffectiveMemberDef,
} from '@wow-rl/core';
import type { ContentPack, SaveEnvelope } from '@wow-rl/shared';
import {
  Beer,
  ChevronLeft,
  ChevronRight,
  Crown,
  GraduationCap,
  Heart,
  MessageCircle,
  Mic,
  Shield,
  Skull,
  Sparkles,
  Star,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import {
  ORIGIN_ART_BY_ID,
  getLootItemIconUrl,
  getMemberPortraitUrl,
} from '../data/art';

interface MemberInspectModalProps {
  memberId: string | null;
  save: SaveEnvelope;
  pack: ContentPack;
  canTreatAle: boolean;
  onClose: () => void;
  onNavigateMember: (memberId: string) => void;
  onTreatAle: (memberId: string) => void;
  onTrainRookie: (memberId: string) => void;
  onPurifyGear: (memberId: string, itemId: string) => void;
  onSendWhisper: (memberId: string) => void;
}

const QUALITY_RING: Record<string, string> = {
  legendary: 'border-orange-400 shadow-[0_0_16px_rgba(251,146,60,0.55)] text-orange-300',
  epic: 'border-purple-400 shadow-[0_0_14px_rgba(192,132,252,0.45)] text-purple-200',
  rare: 'border-sky-400 text-sky-200',
  uncommon: 'border-emerald-400 text-emerald-200',
};

export function MemberInspectModal({
  memberId,
  save,
  pack,
  canTreatAle,
  onClose,
  onNavigateMember,
  onTreatAle,
  onTrainRookie,
  onPurifyGear,
  onSendWhisper,
}: MemberInspectModalProps) {
  const rosterPool = Array.from(
    new Set([...save.campaign.activeRosterIds, ...save.campaign.benchMemberIds]),
  );
  const currentIdx = memberId ? rosterPool.indexOf(memberId) : -1;
  const goOffset = (delta: number) => {
    if (rosterPool.length < 2) return;
    const base = currentIdx >= 0 ? currentIdx : 0;
    const nextIdx = (base + delta + rosterPool.length) % rosterPool.length;
    const nextId = rosterPool[nextIdx];
    if (nextId) onNavigateMember(nextId);
  };

  useEffect(() => {
    if (!memberId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') goOffset(-1);
      else if (e.key === 'ArrowRight') goOffset(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [memberId, currentIdx, rosterPool.length, onClose]);

  if (!memberId) return null;
  const rawMember = pack.members.find((m) => m.id === memberId);
  if (!rawMember) return null;
  const member = resolveEffectiveMemberDef(rawMember, save);

  const cls = pack.classes.find((c) => c.id === member.classId);
  const classColor = cls?.colorHex ?? '#fbbf24';
  const portrait = member.isPlayerAvatar
    ? ORIGIN_ART_BY_ID[save.campaign.commanderOriginId]
    : getMemberPortraitUrl(member);
  const effectiveIlvl = getMemberEffectiveItemLevel(member, save, pack);
  const ilvlGain = effectiveIlvl - member.itemLevel;
  const bond = save.campaign.rosterBond[member.id] ?? 55;
  const bondLv = Math.min(5, Math.max(1, Math.ceil(bond / 20)));
  const starLvl = save.campaign.memberStars?.[member.id] ?? 1;
  const trainLvl = save.campaign.memberTraining?.[member.id] ?? 0;
  const routeSpec = getGuildRouteSpec(save.campaign.guildRoute);
  const trainCost = Math.round(30 * (routeSpec?.trainingCostMult ?? 1));
  const rarityMeta = RARITY_META[member.rarity ?? 'R'];
  const treatedThisWeek = save.campaign.treatedMemberIds.includes(member.id);
  const tb = computeTalentBonuses(save);
  const purifyCost = Math.round(30 * (1 - tb.supplyDiscountRate));
  const purifiedSet = new Set(save.campaign.purifiedGear[member.id] ?? []);
  const holdsLegendary =
    save.campaign.legendaryStage === 4 &&
    save.campaign.legendaryHolderId === member.id;

  const itemById = new Map(pack.items.map((i) => [i.id, i]));
  const gearIds = save.campaign.memberGear[member.id] ?? [];
  const equippedItems = gearIds
    .map((gid) => itemById.get(gid))
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const stats = save.campaign.memberStats[member.id] ?? {
    kills: 0,
    peakDps: member.referenceDps,
    goldSpent: 0,
    deaths: 0,
  };
  const traits = member.traitIds
    .map((tid) => pack.traits.find((t) => t.id === tid))
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 backdrop-blur-xs sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="wow-panel flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border-2 border-amber-400/75 shadow-[0_0_55px_rgba(245,158,11,0.3)]">
        {/* 顶栏 */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-amber-500/30 bg-black/60 px-3 py-2.5 sm:px-4 sm:py-3">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5 sm:gap-2">
            <Sparkles className="h-4 w-4 shrink-0 text-amber-300" />
            <h2 className="truncate text-xs font-black text-amber-200 sm:text-sm">
              暴雪英雄检视 · 装备栏与羁绊
            </h2>
            {rosterPool.length > 1 && (
              <div className="flex items-center gap-1 sm:ml-2">
                <button
                  type="button"
                  onClick={() => goOffset(-1)}
                  title="上一位战友（← 方向键）"
                  aria-label="上一位战友"
                  className="rounded border border-stone-700 bg-stone-900 p-1 text-stone-300 hover:border-amber-400 hover:text-white"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="font-mono text-[10.5px] text-stone-400">
                  {currentIdx >= 0 ? currentIdx + 1 : 1}/{rosterPool.length}
                </span>
                <button
                  type="button"
                  onClick={() => goOffset(1)}
                  title="下一位战友（→ 方向键）"
                  aria-label="下一位战友"
                  className="rounded border border-stone-700 bg-stone-900 p-1 text-stone-300 hover:border-amber-400 hover:text-white"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded border border-stone-700 bg-stone-900 p-1 text-stone-300 hover:bg-stone-800 hover:text-white"
            aria-label="关闭英雄检视"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-y-auto p-3.5 sm:p-5 md:grid-cols-12">
          {/* 左侧：超大独立手绘立绘卡 + 实时装等与羁绊心 */}
          <div className="flex flex-col gap-3 md:col-span-5">
            <div
              className="relative overflow-hidden rounded-xl border-2 bg-black shadow-2xl"
              style={{ borderColor: classColor }}
            >
              <img
                src={portrait}
                alt={member.name}
                className="aspect-square w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-black/25" />

              {/* 左上角品质 + 星级 + 装等大徽章 */}
              <div className="absolute left-2.5 top-2.5 flex flex-wrap items-center gap-1">
                <span
                  className="rounded-full px-2 py-0.5 font-mono text-[10.5px] font-black text-stone-950 shadow-lg"
                  style={{ backgroundColor: rarityMeta.colorHex }}
                >
                  {member.rarity ?? 'R'}
                </span>
                <span className="inline-flex items-center gap-0.5 rounded-full border border-amber-400/75 bg-black/85 px-2 py-0.5 font-mono text-[10.5px] font-black text-yellow-300">
                  <Star className="h-2.5 w-2.5 fill-current" />★{starLvl}
                </span>
                <div className="flex items-center gap-1 rounded-full border border-purple-400/75 bg-purple-950/90 px-2.5 py-0.5 font-mono text-xs font-black text-purple-100 shadow-lg">
                  <span>装等 {effectiveIlvl}</span>
                  {ilvlGain > 0 && <span className="text-emerald-300">+{ilvlGain}</span>}
                </div>
                {trainLvl > 0 && (
                  <span className="rounded-full border border-emerald-400/80 bg-emerald-950/95 px-2 py-0.5 text-[10px] font-black text-emerald-200">
                    {trainLvl >= 3 ? '🦋 破茧蜕变' : `🎓 特训Lv.${trainLvl}`}
                  </span>
                )}
                {holdsLegendary && (
                  <span className="rounded-full border border-orange-300 bg-orange-950/95 px-2 py-0.5 text-[10px] font-black text-orange-200 shadow-lg">
                    🌟 橙杖持有者
                  </span>
                )}
              </div>

              {member.castTier === 'streamer_guest' && (
                <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full border border-fuchsia-400/75 bg-fuchsia-950/90 px-2 py-0.5 text-[10px] font-black text-fuchsia-200">
                  <Mic className="h-3 w-3" />
                  主播嘉宾
                </span>
              )}

              <div className="absolute bottom-3 left-3 right-3">
                <div className="flex items-center gap-1.5">
                  {member.hasTankBadge && <Shield className="h-4 w-4 text-amber-300" />}
                  {member.hasLeaderCrown && <Crown className="h-4 w-4 text-yellow-300" />}
                  <span
                    className="wow-text-outline text-lg font-black"
                    style={{ color: classColor }}
                  >
                    {member.name}
                  </span>
                </div>
                <div className="text-xs text-stone-300">
                  {member.race} · {cls?.name} · {member.parodyHint ?? '无限服老战友'}
                </div>
              </div>
            </div>

            {/* 羁绊等级条 */}
            <div className="rounded-lg border border-rose-500/35 bg-rose-950/20 p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1 font-bold text-rose-200">
                  <Heart className="h-3.5 w-3.5 fill-rose-400 text-rose-400" />
                  与狗团羁绊 Lv.{bondLv}
                </span>
                <span className="font-mono text-rose-200">
                  {bond}/100 {bond >= 80 ? '（实战输出 +5%）' : bond >= 65 ? '（+2%）' : ''}
                </span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-black/70">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-rose-500 to-amber-400 transition-all"
                  style={{ width: `${bond}%` }}
                />
              </div>
            </div>

            {/* 互动按钮：手把手特训 + 请喝麦酒 + 私聊鼓励 */}
            <div className="space-y-2">
              <button
                type="button"
                disabled={trainLvl >= 3 || save.campaign.resources.gold < trainCost}
                onClick={() => onTrainRookie(member.id)}
                title="手把手教手法特训（每次永久 +8 手法 / +3 装等 / +8% 实战战力，满 3 阶破茧逆袭！）"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border-2 border-emerald-400/75 bg-emerald-950/65 px-3 py-2 text-xs font-black text-emerald-100 transition hover:bg-emerald-900/75 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <GraduationCap className="h-4 w-4 text-emerald-300" />
                {trainLvl >= 3
                  ? '🦋 已破茧蜕变（满阶特训 Lv.3/3 · +24% 战力）'
                  : `🎓 教手法特训 Lv.${trainLvl}→${trainLvl + 1} (-${trainCost}G · 永久+3装/+8%战力)`}
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!canTreatAle || treatedThisWeek}
                  onClick={() => onTreatAle(member.id)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-amber-400/65 bg-amber-500/20 px-2.5 py-2 text-xs font-black text-amber-100 transition hover:bg-amber-500/35 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Beer className="h-3.5 w-3.5 text-amber-300" />
                  {treatedThisWeek ? '本周已干杯 ✓' : `请喝麦酒 (-${tb.aleCostGold}G)`}
                </button>

                <button
                  type="button"
                  onClick={() => onSendWhisper(member.id)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-sky-400/60 bg-sky-950/60 px-2.5 py-2 text-xs font-black text-sky-100 transition hover:bg-sky-900/70"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-sky-300" />
                  狗团密语互动
                </button>
              </div>
            </div>
          </div>

          {/* 右侧：6 格史诗装备纸娃娃槽 + 生涯战绩 + 人物词条 */}
          <div className="flex flex-col justify-between gap-3 md:col-span-7">
            <div>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-xs font-black uppercase tracking-wider text-purple-300">
                  已穿戴紫装 / 橙装（{equippedItems.length} / 6 槽位 · 实装提升实战DPS/血量）
                </h3>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {Array.from({ length: 6 }, (_, idx) => {
                  const item = equippedItems[idx];
                  if (!item) {
                    return (
                      <div
                        key={`empty-${idx}`}
                        className="flex h-20 flex-col items-center justify-center rounded-lg border border-dashed border-stone-700/90 bg-black/35 text-center text-[10px] text-stone-500"
                      >
                        <Swords className="mb-1 h-4 w-4 opacity-40" />
                        <span>待拍紫装槽位 #{idx + 1}</span>
                      </div>
                    );
                  }
                  const isPurified = purifiedSet.has(item.id);
                  const dungeon = getPurifyDungeonForItem(item);
                  const ring = isPurified
                    ? 'border-amber-300 shadow-[0_0_18px_rgba(251,191,36,0.65)] text-amber-100 bg-gradient-to-br from-amber-950/60 to-black/80'
                    : QUALITY_RING[item.quality] ?? QUALITY_RING.epic;
                  return (
                    <div
                      key={item.id}
                      title={`${item.name}（${item.slot}）— ${item.flavorText}`}
                      className={`flex flex-col justify-between gap-1.5 rounded-lg border-2 bg-black/65 p-2 ${ring}`}
                    >
                      <div className="flex items-center gap-2">
                        <img
                          src={getLootItemIconUrl(item)}
                          alt={item.name}
                          className={`h-11 w-11 shrink-0 rounded-md border object-cover ${
                            isPurified ? 'border-amber-300' : 'border-white/25'
                          }`}
                        />
                        <div className="min-w-0">
                          <div className="truncate text-[11px] font-black">{item.name}</div>
                          <div className="text-[10px] text-stone-400">{item.slot}</div>
                          <div className="font-mono text-[10px] font-bold text-emerald-300">
                            +{getItemLevelBonus(item) + (isPurified ? PURIFY_GEAR_ILVL_BONUS : 0)} 装等
                            {isPurified && <span className="ml-1 text-amber-300">✨净化</span>}
                          </div>
                        </div>
                      </div>
                      {isPurified ? (
                        <div className="rounded bg-amber-500/20 px-1.5 py-0.5 text-center text-[9.5px] font-black text-amber-200">
                          ✨ 5人本圣光已净化 (+{PURIFY_GEAR_ILVL_BONUS}装)
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onPurifyGear(member.id, item.id)}
                          title={`带队速通 ${dungeon.dungeonName} 斩杀 ${dungeon.bossName} 净化此装备（永久 +${PURIFY_GEAR_ILVL_BONUS} 装等！）`}
                          className="w-full rounded border border-amber-400/70 bg-amber-500/20 px-1.5 py-0.5 text-[9.5px] font-black text-amber-100 transition hover:bg-amber-500/40"
                        >
                          ✨ {dungeon.shortLabel} (-{purifyCost}G)
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 生涯团本战绩卡 */}
            <div className="grid grid-cols-4 gap-2 text-center font-mono">
              <div className="rounded-lg border border-stone-800 bg-black/45 p-2">
                <Trophy className="mx-auto h-3.5 w-3.5 text-amber-300" />
                <div className="mt-0.5 text-sm font-black text-white">{stats.kills}</div>
                <div className="text-[10px] text-stone-400">推倒首领</div>
              </div>
              <div className="rounded-lg border border-stone-800 bg-black/45 p-2">
                <Swords className="mx-auto h-3.5 w-3.5 text-emerald-300" />
                <div className="mt-0.5 text-sm font-black text-emerald-200">
                  {Math.max(stats.peakDps, member.referenceDps)}
                </div>
                <div className="text-[10px] text-stone-400">峰值秒伤</div>
              </div>
              <div className="rounded-lg border border-stone-800 bg-black/45 p-2">
                <Sparkles className="mx-auto h-3.5 w-3.5 text-amber-300" />
                <div className="mt-0.5 text-sm font-black text-amber-200">{stats.goldSpent}G</div>
                <div className="text-[10px] text-stone-400">拍装消费</div>
              </div>
              <div className="rounded-lg border border-stone-800 bg-black/45 p-2">
                <Skull className="mx-auto h-3.5 w-3.5 text-rose-400" />
                <div className="mt-0.5 text-sm font-black text-rose-200">{stats.deaths}</div>
                <div className="text-[10px] text-stone-400">阵亡躺尸</div>
              </div>
            </div>

            {/* 词条与口头禅 */}
            <div className="space-y-2 rounded-lg border border-stone-800 bg-black/40 p-3">
              <div className="flex flex-wrap gap-1.5">
                {traits.map((tr) => (
                  <span
                    key={tr.id}
                    title={tr.description}
                    className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                      tr.category === 'heartwarming'
                        ? 'bg-emerald-950 text-emerald-300'
                        : tr.category === 'meme'
                          ? 'bg-amber-950 text-amber-300'
                          : 'bg-sky-950 text-sky-300'
                    }`}
                  >
                    {tr.name}
                  </span>
                ))}
              </div>
              <p className="text-xs leading-relaxed text-stone-300">{member.backstory}</p>
              <p className="rounded border border-amber-500/20 bg-amber-950/20 px-2.5 py-1.5 text-[11px] italic text-amber-200">
                “{member.yyQuotes[0]}”
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
