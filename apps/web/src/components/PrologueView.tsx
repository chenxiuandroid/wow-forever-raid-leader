import { useState } from 'react';
import type { SaveSlotMeta } from '@wow-rl/shared';
import {
  ArrowRight,
  Flame,
  FolderOpen,
  Megaphone,
  ShieldAlert,
  Sparkles,
  Swords,
} from 'lucide-react';
import { ART_BACKDROPS, STORY_CG } from '../data/art';

interface PrologueViewProps {
  availableSlots: SaveSlotMeta[];
  onFinishPrologue: () => void;
  onLoadExistingSlot: (slotId: string) => void;
}

const SCENES = [
  {
    actLabel: '序章 · 第一幕 · 深夜 23:40 野团尾王倒地',
    badgeColor: 'border-amber-400/70 bg-amber-950/85 text-amber-200',
    image: STORY_CG.raidVictory,
    title: '“过了！！终于出了我刷了三周的毕业装备！！”',
    speaker: '孤身打工的你（普通散人玩家）',
    speakerColor: '#38bdf8',
    body: '你在集合石找了个标榜“纯均分效率”的野团。陪团里灭了两个多小时、药水合剂自己掏钱磕满、打断杂活样样抢着干——尾王终于轰然倒地！箱子一开，那件你朝思暮想的极品毕业装赫然亮起紫光！',
    quote: '“太好了！这波出价拿下，今晚总算没白熬夜！”',
    cta: '打开分装界面，准备出价',
  },
  {
    actLabel: '序章 · 第二幕 · 黑心团长「毛霸天」撕破伪装',
    badgeColor: 'border-rose-400/80 bg-rose-950/90 text-rose-200',
    image: STORY_CG.ngaTavern,
    title: '“这件先放我包里替公会保管——多嘴的散人飞了！”',
    speaker: '黑心毛团长 · 毛霸天',
    speakerColor: '#f43f5e',
    body: '还没等你打完出价数字，YY 里突然一片死寂。只听「毛霸天」冷笑一声，直接把那件极品装备分配进自己背包：“这件我们内部消化，刚才打得最拼那个野人别叫唤了，嫌黑别来我团！”你刚开麦理论两句——\n\n【系统提示】：你已被移出团队。\n【YY 语音】：你已被管理员踢出频道。\n紧接着，他在世界频道倒打一耙，刷屏骂你是“贪婪闹事的排骨野人”！',
    quote: '“国服环境就是这样，黑心团长横行，散人连讲理的地方都没有……”',
    cta: '咽不下这口气！走出副本传送门',
  },
  {
    actLabel: '序章 · 第三幕 · 寒风中的酒馆立誓',
    badgeColor: 'border-emerald-400/80 bg-emerald-950/90 text-emerald-200',
    image: STORY_CG.meetingStone,
    title: '“老子自己开团！！绝不当那种黑心团长！”',
    speaker: '独自站在集合石前的你',
    speakerColor: '#fbbf24',
    body: '深夜的酒馆灯火微弱，你兜里只剩一点攒下的金币和 6 枚旧集结号角，身边一个固定队友也没有——现在只有你一个人。\n\n你深吸一口气，打开世界频道：\n先从 5 人小副本招几个同样不被待见的萌新和散人起步，慢慢攒出一个 10 人深穴团，再一步步打造成 20/25 人大团！\n这一路一定既开心又很累，也许某天你也会面临残酷的现实妥协——但至少今晚，你想堂堂正正做一次好团长！',
    quote: '“来吧！先定好我的团长出身，再去酒馆世界频道结交第一批并肩作战的朋友！”',
    cta: '🔥 攥紧拳头，开启我的建团之路！',
  },
] as const;

export function PrologueView({
  availableSlots,
  onFinishPrologue,
  onLoadExistingSlot,
}: PrologueViewProps) {
  const [sceneIdx, setSceneIdx] = useState(0);
  const scene = SCENES[sceneIdx]!;
  const latestSlot = availableSlots[0];

  const handleNext = () => {
    if (sceneIdx < SCENES.length - 1) {
      setSceneIdx((i) => i + 1);
    } else {
      onFinishPrologue();
    }
  };

  return (
    <div className="relative flex min-h-screen min-h-[100dvh] w-full flex-col items-center justify-center overflow-x-clip px-3 py-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-4 sm:py-6">
      {/* 全屏背景 */}
      <div
        className="pointer-events-none fixed inset-0 z-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${ART_BACKDROPS.title})` }}
      />
      <div className="pointer-events-none fixed inset-0 z-0 bg-gradient-to-b from-[#060910]/85 via-[#070a12]/80 to-[#04060b]/96" />

      {/* 顶部快捷栏：跳过序章 / 继续旧档 */}
      <div className="relative z-10 mb-4 flex w-full max-w-4xl flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-black text-amber-300">
          <Flame className="h-4 w-4 text-orange-400" />
          <span>魔兽世界无限服 · 团长模拟器 · 从零起家物语</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {latestSlot && (
            <button
              type="button"
              onClick={() => onLoadExistingSlot(latestSlot.slotId)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/60 bg-emerald-950/80 px-3 py-1.5 text-xs font-bold text-emerald-100 hover:bg-emerald-900/80"
            >
              <FolderOpen className="h-3.5 w-3.5 text-emerald-300" />
              继续旧档（第 {latestSlot.week} 周 · 图鉴 {latestSlot.codexCount}）
            </button>
          )}
          <button
            type="button"
            onClick={onFinishPrologue}
            className="rounded-lg border border-stone-600 bg-black/65 px-3 py-1.5 text-xs font-bold text-stone-300 hover:border-amber-400 hover:text-amber-100"
          >
            跳过序章直达创建 →
          </button>
        </div>
      </div>

      {/* 主剧场叙事卡片 */}
      <article className="wow-panel relative z-10 w-full max-w-4xl overflow-hidden rounded-2xl border-2 border-amber-400/75 shadow-[0_0_70px_rgba(245,158,11,0.28)]">
        {/* 16:9 剧场大画幅 CG */}
        <div className="relative h-52 w-full overflow-hidden border-b border-amber-500/35 sm:h-80">
          <img
            src={scene.image}
            alt={scene.title}
            className="absolute inset-0 h-full w-full object-cover transition duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0b0e15] via-[#0b0e15]/45 to-black/35" />

          {/* 进度点 */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 p-3 sm:p-4">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-black backdrop-blur-xs sm:px-3 sm:text-xs ${scene.badgeColor}`}
            >
              {sceneIdx === 1 ? (
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
              ) : sceneIdx === 2 ? (
                <Megaphone className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
              )}
              {scene.actLabel}
            </span>

            <div className="flex items-center gap-1.5 rounded-full bg-black/65 px-2.5 py-1">
              {SCENES.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSceneIdx(idx)}
                  aria-label={`切换到第 ${idx + 1} 幕`}
                  className={`h-2 rounded-full transition-all ${
                    idx === sceneIdx
                      ? 'w-7 bg-amber-400'
                      : idx < sceneIdx
                        ? 'w-2.5 bg-amber-500/60'
                        : 'w-2.5 bg-stone-600'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="absolute bottom-3 left-4 right-4 z-10 sm:bottom-4 sm:left-6 sm:right-6">
            <div className="text-[11px] font-extrabold sm:text-xs" style={{ color: scene.speakerColor }}>
              {scene.speaker}
            </div>
            <h1 className="wow-text-outline mt-1 text-lg font-black leading-snug text-amber-100 sm:text-2xl">
              {scene.title}
            </h1>
          </div>
        </div>

        {/* 叙事正文与互动按钮 */}
        <div className="bg-[#0b0e15] p-4 sm:p-6">
          <p className="whitespace-pre-line text-xs leading-relaxed text-stone-200 sm:text-sm">
            {scene.body}
          </p>

          <div className="mt-3.5 rounded-xl border border-amber-500/35 bg-amber-950/25 px-3.5 py-2.5 text-xs italic text-amber-200 sm:mt-4 sm:px-4 sm:py-3">
            {scene.quote}
          </div>

          <div className="mt-4 flex flex-col gap-3 border-t border-stone-800 pt-4 sm:mt-5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-[11px] text-stone-400 sm:text-xs">
              <Swords className="h-4 w-4 shrink-0 text-amber-400" />
              <span>成长路线：1 人起步 → 5 人经典小本 → 10 人深穴 → 三选一路线 → 20/25 人大团</span>
            </div>

            <button
              type="button"
              onClick={handleNext}
              className="wow-gold-btn inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-black shadow-[0_0_25px_rgba(245,158,11,0.45)] transition hover:scale-[1.02] sm:w-auto sm:px-6"
            >
              <span>{scene.cta}</span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </button>
          </div>
        </div>
      </article>
    </div>
  );
}
