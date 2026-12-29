import { useEffect, useRef, useState } from 'react';
import { computeCosmeticBonuses } from '@wow-rl/core';
import type { ContentPack, SaveEnvelope } from '@wow-rl/shared';
import { Camera, Download, Sparkles, X } from 'lucide-react';
import {
  STORY_CG,
  getBossArtUrl,
  getMemberPortraitUrl,
} from '../data/art';

interface RaidPosterModalProps {
  open: boolean;
  save: SaveEnvelope;
  pack: ContentPack;
  onClose: () => void;
}

function loadImg(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export function RaidPosterModal({
  open,
  save,
  pack,
  onClose,
}: RaidPosterModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [downloaded, setDownloaded] = useState(false);

  useEffect(() => {
    if (!open) return;
    setDownloaded(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    const renderPoster = async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const W = 1200;
      const H = 675;
      canvas.width = W;
      canvas.height = H;

      const latest = save.campaign.weekHistory[0];
      const bossId = latest?.bossId ?? save.campaign.selectedBossId;
      const boss = pack.bosses.find((b) => b.id === bossId) ?? pack.bosses[0]!;
      const cb = computeCosmeticBonuses(save);
      const classById = new Map(pack.classes.map((c) => [c.id, c]));
      const memberById = new Map(pack.members.map((m) => [m.id, m]));
      const heroList = save.campaign.activeRosterIds
        .map((id) => memberById.get(id))
        .filter((m): m is NonNullable<typeof m> => Boolean(m))
        .slice(0, 6);

      const [bgImg, bossImg, ...heroImgs] = await Promise.all([
        loadImg(STORY_CG.raidVictory),
        loadImg(getBossArtUrl(boss.id)),
        ...heroList.map((m) => loadImg(getMemberPortraitUrl(m))),
      ]);
      if (cancelled) return;

      // 1. 背景油画 + 史诗金暗渐变
      ctx.fillStyle = '#090d16';
      ctx.fillRect(0, 0, W, H);
      if (bgImg) {
        ctx.save();
        ctx.globalAlpha = 0.42;
        ctx.drawImage(bgImg, 0, 0, W, H);
        ctx.restore();
      }
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, 'rgba(9, 13, 22, 0.92)');
      grad.addColorStop(0.55, 'rgba(13, 18, 30, 0.72)');
      grad.addColorStop(1, 'rgba(30, 18, 8, 0.88)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // 2. 双层烫金相框
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 4;
      ctx.strokeRect(18, 18, W - 36, H - 36);
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(28, 28, W - 56, H - 56);

      // 3. 右侧 Boss 大油画徽章
      if (bossImg) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(790, 68, 345, 290, 18);
        ctx.clip();
        ctx.drawImage(bossImg, 790, 68, 345, 290);
        const bGrad = ctx.createLinearGradient(790, 220, 790, 358);
        bGrad.addColorStop(0, 'rgba(0,0,0,0)');
        bGrad.addColorStop(1, 'rgba(9,13,22,0.92)');
        ctx.fillStyle = bGrad;
        ctx.fillRect(790, 68, 345, 290);
        ctx.restore();

        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(790, 68, 345, 290, 18);
        ctx.stroke();

        ctx.fillStyle = latest?.outcome === 'disband' ? '#f87171' : '#34d399';
        ctx.font = 'bold 20px sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(
          latest?.outcome === 'disband' ? '☠️ 含泪交学费' : '🏆 首杀荣耀达成',
          1115,
          104,
        );

        ctx.fillStyle = '#fde68a';
        ctx.font = '900 28px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(boss.name, 812, 336);
      }

      // 4. 左上标题与公会铭牌
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(
        `《魔兽世界：无限》团长模拟器 · 第 ${latest?.week ?? save.campaign.week} 周战报纪念海报`,
        62,
        88,
      );

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 44px sans-serif';
      ctx.fillText(save.campaign.guildName, 62, 148);

      const bannerLine = [
        `团长：${save.campaign.commanderTitle}`,
        `已通关 ${save.campaign.defeatedBossIds.length}/23 首领`,
        cb.equippedBanner ? `🚩 ${cb.equippedBanner.shortLabel}` : null,
        save.campaign.legendaryStage === 4 ? '🌟 橙杖公会' : null,
      ]
        .filter(Boolean)
        .join('  ·  ');
      ctx.fillStyle = '#fcd34d';
      ctx.font = 'bold 19px sans-serif';
      ctx.fillText(bannerLine, 62, 188);

      // 5. 核心战绩 3 宫格
      const stats = [
        {
          label: '本场伤害榜一',
          val: latest ? `${latest.topDpsName.slice(0, 8)}` : '夜雨声贼烦',
          sub: latest ? `${latest.topDpsValue} 秒伤` : '878 秒伤',
          col: '#fde047',
        },
        {
          label: '总拍装金池',
          val: `${latest?.lootPotGold ?? 0}G`,
          sub: `灭团 ${latest?.wipes ?? 0} 次 · ${latest?.durationSec ?? 80}s`,
          col: '#fb923c',
        },
        {
          label: '回忆录图鉴',
          val: `${save.profile.unlockedCodexIds.length} / ${pack.codex.length}`,
          sub: `累计首杀 ${save.profile.totalBossKills} 次`,
          col: '#38bdf8',
        },
      ];
      stats.forEach((st, idx) => {
        const sx = 62 + idx * 234;
        const sy = 224;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(sx, sy, 218, 128, 12);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#a8a29e';
        ctx.font = 'bold 15px sans-serif';
        ctx.fillText(st.label, sx + 18, sy + 32);

        ctx.fillStyle = st.col;
        ctx.font = '900 24px sans-serif';
        ctx.fillText(st.val, sx + 18, sy + 76);

        ctx.fillStyle = '#e7e5e4';
        ctx.font = '15px sans-serif';
        ctx.fillText(st.sub, sx + 18, sy + 108);
      });

      // 6. NGA 头条横幅
      const headline =
        latest?.ngaHeadline ??
        `【无限服战报】${save.campaign.guildName} 热血开荒 ${boss.name}！`;
      ctx.fillStyle = 'rgba(120, 53, 15, 0.45)';
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(62, 384, 1073, 56, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fef3c7';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText(
        headline.length > 48 ? `${headline.slice(0, 47)}…` : headline,
        84,
        420,
      );

      // 7. 底部出战明星团员画卷头像条
      ctx.fillStyle = '#d6d3d1';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('出战核心战友留念：', 62, 476);

      heroList.forEach((m, idx) => {
        const hx = 62 + idx * 180;
        const hy = 492;
        const img = heroImgs[idx];
        const color = classById.get(m.classId)?.colorHex ?? '#fbbf24';

        ctx.fillStyle = 'rgba(10, 14, 23, 0.85)';
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(hx, hy, 166, 118, 12);
        ctx.fill();
        ctx.stroke();

        if (img) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(hx + 83, hy + 46, 32, 0, Math.PI * 2);
          ctx.clip();
          ctx.drawImage(img, hx + 51, hy + 14, 64, 64);
          ctx.restore();
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(hx + 83, hy + 46, 32, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = color;
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(m.name.slice(0, 9), hx + 83, hy + 102);
        ctx.textAlign = 'left';
      });

      // 页脚签名
      ctx.fillStyle = 'rgba(214, 211, 209, 0.72)';
      ctx.font = '14px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(
        `WoW Forever Raid Leader Simulator · ${new Date().toISOString().slice(0, 10)}`,
        1135,
        640,
      );
      ctx.textAlign = 'left';
    };

    void renderPoster();
    return () => {
      cancelled = true;
    };
  }, [open, save, pack]);

  if (!open) return null;

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `wow-forever-week-${save.campaign.week}-poster.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    setDownloaded(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/86 p-2 backdrop-blur-xs sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="wow-panel flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border-2 border-amber-400/80 shadow-[0_0_65px_rgba(245,158,11,0.35)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/35 bg-black/70 px-3.5 py-2.5 sm:px-5 sm:py-3">
          <div className="flex min-w-0 items-center gap-2">
            <Camera className="h-5 w-5 shrink-0 text-amber-300" />
            <div className="min-w-0">
              <h2 className="truncate text-sm font-black text-amber-200 sm:text-base">
                📸 狗团高光战报海报（1200×675 PNG）
              </h2>
              <p className="hidden text-[11px] text-stone-400 sm:block">
                自动合成首领油画、战友专属立绘、公会战旗、秒伤榜一与 NGA 头条——永久珍藏！
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleDownload}
              className="wow-gold-btn inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-black sm:px-4"
            >
              <Download className="h-3.5 w-3.5" />
              {downloaded ? '已保存 PNG ✓' : '保存海报 PNG'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-stone-600 bg-black/80 p-1.5 text-stone-200 hover:bg-stone-800 hover:text-white"
              aria-label="关闭战报海报"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-auto bg-[#070a10] p-4">
          <canvas
            ref={canvasRef}
            className="max-h-[70vh] w-full max-w-[960px] rounded-xl border border-amber-500/40 shadow-2xl"
          />
          <p className="mt-2 inline-flex items-center gap-1 text-[11px] text-amber-200/85">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            已自动解锁温情图鉴《狗团高光战报海报：永久珍藏的开荒记忆》！
          </p>
        </div>
      </div>
    </div>
  );
}
