import { useEffect } from 'react';
import { GUILD_ROUTES } from '@wow-rl/core';
import type { GuildRouteId } from '@wow-rl/shared';
import { CheckCircle2, Compass, X } from 'lucide-react';
import { STORY_CG } from '../data/art';

interface RouteChoiceModalProps {
  open: boolean;
  currentRoute: GuildRouteId | null;
  guildName: string;
  onClose: () => void;
  onChooseRoute: (routeId: GuildRouteId) => void;
}

const ROUTE_ORDER: GuildRouteId[] = ['love_power', 'pragmatic_gold', 'black_heart'];

export function RouteChoiceModal({
  open,
  currentRoute,
  guildName,
  onClose,
  onChooseRoute,
}: RouteChoiceModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-2 backdrop-blur-xs sm:p-3"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="wow-panel flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border-2 border-amber-400/85 shadow-[0_0_65px_rgba(245,158,11,0.35)]">
        {/* 顶栏横幅 */}
        <div className="relative shrink-0 overflow-hidden border-b border-amber-500/35">
          <img
            src={STORY_CG.ngaTavern}
            alt="国服团长十字路口"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#090d16]/95 via-[#090d16]/85 to-[#090d16]/55" />

          <div className="relative z-10 flex items-start justify-between gap-3 px-3.5 py-3.5 sm:items-center sm:gap-4 sm:px-5 sm:py-4">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/75 bg-amber-950/90 px-2.5 py-0.5 text-[10.5px] font-black text-amber-200 sm:text-[11px]">
                <Compass className="h-3.5 w-3.5 shrink-0" />
                国服团长命运十字路口 · 三选一分岔剧情线
              </span>
              <h2 className="wow-text-outline mt-1.5 text-base font-black leading-snug text-amber-100 sm:text-xl">
                「{guildName}」进入大型团本时代：初心，还是向现实妥协？
              </h2>
              <p className="mt-1 max-w-2xl text-[11px] text-stone-300 sm:text-xs">
                从 5 人小本一路拼到 10 人深穴后，现实终于露出獠牙：菜鸟老友拖进度、合剂修理费见底、外面黑心团长疯狂挖人……选定一条路线，它将改变公会的规则、专属两难事件与最终命运结局！
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="暂缓抉择"
              className="shrink-0 rounded-full border border-stone-600 bg-black/75 p-2 text-stone-200 hover:bg-stone-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 三条路线卡片 */}
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto bg-[#0a0e17] p-3 sm:gap-3.5 sm:p-4 md:grid-cols-3">
          {ROUTE_ORDER.map((id) => {
            const spec = GUILD_ROUTES[id];
            const isCurrent = currentRoute === id;
            const borderCls =
              id === 'love_power'
                ? 'border-emerald-400/80 bg-emerald-950/20'
                : id === 'pragmatic_gold'
                  ? 'border-sky-400/80 bg-sky-950/20'
                  : 'border-rose-500/80 bg-rose-950/25';
            const btnCls =
              id === 'love_power'
                ? 'border-emerald-300 bg-emerald-600/35 text-emerald-100 hover:bg-emerald-600/55'
                : id === 'pragmatic_gold'
                  ? 'border-sky-300 bg-sky-600/35 text-sky-100 hover:bg-sky-600/55'
                  : 'border-rose-400 bg-rose-700/45 text-rose-100 hover:bg-rose-700/65';

            return (
              <div
                key={id}
                className={`flex flex-col justify-between gap-3 rounded-xl border-2 p-4 ${borderCls}`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-base font-black text-white">{spec.name}</span>
                    <span className="rounded bg-black/70 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                      {spec.badge}
                    </span>
                  </div>

                  <div className="text-xs font-bold" style={{ color: spec.accentHex }}>
                    {spec.tagline}
                  </div>

                  <p className="rounded-lg border border-white/10 bg-black/50 p-2.5 text-[11.5px] italic leading-relaxed text-stone-200">
                    {spec.monologue}
                  </p>

                  <div className="space-y-1">
                    <div className="text-[11px] font-black text-emerald-300">✅ 路线红利</div>
                    {spec.pros.map((p, idx) => (
                      <div key={idx} className="text-[11px] leading-snug text-stone-200">
                        • {p}
                      </div>
                    ))}
                  </div>

                  <div className="space-y-1">
                    <div className="text-[11px] font-black text-rose-300">⚠️ 现实代价</div>
                    {spec.cons.map((c, idx) => (
                      <div key={idx} className="text-[11px] leading-snug text-rose-200/90">
                        • {c}
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isCurrent}
                  onClick={() => onChooseRoute(id)}
                  className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg border-2 px-3 py-2.5 text-xs font-black transition disabled:opacity-60 ${btnCls}`}
                >
                  {isCurrent ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      当前已选定此路线
                    </>
                  ) : (
                    <>踏上「{spec.badge}」，承担它的全部后果！</>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
