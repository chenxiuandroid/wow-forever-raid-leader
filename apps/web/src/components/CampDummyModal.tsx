import { useEffect, useState } from 'react';
import type { DummyParseResult } from '@wow-rl/core';
import type { ContentPack, SaveEnvelope } from '@wow-rl/shared';
import { Flame, RotateCcw, Sparkles, Swords, Target, Trophy, X } from 'lucide-react';
import { ART_BACKDROPS, getMemberPortraitById } from '../data/art';

interface CampDummyModalProps {
  open: boolean;
  save: SaveEnvelope;
  pack: ContentPack;
  result: DummyParseResult | null;
  onClose: () => void;
  onRunParse: (useBloodlust: boolean) => void;
  onInspectMember: (memberId: string) => void;
}

export function CampDummyModal({
  open,
  save,
  pack,
  result,
  onClose,
  onRunParse,
  onInspectMember,
}: CampDummyModalProps) {
  const [progress, setProgress] = useState(1);
  const [bloodlustMode, setBloodlustMode] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  // 每次新打桩结果出炉时，播放 1.6 秒顺滑暴雪 Details! 伤害长条冲刺动画
  useEffect(() => {
    if (!open || !result) return;
    setProgress(0.08);
    const start = performance.now();
    const durationMs = 1550;
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      // easeOutCubic
      const eased = 1 - (1 - t) ** 3;
      setProgress(eased);
      if (t < 1) {
        raf = window.requestAnimationFrame(tick);
      }
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [open, result]);

  if (!open) return null;

  const bossName =
    pack.bosses.find((b) => b.id === save.campaign.selectedBossId)?.name ?? '首领木桩';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-2 backdrop-blur-xs sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="wow-panel flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border-2 border-amber-400/75 shadow-[0_0_60px_rgba(245,158,11,0.3)]">
        {/* 顶部铁炉堡/营地木桩场景画幅 */}
        <div className="relative shrink-0 overflow-hidden border-b border-amber-500/35">
          <img
            src={ART_BACKDROPS.camp}
            alt="营地首领木桩打榜演练场"
            className="absolute inset-0 h-full w-full object-cover opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0b0e16]/95 via-[#0b0e16]/70 to-amber-950/50" />

          <div className="relative z-10 flex flex-col gap-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/70 bg-amber-950/85 px-2.5 py-0.5 text-[10px] font-black text-amber-200">
                  <Target className="h-3 w-3 text-amber-300" />
                  Lv.63 骷髅首领木桩 · 30 秒爆发实测
                </span>
                <span className="rounded-full border border-stone-600 bg-black/65 px-2 py-0.5 text-[10px] text-stone-300">
                  当前出战阵容 {save.campaign.activeRosterIds.length} 人 · 模拟目标：{bossName}
                </span>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="shrink-0 rounded-full border border-stone-600 bg-black/80 p-1.5 text-stone-200 hover:bg-stone-800 hover:text-white"
                aria-label="关闭营地木桩打榜"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="wow-text-outline text-xl font-black text-amber-200">
                  🪵 营地木桩打榜演练场 · Details! 伤害实测
                </h2>
                <p className="text-[11px] text-stone-300">
                  完整吃满已穿紫装、5 人本圣光净化装等、小队光环与狗团三系天赋（不消耗行动点与金币！）
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setBloodlustMode(false);
                    onRunParse(false);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-black transition ${
                    !bloodlustMode
                      ? 'border-amber-300 bg-amber-500/30 text-amber-100'
                      : 'border-stone-600 bg-black/70 text-stone-200 hover:border-amber-400'
                  }`}
                >
                  <Swords className="h-3.5 w-3.5" />
                  常规 30s 打桩
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBloodlustMode(true);
                    onRunParse(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border-2 border-orange-400 bg-orange-600/35 px-3 py-1.5 text-xs font-black text-yellow-100 shadow-[0_0_18px_rgba(249,115,22,0.45)] transition hover:bg-orange-500/50"
                >
                  <Flame className="h-3.5 w-3.5 text-yellow-300" />
                  🔥 开嗜血极限冲榜！
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 主体区：左侧暴雪经典 Details! 伤害统计条 / 右侧总伤战报与战友整活吐槽 */}
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {!result ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Target className="h-12 w-12 text-amber-400/80" />
              <p className="mt-3 text-sm font-black text-amber-200">
                点击右上角按钮，立刻拉全团打一轮 30 秒木桩测秒伤！
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              {/* 左 7 列：暴雪怀旧 Details!「造成伤害」动态实时长条 */}
              <div className="rounded-xl border border-amber-500/35 bg-[#090c12] p-3 lg:col-span-7">
                <div className="mb-2 flex items-center justify-between border-b border-stone-800 pb-2 text-xs">
                  <div className="flex items-center gap-2 font-black text-white">
                    <span>造成伤害 ({result.durationSec}s 木桩)</span>
                    {result.usedBloodlust && (
                      <span className="rounded bg-orange-600/85 px-1.5 py-0.5 text-[10px] text-yellow-100">
                        🔥 嗜血已开
                      </span>
                    )}
                  </div>
                  <span className="font-mono font-black text-amber-300">
                    全团 {Math.round(result.totalRaidDps * progress).toLocaleString()} DPS ·{' '}
                    {(result.totalDamageWan * progress).toFixed(1)}万
                  </span>
                </div>

                <div className="space-y-1">
                  {result.rows.map((row) => {
                    const liveWidth = Math.max(8, row.barPercent * progress);
                    const liveDps = Math.round(row.dps * progress);
                    const liveWan = (row.totalDamageWan * progress).toFixed(2);
                    const purifiedCnt = (save.campaign.purifiedGear[row.memberId] ?? []).length;
                    return (
                      <button
                        key={row.memberId}
                        type="button"
                        onClick={() => {
                          onClose();
                          onInspectMember(row.memberId);
                        }}
                        title="点击打开该团员暴雪英雄检视纸娃娃 & 净化装备提升秒伤"
                        className="group relative flex h-8 w-full items-center overflow-hidden rounded-[3px] border border-black/80 bg-[#141821] text-left transition hover:brightness-110"
                      >
                        <div
                          className="absolute inset-y-0 left-0 transition-[width] duration-75"
                          style={{
                            width: `${liveWidth}%`,
                            background: `linear-gradient(180deg, ${row.colorHex}eb 0%, ${row.colorHex}a8 100%)`,
                          }}
                        />
                        <div className="relative z-10 flex w-full items-center justify-between gap-2 px-2">
                          <div className="flex min-w-0 items-center gap-1.5">
                            <img
                              src={getMemberPortraitById(row.memberId, row.classId)}
                              alt={row.name}
                              className="h-5 w-5 shrink-0 rounded-sm border border-black/80 object-cover"
                            />
                            <span className="wow-text-outline truncate text-xs font-black text-white">
                              {row.rank}. {row.name}
                            </span>
                            {purifiedCnt > 0 && (
                              <span className="shrink-0 rounded bg-amber-950/90 px-1 font-mono text-[9px] font-black text-amber-300">
                                ✨{purifiedCnt}
                              </span>
                            )}
                          </div>
                          <span className="wow-text-outline shrink-0 font-mono text-xs font-black text-white">
                            {liveWan}万 ({liveDps})
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-2.5 flex items-center justify-between text-[10.5px] text-stone-400">
                  <span>💡 点击任意伤害条可直接查看该团员纸娃娃并净化紫装提伤！</span>
                  <button
                    type="button"
                    onClick={() => onRunParse(result.usedBloodlust)}
                    className="inline-flex items-center gap-1 text-amber-300 hover:underline"
                  >
                    <RotateCcw className="h-3 w-3" />
                    再打一轮
                  </button>
                </div>
              </div>

              {/* 右 5 列：生效 Buff 光环 + 榜一荣耀 + YY 整活互喷 */}
              <div className="flex flex-col gap-3 lg:col-span-5">
                {/* 榜一特写卡 */}
                {result.rows[0] && (
                  <div className="flex items-center gap-3 rounded-xl border border-amber-400/60 bg-gradient-to-r from-amber-950/45 to-black/70 p-3">
                    <img
                      src={getMemberPortraitById(result.rows[0].memberId, result.rows[0].classId)}
                      alt={result.rows[0].name}
                      className="h-14 w-14 shrink-0 rounded-xl border-2 border-amber-300 object-cover shadow-lg"
                    />
                    <div className="min-w-0">
                      <div className="inline-flex items-center gap-1 text-[10px] font-black text-amber-300">
                        <Trophy className="h-3 w-3" />
                        木桩伤害王
                      </div>
                      <div
                        className="truncate text-sm font-black"
                        style={{ color: result.rows[0].colorHex }}
                      >
                        {result.rows[0].name}
                      </div>
                      <div className="font-mono text-xs font-bold text-emerald-300">
                        {Math.round(result.rows[0].dps * progress)} 秒伤 · 30秒总伤{' '}
                        {(result.rows[0].totalDamageWan * progress).toFixed(2)}万
                      </div>
                    </div>
                  </div>
                )}

                {/* 生效增益明细 */}
                <div className="rounded-xl border border-stone-800 bg-black/50 p-3">
                  <div className="mb-1.5 flex items-center gap-1.5 text-xs font-black text-emerald-300">
                    <Sparkles className="h-3.5 w-3.5" />
                    当前生效团队增益与装备加成
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {result.buffTags.length > 0 ? (
                      result.buffTags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full border border-emerald-500/40 bg-emerald-950/55 px-2 py-0.5 text-[10.5px] font-bold text-emerald-200"
                        >
                          {tag}
                        </span>
                      ))
                    ) : (
                      <span className="text-[11px] text-stone-400">
                        暂未触发合剂/嗜血/净化增益——试试点击右上角「开嗜血冲榜」或购买合剂再测！
                      </span>
                    )}
                  </div>
                </div>

                {/* YY 木桩赛后整活对话 */}
                <div className="flex-1 rounded-xl border border-stone-800 bg-black/50 p-3">
                  <div className="mb-2 text-xs font-black text-amber-300">
                    🎙️ 木桩打榜 YY 语音频道实况
                  </div>
                  <div className="space-y-2">
                    {result.banter.map((b, i) => (
                      <div
                        key={`${b.memberId}-${i}`}
                        className="flex items-start gap-2 rounded-lg border border-stone-800/90 bg-black/55 p-2 text-xs"
                      >
                        <img
                          src={getMemberPortraitById(b.memberId, b.classId)}
                          alt={b.speaker}
                          className="h-8 w-8 shrink-0 rounded-full border object-cover"
                          style={{ borderColor: b.colorHex }}
                        />
                        <div className="min-w-0">
                          <div className="font-bold" style={{ color: b.colorHex }}>
                            {b.speaker}
                          </div>
                          <p className="mt-0.5 text-[11px] leading-snug text-stone-200">
                            “{b.text}”
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
