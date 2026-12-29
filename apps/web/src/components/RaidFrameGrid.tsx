import type { ClassDef, MemberDef } from '@wow-rl/shared';
import { Crown, Shield, Sparkles, Star } from 'lucide-react';

interface RaidFrameGridProps {
  members: MemberDef[];
  classById: Map<string, ClassDef>;
  selectedMemberId: string;
  onSelectMember: (id: string) => void;
  viewMode: 'frame20' | 'all';
  onChangeViewMode: (mode: 'frame20' | 'all') => void;
}

const FRAME20_ORDER = [
  'mem_fanni',
  'mem_huaxia_fist',
  'mem_anhuoer',
  'mem_bate',
  'mem_guituizhi',
  'mem_wudao',
  'mem_xiaoshouer',
  'mem_lulu',
  'mem_wudi',
  'mem_yuanzi',
  'mem_santian',
  'mem_yeyu_hanhan',
  'mem_beiduofen',
  'mem_yangfan',
  'mem_tingshang',
  'mem_jiduo',
  'mem_tanxiao_arrow',
  'mem_bibilaxia',
  'mem_lemon_soda',
  'mem_hengji',
];

/**
 * 致敬用户团队框架截图的紧凑 4 列职业色网格（含坦克盾标、法师小皇冠、恢复 HoT、主要配角星标与经典灰色「离线」块）
 */
export function RaidFrameGrid({
  members,
  classById,
  selectedMemberId,
  onSelectMember,
  viewMode,
  onChangeViewMode,
}: RaidFrameGridProps) {
  const memberById = new Map(members.map((m) => [m.id, m]));
  const displayed =
    viewMode === 'frame20'
      ? FRAME20_ORDER.map((id) => memberById.get(id)).filter(
          (m): m is MemberDef => Boolean(m),
        )
      : members;

  return (
    <section className="wow-panel flex flex-col rounded-md p-3">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-amber-300">
            无限服团队框架 · 永久 60 级
          </h2>
          <p className="text-[11px] text-stone-400">
            点击任意团员查看词条、背景与对「狗团」的专属台词
          </p>
        </div>
        <div className="flex rounded border border-amber-500/30 bg-black/50 p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => onChangeViewMode('frame20')}
            className={`rounded px-2 py-0.5 transition ${
              viewMode === 'frame20'
                ? 'bg-amber-500/25 text-amber-200'
                : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            20人团框
          </button>
          <button
            type="button"
            onClick={() => onChangeViewMode('all')}
            className={`rounded px-2 py-0.5 transition ${
              viewMode === 'all'
                ? 'bg-amber-500/25 text-amber-200'
                : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            全员 {members.length} 人
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1 sm:grid-cols-4">
        {displayed.map((member) => {
          const cls = classById.get(member.classId);
          const color = cls?.colorHex ?? '#9ca3af';
          const isSelected = member.id === selectedMemberId;
          const isOffline = member.isOfflineMeme;
          const isFeatured = member.castTier === 'featured_support';

          return (
            <button
              key={member.id}
              type="button"
              onClick={() => onSelectMember(member.id)}
              className={`relative flex h-14 flex-col items-center justify-center overflow-hidden rounded-[2px] border text-center transition ${
                isSelected
                  ? 'border-white ring-2 ring-amber-300/80'
                  : isFeatured
                    ? 'border-pink-300/80 hover:brightness-110'
                    : 'border-black/90 hover:brightness-110'
              }`}
              style={{
                background: isOffline
                  ? 'linear-gradient(180deg, #62676f 0%, #4b4f56 100%)'
                  : `linear-gradient(180deg, ${color}cc 0%, ${color}99 100%)`,
              }}
            >
              {/* 团长皇冠（安霍尔同款） */}
              {member.hasLeaderCrown && (
                <Crown
                  className="absolute left-1 top-0.5 h-3.5 w-3.5 text-yellow-300 drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)]"
                  fill="#fde047"
                />
              )}

              {/* 坦克盾牌标（鬼退治 / 无敌同款） */}
              {member.hasTankBadge && (
                <Shield
                  className="absolute left-1 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-100 drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)]"
                  fill="#475569"
                />
              )}

              {/* 主要配角粉星标记 */}
              {isFeatured && (
                <span
                  title="主要配角团员"
                  className="absolute right-1 top-1 inline-flex items-center gap-0.5 rounded-[2px] border border-pink-200/85 bg-pink-600/90 px-1 py-[1px] text-[9px] font-bold text-white shadow"
                >
                  <Star className="h-2.5 w-2.5" fill="#fbcfe8" />
                  配角
                </span>
              )}

              {/* 霸特同款右上角 HoT 治疗绿标 */}
              {member.id === 'mem_bate' && (
                <span
                  title="恢复 HoT"
                  className="absolute right-1 top-1 inline-flex h-4 w-4 items-center justify-center rounded-[2px] border border-emerald-200/80 bg-emerald-600/90"
                >
                  <Sparkles className="h-2.5 w-2.5 text-emerald-100" />
                </span>
              )}

              <span
                className="wow-text-outline max-w-[92%] truncate text-[11px] font-bold leading-tight"
                style={{ color: isOffline ? color : '#ffffff' }}
              >
                60 {member.name}
              </span>

              {isOffline ? (
                <span className="wow-text-outline mt-0.5 text-[11px] font-extrabold text-white">
                  离线
                </span>
              ) : (
                <span className="wow-text-outline mt-0.5 text-[10px] text-stone-100/90">
                  {member.race} · {cls?.name}
                </span>
              )}

              {/* 底部蓝条/能量条 */}
              <div
                className="absolute inset-x-0 bottom-0 h-[3px]"
                style={{
                  backgroundColor:
                    member.classId === 'rogue'
                      ? '#eab308'
                      : member.classId === 'warrior'
                        ? '#b91c1c'
                        : '#2563eb',
                }}
              />
            </button>
          );
        })}
      </div>
    </section>
  );
}
