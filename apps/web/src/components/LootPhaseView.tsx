import {
  getItemLevelBonus,
  type EncounterMvpSummary,
  type LootSettlementLedger,
} from '@wow-rl/core';
import type { ContentPack } from '@wow-rl/shared';
import {
  CheckCircle2,
  Coins,
  Flame,
  Gavel,
  Gift,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  ART_BACKDROPS,
  getBossArtUrl,
  getLootItemIconUrl,
  getMemberPortraitById,
  getMemberPortraitUrl,
} from '../data/art';

interface LootPhaseViewProps {
  pack: ContentPack;
  ledger: LootSettlementLedger;
  mvp: EncounterMvpSummary | null;
  revealed: boolean;
  lastEventBanner: string | null;
  onRevealLoot: () => void;
  onDecideLot: (itemIndex: number, action: 'hammer' | 'hype' | 'discount') => void;
  onQuickSettleAll: () => void;
  onConfirmDistribution: () => void;
}

const DEFAULT_QUALITY_STYLE = {
  badge: 'border-purple-400 text-purple-200 bg-purple-950/65',
  frame: 'border-purple-400 shadow-[0_0_16px_rgba(192,132,252,0.45)]',
  glow: 'border-purple-400/60 shadow-[0_0_24px_rgba(192,132,252,0.22)]',
};

const QUALITY_STYLE: Record<string, { badge: string; frame: string; glow: string }> = {
  legendary: {
    badge: 'border-orange-400 text-orange-300 bg-orange-950/65',
    frame: 'border-orange-400 shadow-[0_0_20px_rgba(251,146,60,0.6)]',
    glow: 'border-orange-400/70 shadow-[0_0_28px_rgba(251,146,60,0.3)]',
  },
  epic: DEFAULT_QUALITY_STYLE,
  rare: {
    badge: 'border-sky-400 text-sky-200 bg-sky-950/65',
    frame: 'border-sky-400 shadow-[0_0_14px_rgba(56,189,248,0.4)]',
    glow: 'border-sky-400/50',
  },
  uncommon: {
    badge: 'border-emerald-400 text-emerald-200 bg-emerald-950/65',
    frame: 'border-emerald-400',
    glow: 'border-emerald-400/50',
  },
};

export function LootPhaseView({
  pack,
  ledger,
  mvp,
  revealed,
  lastEventBanner,
  onRevealLoot,
  onDecideLot,
  onQuickSettleAll,
  onConfirmDistribution,
}: LootPhaseViewProps) {
  const memberById = new Map(pack.members.map((m) => [m.id, m]));
  const classById = new Map(pack.classes.map((c) => [c.id, c]));
  const bossArt = getBossArtUrl(ledger.bossId);
  const unsettledCount = ledger.items.filter((i) => !i.passed && !i.settled).length;

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-3">
      {lastEventBanner && (
        <div className="rounded-lg border border-amber-400/55 bg-amber-950/40 px-3.5 py-2 text-xs font-bold text-amber-100">
          {lastEventBanner}
        </div>
      )}

      <section className="wow-panel overflow-hidden rounded-xl border-2 border-amber-400/55">
        {/* 首领击杀史诗横幅 */}
        <div className="relative flex flex-wrap items-center justify-between gap-2 overflow-hidden border-b border-amber-500/35 px-3.5 py-3.5 sm:px-5 sm:py-4">
          <img
            src={bossArt}
            alt={ledger.bossName}
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#130f08]/95 via-[#130f08]/75 to-amber-950/55" />

          <div className="relative z-10 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-amber-400/80 bg-amber-500/20 shadow-[0_0_20px_rgba(245,158,11,0.45)]">
              <Trophy className="h-6 w-6 text-amber-300" />
            </div>
            <div>
              <h2 className="wow-text-outline text-xl font-black text-amber-200">
                首领击杀！{ledger.bossName} 轰然倒地！
              </h2>
              <p className="text-xs text-stone-300">
                {revealed
                  ? '狗团亲手敲锤主持 G 团拍装——成交的紫/橙装将永久穿戴至中标英雄身上提升装等！'
                  : '全团围在紫光闪烁的史诗宝箱旁屏息等狗团红手开箱！'}
              </p>
            </div>
          </div>

          <div className="relative z-10 flex items-center gap-2">
            {revealed && unsettledCount > 0 && (
              <button
                type="button"
                onClick={onQuickSettleAll}
                className="inline-flex items-center gap-1 rounded-full border border-amber-300/75 bg-amber-500/25 px-3 py-1 text-xs font-black text-amber-100 hover:bg-amber-500/40"
              >
                <Zap className="h-3.5 w-3.5" />
                一键全部敲锤 ({unsettledCount})
              </button>
            )}
            <span className="rounded-full border border-amber-400/50 bg-black/70 px-3 py-1 text-xs font-bold text-amber-200 backdrop-blur-xs">
              {ledger.lootRule === 'equal_split'
                ? '纯均分团（用爱发电）'
                : ledger.lootRule === 'leader_subsidy'
                  ? '团长微补贴团'
                  : '亲友全需 Roll 团'}
            </span>
          </div>
        </div>

        <div className="p-3 sm:p-5">
          {/* 🏆 本场 MVP 三甲领奖台 + S/A/B 狗团评级勋章 */}
          {mvp && (
            <div className="mb-4 grid grid-cols-1 gap-2.5 rounded-xl border border-amber-500/35 bg-gradient-to-r from-[#17120a] via-[#12141c] to-[#17120a] p-3 sm:grid-cols-4">
              <div className="flex items-center gap-3 rounded-lg border border-amber-400/45 bg-black/55 px-3 py-2">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 font-mono text-xl font-black shadow-lg ${
                    mvp.grade === 'S'
                      ? 'border-yellow-300 bg-amber-500/30 text-yellow-200 shadow-[0_0_20px_rgba(250,204,21,0.5)]'
                      : mvp.grade === 'A'
                        ? 'border-purple-400 bg-purple-600/30 text-purple-200'
                        : 'border-sky-400 bg-sky-600/30 text-sky-200'
                  }`}
                >
                  {mvp.grade}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-black text-amber-200">
                    {mvp.grade === 'S'
                      ? 'S 级传奇狗团!'
                      : mvp.grade === 'A'
                        ? 'A 级老练团长'
                        : 'B 级惊险过本'}
                  </div>
                  <div className="font-mono text-[10px] text-stone-300">
                    命中 {mvp.hitRatePct}% · {mvp.deaths} 阵亡 · {mvp.durationSec}s
                  </div>
                </div>
              </div>

              {[
                {
                  title: '🥇 DPS 伤害王',
                  stat: `${mvp.topDps.value} 秒伤`,
                  unit: mvp.topDps,
                  accent: 'text-amber-300',
                },
                {
                  title: '💚 治疗守护神',
                  stat: `${mvp.topHealer.value} HPS`,
                  unit: mvp.topHealer,
                  accent: 'text-emerald-300',
                },
                {
                  title: '🛡️ 钢铁主坦',
                  stat: `${mvp.mainTank.value} 血量`,
                  unit: mvp.mainTank,
                  accent: 'text-sky-300',
                },
              ].map((card) => (
                <div
                  key={card.title}
                  className="flex items-center gap-2.5 rounded-lg border border-stone-800 bg-black/50 px-2.5 py-2"
                >
                  <img
                    src={getMemberPortraitById(card.unit.memberId, card.unit.classId)}
                    alt={card.unit.name}
                    className="h-10 w-10 shrink-0 rounded-full border-2 object-cover"
                    style={{ borderColor: card.unit.colorHex }}
                  />
                  <div className="min-w-0">
                    <div className={`text-[10px] font-black ${card.accent}`}>{card.title}</div>
                    <div
                      className="truncate text-xs font-black"
                      style={{ color: card.unit.colorHex }}
                    >
                      {card.unit.name}
                    </div>
                    <div className="font-mono text-[10px] text-stone-400">{card.stat}</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {!revealed ? (
            /* 史诗宝箱开箱仪式 */
            <div className="flex flex-col items-center justify-center py-3 text-center">
              <button
                type="button"
                onClick={onRevealLoot}
                className="group relative overflow-hidden rounded-2xl border-2 border-purple-400/80 shadow-[0_0_55px_rgba(168,85,247,0.45)] transition duration-300 hover:scale-[1.03] hover:border-amber-300"
              >
                <img
                  src={ART_BACKDROPS.lootChest}
                  alt="首领史诗宝箱"
                  className="h-52 w-full max-w-[480px] object-cover transition duration-500 group-hover:brightness-110 sm:h-72 sm:w-[480px]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-purple-500/15" />
                <div className="absolute inset-x-0 bottom-4 flex flex-col items-center gap-1.5 px-4">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-300/85 bg-purple-950/90 px-5 py-1.5 text-sm font-black text-purple-100 shadow-lg">
                    <Sparkles className="h-4 w-4 animate-pulse text-amber-300" />
                    点击史诗宝箱 · 狗团亲手摸尸！
                  </span>
                </div>
              </button>

              <p className="mt-4 text-xs font-bold text-stone-200">
                夜雨声贼烦：“狗团先去洗手再摸！毛风别往宝箱边上凑！”
              </p>

              <button
                type="button"
                onClick={onRevealLoot}
                className="mt-3 inline-flex items-center gap-2 rounded-lg border border-purple-300/80 bg-gradient-to-r from-purple-700 via-fuchsia-600 to-amber-500 px-7 py-3 text-sm font-black text-white shadow-[0_0_28px_rgba(168,85,247,0.45)] transition hover:brightness-110"
              >
                <Sparkles className="h-4 w-4" />
                打开史诗战利品宝箱！（揭示紫装与交互拍装台）
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* 互动式狗团敲锤拍卖卡片网 */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {ledger.items.map((lot, idx) => {
                  const style =
                    QUALITY_STYLE[lot.item.quality] ?? DEFAULT_QUALITY_STYLE;
                  const winnerMember = lot.winnerId
                    ? memberById.get(lot.winnerId)
                    : undefined;
                  const winnerColor = lot.winnerClassId
                    ? (classById.get(lot.winnerClassId)?.colorHex ?? '#fbbf24')
                    : '#fbbf24';
                  const winnerPortrait = winnerMember
                    ? getMemberPortraitUrl(winnerMember)
                    : lot.winnerId
                      ? getMemberPortraitById(lot.winnerId, lot.winnerClassId)
                      : null;
                  const itemIcon = getLootItemIconUrl(lot.item);
                  const ilvlBonus = getItemLevelBonus(lot.item);
                  const isInteractive =
                    !lot.passed && !lot.settled && ledger.lootRule !== 'roll_friends';

                  return (
                    <div
                      key={`${lot.item.id}-${idx}`}
                      className={`rounded-xl border-2 bg-black/60 p-3.5 ${style.glow}`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 bg-black ${style.frame}`}
                        >
                          <img
                            src={itemIcon}
                            alt={lot.item.name}
                            className="h-full w-full object-cover"
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <span
                              className={`inline-block rounded border px-2 py-0.5 text-xs font-black ${style.badge}`}
                            >
                              [{lot.item.name}]
                            </span>
                            <span className="shrink-0 font-mono text-base font-black text-amber-300">
                              {lot.passed
                                ? '流拍'
                                : lot.finalBid > 0
                                  ? `${lot.finalBid}G`
                                  : 'Roll胜'}
                            </span>
                          </div>
                          <div className="mt-1 text-[11px] text-stone-400">
                            {lot.item.slot} · 穿戴提升 <strong className="text-emerald-300">+{ilvlBonus} 装等</strong>
                          </div>
                        </div>
                      </div>

                      {/* 举牌竞价团员立绘与归属状态 */}
                      {!lot.passed && (
                        <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-950/25 px-2.5 py-1.5">
                          <div className="flex items-center gap-2">
                            {winnerPortrait && (
                              <img
                                src={winnerPortrait}
                                alt={lot.winnerName}
                                className="h-9 w-9 rounded-full border-2 object-cover"
                                style={{ borderColor: winnerColor }}
                              />
                            )}
                            <div className="text-xs">
                              <span className="text-stone-400">
                                {lot.settled ? '已穿戴至：' : '当前最高出价：'}
                              </span>
                              <strong className="font-black" style={{ color: winnerColor }}>
                                {lot.winnerName}
                              </strong>
                            </div>
                          </div>

                          {lot.settled && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-900/80 px-2 py-0.5 text-[10px] font-black text-emerald-200">
                              <CheckCircle2 className="h-3 w-3" />
                              已成交穿戴
                            </span>
                          )}
                        </div>
                      )}

                      {/* 狗团三选一互动拍卖锤按钮 */}
                      {isInteractive && (
                        <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                          <button
                            type="button"
                            onClick={() => onDecideLot(idx, 'hammer')}
                            className="inline-flex items-center justify-center gap-1 rounded-lg border border-amber-400/75 bg-amber-500/25 px-2 py-1.5 text-[11px] font-black text-amber-100 hover:bg-amber-500/40"
                          >
                            <Gavel className="h-3.5 w-3.5" />
                            敲锤成交
                          </button>
                          <button
                            type="button"
                            onClick={() => onDecideLot(idx, 'hype')}
                            className="inline-flex items-center justify-center gap-1 rounded-lg border border-rose-400/70 bg-rose-950/65 px-2 py-1.5 text-[11px] font-black text-rose-100 hover:bg-rose-900/75"
                          >
                            <Flame className="h-3.5 w-3.5 text-orange-300" />
                            起哄抬价!
                          </button>
                          <button
                            type="button"
                            onClick={() => onDecideLot(idx, 'discount')}
                            className="inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-400/65 bg-emerald-950/65 px-2 py-1.5 text-[11px] font-black text-emerald-100 hover:bg-emerald-900/75"
                          >
                            <Gift className="h-3.5 w-3.5 text-emerald-300" />
                            友情让利
                          </button>
                        </div>
                      )}

                      <div className="mt-2 max-h-24 space-y-1 overflow-y-auto rounded-lg border border-stone-800 bg-[#0d1016] p-2 text-[11px]">
                        {lot.bidLog.slice(-4).map((line, i) => (
                          <p key={i} className="text-stone-200">
                            {line}
                          </p>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* 魔兽经典分 G 账单 */}
              <div className="rounded-xl border border-amber-500/40 bg-amber-950/20 p-4 text-xs">
                <div className="mb-2.5 flex items-center gap-1.5 font-extrabold text-amber-300">
                  <Coins className="h-4 w-4" />
                  本场团本财务清算账单
                </div>
                <div className="grid grid-cols-2 gap-2 font-mono sm:grid-cols-5">
                  <div className="rounded-lg border border-stone-800 bg-black/45 p-2.5">
                    <div className="text-[10px] text-stone-400">总拍卖收入</div>
                    <div className="text-sm font-black text-amber-200">{ledger.totalPotGold}G</div>
                  </div>
                  <div className="rounded-lg border border-stone-800 bg-black/45 p-2.5">
                    <div className="text-[10px] text-stone-400">扣除公修</div>
                    <div className="text-sm font-black text-rose-300">-{ledger.repairCostGold}G</div>
                  </div>
                  <div className="rounded-lg border border-stone-800 bg-black/45 p-2.5">
                    <div className="text-[10px] text-stone-400">团长补贴</div>
                    <div className="text-sm font-black text-sky-300">{ledger.leaderSubsidyGold}G</div>
                  </div>
                  <div className="rounded-lg border border-stone-800 bg-black/45 p-2.5">
                    <div className="text-[10px] text-stone-400">人均工资</div>
                    <div className="text-sm font-black text-emerald-300">
                      {ledger.perMemberSplitGold}G
                    </div>
                  </div>
                  <div className="rounded-lg border border-stone-800 bg-black/45 p-2.5">
                    <div className="text-[10px] text-stone-400">金库净入账</div>
                    <div
                      className={`text-sm font-black ${
                        ledger.guildBankNetGold >= 0 ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      {ledger.guildBankNetGold >= 0
                        ? `+${ledger.guildBankNetGold}G`
                        : `${ledger.guildBankNetGold}G`}
                    </div>
                  </div>
                </div>
                <p className="mt-2.5 text-amber-100">{ledger.closingShout}</p>
              </div>

              <button
                type="button"
                onClick={onConfirmDistribution}
                className="wow-gold-btn w-full rounded-lg px-5 py-3 text-sm font-black"
              >
                发放工资、装备穿戴入库并喊“CD已黑！” → 查看 NGA 酒馆热帖与篝火庆功
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
