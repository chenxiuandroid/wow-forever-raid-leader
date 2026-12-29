import { useEffect } from 'react';
import {
  LEGENDARY_ELIGIBLE_CLASSES,
  LEGENDARY_STAFF_ILVL_BONUS,
  LEGENDARY_STAFF_STAGES,
  computeTalentBonuses,
} from '@wow-rl/core';
import type { ContentPack, SaveEnvelope } from '@wow-rl/shared';
import { CheckCircle2, Crown, Flame, Sparkles, X } from 'lucide-react';
import { STORY_CG, getMemberPortraitUrl, resolveArtUrl } from '../data/art';

interface LegendaryForgeModalProps {
  open: boolean;
  save: SaveEnvelope;
  pack: ContentPack;
  onClose: () => void;
  onAdvanceStage: (holderId?: string) => void;
  onCrownHolder: (memberId: string) => void;
}

const STAGE_ART: Record<number, string> = {
  1: resolveArtUrl('/art/arena-thorns.jpg'),
  2: STORY_CG.bonfireToast,
  3: STORY_CG.goblinSupplies,
  4: STORY_CG.raidVictory,
};

export function LegendaryForgeModal({
  open,
  save,
  pack,
  onClose,
  onAdvanceStage,
  onCrownHolder,
}: LegendaryForgeModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const { campaign } = save;
  const curStage = campaign.legendaryStage;
  const tb = computeTalentBonuses(save);
  const nythusCleared = campaign.defeatedBossIds.includes('boss_hyjal_nythus');

  const classById = new Map(pack.classes.map((c) => [c.id, c]));
  const ownedIds = new Set([...campaign.activeRosterIds, ...campaign.benchMemberIds]);
  const eligibleHolders = pack.members
    .filter((m) => ownedIds.has(m.id) && LEGENDARY_ELIGIBLE_CLASSES.has(m.classId))
    .sort((a, b) => {
      const aScore = a.primaryRole === 'healer' ? 100 : 0;
      const bScore = b.primaryRole === 'healer' ? 100 : 0;
      return bScore - aScore || b.skill - a.skill;
    });

  const crownedMember = campaign.legendaryHolderId
    ? pack.members.find((m) => m.id === campaign.legendaryHolderId)
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/84 p-2 backdrop-blur-xs sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="wow-panel flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border-2 border-orange-400/80 shadow-[0_0_65px_rgba(251,146,60,0.35)]">
        {/* 顶部传说橙杖世界树横幅 */}
        <div className="relative shrink-0 overflow-hidden border-b border-orange-400/40">
          <img
            src={resolveArtUrl('/art/boss-wildking.jpg')}
            alt="塔德拉米尔·低语之木 橙杖锻造祭坛"
            className="absolute inset-0 h-full w-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#120d08]/95 via-[#120d08]/75 to-emerald-950/60" />

          <div className="relative z-10 flex flex-col gap-2.5 p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-orange-400/80 bg-orange-950/90 px-2.5 py-0.5 text-[10px] font-black text-orange-200">
                  <Sparkles className="h-3 w-3 text-orange-300" />
                  《魔兽世界：无限》首个传说武器 · 公会协作四阶仪轨
                </span>
                <span className="rounded-full border border-emerald-400/55 bg-emerald-950/80 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-200">
                  锻造进度 {curStage} / 4
                </span>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="shrink-0 rounded-full border border-stone-600 bg-black/80 p-1.5 text-stone-200 hover:bg-stone-800 hover:text-white"
                aria-label="关闭橙杖祭坛"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="wow-text-outline text-xl font-black text-orange-300">
                  🌟 塔德拉米尔·低语之木（传说橙杖锻造祭坛）
                </h2>
                <p className="text-xs text-stone-200">
                  装等 72 传说治疗法杖：加冕持有者永久{' '}
                  <strong className="text-orange-300">+{LEGENDARY_STAFF_ILVL_BONUS} 装等 / +20% 自身效能</strong>
                  ，且实战中触发环绕小精灵光球为全团额外提供{' '}
                  <strong className="text-emerald-300">+14% HPS</strong>！
                </p>
              </div>

              {crownedMember && curStage === 4 && (
                <div className="flex items-center gap-2 rounded-xl border-2 border-orange-400 bg-orange-950/70 px-3 py-1.5 shadow-[0_0_20px_rgba(251,146,60,0.45)]">
                  <img
                    src={getMemberPortraitUrl(crownedMember)}
                    alt={crownedMember.name}
                    className="h-9 w-9 rounded-full border-2 border-orange-300 object-cover"
                  />
                  <div>
                    <div className="text-[10px] font-bold text-orange-200">当前橙杖加冕者</div>
                    <div className="text-xs font-black text-white">{crownedMember.name}</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 主体：四阶段视觉锻造卡片 + 终阶加冕英雄台 */}
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {LEGENDARY_STAFF_STAGES.map((st) => {
              const done = curStage >= st.stage;
              const isNext = curStage === st.stage - 1;
              const freeStage1 = st.stage === 1 && nythusCleared;
              const effectiveCost = freeStage1
                ? 0
                : Math.round(st.costGold * (1 - tb.supplyDiscountRate));

              return (
                <div
                  key={st.stage}
                  className={`flex flex-col overflow-hidden rounded-xl border-2 transition ${
                    done
                      ? 'border-orange-400/80 bg-orange-950/20 shadow-[0_0_20px_rgba(251,146,60,0.2)]'
                      : isNext
                        ? 'border-amber-300 bg-[#131823] shadow-[0_0_24px_rgba(251,191,36,0.3)]'
                        : 'border-stone-800 bg-black/45 opacity-65'
                  }`}
                >
                  <div className="relative h-24 w-full overflow-hidden">
                    <img
                      src={STAGE_ART[st.stage]}
                      alt={st.title}
                      className={`h-full w-full object-cover ${done ? '' : isNext ? '' : 'grayscale brightness-50'}`}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0d1017] via-[#0d1017]/40 to-black/25" />

                    <span className="absolute left-2.5 top-2 rounded bg-black/80 px-2 py-0.5 font-mono text-[10px] font-black text-orange-200">
                      STAGE {st.stage}
                    </span>

                    {done && (
                      <span className="absolute right-2.5 top-2 inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-black text-white">
                        <CheckCircle2 className="h-3 w-3" />
                        已完成
                      </span>
                    )}

                    <div className="wow-text-outline absolute bottom-2 left-3 right-3 text-sm font-black text-amber-100">
                      {st.title}
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between gap-2 p-3 text-xs">
                    <div>
                      <p className="font-semibold text-stone-200">{st.subtitle}</p>
                      <p className="mt-1 text-[11px] leading-relaxed text-stone-400">{st.lore}</p>
                      <p className="mt-1.5 text-[11px] font-bold text-emerald-300">
                        奖励：{st.rewardText}
                      </p>
                    </div>

                    {isNext && (
                      <button
                        type="button"
                        onClick={() => onAdvanceStage()}
                        className="mt-1 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border-2 border-orange-300 bg-gradient-to-r from-orange-600 via-amber-500 to-orange-500 px-3 py-2 text-xs font-black text-stone-950 shadow-[0_0_20px_rgba(251,146,60,0.45)] transition hover:brightness-110"
                      >
                        <Flame className="h-3.5 w-3.5" />
                        {st.stage === 4
                          ? `🌟 开启终阶灌注并铸成橙杖！(${effectiveCost}G)`
                          : freeStage1
                            ? '✨ 免费推进仪轨（尼苏斯已首杀！）'
                            : `✨ 推进此阶仪轨 (-${effectiveCost}G)`}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* 阶段 4 完成后：随时授勋/切换橙杖持有者画廊 */}
          {curStage === 4 && (
            <section className="rounded-xl border-2 border-orange-400/60 bg-orange-950/20 p-3.5">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-1.5 text-sm font-black text-orange-200">
                  <Crown className="h-4 w-4 text-orange-300" />
                  橙杖加冕授勋台（点击任意治疗/法系战友直接佩戴《塔德拉米尔》）
                </h3>
                <span className="text-[11px] text-amber-200/90">
                  实战画布将在佩戴者身边生成环绕小精灵光球！
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                {eligibleHolders.slice(0, 12).map((m) => {
                  const cls = classById.get(m.classId);
                  const isHolder = campaign.legendaryHolderId === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onCrownHolder(m.id)}
                      className={`flex items-center gap-2 rounded-lg border-2 p-2 text-left transition ${
                        isHolder
                          ? 'border-orange-300 bg-orange-600/30 shadow-[0_0_18px_rgba(251,146,60,0.5)]'
                          : 'border-stone-700 bg-black/55 hover:border-orange-400/70'
                      }`}
                    >
                      <img
                        src={getMemberPortraitUrl(m)}
                        alt={m.name}
                        className="h-10 w-10 shrink-0 rounded-full border-2 object-cover"
                        style={{ borderColor: isHolder ? '#fdba74' : (cls?.colorHex ?? '#fbbf24') }}
                      />
                      <div className="min-w-0 flex-1">
                        <div
                          className="truncate text-xs font-black"
                          style={{ color: cls?.colorHex ?? '#fff' }}
                        >
                          {m.name}
                        </div>
                        <div className="text-[10px] text-stone-300">
                          {isHolder ? '🌟 橙杖佩戴中' : `${cls?.name} · 点击授勋`}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
