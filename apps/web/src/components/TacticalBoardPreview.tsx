import type { BossDef } from '@wow-rl/shared';

interface TacticalBoardPreviewProps {
  boss: BossDef;
}

/**
 * 10 人团本「深穴·寒嚎」轻量 2D 战术示意图预览（TASK-0002 将由 100ms 战斗引擎实时驱动）
 */
export function TacticalBoardPreview({ boss }: TacticalBoardPreviewProps) {
  return (
    <section className="wow-panel rounded-md p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-bold text-amber-300">
            {boss.raidName} · {boss.name} 2D 战术沙盘
          </h2>
          <p className="truncate text-[11px] text-stone-400">{boss.subtitle}</p>
        </div>
        <span className="shrink-0 whitespace-nowrap rounded border border-sky-400/40 bg-sky-950/60 px-2 py-0.5 font-mono text-[11px] text-sky-200">
          HP {(boss.maxHp / 10000).toFixed(0)}万 · 狂暴 {boss.enrageSec}s
        </span>
      </div>

      <div className="relative overflow-hidden rounded border border-stone-700/70 bg-[#0b131d]">
        <svg viewBox="0 0 480 220" className="h-48 w-full">
          <defs>
            <radialGradient id="iceFloor" cx="50%" cy="50%" r="60%">
              <stop offset="0%" stopColor="#16293d" />
              <stop offset="100%" stopColor="#091018" />
            </radialGradient>
          </defs>
          <rect width="480" height="220" fill="url(#iceFloor)" />

          {/* 冰窟轮廓 */}
          <ellipse
            cx="240"
            cy="112"
            rx="212"
            ry="92"
            fill="none"
            stroke="#38bdf8"
            strokeOpacity="0.22"
            strokeDasharray="6 4"
            strokeWidth="1.5"
          />

          {/* 寒嚎面朝坦克扇形预警区 */}
          <path
            d="M240 104 L165 44 A92 92 0 0 1 315 44 Z"
            fill="#ef4444"
            fillOpacity="0.16"
            stroke="#f87171"
            strokeOpacity="0.55"
            strokeWidth="1.2"
          />
          <text
            x="240"
            y="40"
            textAnchor="middle"
            fill="#fca5a5"
            fontSize="10"
            fontWeight="bold"
          >
            霜咬叠层 / 寒风死刑扇形（鬼退治 · 无敌换T位）
          </text>

          {/* Boss 寒嚎 */}
          <circle cx="240" cy="104" r="24" fill="#1e3a5f" stroke="#7dd3fc" strokeWidth="2.2" />
          <text x="240" y="102" textAnchor="middle" fill="#e0f2fe" fontSize="11" fontWeight="bold">
            寒嚎
          </text>
          <text x="240" y="116" textAnchor="middle" fill="#7dd3fc" fontSize="9">
            BOSS
          </text>

          {/* 主副T点位 */}
          <circle cx="212" cy="64" r="8" fill="#C69B6D" stroke="#fff" strokeWidth="1.4" />
          <text x="195" y="67" textAnchor="end" fill="#e7e5e4" fontSize="9.5">
            鬼退治(T)
          </text>
          <circle cx="268" cy="64" r="8" fill="#F48CBA" stroke="#fff" strokeWidth="1.4" />
          <text x="285" y="67" textAnchor="start" fill="#fbcfe8" fontSize="9.5">
            无敌(副T)
          </text>

          {/* 近战背后输出堆 */}
          <circle cx="222" cy="144" r="7" fill="#FFF468" stroke="#000" strokeWidth="1.2" />
          <circle cx="240" cy="148" r="7" fill="#FFF468" stroke="#000" strokeWidth="1.2" />
          <circle cx="258" cy="144" r="7" fill="#C69B6D" stroke="#000" strokeWidth="1.2" />
          <text x="240" y="168" textAnchor="middle" fill="#fef08a" fontSize="9.5">
            近战背击卷王组（夜雨声贼烦 / 基多 / 失信）
          </text>

          {/* 双冰刺点名预警红圈 */}
          <circle
            cx="108"
            cy="134"
            r="26"
            fill="#38bdf8"
            fillOpacity="0.16"
            stroke="#38bdf8"
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
          <text x="108" y="137" textAnchor="middle" fill="#bae6fd" fontSize="9.5" fontWeight="bold">
            双冰刺圈 A
          </text>

          <circle
            cx="374"
            cy="134"
            r="26"
            fill="#38bdf8"
            fillOpacity="0.16"
            stroke="#38bdf8"
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
          <text x="374" y="137" textAnchor="middle" fill="#bae6fd" fontSize="9.5" fontWeight="bold">
            双冰刺圈 B
          </text>

          {/* 狗团光柱标记 */}
          <polygon points="374,82 382,96 366,96" fill="#facc15" stroke="#000" strokeWidth="1" />
          <text x="374" y="76" textAnchor="middle" fill="#fde047" fontSize="9">
            ★ 狗团分散光柱
          </text>
        </svg>
      </div>

      {/* 机制倒计时预览条 */}
      <div className="mt-2.5 grid grid-cols-2 gap-1.5">
        {boss.mechanics.map((m) => (
          <div
            key={m.id}
            className="rounded border border-stone-700/60 bg-black/35 px-2 py-1.5 text-[11px]"
          >
            <div className="flex items-center justify-between font-semibold text-amber-200">
              <span>{m.name}</span>
              <span className="font-mono text-stone-400">每 {m.intervalSec}s</span>
            </div>
            <p className="mt-0.5 truncate text-stone-300">{m.warnText}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
