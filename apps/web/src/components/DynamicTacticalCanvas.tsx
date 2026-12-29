import type { RaidEncounterState } from '@wow-rl/core';

interface DynamicTacticalCanvasProps {
  encounter: RaidEncounterState;
}

/**
 * 实时 2D SVG 团本战术沙盘：支持深穴寒嚎冰窟、长者纠爪四系图腾林、海加尔峰四德鲁伊荆棘议会三大场地动态机制渲染
 */
export function DynamicTacticalCanvas({ encounter }: DynamicTacticalCanvasProps) {
  const activeCast = encounter.mechanics.find((m) => m.castingRemainingSec > 0);
  const arena = encounter.arenaStyle;

  const bgGradient =
    arena === 'frost_cave'
      ? ['#16293d', '#091018', '#38bdf8']
      : arena === 'totem_grove'
        ? ['#242014', '#0e0c08', '#f59e0b']
        : arena === 'shadow_prison'
          ? ['#251336', '#0d0714', '#c084fc']
          : arena === 'wild_summit'
            ? ['#2b200d', '#0f0c06', '#fbbf24']
            : ['#122b20', '#07130e', '#34d399'];

  return (
    <div className="relative overflow-hidden rounded border border-stone-700/80 bg-[#090d14]">
      <svg viewBox="0 0 480 230" className="h-56 w-full select-none">
        <defs>
          <radialGradient id="dynamicArenaBg" cx="50%" cy="50%" r="62%">
            <stop offset="0%" stopColor={bgGradient[0]} />
            <stop offset="100%" stopColor={bgGradient[1]} />
          </radialGradient>
        </defs>
        <rect width="480" height="230" fill="url(#dynamicArenaBg)" />

        {/* 场地边界轮廓 */}
        <ellipse
          cx="240"
          cy="118"
          rx="216"
          ry="98"
          fill="none"
          stroke={bgGradient[2]}
          strokeOpacity="0.25"
          strokeDasharray="6 4"
          strokeWidth="1.5"
        />

        {/* 全团大减伤护盾光环 */}
        {encounter.defensiveBuffSec > 0 && (
          <ellipse
            cx="240"
            cy="118"
            rx="202"
            ry="88"
            fill="#facc15"
            fillOpacity="0.08"
            stroke="#fde047"
            strokeWidth="2"
            strokeDasharray="4 3"
          />
        )}

        {/* 动态机制视觉预警 */}
        {activeCast && !activeCast.countered && activeCast.zoneType === 'tank_cone' && (
          <path
            d="M240 108 L156 36 A102 102 0 0 1 324 36 Z"
            fill="#ef4444"
            fillOpacity="0.28"
            stroke="#f87171"
            strokeWidth="2"
          />
        )}

        {activeCast && !activeCast.countered && activeCast.zoneType === 'raid_aoe' && (
          <circle
            cx="240"
            cy="108"
            r="96"
            fill="#38bdf8"
            fillOpacity="0.2"
            stroke="#7dd3fc"
            strokeWidth="2.5"
            strokeDasharray="8 4"
          />
        )}

        {activeCast && !activeCast.countered && activeCast.zoneType === 'cyclone_zone' && (
          <g>
            <circle
              cx="240"
              cy="190"
              r="70"
              fill="#34d399"
              fillOpacity="0.22"
              stroke="#6ee7b7"
              strokeWidth="2.2"
              strokeDasharray="6 4"
            />
            <text x="240" y="194" textAnchor="middle" fill="#a7f3d0" fontSize="10" fontWeight="bold">
              贝林·灰叶 40码大飓风！
            </text>
          </g>
        )}

        {activeCast && !activeCast.countered && activeCast.zoneType === 'totem_spawn' && (
          <g>
            <circle cx="132" cy="112" r="20" fill="#ea580c" fillOpacity="0.35" stroke="#fb923c" strokeWidth="2" />
            <text x="132" y="116" textAnchor="middle" fill="#fed7aa" fontSize="10" fontWeight="bold">
              🔥火图腾
            </text>
            <circle cx="348" cy="112" r="20" fill="#0284c7" fillOpacity="0.35" stroke="#38bdf8" strokeWidth="2" />
            <text x="348" y="116" textAnchor="middle" fill="#bae6fd" fontSize="10" fontWeight="bold">
              💧水牢
            </text>
          </g>
        )}

        {activeCast && !activeCast.countered && activeCast.zoneType === 'heal_channel' && (
          <g>
            <line x1="330" y1="84" x2="240" y2="108" stroke="#4ade80" strokeWidth="4" strokeDasharray="5 3" />
            <text x="332" y="72" textAnchor="middle" fill="#86efac" fontSize="10" fontWeight="bold">
              ⚡梅芙引导宁静回血！快打断！
            </text>
          </g>
        )}

        {activeCast && !activeCast.countered && activeCast.zoneType === 'add_spawn' && (
          <g>
            <circle cx="84" cy="96" r="14" fill="#b91c1c" fillOpacity="0.5" stroke="#fca5a5" strokeWidth="1.6" />
            <text x="84" y="100" textAnchor="middle" fill="#fee2e2" fontSize="9" fontWeight="bold">
              小怪
            </text>
            <circle cx="396" cy="96" r="14" fill="#b91c1c" fillOpacity="0.5" stroke="#fca5a5" strokeWidth="1.6" />
            <text x="396" y="100" textAnchor="middle" fill="#fee2e2" fontSize="9" fontWeight="bold">
              小怪
            </text>
          </g>
        )}

        {/* Boss 实体（海加尔峰荆棘议会显示四德鲁伊，其余显示单体首领） */}
        {arena === 'hyjal_council' ? (
          <g>
            <circle cx="240" cy="96" r="19" fill="#14532d" stroke="#86efac" strokeWidth="2" />
            <text x="240" y="99" textAnchor="middle" fill="#ecfdf5" fontSize="9.5" fontWeight="bold">
              森达里尔
            </text>
            <circle cx="176" cy="108" r="14" fill="#14532d" stroke="#4ade80" strokeWidth="1.6" />
            <text x="176" y="111" textAnchor="middle" fill="#dcfce7" fontSize="8.5">
              树人王
            </text>
            <circle cx="304" cy="108" r="14" fill="#14532d" stroke="#4ade80" strokeWidth="1.6" />
            <text x="304" y="111" textAnchor="middle" fill="#dcfce7" fontSize="8.5">
              梅芙
            </text>
            <circle cx="240" cy="186" r="14" fill="#065f46" stroke="#6ee7b7" strokeWidth="1.6" />
            <text x="240" y="189" textAnchor="middle" fill="#d1fae5" fontSize="8">
              贝林·灰叶
            </text>
          </g>
        ) : (
          <g>
            <circle
              cx="240"
              cy="108"
              r="24"
              fill={arena === 'frost_cave' ? '#1e3a5f' : '#451a03'}
              stroke={bgGradient[2]}
              strokeWidth="2.4"
            />
            <text x="240" y="106" textAnchor="middle" fill="#ffffff" fontSize="11.5" fontWeight="bold">
              {encounter.bossName}
            </text>
            <text x="240" y="120" textAnchor="middle" fill={bgGradient[2]} fontSize="9.5">
              {Math.max(0, Math.round((encounter.bossHp / encounter.bossMaxHp) * 100))}%
            </text>
          </g>
        )}

        {/* 狗团分散光柱 */}
        {encounter.beaconSec > 0 && (
          <g>
            <polygon points="382,66 391,82 373,82" fill="#facc15" stroke="#000" strokeWidth="1.2" />
            <text x="382" y="60" textAnchor="middle" fill="#fde047" fontSize="9.5" fontWeight="bold">
              ★ 狗团分散光柱
            </text>
          </g>
        )}

        {/* 10/20 名团员实时站位圆点 */}
        {encounter.members.map((u) => {
          const hpRatio = u.maxHp > 0 ? u.hp / u.maxHp : 0;
          return (
            <g key={u.memberId}>
              {u.alive && u.dangerAlertSec > 0 && (
                <circle
                  cx={u.posX}
                  cy={u.posY}
                  r="18"
                  fill="#ef4444"
                  fillOpacity="0.22"
                  stroke="#f87171"
                  strokeWidth="1.4"
                  strokeDasharray="3 2"
                />
              )}
              <circle
                cx={u.posX}
                cy={u.posY}
                r={u.isTargetTank ? 8.5 : 6.5}
                fill={!u.alive ? '#374151' : u.offline ? '#6b7280' : u.colorHex}
                stroke={u.isTargetTank ? '#ffffff' : hpRatio < 0.35 && u.alive ? '#ef4444' : '#000000'}
                strokeWidth={u.isTargetTank ? 2 : 1.2}
                opacity={u.alive ? 1 : 0.45}
              />
              {!u.alive && (
                <text x={u.posX} y={u.posY + 3} textAnchor="middle" fill="#f87171" fontSize="9" fontWeight="bold">
                  ✕
                </text>
              )}
              {u.isTargetTank && u.alive && (
                <text x={u.posX} y={u.posY - 11} textAnchor="middle" fill="#fef08a" fontSize="8.5" fontWeight="bold">
                  {u.name.slice(0, 4)}
                  {u.tankStacks > 0 ? `×${u.tankStacks}` : ''}
                </text>
              )}
            </g>
          );
        })}

        {/* 动态战斗飘字 */}
        {encounter.floatingTexts.map((ft, idx) => (
          <text
            key={ft.id}
            x={ft.x}
            y={Math.max(18, ft.y - (1.9 - ft.ttlSec) * 14 - (idx % 3) * 10)}
            textAnchor="middle"
            fontSize="11"
            fontWeight="bold"
            fill={
              ft.tone === 'good'
                ? '#4ade80'
                : ft.tone === 'heal'
                  ? '#38bdf8'
                  : ft.tone === 'boss'
                    ? '#fbbf24'
                    : '#f87171'
            }
            stroke="#000"
            strokeWidth="0.6"
          >
            {ft.text}
          </text>
        ))}

        {/* 开怪倒数大字 */}
        {encounter.status === 'countdown' && (
          <g>
            <rect x="130" y="76" width="220" height="66" rx="8" fill="#000" fillOpacity="0.78" stroke="#f59e0b" />
            <text x="240" y="102" textAnchor="middle" fill="#fde047" fontSize="12" fontWeight="bold">
              /dbm pull 倒数开怪
            </text>
            <text x="240" y="130" textAnchor="middle" fill="#ffffff" fontSize="24" fontWeight="bold">
              {Math.ceil(encounter.countdownSec)}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
