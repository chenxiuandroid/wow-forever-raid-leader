import { useEffect } from 'react';
import {
  COMMANDER_TALENTS,
  COMMANDER_TALENT_TREES,
  getTalentPointStatus,
} from '@wow-rl/core';
import type { SaveEnvelope } from '@wow-rl/shared';
import { ArrowDown, RotateCcw, Sparkles, X } from 'lucide-react';
import { ART_BACKDROPS, TALENT_ICON_BY_KEY, resolveArtUrl } from '../data/art';

interface CommanderTalentModalProps {
  open: boolean;
  save: SaveEnvelope;
  onClose: () => void;
  onInvest: (talentId: string) => void;
  onReset: () => void;
}

export function CommanderTalentModal({
  open,
  save,
  onClose,
  onInvest,
  onReset,
}: CommanderTalentModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const pts = getTalentPointStatus(save);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-2 backdrop-blur-xs sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="wow-panel flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border-2 border-amber-400/75 shadow-[0_0_60px_rgba(245,158,11,0.3)]">
        {/* 顶栏 */}
        <div className="relative flex flex-wrap items-center justify-between gap-2 overflow-hidden border-b border-amber-500/35 px-3.5 py-3 sm:px-5 sm:py-3.5">
          <img
            src={ART_BACKDROPS.title}
            alt="狗团天赋树"
            className="absolute inset-0 h-full w-full object-cover opacity-25"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0e1118]/95 via-[#0e1118]/85 to-amber-950/55" />

          <div className="relative z-10 flex items-center gap-2.5">
            <Sparkles className="h-5 w-5 text-amber-300" />
            <div>
              <h2 className="text-base font-black text-amber-200">
                经典三系「{save.campaign.commanderTitle}」指挥官天赋树
              </h2>
              <p className="text-[11px] text-stone-300">
                初始 1 点 + 每推倒 1 位首领 +1 点（已获 {pts.totalEarned} 点 · 剩余{' '}
                <strong className="text-amber-300">{pts.available}</strong> 点可分配）
              </p>
            </div>
          </div>

          <div className="relative z-10 flex items-center gap-2">
            <button
              type="button"
              disabled={pts.spent === 0}
              onClick={onReset}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-400/55 bg-rose-950/60 px-2.5 py-1.5 text-xs font-bold text-rose-100 hover:bg-rose-900/70 disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              洗点 (-20G)
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-stone-600 bg-black/75 p-1.5 text-stone-200 hover:bg-stone-800 hover:text-white"
              aria-label="关闭天赋树"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 经典暴雪三系天赋面板 */}
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {COMMANDER_TALENT_TREES.map((tree) => {
              const nodes = COMMANDER_TALENTS.filter((t) => t.tree === tree.key).sort(
                (a, b) => a.tier - b.tier,
              );
              const treeSpent = nodes.reduce(
                (sum, n) => sum + (save.campaign.commanderTalents[n.id] ?? 0),
                0,
              );

              return (
                <section
                  key={tree.key}
                  className="flex flex-col rounded-xl border-2 bg-[#0c1018]/90 p-3.5 shadow-inner"
                  style={{ borderColor: `${tree.accentHex}66` }}
                >
                  <div className="mb-3 flex items-center justify-between border-b border-stone-800 pb-2">
                    <div>
                      <h3 className="text-sm font-black text-white">{tree.title}</h3>
                      <p className="text-[10.5px] text-stone-400">{tree.subtitle}</p>
                    </div>
                    <span
                      className="rounded-full border px-2 py-0.5 font-mono text-xs font-black"
                      style={{
                        borderColor: `${tree.accentHex}88`,
                        color: tree.accentHex,
                      }}
                    >
                      {treeSpent} 点
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col items-center gap-2">
                    {nodes.map((node, idx) => {
                      const rank = save.campaign.commanderTalents[node.id] ?? 0;
                      const maxed = rank >= node.maxRank;
                      const canClick = pts.available > 0 && !maxed;
                      const iconUrl =
                        TALENT_ICON_BY_KEY[node.iconKey] ?? resolveArtUrl('/art/cmd-warrior.jpg');

                      return (
                        <div key={node.id} className="flex w-full flex-col items-center">
                          <button
                            type="button"
                            disabled={!canClick}
                            onClick={() => onInvest(node.id)}
                            className={`group flex w-full items-center gap-3 rounded-xl border-2 p-2.5 text-left transition ${
                              maxed
                                ? 'border-amber-400 bg-amber-950/35 shadow-[0_0_18px_rgba(245,158,11,0.28)]'
                                : rank > 0
                                  ? 'border-emerald-400/80 bg-emerald-950/30'
                                  : canClick
                                    ? 'border-stone-600 bg-black/55 hover:border-amber-400 hover:bg-amber-950/20'
                                    : 'border-stone-800 bg-black/40 opacity-65'
                            }`}
                          >
                            <div
                              className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 bg-black ${
                                maxed
                                  ? 'border-amber-300'
                                  : rank > 0
                                    ? 'border-emerald-400'
                                    : 'border-stone-600'
                              }`}
                            >
                              <img
                                src={iconUrl}
                                alt={node.name}
                                className={`h-full w-full object-cover transition ${
                                  rank === 0 && !canClick ? 'grayscale' : 'group-hover:scale-105'
                                }`}
                              />
                              <span
                                className={`absolute bottom-0.5 right-0.5 rounded px-1 py-0.5 font-mono text-[9.5px] font-black ${
                                  maxed
                                    ? 'bg-amber-400 text-stone-950'
                                    : rank > 0
                                      ? 'bg-emerald-500 text-stone-950'
                                      : 'bg-black/85 text-stone-300'
                                }`}
                              >
                                {rank}/{node.maxRank}
                              </span>
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1">
                                <span
                                  className={`truncate text-xs font-black ${
                                    maxed
                                      ? 'text-amber-200'
                                      : rank > 0
                                        ? 'text-emerald-200'
                                        : 'text-white'
                                  }`}
                                >
                                  {node.name}
                                </span>
                                {canClick && (
                                  <span className="shrink-0 rounded bg-amber-500/25 px-1.5 py-0.5 text-[9.5px] font-black text-amber-200">
                                    + 点亮
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 text-[10.5px] leading-snug text-stone-300">
                                {node.summary}
                              </p>
                            </div>
                          </button>

                          {idx < nodes.length - 1 && (
                            <ArrowDown
                              className="my-1 h-4 w-4 opacity-50"
                              style={{ color: tree.accentHex }}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
