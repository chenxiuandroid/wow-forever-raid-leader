import { useEffect, useState } from 'react';
import type { CodexEntry, CodexVolume } from '@wow-rl/shared';
import { Award, BookOpen, Lock, X } from 'lucide-react';
import { getCodexArtworkUrl } from '../data/art';

interface CodexModalProps {
  open: boolean;
  entries: CodexEntry[];
  unlockedIds: string[];
  onClose: () => void;
}

const VOLUME_TABS: Array<{ key: CodexVolume; label: string }> = [
  { key: 'meme', label: '无限服槽点志' },
  { key: 'heartwarming', label: '艾泽拉斯温情录' },
  { key: 'raid_moment', label: '团本名场面' },
  { key: 'ending', label: '团长命运结局' },
];

export function CodexModal({ open, entries, unlockedIds, onClose }: CodexModalProps) {
  const [tab, setTab] = useState<CodexVolume>('meme');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const unlockedSet = new Set(unlockedIds);
  const filtered = entries.filter((e) => e.volume === tab);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 backdrop-blur-xs sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="wow-panel flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border-2 border-amber-400/60">
        <div className="flex items-center justify-between gap-2 border-b border-amber-500/30 bg-black/55 px-3 py-2.5 sm:px-4 sm:py-3">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5 sm:gap-2">
            <BookOpen className="h-4 w-4 shrink-0 text-amber-300 sm:h-5 sm:w-5" />
            <h2 className="truncate text-sm font-black text-amber-200 sm:text-base">
              《无限服百态回忆录》手绘画册
            </h2>
            <span className="shrink-0 rounded-full border border-amber-400/50 bg-amber-500/20 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-100 sm:px-2.5 sm:text-xs">
              {unlockedIds.length}/{entries.length}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded border border-stone-700 bg-stone-900 px-2 py-1 text-xs font-bold text-stone-200 hover:bg-stone-800 hover:text-white"
            aria-label="关闭图鉴"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto border-b border-stone-800 bg-black/30 px-3 py-2 sm:flex-wrap sm:overflow-visible sm:px-4 sm:py-2.5">
          {VOLUME_TABS.map((t) => {
            const volEntries = entries.filter((e) => e.volume === t.key);
            const volUnlocked = volEntries.filter((e) => unlockedSet.has(e.id)).length;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`shrink-0 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-bold transition sm:px-3 ${
                  tab === t.key
                    ? 'border-amber-400 bg-amber-500/25 text-amber-100 shadow-[0_0_12px_rgba(245,158,11,0.25)]'
                    : 'border-stone-700 bg-stone-900/70 text-stone-400 hover:text-stone-200'
                }`}
              >
                {t.label} ({volUnlocked}/{volEntries.length})
              </button>
            );
          })}
        </div>

        {/* 手绘画册卡片网格（独立滚动容器确保卡片完整展示绝不被压缩裁切） */}
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((entry) => {
              const unlocked = unlockedSet.has(entry.id);
              const artUrl = getCodexArtworkUrl(entry);
              return (
                <article
                  key={entry.id}
                  className={`group flex flex-col overflow-hidden rounded-xl border-2 transition ${
                    unlocked
                      ? 'border-amber-400/60 bg-[#13110d] shadow-[0_0_20px_rgba(245,158,11,0.14)]'
                      : 'border-stone-800 bg-[#0c0d11]'
                  }`}
                >
                  {/* 油画封面横幅 */}
                  <div className="relative h-32 w-full shrink-0 overflow-hidden bg-black">
                    <img
                      src={artUrl}
                      alt={unlocked ? entry.title : '未解锁名场面'}
                      className={`h-full w-full object-cover transition duration-500 ${
                        unlocked
                          ? 'group-hover:scale-105'
                          : 'scale-105 brightness-[0.22] grayscale blur-[2px]'
                      }`}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#13110d] via-transparent to-black/30" />

                    {unlocked ? (
                      <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full border border-amber-300/70 bg-amber-950/85 px-2 py-0.5 text-[10px] font-black text-amber-200">
                        <Award className="h-3 w-3" />
                        已收录
                      </span>
                    ) : (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full border border-amber-500/40 bg-black/75 shadow-lg">
                          <Lock className="h-4 w-4 text-amber-400/70" />
                        </div>
                        <span className="text-[10px] font-bold tracking-wider text-stone-400">
                          未点亮画卷
                        </span>
                      </div>
                    )}

                    <h3
                      className={`wow-text-outline absolute bottom-2 left-3 right-3 truncate text-sm font-black ${
                        unlocked ? 'text-amber-200' : 'text-stone-400'
                      }`}
                    >
                      {unlocked ? entry.title : '？？？待触发名场面'}
                    </h3>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-3">
                    {unlocked ? (
                      <>
                        <p className="line-clamp-2 text-[11px] leading-relaxed text-stone-300">
                          {entry.summary}
                        </p>
                        <p className="mt-2 line-clamp-2 rounded border border-amber-500/25 bg-amber-950/25 px-2 py-1 text-[10.5px] italic text-amber-200/95">
                          {entry.quote}
                        </p>
                      </>
                    ) : (
                      <p className="text-[11px] leading-relaxed text-stone-400">
                        触发线索：{entry.unlockHint}
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

interface CodexToastBarProps {
  toasts: CodexEntry[];
  onDismiss: (id: string) => void;
  onOpenCodex: () => void;
}

/**
 * 致敬魔兽经典成就弹窗：带专属原画缩略图，底部居中弹出 + 4.5 秒自动消失
 */
export function CodexToastBar({ toasts, onDismiss, onOpenCodex }: CodexToastBarProps) {
  const latest = toasts[toasts.length - 1];

  useEffect(() => {
    if (!latest) return;
    const timer = window.setTimeout(() => {
      onDismiss(latest.id);
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [latest, onDismiss]);

  if (!latest) return null;

  return (
    <div className="pointer-events-none fixed bottom-4 left-1/2 z-40 w-[390px] max-w-[92vw] -translate-x-1/2">
      <div className="pointer-events-auto flex items-center gap-3 rounded-lg border-2 border-amber-400/90 bg-[#14110b]/95 p-2.5 shadow-[0_0_32px_rgba(245,158,11,0.45)]">
        <img
          src={getCodexArtworkUrl(latest)}
          alt={latest.title}
          className="h-12 w-12 shrink-0 rounded-md border border-amber-300/70 object-cover"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-black text-amber-300">
              <Award className="h-3.5 w-3.5 shrink-0" />
              点亮图鉴画卷{toasts.length > 1 ? ` (+${toasts.length - 1})` : ''}
            </span>
            <button
              type="button"
              onClick={() => onDismiss(latest.id)}
              className="rounded p-0.5 text-stone-400 hover:bg-stone-800 hover:text-white"
              aria-label="关闭通知"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-0.5 flex items-center justify-between gap-2">
            <p className="truncate text-sm font-black text-white">{latest.title}</p>
            <button
              type="button"
              onClick={() => {
                onDismiss(latest.id);
                onOpenCodex();
              }}
              className="shrink-0 text-[11px] font-bold text-amber-300 underline hover:text-amber-200"
            >
              看画册 →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
