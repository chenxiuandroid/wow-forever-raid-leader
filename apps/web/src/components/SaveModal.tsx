import { useRef } from 'react';
import { serializeSave } from '@wow-rl/core';
import type { SaveEnvelope, SaveSlotMeta } from '@wow-rl/shared';
import { Download, RotateCcw, Save, Upload, X } from 'lucide-react';

interface SaveModalProps {
  open: boolean;
  save: SaveEnvelope;
  slots: SaveSlotMeta[];
  notice: string;
  busy: boolean;
  onClose: () => void;
  onSaveSlot: (slotId: string) => void;
  onLoadSlot: (slotId: string) => void;
  onImportJson: (raw: string) => void;
  onStartNewSeason: (keepProfile: boolean) => void;
}

const PRESET_SLOTS = ['slot-1', 'slot-2', 'slot-3'];

export function SaveModal({
  open,
  save,
  slots,
  notice,
  busy,
  onClose,
  onSaveSlot,
  onLoadSlot,
  onImportJson,
  onStartNewSeason,
}: SaveModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  if (!open) return null;

  const slotMap = new Map(slots.map((s) => [s.slotId, s]));

  const handleExport = () => {
    const json = serializeSave(save);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wow-forever-raid-leader-week${save.campaign.week}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2.5 backdrop-blur-xs sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="wow-panel max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-lg p-3.5 sm:p-4">
        <div className="flex items-center justify-between border-b border-amber-500/30 pb-2.5">
          <h2 className="text-base font-extrabold text-amber-300">
            存档槽位与导入导出（Schema v{save.schemaVersion}）
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-stone-400 hover:bg-stone-800 hover:text-white"
            aria-label="关闭存档弹窗"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-2.5 rounded border border-stone-800 bg-black/45 px-3 py-2 text-xs text-stone-300">
          {notice}
        </p>

        <div className="mt-3 space-y-2">
          {PRESET_SLOTS.map((slotId) => {
            const meta = slotMap.get(slotId);
            return (
              <div
                key={slotId}
                className="flex flex-wrap items-center justify-between gap-2 rounded border border-stone-700/80 bg-black/35 px-3 py-2.5 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2 font-bold text-stone-100">
                    <span className="font-mono text-amber-300">{slotId}</span>
                    {meta ? (
                      <span>
                        第 {meta.week} 周 · {meta.guildName} · 图鉴 {meta.codexCount} 条
                      </span>
                    ) : (
                      <span className="text-stone-500">空闲槽位</span>
                    )}
                  </div>
                  {meta && (
                    <div className="mt-0.5 font-mono text-[10px] text-stone-400">
                      保存时间：{new Date(meta.savedAt).toLocaleString('zh-CN')}
                      {meta.hasBackup ? ' · 已轮转 .bak 备份' : ''}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onSaveSlot(slotId)}
                    className="inline-flex items-center gap-1 rounded border border-amber-400/50 bg-amber-500/20 px-2.5 py-1 font-semibold text-amber-100 hover:bg-amber-500/30 disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5" />
                    写入
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onLoadSlot(slotId)}
                    className="rounded border border-stone-600 bg-stone-800 px-2.5 py-1 font-semibold text-stone-200 hover:bg-stone-700 disabled:opacity-50"
                  >
                    读取
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-stone-800 pt-3 text-xs">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1 rounded border border-sky-500/40 bg-sky-950/60 px-3 py-1.5 font-semibold text-sky-200 hover:bg-sky-900/60"
            >
              <Download className="h-3.5 w-3.5" />
              导出 JSON 存档
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-950/60 px-3 py-1.5 font-semibold text-emerald-200 hover:bg-emerald-900/60"
            >
              <Upload className="h-3.5 w-3.5" />
              导入 JSON 存档
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                void file.text().then((txt) => onImportJson(txt));
                e.target.value = '';
              }}
            />
          </div>

          <button
            type="button"
            onClick={() => onStartNewSeason(true)}
            className="inline-flex items-center gap-1 rounded border border-rose-500/40 bg-rose-950/50 px-3 py-1.5 font-semibold text-rose-200 hover:bg-rose-900/60"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            开新周目（保留图鉴）
          </button>
        </div>
      </div>
    </div>
  );
}
