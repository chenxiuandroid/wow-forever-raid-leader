import type { DamageMeterRow } from '@wow-rl/core';
import { ClassEmblem } from './ClassEmblem';

interface DamageMeterPanelProps {
  rows: DamageMeterRow[];
  gold: number;
  silver: number;
  selectedMemberId: string;
  onSelectMember: (id: string) => void;
  durationLabel?: string;
  subtitle?: string;
}

/**
 * 1:1 致敬经典 Details!「造成伤害」面板与底部开荒状态条（支持参考战报与实时战斗双模式）
 */
export function DamageMeterPanel({
  rows,
  gold,
  silver,
  selectedMemberId,
  onSelectMember,
  durationLabel = '6:35',
  subtitle = '深穴·参考战报',
}: DamageMeterPanelProps) {
  return (
    <section className="overflow-hidden rounded border border-stone-700/80 bg-[#101216] shadow-2xl">
      <div className="flex items-center justify-between border-b border-black bg-gradient-to-b from-[#2b3038] to-[#1a1d23] px-2.5 py-1.5">
        <div className="flex items-baseline gap-1.5">
          <h2 className="wow-text-outline text-sm font-bold tracking-wide text-white">
            造成伤害
          </h2>
          <span className="font-mono text-xs font-semibold text-stone-300">
            ({durationLabel})
          </span>
        </div>
        <span className="text-[11px] text-stone-400">{subtitle}</span>
      </div>

      <div className="divide-y divide-black/90 bg-[#14171d] p-0.5">
        {rows.map((row) => {
          const isSelected = row.memberId === selectedMemberId;
          return (
            <button
              key={row.memberId}
              type="button"
              onClick={() => onSelectMember(row.memberId)}
              className={`group relative flex w-full items-center gap-1.5 overflow-hidden px-1 py-[3px] text-left transition ${
                isSelected ? 'ring-1 ring-amber-300/90' : 'hover:brightness-110'
              }`}
            >
              <div
                className="pointer-events-none absolute inset-y-[1px] left-6 rounded-r-[2px] transition-all duration-150"
                style={{
                  width: `calc(${row.barPercent}% - 1.5rem)`,
                  background: `linear-gradient(180deg, ${row.colorHex}f2 0%, ${row.colorHex}cc 55%, ${row.colorHex}99 100%)`,
                }}
              />
              <ClassEmblem iconKey={row.iconKey} colorHex={row.colorHex} size={20} />

              <div className="relative z-10 flex min-w-0 flex-1 items-center justify-between gap-2 pr-1">
                <span className="wow-text-outline truncate text-[13px] font-bold text-white">
                  {row.rank}. {row.name}
                </span>
                <span className="wow-text-outline shrink-0 font-mono text-[12px] font-bold text-white">
                  {row.totalDamageWan}万 ({row.dps})
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between border-t border-black bg-[#090b0f] px-2.5 py-1.5 font-mono text-xs">
        <div className="flex items-center gap-3">
          <span className="font-bold text-[#22ff44]">106fps</span>
          <span className="text-stone-200">45毫秒</span>
          <span className="text-stone-200">22:36</span>
        </div>
        <div className="flex items-center gap-2 font-bold">
          <span className="inline-flex items-center gap-0.5 text-stone-100">
            {gold}
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-gradient-to-br from-yellow-200 via-amber-400 to-amber-700" />
          </span>
          <span className="inline-flex items-center gap-0.5 text-stone-200">
            {silver}
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-gradient-to-br from-slate-100 via-slate-300 to-slate-500" />
          </span>
        </div>
      </div>
    </section>
  );
}
