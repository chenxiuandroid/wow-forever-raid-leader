import { useEffect, useRef, useState } from 'react';
import {
  GACHA_BANNERS,
  RARITY_META,
  getOwnedMemberIds,
  resolveEffectiveMemberDef,
  type GachaBannerId,
  type GachaPullResultItem,
} from '@wow-rl/core';
import type { ContentPack, SaveEnvelope } from '@wow-rl/shared';
import {
  Coins,
  Megaphone,
  Sparkles,
  Star,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { STORY_CG, getMemberPortraitById } from '../data/art';

interface TavernGachaModalProps {
  open: boolean;
  save: SaveEnvelope;
  pack: ContentPack;
  lastResults: GachaPullResultItem[];
  onClose: () => void;
  onPull: (bannerId: GachaBannerId, count: 1 | 5, payWith: 'horn' | 'gold') => void;
  onTargetedRecruit: (role: 'tank' | 'healer', payWith: 'horn' | 'gold' | 'free') => void;
  onInspectMember: (memberId: string) => void;
}

const ROLE_CN: Record<string, string> = {
  tank: '坦克',
  healer: '治疗',
  melee: '近战',
  ranged: '远程',
};

const BANNER_ORDER: GachaBannerId[] = ['love_rookie', 'steady_friends', 'whale_legends'];

export function TavernGachaModal({
  open,
  save,
  pack,
  lastResults,
  onClose,
  onPull,
  onTargetedRecruit,
  onInspectMember,
}: TavernGachaModalProps) {
  const [bannerId, setBannerId] = useState<GachaBannerId>(
    save.campaign.storyAct === 1 ? 'love_rookie' : 'steady_friends',
  );
  const resultsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open || lastResults.length === 0) return;
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [open, lastResults]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const banner = GACHA_BANNERS[bannerId];
  const ownedIds = getOwnedMemberIds(save);
  const ownedCount = ownedIds.length;
  const memberById = new Map(pack.members.map((m) => [m.id, m]));
  const ownedTanks = ownedIds.filter((id) => {
    const m = memberById.get(id);
    return m ? resolveEffectiveMemberDef(m, save).primaryRole === 'tank' : false;
  }).length;
  const ownedHealers = ownedIds.filter((id) => {
    const m = memberById.get(id);
    return m ? resolveEffectiveMemberDef(m, save).primaryRole === 'healer' : false;
  }).length;
  const recruitableTotal = pack.members.filter((m) => !m.isPlayerAvatar).length;
  const classById = new Map(pack.classes.map((c) => [c.id, c]));
  const horns = save.campaign.recruitHorns ?? 0;
  const gold = save.campaign.resources.gold;
  const pityMax = bannerId === 'whale_legends' ? 10 : 15;
  const pityCur = Math.min(pityMax, save.campaign.gachaPity ?? 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-2 backdrop-blur-xs sm:p-3"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="wow-panel flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border-2 border-amber-400/80 shadow-[0_0_65px_rgba(245,158,11,0.35)]">
        {/* 顶部酒馆与世界频道横幅（自适应高度，手机端清晰不裁切） */}
        <div className="relative shrink-0 overflow-hidden border-b border-amber-500/35">
          <img
            src={STORY_CG.meetingStone}
            alt="酒馆世界频道抽卡招募"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#090d16]/95 via-[#090d16]/85 to-[#090d16]/60" />

          <button
            type="button"
            onClick={onClose}
            aria-label="关闭酒馆抽卡"
            className="absolute right-3 top-3 z-20 rounded-full border border-stone-600 bg-black/80 p-1.5 text-stone-200 hover:bg-stone-800 hover:text-white sm:hidden"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="relative z-10 flex flex-col justify-between gap-2.5 px-3.5 py-3 pr-12 sm:flex-row sm:items-center sm:gap-4 sm:px-5 sm:py-3.5 sm:pr-5">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/80 bg-amber-950/90 px-2 py-0.5 text-[10.5px] font-black text-amber-200 sm:px-2.5 sm:text-[11px]">
                  <Megaphone className="h-3.5 w-3.5 shrink-0" />
                  酒馆世界频道抽卡
                </span>
                <span className="rounded-full border border-emerald-400/60 bg-emerald-950/85 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-200 sm:px-2.5 sm:text-[10.5px]">
                  已结交 {ownedCount}/{recruitableTotal + 1}
                </span>
                <span className="rounded-full border border-orange-400/60 bg-orange-950/85 px-2 py-0.5 font-mono text-[10px] font-bold text-orange-200 sm:px-2.5 sm:text-[10.5px]">
                  SSR保底 {pityCur}/{pityMax}
                </span>
              </div>
              <h2 className="wow-text-outline mt-1 text-base font-black leading-snug text-amber-200 sm:mt-1.5 sm:text-xl">
                喊话招新朋友建团（纯游戏内号角/金币 · 绝无氪金）
              </h2>
              <p className="mt-0.5 hidden text-xs text-stone-300 sm:block">
                不同世界频道喊话风格影响出卡概率；重复抽到老友自动升星（★1→★5 永久加装等与战力），绿卡萌新也可手把手特训逆袭！
              </p>
            </div>

            <div className="flex items-center gap-2 sm:shrink-0 sm:gap-2.5">
              <div className="flex flex-row items-center gap-3 rounded-lg border border-amber-500/45 bg-black/75 px-3 py-1.5 font-mono text-xs sm:flex-col sm:items-start sm:gap-1">
                <div className="flex items-center gap-1.5 text-amber-200">
                  <span>📯 号角</span>
                  <strong className="text-sm text-yellow-300">×{horns}</strong>
                </div>
                <div className="flex items-center gap-1.5 text-stone-200">
                  <Coins className="h-3.5 w-3.5 text-amber-300" />
                  <strong>{gold}G</strong>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="关闭酒馆抽卡"
                className="hidden rounded-full border border-stone-600 bg-black/75 p-2 text-stone-200 hover:bg-stone-800 hover:text-white sm:inline-flex"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* 主体区：三大世界频道卡池选择 + 翻牌揭晓台 */}
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-[#0b0f18] p-3 sm:space-y-4 sm:p-4">
          {/* 三大喊话风格切换 */}
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
            {BANNER_ORDER.map((id) => {
              const spec = GACHA_BANNERS[id];
              const active = id === bannerId;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setBannerId(id)}
                  className={`flex flex-col justify-between rounded-xl border-2 p-3 text-left transition ${
                    active
                      ? 'border-amber-400 bg-[#151b2a] shadow-[0_0_24px_rgba(245,158,11,0.28)]'
                      : 'border-stone-700/80 bg-black/45 hover:border-stone-500'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-black" style={{ color: spec.accentHex }}>
                        {spec.name}
                      </span>
                      <span className="rounded bg-stone-800 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">
                        {spec.badge}
                      </span>
                    </div>
                    <p className="mt-1.5 rounded bg-black/55 px-2 py-1 text-[11px] font-semibold text-amber-100/95">
                      {spec.worldShout}
                    </p>
                    <p className="mt-1.5 text-[11px] leading-snug text-stone-300">
                      {spec.subtitle}
                    </p>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1 border-t border-stone-800 pt-2 font-mono text-[10px]">
                    <span className="text-orange-300">SSR {Math.round(spec.rates.SSR * 100)}%</span>
                    <span className="text-purple-300">SR {Math.round(spec.rates.SR * 100)}%</span>
                    <span className="text-sky-300">R {Math.round(spec.rates.R * 100)}%</span>
                    <span className="text-emerald-300">N {Math.round(spec.rates.N * 100)}%</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* 世界频道 4=1 急招专线（100% 必出专职坦克/治疗 + 缺铁三角 0G 免费萌新救急，永不卡死！） */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-500/45 bg-gradient-to-r from-[#0c1a28]/90 via-[#101827]/90 to-[#141f18]/90 px-3.5 py-2.5 text-xs">
            <div>
              <div className="font-black text-sky-200">
                📢 世界频道 4=1 急招专线（100% 必出专职坦克 / 治疗 · 永不卡本！）
              </div>
              <div className="mt-0.5 text-[11px] text-stone-300">
                当前全公会专职坦克 <strong className={ownedTanks === 0 ? 'text-rose-300' : 'text-amber-200'}>{ownedTanks}</strong> 人 · 专职治疗 <strong className={ownedHealers === 0 ? 'text-rose-300' : 'text-emerald-200'}>{ownedHealers}</strong> 人（5 连抽最后一抽也会自动补齐所缺铁三角）
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {ownedTanks === 0 ? (
                <button
                  type="button"
                  onClick={() => onTargetedRecruit('tank', 'free')}
                  className="animate-pulse rounded-lg border-2 border-amber-300 bg-amber-500/35 px-3 py-1.5 text-xs font-black text-yellow-100 shadow-[0_0_16px_rgba(250,204,21,0.45)] hover:bg-amber-500/55"
                >
                  🆘 0G 免费急招萌新坦克救急！
                </button>
              ) : (
                <button
                  type="button"
                  disabled={horns < 1 && gold < 45}
                  onClick={() => onTargetedRecruit('tank', horns >= 1 ? 'horn' : 'gold')}
                  className="rounded-lg border border-amber-400/70 bg-amber-950/65 px-2.5 py-1.5 text-[11px] font-bold text-amber-100 hover:bg-amber-900/75 disabled:opacity-40"
                >
                  🛡️ 急招专职坦克 ({horns >= 1 ? '1号角' : '45G'})
                </button>
              )}

              {ownedHealers === 0 ? (
                <button
                  type="button"
                  onClick={() => onTargetedRecruit('healer', 'free')}
                  className="animate-pulse rounded-lg border-2 border-emerald-300 bg-emerald-500/35 px-3 py-1.5 text-xs font-black text-emerald-100 shadow-[0_0_16px_rgba(52,211,153,0.45)] hover:bg-emerald-500/55"
                >
                  🆘 0G 免费急招萌新治疗救急！
                </button>
              ) : (
                <button
                  type="button"
                  disabled={horns < 1 && gold < 45}
                  onClick={() => onTargetedRecruit('healer', horns >= 1 ? 'horn' : 'gold')}
                  className="rounded-lg border border-emerald-400/70 bg-emerald-950/65 px-2.5 py-1.5 text-[11px] font-bold text-emerald-100 hover:bg-emerald-900/75 disabled:opacity-40"
                >
                  💚 急招专职治疗 ({horns >= 1 ? '1号角' : '45G'})
                </button>
              )}
            </div>
          </div>

          {/* 抽卡结果暴雪品质翻牌展示台 */}
          <div ref={resultsRef} className="rounded-xl border border-stone-700/80 bg-black/50 p-3.5 sm:p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-xs font-black text-amber-300">
                <Sparkles className="h-4 w-4" />
                {lastResults.length > 0
                  ? `酒馆招募揭晓（本次迎回 ${lastResults.length} 位战友 · 点击卡片可检视或特训）`
                  : '在下方选择使用「集结号角」或「公修金币」向世界频道喊话招人！'}
              </h3>
              <span className="text-[11px] text-stone-400">
                前 25 人优先结交新面孔 · 通关副本奖励号角
              </span>
            </div>

            {lastResults.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-amber-500/35 bg-[#0e131e]/80 py-10 text-center">
                <Users className="h-10 w-10 text-amber-400/75" />
                <p className="mt-2 text-sm font-black text-amber-200">
                  酒馆大门正敞开，只差狗团的一声世界频道喊话！
                </p>
                <p className="mt-1 max-w-lg text-xs text-stone-400">
                  开局赠送 <strong className="text-yellow-300">6 枚集结号角</strong>，建议直接点下方「📯 5 连招募」立刻凑齐你的 5 人小副本首发班底！
                </p>
              </div>
            ) : (
              <div
                className={`grid gap-3 ${
                  lastResults.length === 1
                    ? 'mx-auto max-w-xs grid-cols-1'
                    : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-5'
                }`}
              >
                {lastResults.map((res, idx) => {
                  const meta = RARITY_META[res.rarity];
                  const cls = classById.get(res.classId);
                  return (
                    <button
                      key={`${res.memberId}-${idx}`}
                      type="button"
                      onClick={() => onInspectMember(res.memberId)}
                      className={`group flex flex-col overflow-hidden rounded-xl border-2 text-left transition hover:-translate-y-1 ${meta.borderClass} ${meta.bgClass} ${meta.glow}`}
                    >
                      <div className="relative h-36 w-full overflow-hidden bg-black">
                        <img
                          src={getMemberPortraitById(res.memberId, res.classId)}
                          alt={res.name}
                          className="h-full w-full object-cover object-top transition duration-300 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0f18] via-transparent to-black/30" />

                        <span
                          className="absolute left-1.5 top-1.5 rounded px-1.5 py-0.5 font-mono text-[10px] font-black text-stone-950 shadow"
                          style={{ backgroundColor: meta.colorHex }}
                        >
                          {res.rarity}
                        </span>

                        {res.isNew ? (
                          <span className="absolute right-1.5 top-1.5 rounded bg-emerald-500 px-1.5 py-0.5 text-[10px] font-black text-stone-950 shadow">
                            NEW!
                          </span>
                        ) : (
                          <span className="absolute right-1.5 top-1.5 inline-flex items-center gap-0.5 rounded bg-amber-500/95 px-1.5 py-0.5 font-mono text-[10px] font-black text-stone-950">
                            <Star className="h-2.5 w-2.5 fill-current" />★{res.newStarLevel}
                          </span>
                        )}

                        <div className="absolute bottom-1 left-2 right-2">
                          <div
                            className="wow-text-outline truncate text-xs font-black"
                            style={{ color: cls?.colorHex ?? '#fff' }}
                          >
                            {res.name}
                          </div>
                          <div className="text-[10px] text-stone-300">
                            {cls?.name} · {ROLE_CN[res.role] ?? res.role}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-1 flex-col justify-between gap-1.5 p-2 text-[10.5px]">
                        <p className="line-clamp-2 italic text-stone-200">“{res.quote}”</p>
                        <div className="flex items-center justify-between border-t border-white/10 pt-1 text-[10px] font-bold">
                          {res.isNew ? (
                            <span className="inline-flex items-center gap-1 text-emerald-300">
                              <UserCheck className="h-3 w-3" />
                              {res.autoSlotted ? '已自动编入出战!' : '已入公会候补'}
                            </span>
                          ) : res.refundGold > 0 ? (
                            <span className="text-amber-300">满星返还 +{res.refundGold}G</span>
                          ) : (
                            <span className="text-amber-300">
                              情义升星 ★{res.newStarLevel} (+4%战力)
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* 底部操作条：号角 / 金币 单抽与五连抽（手机端 2×2 整齐排布） */}
        <div className="flex flex-col gap-2 border-t border-stone-800 bg-[#080b12] px-3 py-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-2.5 sm:px-4 sm:py-3">
          <div className="text-[11px] text-stone-400 sm:text-xs">
            当前卡池：<strong style={{ color: banner.accentHex }}>{banner.name}</strong>（5 连必出{' '}
            <strong className="text-amber-200">{banner.fiveGuaranteeMin}+</strong>）
          </div>
          <div className="grid w-full grid-cols-2 gap-1.5 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:gap-2">
            <button
              type="button"
              disabled={horns < banner.singleHorns}
              onClick={() => onPull(bannerId, 1, 'horn')}
              className="rounded-lg border border-amber-400/75 bg-amber-950/70 px-2.5 py-2 text-[11.5px] font-black text-amber-100 transition hover:bg-amber-900/80 disabled:cursor-not-allowed disabled:opacity-40 sm:px-3 sm:text-xs"
            >
              📯 号角单抽 (-{banner.singleHorns})
            </button>
            <button
              type="button"
              disabled={horns < banner.fiveHorns}
              onClick={() => onPull(bannerId, 5, 'horn')}
              className="wow-gold-btn rounded-lg px-2.5 py-2 text-[11.5px] font-black shadow-[0_0_20px_rgba(245,158,11,0.45)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 sm:px-4 sm:text-xs"
            >
              📯 号角 5 连 (-{banner.fiveHorns})
            </button>
            <button
              type="button"
              disabled={gold < banner.singleGold}
              onClick={() => onPull(bannerId, 1, 'gold')}
              className="rounded-lg border border-sky-400/65 bg-sky-950/60 px-2.5 py-2 text-[11.5px] font-bold text-sky-100 transition hover:bg-sky-900/75 disabled:cursor-not-allowed disabled:opacity-40 sm:px-3 sm:text-xs"
            >
              🪙 金币单抽 (-{banner.singleGold}G)
            </button>
            <button
              type="button"
              disabled={gold < banner.fiveGold}
              onClick={() => onPull(bannerId, 5, 'gold')}
              className="rounded-lg border border-purple-400/75 bg-purple-950/70 px-2.5 py-2 text-[11.5px] font-black text-purple-100 transition hover:bg-purple-900/80 disabled:cursor-not-allowed disabled:opacity-40 sm:px-3.5 sm:text-xs"
            >
              🪙 金币 5 连 (-{banner.fiveGold}G)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
