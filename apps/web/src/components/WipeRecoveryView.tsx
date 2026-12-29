import type { RaidEncounterState } from '@wow-rl/core';
import { Flame, RotateCcw, Skull, XCircle } from 'lucide-react';
import { STORY_CG, getBossArtUrl } from '../data/art';

interface WipeRecoveryViewProps {
  encounter: RaidEncounterState;
  weekWipes: number;
  onRetry: (buyMoraleBoost: boolean) => void;
  onDisband: () => void;
}

export function WipeRecoveryView({
  encounter,
  weekWipes,
  onRetry,
  onDisband,
}: WipeRecoveryViewProps) {
  const bossRemainPct = Math.max(
    0,
    Math.round((encounter.bossHp / encounter.bossMaxHp) * 100),
  );
  const bossArt = getBossArtUrl(encounter.bossId);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-3">
      <section className="wow-panel overflow-hidden rounded-xl border-2 border-rose-500/55">
        {/* 灵魂医者墓地跑尸全画幅史诗 CG 横幅 */}
        <div className="relative h-52 w-full overflow-hidden border-b border-rose-500/35 sm:h-56">
          <img
            src={STORY_CG.spiritHealer}
            alt="墓地灵魂医者跑尸"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#120b0e] via-[#120b0e]/45 to-black/25" />

          <div className="absolute right-4 top-4 flex items-center gap-2 rounded-full border border-rose-400/60 bg-black/75 px-3 py-1 backdrop-blur-xs">
            <img
              src={bossArt}
              alt={encounter.bossName}
              className="h-7 w-7 rounded-full border border-rose-400 object-cover"
            />
            <span className="text-xs font-black text-rose-200">
              {encounter.bossName} 剩余 {bossRemainPct}%
            </span>
          </div>

          <div className="absolute bottom-3 left-3.5 right-3.5 sm:bottom-4 sm:left-5 sm:right-5">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div className="flex items-center gap-2.5 sm:gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-cyan-300/70 bg-cyan-950/80 shadow-[0_0_20px_rgba(34,211,238,0.4)] sm:h-11 sm:w-11">
                  <Skull className="h-5 w-5 text-cyan-200 sm:h-6 sm:w-6" />
                </div>
                <div>
                  <h2 className="wow-text-outline text-lg font-black text-rose-100 sm:text-2xl">
                    全体跑尸！灵魂医者冲你微笑了……
                  </h2>
                  <p className="text-xs text-stone-200">
                    本周第 {weekWipes} 次团灭 · 指挥命中 {encounter.metrics.commandsMatched} 次 /
                    漏喊 {encounter.metrics.commandsMissed} 次
                  </p>
                </div>
              </div>
              <span className="rounded-lg border border-purple-400/50 bg-purple-950/85 px-3 py-1 text-xs font-bold text-purple-100">
                皮裤套棉裤：灭团指定有缘故，下把盯紧发光技能槽！
              </span>
            </div>

            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full border border-rose-500/40 bg-black/75">
              <div
                className="h-full bg-gradient-to-r from-rose-700 to-rose-400"
                style={{ width: `${bossRemainPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="p-3.5 sm:p-5">
          {encounter.metrics.deathLog.length > 0 && (
            <div className="mb-4">
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-stone-400">
                Details! 阵亡瞬间回放
              </h3>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                {encounter.metrics.deathLog.slice(0, 6).map((d, idx) => (
                  <div
                    key={`${d.memberId}-${idx}`}
                    className="flex items-center justify-between gap-2 rounded-md border border-rose-900/60 bg-black/45 px-2.5 py-1.5 text-xs"
                  >
                    <span className="truncate font-bold text-rose-200">
                      [{d.timeSec.toFixed(0)}s] {d.memberName}
                    </span>
                    <span className="shrink-0 text-[10px] text-stone-400">{d.cause}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 狗团三大决策卡 */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => onRetry(false)}
              className="flex flex-col items-start gap-1 rounded-lg border-2 border-amber-400/65 bg-amber-500/20 p-3.5 text-left transition hover:bg-amber-500/30"
            >
              <span className="inline-flex items-center gap-1.5 text-sm font-black text-amber-100">
                <RotateCcw className="h-4 w-4" />
                跑尸进本，再来一把！
              </span>
              <span className="text-[11px] text-amber-200/85">
                免费重开首领战，盯紧发光宏与点击插光柱。
              </span>
            </button>

            <button
              type="button"
              onClick={() => onRetry(true)}
              className="flex flex-col items-start gap-1 rounded-lg border-2 border-emerald-400/70 bg-emerald-600/25 p-3.5 text-left transition hover:bg-emerald-600/35"
            >
              <span className="inline-flex items-center gap-1.5 text-sm font-black text-emerald-100">
                <Flame className="h-4 w-4" />
                “最后一把过不了我包修！”
              </span>
              <span className="text-[11px] text-emerald-200/90">
                -25G · 心态 +12 · 凝聚 +10 · 修理机器人 + 解锁图鉴
              </span>
            </button>

            <button
              type="button"
              onClick={onDisband}
              className="flex flex-col items-start gap-1 rounded-lg border border-stone-600 bg-stone-800/80 p-3.5 text-left transition hover:bg-stone-700"
            >
              <span className="inline-flex items-center gap-1.5 text-sm font-black text-stone-200">
                <XCircle className="h-4 w-4 text-rose-300" />
                太晚了，遗憾散团
              </span>
              <span className="text-[11px] text-stone-400">
                结束本周开荒，前往 NGA 酒馆复盘。
              </span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
