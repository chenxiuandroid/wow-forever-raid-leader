import type { NgaPostSummary } from '@wow-rl/core';
import type { ContentPack, EventDef, SaveEnvelope } from '@wow-rl/shared';
import { Award, Calendar, Camera, Flame, MessageSquare, RotateCcw } from 'lucide-react';
import {
  CLASS_ART_BY_ID,
  STORY_CG,
  getEventArtworkUrl,
  getMemberPortraitUrl,
  resolveArtUrl,
} from '../data/art';

interface WeekSummaryViewProps {
  save: SaveEnvelope;
  pack: ContentPack;
  ngaPost: NgaPostSummary | null;
  postRaidEvent: EventDef | null;
  postRaidEventDone: boolean;
  lastEventBanner: string | null;
  onAnswerPostEvent: (choiceId: string) => void;
  onOpenPoster: () => void;
  onNextWeek: (enableEndless?: boolean) => void;
  onStartNewSeason: () => void;
}

export function WeekSummaryView({
  save,
  pack,
  ngaPost,
  postRaidEvent,
  postRaidEventDone,
  lastEventBanner,
  onAnswerPostEvent,
  onOpenPoster,
  onNextWeek,
  onStartNewSeason,
}: WeekSummaryViewProps) {
  const { campaign, profile } = save;
  const classById = new Map(pack.classes.map((c) => [c.id, c]));
  const memberByName = new Map(pack.members.map((m) => [m.name, m]));
  const endingEntry = campaign.activeEndingId
    ? pack.codex.find((c) => c.id === campaign.activeEndingId)
    : null;
  const latestWeek = campaign.weekHistory[0];

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-3">
      {/* 命运结局史诗胜利全画幅大卡 */}
      {endingEntry && (
        <section className="relative overflow-hidden rounded-xl border-2 border-amber-400 shadow-[0_0_40px_rgba(245,158,11,0.35)]">
          <img
            src={STORY_CG.raidVictory}
            alt="首杀庆典结局"
            className="absolute inset-0 h-full w-full object-cover opacity-40"
          />
          <div className="relative z-10 bg-gradient-to-r from-[#1a1308]/92 via-[#1a1308]/80 to-[#110e0a]/65 p-4 sm:p-6">
            <div className="flex items-center gap-2 text-amber-300">
              <Award className="h-6 w-6" />
              <span className="text-xs font-black uppercase tracking-wider">
                命运结局达成 · 已永久点亮《无限服百态回忆录》
              </span>
            </div>
            <h2 className="wow-text-outline mt-2 text-2xl font-black text-white">
              {endingEntry.title}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-amber-100/95">
              {endingEntry.summary}
            </p>
            <p className="mt-2 text-xs italic text-amber-300">{endingEntry.quote}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {campaign.resources.sanity > 0 && campaign.resources.reputation > 0 && (
                <button
                  type="button"
                  onClick={() => onNextWeek(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400 bg-emerald-600/35 px-4 py-2 text-xs font-black text-emerald-100 hover:bg-emerald-600/50"
                >
                  <Flame className="h-4 w-4" />
                  开启无尽模式继续带团（第 {campaign.week + 1} 周）
                </button>
              )}
              <button
                type="button"
                onClick={onStartNewSeason}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400 bg-amber-500/25 px-4 py-2 text-xs font-black text-amber-100 hover:bg-amber-500/35"
              >
                <RotateCcw className="h-4 w-4" />
                开启新周目（保留 {profile.unlockedCodexIds.length} 幅永久图鉴）
              </button>
            </div>
          </div>
        </section>
      )}

      {lastEventBanner && (
        <div className="rounded-lg border border-emerald-500/45 bg-emerald-950/40 px-3.5 py-2 text-xs text-emerald-100">
          {lastEventBanner}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        {/* 左：NGA 艾泽拉斯酒馆布告栏 CG + 带专属立绘回复 */}
        <section className="overflow-hidden rounded-xl border border-amber-700/60 bg-[#1a1610] lg:col-span-7">
          <div className="relative h-36 w-full overflow-hidden border-b border-amber-700/50">
            <img
              src={STORY_CG.ngaTavern}
              alt="NGA 艾泽拉斯酒馆布告栏"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1a1610] via-[#1a1610]/45 to-black/20" />
            <div className="absolute left-3.5 top-3 inline-flex items-center gap-1.5 rounded-full border border-amber-400/60 bg-black/75 px-3 py-0.5 text-[11px] font-black text-amber-300 backdrop-blur-xs">
              <MessageSquare className="h-3.5 w-3.5" />
              NGA · 艾泽拉斯议事厅（第 {campaign.week} 周热帖）
            </div>
            <h3 className="wow-text-outline absolute bottom-2.5 left-4 right-4 truncate text-base font-black text-amber-100">
              {ngaPost?.headline ?? latestWeek?.ngaHeadline ?? `第 ${campaign.week} 周团本复盘`}
            </h3>
          </div>

          <div className="p-4">
            <p className="text-[11px] text-stone-400">
              发帖人：{ngaPost?.author ?? `${campaign.guildName} · 匿名团员`}
            </p>
            <p className="mt-2 rounded-lg border border-amber-900/45 bg-black/35 p-3 text-xs leading-relaxed text-stone-200">
              {ngaPost?.body ?? '本周开荒已顺利结算，大家下周四老时间再战！'}
            </p>

            <div className="mt-3 space-y-2">
              {(ngaPost?.replies ?? []).map((rep, idx) => {
                const matchedMember = memberByName.get(rep.author);
                const color = rep.classId
                  ? (classById.get(rep.classId)?.colorHex ?? '#fbbf24')
                  : '#fbbf24';
                const avatar = matchedMember
                  ? getMemberPortraitUrl(matchedMember)
                  : rep.classId
                    ? (CLASS_ART_BY_ID[rep.classId] ?? resolveArtUrl('/art/cls-warrior.jpg'))
                    : resolveArtUrl('/art/cmd-warrior.jpg');
                return (
                  <div
                    key={idx}
                    className="flex items-start gap-2.5 rounded-lg border border-stone-800 bg-black/45 px-3 py-2 text-xs"
                  >
                    <img
                      src={avatar}
                      alt={rep.author}
                      className="mt-0.5 h-9 w-9 shrink-0 rounded-full border-2 object-cover"
                      style={{ borderColor: color }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[10px] text-stone-500">
                          #{idx + 1}L
                        </span>
                        <span className="font-black" style={{ color }}>
                          {rep.author}
                        </span>
                      </div>
                      <p className="mt-0.5 text-stone-200">{rep.text}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 右：战后全团篝火举杯庆功 CG + 篝火夜话 */}
        <section className="wow-panel flex flex-col justify-between overflow-hidden rounded-xl lg:col-span-5">
          <div>
            <div className="relative h-44 w-full overflow-hidden border-b border-amber-500/35">
              <img
                src={(() => {
                  if (postRaidEvent && !postRaidEventDone) {
                    const art = getEventArtworkUrl(postRaidEvent);
                    if (art !== STORY_CG.ngaTavern) return art;
                  }
                  return STORY_CG.bonfireToast;
                })()}
                alt="战后营地篝火举杯"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0d1016] via-[#0d1016]/30 to-transparent" />
              <div className="wow-text-outline absolute bottom-2.5 left-4 flex items-center gap-1.5 text-sm font-black text-amber-200">
                <Flame className="h-4 w-4 text-orange-400" />
                战后篝火庆功与群聊花絮
              </div>
            </div>

            <div className="p-4">
              {postRaidEvent && !postRaidEventDone ? (
                <div className="rounded-lg border border-amber-500/40 bg-black/45 p-3">
                  <div className="text-sm font-black text-amber-200">{postRaidEvent.title}</div>
                  <p className="mt-1.5 text-xs leading-relaxed text-stone-200">
                    {postRaidEvent.description}
                  </p>
                  <div className="mt-3 space-y-2">
                    {postRaidEvent.choices.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => onAnswerPostEvent(c.id)}
                        className="w-full rounded-lg border border-amber-400/50 bg-amber-500/15 px-3 py-2 text-left text-xs font-bold text-amber-100 transition hover:bg-amber-500/25"
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-stone-800 bg-black/35 p-3 text-xs leading-relaxed text-stone-300">
                  举杯同庆！全员羁绊已提升，篝火余温未散，准备好刷新下一周的新 CD 吧！
                </div>
              )}
            </div>
          </div>

          <div className="space-y-2 p-4 pt-0">
            <button
              type="button"
              onClick={onOpenPoster}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-sky-400/70 bg-sky-950/65 px-4 py-2 text-xs font-black text-sky-100 transition hover:bg-sky-900/75"
            >
              <Camera className="h-4 w-4 text-sky-300" />
              📸 生成本周高光战报海报（高清 PNG 导出）
            </button>
            {!endingEntry && (
              <button
                type="button"
                onClick={() => onNextWeek(false)}
                className="wow-gold-btn inline-flex w-full items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-black"
              >
                <Calendar className="h-4 w-4" />
                刷新周常 CD → 进入第 {campaign.week + 1} 周营地
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
