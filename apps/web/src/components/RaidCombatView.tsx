import { useEffect, useRef } from 'react';
import {
  RAID_COMMAND_SPECS,
  getLiveDamageMeter,
  type RaidEncounterState,
} from '@wow-rl/core';
import type { RaidCommand } from '@wow-rl/shared';
import {
  AlertOctagon,
  AlertTriangle,
  BookOpen,
  Crown,
  Flame,
  GraduationCap,
  HeartPulse,
  Megaphone,
  Pause,
  Play,
  Shield,
  Skull,
  Swords,
  Volume2,
  Zap,
} from 'lucide-react';
import { raidSfx } from '../audio/sfx';
import {
  COMMAND_ICON_BY_CMD,
  getBossArtUrl,
  getEventArtworkUrl,
} from '../data/art';
import { DamageMeterPanel } from './DamageMeterPanel';
import { RaidArenaCanvas } from './RaidArenaCanvas';

interface RaidCombatViewProps {
  encounter: RaidEncounterState;
  gold: number;
  silver: number;
  paused: boolean;
  speed: 0.5 | 1 | 2 | 3;
  autoAssist: boolean;
  selectedMemberId: string;
  onSelectMember: (id: string) => void;
  onTogglePause: () => void;
  onToggleAutoAssist: () => void;
  onToggleCoachMode: () => void;
  onInspectMechanic: (mechanicId: string) => void;
  onAcknowledgeTutorial: (autoCast: boolean) => void;
  onSetSpeed: (s: 0.5 | 1 | 2 | 3) => void;
  onTick: (dtSec: number) => void;
  onCastCommand: (cmd: RaidCommand) => void;
  onDropBeacon: (x: number, y: number) => void;
  onMarkSkull: (x: number, y: number) => void;
  onRescueUnit: (memberId: string) => void;
  onAnswerMidEvent: (choiceId: string) => void;
}

const COMMAND_ORDER: RaidCommand[] = [
  'CALL_TAUNT_SWAP',
  'CALL_SPREAD_MARK',
  'CALL_DEFENSIVE',
  'CALL_INTERRUPT_FOCUS',
  'CALL_RALLY_CALM',
  'CALL_BLOODLUST',
];

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export function RaidCombatView({
  encounter,
  gold,
  silver,
  paused,
  speed,
  autoAssist,
  selectedMemberId,
  onSelectMember,
  onTogglePause,
  onToggleAutoAssist,
  onToggleCoachMode,
  onInspectMechanic,
  onAcknowledgeTutorial,
  onSetSpeed,
  onTick,
  onCastCommand,
  onDropBeacon,
  onMarkSkull,
  onRescueUnit,
  onAnswerMidEvent,
}: RaidCombatViewProps) {
  useEffect(() => {
    if (
      paused ||
      encounter.status === 'paused_event' ||
      encounter.status === 'paused_tutorial' ||
      encounter.status === 'victory' ||
      encounter.status === 'wipe'
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      onTick(0.1 * speed);
    }, 100);
    return () => window.clearInterval(timer);
  }, [paused, speed, encounter.status, onTick]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (encounter.status === 'paused_tutorial' && encounter.pendingTutorial) {
        if (e.code === 'Enter') {
          e.preventDefault();
          onAcknowledgeTutorial(encounter.pendingTutorial.castActive);
        } else if (e.code === 'Escape') {
          e.preventDefault();
          onAcknowledgeTutorial(false);
        }
        return;
      }
      if (encounter.status === 'paused_event') {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        onTogglePause();
        return;
      }
      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < COMMAND_ORDER.length) {
        const cmd = COMMAND_ORDER[idx];
        if (cmd) {
          e.preventDefault();
          onCastCommand(cmd);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    encounter.status,
    encounter.pendingTutorial,
    onTogglePause,
    onCastCommand,
    onAcknowledgeTutorial,
  ]);

  const bossPct = Math.max(0, Math.min(100, (encounter.bossHp / encounter.bossMaxHp) * 100));
  const aliveCount = encounter.members.filter((m) => m.alive).length;
  const activeCast = encounter.mechanics.find((m) => m.castingRemainingSec > 0 && !m.countered);
  const liveMeterRows = getLiveDamageMeter(encounter);

  const lastWarnMechIdRef = useRef<string | null>(null);
  useEffect(() => {
    const id = activeCast ? activeCast.id : null;
    if (id && id !== lastWarnMechIdRef.current) {
      raidSfx.playDbmWarn();
    }
    lastWarnMechIdRef.current = id;
  }, [activeCast]);

  return (
    <div className="flex flex-col gap-2.5 sm:gap-3">
      {/* 顶部 Boss 头像血条 + DBM 倒计时 + 变速与狗团嗓子 */}
      <section className="wow-panel rounded-lg p-2.5 sm:p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            <img
              src={getBossArtUrl(encounter.bossId)}
              alt={encounter.bossName}
              className="h-9 w-9 shrink-0 rounded-full border-2 border-rose-400/80 object-cover shadow-[0_0_12px_rgba(244,63,94,0.45)] sm:h-10 sm:w-10"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span className="shrink-0 rounded bg-rose-950/85 px-1.5 py-0.5 text-[10px] font-bold text-rose-200 sm:px-2">
                  {encounter.raidName}
                </span>
                <h2 className="truncate text-sm font-black text-amber-200 sm:text-base">{encounter.bossName}</h2>
              </div>
              <span className="font-mono text-[10.5px] text-stone-300 sm:text-[11px]">
                存活 {aliveCount}/{encounter.members.length} · 战斗 {formatClock(encounter.elapsedSec)} /{' '}
                {formatClock(encounter.enrageSec)} 狂暴
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <div className="flex items-center gap-1.5 rounded border border-amber-500/40 bg-black/45 px-2 py-1 text-[11px] sm:px-2.5 sm:text-xs">
              <Volume2 className="h-3.5 w-3.5 text-amber-300" />
              <span className="text-stone-300">嗓子</span>
              <div className="h-2 w-12 overflow-hidden rounded-full bg-stone-800 sm:w-16">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all"
                  style={{ width: `${encounter.leaderVoice}%` }}
                />
              </div>
              <span className="font-mono font-bold text-amber-200">
                {Math.round(encounter.leaderVoice)}
              </span>
            </div>

            <button
              type="button"
              onClick={onToggleCoachMode}
              title="开启后，打新副本首次触发每个关键技能机制时自动战术暂停，详解机制原理、坦/奶/DPS分工与野团坑点"
              className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-bold transition sm:px-2.5 sm:text-xs ${
                encounter.coachModeEnabled
                  ? 'border-emerald-400 bg-emerald-600/30 text-emerald-100 shadow-[0_0_12px_rgba(16,185,129,0.35)]'
                  : 'border-stone-700 bg-black/50 text-stone-300 hover:border-emerald-400/60 hover:text-emerald-100'
              }`}
            >
              <GraduationCap className="h-3.5 w-3.5 text-emerald-300" />
              {encounter.coachModeEnabled ? '教学:开' : '教学:关'}
            </button>

            <button
              type="button"
              onClick={onToggleAutoAssist}
              title="开启后由皇冠副团「安霍尔」协助盯 DBM 自动喊 1–5 宏（手动指挥响应更快且更易拿 S 级！）"
              className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-bold transition sm:px-2.5 sm:text-xs ${
                autoAssist
                  ? 'border-sky-300 bg-sky-600/35 text-sky-100 shadow-[0_0_12px_rgba(56,189,248,0.4)]'
                  : 'border-stone-700 bg-black/50 text-stone-300 hover:border-sky-400/60 hover:text-sky-100'
              }`}
            >
              <Crown className="h-3.5 w-3.5 text-yellow-300" />
              {autoAssist ? '代喊:开' : '代喊:关'}
            </button>

            <button
              type="button"
              onClick={onTogglePause}
              className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-bold sm:px-2.5 sm:text-xs ${
                paused
                  ? 'border-emerald-400 bg-emerald-600/30 text-emerald-100'
                  : 'border-amber-400 bg-amber-500/20 text-amber-100'
              }`}
            >
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              <span>{paused ? '继续' : '暂停'}</span>
              <span className="hidden sm:inline">(Space)</span>
            </button>

            <div className="flex rounded border border-stone-700 bg-black/50 p-0.5 text-[11px] sm:text-xs">
              {([0.5, 1, 2, 3] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => onSetSpeed(s)}
                  className={`rounded px-1.5 py-0.5 font-mono font-bold sm:px-2 ${
                    speed === s ? 'bg-amber-500/30 text-amber-200' : 'text-stone-400 hover:text-white'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Boss 大血条（若如尼苏斯带 10% 清醒线，可视化标注过关阈值！） */}
        <div className="relative mt-2 h-5 overflow-hidden rounded border border-rose-500/60 bg-stone-950">
          <div
            className="h-full bg-gradient-to-r from-red-800 via-rose-600 to-red-500 transition-all duration-100"
            style={{ width: `${bossPct}%` }}
          />
          {encounter.victoryHpPct > 0 && (
            <div
              title={`压至 ${encounter.victoryHpPct}% 即自动清醒获胜`}
              className="absolute inset-y-0 z-10 w-0.5 bg-emerald-300 shadow-[0_0_8px_#4ade80]"
              style={{ left: `${encounter.victoryHpPct}%` }}
            />
          )}
          <div className="wow-text-outline absolute inset-0 flex items-center justify-between gap-2 px-2.5 font-mono text-[10.5px] font-extrabold text-white sm:px-3 sm:text-xs">
            <span className="truncate">
              {encounter.bossName}
              {encounter.victoryHpPct > 0 ? `（${encounter.victoryHpPct}%清醒即胜）` : ''}
            </span>
            <span className="shrink-0">
              <span className="hidden sm:inline">
                {Math.round(encounter.bossHp).toLocaleString()} /{' '}
                {encounter.bossMaxHp.toLocaleString()}{' '}
              </span>
              ({bossPct.toFixed(1)}%)
            </span>
          </div>
        </div>

        {/* DBM 机制倒计时胶囊（任意技能均可点击暂停查看完整教学黑板！） */}
        {activeCast ? (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded border-2 border-red-400 bg-red-950/75 px-3 py-1.5 text-xs">
            <div className="flex items-center gap-2 font-extrabold text-red-100">
              <AlertOctagon className="h-4 w-4 animate-bounce text-yellow-300" />
              <span>
                DBM 预警【{activeCast.name}】({activeCast.castingRemainingSec.toFixed(1)}s)
              </span>
            </div>
            <div className="flex items-center gap-2">
              {activeCast.guide && (
                <button
                  type="button"
                  onClick={() => onInspectMechanic(activeCast.id)}
                  className="inline-flex items-center gap-1 rounded border border-sky-300/70 bg-sky-900/75 px-2 py-0.5 text-[11px] font-bold text-sky-100 hover:bg-sky-800"
                >
                  <BookOpen className="h-3 w-3" />
                  暂停看机制详解
                </button>
              )}
              <span className="shrink-0 rounded bg-yellow-400 px-2 py-0.5 font-mono text-xs font-extrabold text-stone-950">
                快按 [{RAID_COMMAND_SPECS[activeCast.recommendedCommand].keyHint}]{' '}
                {RAID_COMMAND_SPECS[activeCast.recommendedCommand].shortLabel}！
              </span>
            </div>
          </div>
        ) : (
          <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {encounter.mechanics.map((m) => (
              <button
                key={m.id}
                type="button"
                disabled={!m.guide || encounter.status !== 'running'}
                onClick={() => onInspectMechanic(m.id)}
                title={`点击随时战术暂停，查看【${m.name}】完整机制原理与坦/奶/DPS分工教学`}
                className="flex items-center justify-between gap-1 rounded border border-stone-800 bg-black/40 px-2 py-1 text-left text-[11px] transition hover:border-sky-400/70 hover:bg-sky-950/35 disabled:cursor-default"
              >
                <span className="flex min-w-0 items-center gap-1 truncate text-stone-200">
                  <BookOpen className="h-3 w-3 shrink-0 text-sky-400/80" />
                  <span className="truncate">{m.name}</span>
                </span>
                <span className="shrink-0 font-mono text-amber-300">
                  {m.castingRemainingSec > 0
                    ? '已化解 ✓'
                    : `${Math.max(0, m.nextTriggerSec).toFixed(0)}s`}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* 主三列战斗区：手机端优先把 60FPS 战场 + 拇指技能动作条放最上方，团框架与 Details 顺排下方 */}
      <div className="flex flex-col gap-3 lg:grid lg:grid-cols-12">
        {/* 左列（手机端第 2 位）：实时 5/10/20 人拟真职业色团队血条框架（点击可点名圣疗救场！） */}
        <section className="wow-panel order-2 rounded-lg p-2.5 lg:order-1 lg:col-span-3">
          <div className="mb-2 flex items-center justify-between text-xs">
            <h3 className="font-bold text-amber-300">实时团队框架</h3>
            <span
              className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                encounter.spotRescueCdSec <= 0.05
                  ? 'bg-emerald-950 text-emerald-300'
                  : 'bg-stone-800 text-stone-400'
              }`}
            >
              {encounter.spotRescueCdSec <= 0.05
                ? '✨点血条救场:就绪'
                : `救场 ${encounter.spotRescueCdSec.toFixed(0)}s`}
            </span>
          </div>

          <div
            className={`grid gap-1 ${
              encounter.members.length > 12
                ? 'grid-cols-3 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4'
                : 'grid-cols-2 sm:grid-cols-5 lg:grid-cols-2'
            }`}
          >
            {encounter.members.map((u) => {
              const hpPct = u.maxHp > 0 ? Math.max(0, Math.min(100, (u.hp / u.maxHp) * 100)) : 0;
              return (
                <button
                  key={u.memberId}
                  type="button"
                  title="点击此血条触发狗团点名圣疗救场（+28%血 / -22红温）"
                  onClick={() => {
                    onSelectMember(u.memberId);
                    onRescueUnit(u.memberId);
                  }}
                  className={`relative h-14 overflow-hidden rounded-[2px] border text-left transition ${
                    u.isTargetTank
                      ? 'border-white ring-2 ring-amber-300'
                      : u.dangerAlertSec > 0
                        ? 'border-red-400 ring-1 ring-red-400'
                        : 'border-black'
                  } bg-[#1b1e24]`}
                >
                  <div
                    className="absolute inset-y-0 left-0 transition-all duration-100"
                    style={{
                      width: `${u.alive ? hpPct : 0}%`,
                      background: u.offline
                        ? '#52565e'
                        : `linear-gradient(180deg, ${u.colorHex}d9 0%, ${u.colorHex}99 100%)`,
                    }}
                  />

                  {u.hasLeaderCrown && (
                    <Crown className="absolute left-1 top-0.5 z-10 h-3 w-3 text-yellow-300" fill="#fde047" />
                  )}
                  {u.hasTankBadge && (
                    <Shield className="absolute left-1 top-1/2 z-10 h-3 w-3 -translate-y-1/2 text-white" fill="#334155" />
                  )}

                  <div className="absolute right-1 top-0.5 z-10 flex items-center gap-0.5">
                    {u.tankStacks > 0 && u.alive && (
                      <span className="rounded bg-rose-700 px-1 font-mono text-[9px] font-extrabold text-white">
                        ×{u.tankStacks}
                      </span>
                    )}
                    {u.tilt >= 60 && u.alive && (
                      <Flame className="h-3 w-3 text-orange-300 drop-shadow" />
                    )}
                  </div>

                  <div className="relative z-10 flex h-full flex-col items-center justify-center px-1.5 text-center">
                    <span className="wow-text-outline max-w-full truncate text-[11px] font-bold text-white">
                      {u.name}
                    </span>
                    <span className="wow-text-outline whitespace-nowrap font-mono text-[9.5px] text-stone-100">
                      {!u.alive ? (
                        <span className="inline-flex items-center gap-0.5 text-rose-300">
                          <Skull className="h-2.5 w-2.5" /> 阵亡
                        </span>
                      ) : u.offline ? (
                        '离线…'
                      ) : encounter.members.length > 12 ? (
                        `${Math.round(hpPct)}%`
                      ) : (
                        `${Math.round(hpPct)}% · 红温${Math.round(u.tilt)}`
                      )}
                    </span>
                  </div>

                  <div className="absolute inset-x-0 bottom-0 h-[3px] bg-blue-600/80" />
                </button>
              );
            })}
          </div>
        </section>

        {/* 中列（手机端第 1 位！）：16:9 手绘俯视 60FPS 战场 + 暴雪风 6 格手绘技能动作条 */}
        <section className="wow-panel order-1 flex flex-col justify-between gap-2.5 rounded-lg p-2 sm:gap-3 sm:p-3 lg:order-2 lg:col-span-6">
          <RaidArenaCanvas
            encounter={encounter}
            onDropBeacon={onDropBeacon}
            onMarkSkull={onMarkSkull}
            onRescueUnit={onRescueUnit}
          />

          {/* 暴雪魔兽 6 格动作条：手机端 3×2 大触控格，平板/PC 端 6 格一字排开 */}
          <div className="rounded-lg border border-amber-500/35 bg-[#0b0e14]/90 p-2 shadow-inner sm:p-2.5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-1 text-[11px]">
              <span className="flex items-center gap-1.5 font-extrabold text-amber-300">
                <Megaphone className="h-3.5 w-3.5" />
                狗团技能栏<span className="hidden sm:inline">（快捷键 1–6）</span>
              </span>
              {encounter.bloodlustSec > 0 ? (
                <span className="animate-pulse rounded bg-orange-600/85 px-2 py-0.5 font-mono text-[10px] font-black text-yellow-100">
                  🔥 嗜血爆发中 {encounter.bloodlustSec.toFixed(1)}s (+
                  {Math.round((encounter.bloodlustDpsMult - 1) * 100)}% DPS!)
                </span>
              ) : (
                <span className="text-[10.5px] text-stone-400">
                  发光高亮 = 最优解<span className="hidden sm:inline"> · [6] 每场 1 次</span>
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 sm:gap-1.5">
              {COMMAND_ORDER.map((cmd) => {
                const spec = RAID_COMMAND_SPECS[cmd];
                const isUlt = cmd === 'CALL_BLOODLUST';
                const cd = encounter.commandCooldowns[cmd];
                const cdPct = Math.min(100, Math.max(0, (cd / Math.max(1, spec.cooldownSec)) * 100));
                const recommendedNow = activeCast?.recommendedCommand === cmd;
                const disabled =
                  encounter.status !== 'running' ||
                  (isUlt ? encounter.bloodlustUsed : cd > 0.05 || encounter.leaderVoice < spec.voiceCost);
                const iconUrl = COMMAND_ICON_BY_CMD[cmd];

                return (
                  <button
                    key={cmd}
                    type="button"
                    disabled={disabled}
                    onClick={() => onCastCommand(cmd)}
                    title={`${spec.label} — ${
                      isUlt
                        ? `每场限 1 次，全团 ${encounter.bloodlustDurationSec} 秒急速 +${Math.round(
                            (encounter.bloodlustDpsMult - 1) * 100,
                          )}%！`
                        : `消耗嗓子 ${spec.voiceCost}，冷却 ${spec.cooldownSec}s`
                    }`}
                    className={`group flex flex-col items-center gap-1 rounded-lg border-2 p-1.5 transition active:scale-95 sm:p-1 ${
                      isUlt && encounter.bloodlustSec > 0
                        ? 'animate-pulse border-orange-400 bg-orange-600/40 shadow-[0_0_22px_rgba(249,115,22,0.75)]'
                        : isUlt && !encounter.bloodlustUsed
                          ? 'border-orange-400/80 bg-orange-950/45 shadow-[0_0_16px_rgba(249,115,22,0.35)] hover:border-yellow-300'
                          : recommendedNow
                            ? 'animate-pulse border-yellow-300 bg-amber-500/30 shadow-[0_0_20px_rgba(250,204,21,0.65)]'
                            : 'border-stone-700/90 bg-black/55 hover:border-amber-400/80 hover:bg-amber-950/35'
                    } disabled:cursor-not-allowed disabled:opacity-45`}
                  >
                    <div className="relative aspect-square w-12 overflow-hidden rounded-md border-2 border-amber-400/70 bg-black shadow-md sm:w-full sm:max-w-[66px]">
                      <img
                        src={iconUrl}
                        alt={spec.shortLabel}
                        className={`h-full w-full object-cover transition duration-300 ${
                          (isUlt ? encounter.bloodlustUsed : cd > 0.05)
                            ? 'grayscale-[75%] brightness-50'
                            : 'group-hover:scale-105'
                        }`}
                      />
                      <span className="absolute left-0.5 top-0.5 rounded bg-black/85 px-1 py-0.5 font-mono text-[9.5px] font-black text-amber-300 shadow">
                        {spec.keyHint}
                      </span>
                      <span className="absolute bottom-0.5 right-0.5 rounded bg-black/80 px-1 py-0.5 font-mono text-[8.5px] font-bold text-sky-200">
                        {isUlt ? '大招' : `-${spec.voiceCost}`}
                      </span>
                      {!isUlt && cd > 0.05 && (
                        <>
                          <div
                            className="absolute inset-x-0 bottom-0 bg-black/75 transition-all"
                            style={{ height: `${cdPct}%` }}
                          />
                          <div className="wow-text-outline absolute inset-0 flex items-center justify-center font-mono text-xs font-black text-amber-200">
                            {cd.toFixed(1)}
                          </div>
                        </>
                      )}
                      {isUlt && encounter.bloodlustUsed && encounter.bloodlustSec <= 0 && (
                        <div className="wow-text-outline absolute inset-0 flex items-center justify-center bg-black/60 text-[10px] font-black text-stone-300">
                          已用
                        </div>
                      )}
                    </div>
                    <span className="truncate text-[10.5px] font-extrabold text-amber-100">
                      {spec.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 右列（手机端第 3 位）：实时 Details! 造成伤害 + 实时 YY/DBM 战报弹幕 */}
        <div className="order-3 flex flex-col gap-3 lg:col-span-3">
          <DamageMeterPanel
            rows={liveMeterRows}
            gold={gold}
            silver={silver}
            selectedMemberId={selectedMemberId}
            onSelectMember={onSelectMember}
            durationLabel={formatClock(encounter.elapsedSec)}
            subtitle="实时战斗统计"
          />

          <section className="wow-panel flex flex-1 flex-col rounded-lg p-2.5">
            <h3 className="mb-1.5 text-xs font-bold text-amber-300">
              实时 YY 语音 / DBM 战斗频道
            </h3>
            <div className="max-h-56 space-y-1.5 overflow-y-auto pr-0.5 text-[11px]">
              {encounter.chatLog.slice(0, 12).map((msg) => (
                <div key={msg.id} className="rounded border border-stone-800/80 bg-black/45 px-2 py-1.5">
                  <span className="mr-1 font-mono text-[10px] text-stone-500">
                    [{formatClock(msg.timeSec)}]
                  </span>
                  <span className="font-bold" style={{ color: msg.colorHex }}>
                    {msg.speaker}:{' '}
                  </span>
                  <span className="text-stone-200">{msg.text}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* 新本关键机制触发：暴雪战术黑板 · 实战教学暂停卡 */}
      {encounter.status === 'paused_tutorial' && encounter.pendingTutorial && (() => {
        const tut = encounter.pendingTutorial;
        const cmdSpec = RAID_COMMAND_SPECS[tut.recommendedCommand];
        const cmdIcon = COMMAND_ICON_BY_CMD[tut.recommendedCommand];
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-2 backdrop-blur-xs sm:p-3">
            <div className="wow-panel flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border-2 border-sky-400/90 shadow-[0_0_55px_rgba(56,189,248,0.4)]">
              {/* 顶部 Boss 立绘横幅（自适应高度，手机端纵向排布永不裁切） */}
              <div className="relative shrink-0 overflow-hidden border-b border-sky-400/40">
                <img
                  src={getBossArtUrl(tut.bossId)}
                  alt={tut.bossName}
                  className="absolute inset-0 h-full w-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#090d16]/95 via-[#090d16]/80 to-[#090d16]/55" />

                <div className="relative z-10 flex flex-col items-start justify-between gap-2.5 px-3.5 py-3 sm:flex-row sm:items-center sm:gap-4 sm:px-5 sm:py-3.5">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300/80 bg-emerald-950/90 px-2 py-0.5 text-[10.5px] font-black text-emerald-200 sm:px-2.5 sm:text-[11px]">
                        <GraduationCap className="h-3.5 w-3.5 shrink-0" />
                        {tut.isManualReview
                          ? '狗团战术黑板 · 技能复习'
                          : '新本首次遭遇 · 实战教学暂停'}
                      </span>
                      <span className="rounded bg-rose-950/90 px-2 py-0.5 text-[10px] font-bold text-rose-200 sm:text-[10.5px]">
                        {tut.raidName} · {tut.bossName}
                      </span>
                    </div>
                    <h3 className="wow-text-outline mt-1.5 text-lg font-black leading-snug text-amber-200 sm:text-xl">
                      关键技能：【{tut.name}】
                    </h3>
                    <p className="mt-0.5 line-clamp-2 text-[11.5px] text-sky-200/95 sm:text-xs">
                      {tut.warnText}
                    </p>
                  </div>

                  {/* 右侧推荐指挥技能手绘大图标 */}
                  <div className="flex w-full shrink-0 items-center gap-2.5 rounded-lg border-2 border-amber-400/85 bg-black/75 px-3 py-2 shadow-[0_0_24px_rgba(245,158,11,0.4)] sm:w-auto">
                    <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-md border-2 border-amber-300 sm:h-12 sm:w-12">
                      <img
                        src={cmdIcon}
                        alt={cmdSpec.shortLabel}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute left-0.5 top-0.5 rounded bg-black/85 px-1 font-mono text-[10px] font-black text-yellow-300">
                        {cmdSpec.keyHint}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold text-amber-300/90">
                        狗团最优解法
                      </div>
                      <div className="font-mono text-xs font-black text-yellow-200 sm:text-sm">
                        按 [{cmdSpec.keyHint}] {cmdSpec.shortLabel}
                      </div>
                      <div className="truncate text-[10px] text-stone-300">{cmdSpec.label}</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 主体教学黑板：机制原理 + 坦/奶/DPS 三栏分工 + 无限服野团翻车坑点 */}
              <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto bg-[#0b0f18] p-3 sm:space-y-3 sm:p-4">
                <div className="rounded-lg border border-rose-500/50 bg-rose-950/35 p-3">
                  <div className="flex items-center gap-1.5 text-xs font-black text-rose-300">
                    <AlertOctagon className="h-4 w-4 shrink-0" />
                    机制原理与真实副本效果
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-stone-100">
                    {tut.guide.mechanicDetail}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
                  <div className="rounded-lg border border-sky-500/45 bg-sky-950/30 p-3">
                    <div className="flex items-center gap-1.5 text-xs font-black text-sky-300">
                      <Shield className="h-4 w-4 shrink-0" />
                      坦克（MT/OT）怎么打
                    </div>
                    <p className="mt-1.5 text-[11.5px] leading-relaxed text-stone-200">
                      {tut.guide.tankTask}
                    </p>
                  </div>

                  <div className="rounded-lg border border-emerald-500/45 bg-emerald-950/30 p-3">
                    <div className="flex items-center gap-1.5 text-xs font-black text-emerald-300">
                      <HeartPulse className="h-4 w-4 shrink-0" />
                      治疗组怎么加/驱散
                    </div>
                    <p className="mt-1.5 text-[11.5px] leading-relaxed text-stone-200">
                      {tut.guide.healerTask}
                    </p>
                  </div>

                  <div className="rounded-lg border border-amber-500/45 bg-amber-950/30 p-3">
                    <div className="flex items-center gap-1.5 text-xs font-black text-amber-300">
                      <Swords className="h-4 w-4 shrink-0" />
                      DPS 怎么跑位/转火
                    </div>
                    <p className="mt-1.5 text-[11.5px] leading-relaxed text-stone-200">
                      {tut.guide.dpsTask}
                    </p>
                  </div>
                </div>

                <div className="rounded-lg border border-amber-400/55 bg-amber-950/45 px-3.5 py-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-black text-yellow-300">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    无限服野团最常见翻车坑点（开麦提醒必背！）
                  </div>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-amber-100">
                    {tut.guide.wipeTrap}
                  </p>
                </div>
              </div>

              {/* 底部肌肉记忆一键演练按钮 */}
              <div className="flex flex-col gap-2 border-t border-stone-800 bg-[#080b12] px-3.5 py-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-4 sm:py-3">
                <span className="hidden text-[11px] text-stone-400 sm:inline">
                  {tut.isManualReview
                    ? '提示：战斗中随时可点击上方 DBM 任意机制胶囊再次打开此黑板。'
                    : '提示：本技能学会后将永久记入存档，后续重复施放不再自动暂停；可在战前重置重听！'}
                </span>
                <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
                  {tut.castActive ? (
                    <>
                      <button
                        type="button"
                        onClick={() => onAcknowledgeTutorial(true)}
                        className="order-1 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border-2 border-yellow-300 bg-gradient-to-r from-amber-600 via-yellow-500 to-amber-500 px-3.5 py-2.5 text-xs font-black text-stone-950 shadow-[0_0_20px_rgba(250,204,21,0.5)] transition hover:brightness-110 sm:order-2 sm:w-auto sm:px-4 sm:py-2"
                      >
                        <Zap className="h-4 w-4 shrink-0 fill-current" />
                        <span>
                          懂了！立刻按 [{cmdSpec.keyHint}] {cmdSpec.shortLabel} 并继续！
                          <span className="hidden sm:inline">(Enter)</span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onAcknowledgeTutorial(false)}
                        className="order-2 w-full rounded-lg border border-stone-600 bg-stone-900/90 px-3 py-2 text-xs font-bold text-stone-200 transition hover:border-stone-400 hover:bg-stone-800 sm:order-1 sm:w-auto"
                      >
                        我记住了，亲自按 [{cmdSpec.keyHint}]
                        <span className="hidden sm:inline"> (Esc)</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onAcknowledgeTutorial(false)}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-sky-300 bg-sky-600/35 px-4 py-2.5 text-xs font-black text-sky-100 transition hover:bg-sky-600/50 sm:w-auto sm:py-2"
                    >
                      ✅ 复习完毕，继续指挥战斗！<span className="hidden sm:inline">(Enter)</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* 战中突发事故：绘卷级剧情 CG 战术暂停卡 */}
      {encounter.status === 'paused_event' && encounter.pendingMidEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2.5 backdrop-blur-xs sm:p-4">
          <div className="wow-panel flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-xl border-2 border-amber-400/85 shadow-[0_0_45px_rgba(245,158,11,0.35)]">
            <div className="relative h-36 w-full shrink-0 overflow-hidden border-b border-amber-500/35 sm:h-44">
              <img
                src={getEventArtworkUrl(encounter.pendingMidEvent)}
                alt={encounter.pendingMidEvent.title}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0d1016] via-[#0d1016]/35 to-black/30" />
              <span className="absolute left-3 top-3 rounded-full border border-rose-400/70 bg-rose-950/90 px-2.5 py-0.5 text-[11px] font-black text-rose-100">
                ⏸ 战斗突发名场面 · 战术暂停
              </span>
              <h3 className="wow-text-outline absolute bottom-3 left-4 right-4 text-base font-black text-amber-200 sm:text-lg">
                {encounter.pendingMidEvent.title}
              </h3>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-3.5 sm:p-4">
              <p className="text-xs leading-relaxed text-stone-200">
                {encounter.pendingMidEvent.description}
              </p>
              <div className="mt-4 space-y-2">
                {encounter.pendingMidEvent.choices.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onAnswerMidEvent(c.id)}
                    className="w-full rounded-lg border border-amber-400/55 bg-amber-500/15 px-3.5 py-2.5 text-left text-xs font-bold text-amber-100 transition hover:border-amber-300 hover:bg-amber-500/30"
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
