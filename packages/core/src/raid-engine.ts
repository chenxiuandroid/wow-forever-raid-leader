import type {
  BossDef,
  ContentPack,
  EventDef,
  MechanicGuide,
  MechanicZoneType,
  MemberDef,
  RaidCommand,
  RaidDifficulty,
  SaveEnvelope,
} from '@wow-rl/shared';
import {
  evaluateSquadComposition,
  getBossOrDefault,
  getMemberEffectiveItemLevel,
  type SquadEvaluation,
} from './campaign.js';
import type { DamageMeterRow } from './meter.js';
import { resolveEffectiveMemberDef } from './gacha.js';
import { getCommanderOrigin } from './origins.js';
import { createPrng } from './prng.js';
import { RAID_DIFFICULTIES, computeCosmeticBonuses } from './stable.js';
import { computeTalentBonuses } from './talents.js';

export type RaidStatus =
  | 'countdown'
  | 'running'
  | 'paused_event'
  | 'paused_tutorial'
  | 'victory'
  | 'wipe';

export interface PendingMechanicTutorial {
  mechanicId: string;
  name: string;
  bossId: string;
  bossName: string;
  raidName: string;
  recommendedCommand: RaidCommand;
  warnText: string;
  guide: MechanicGuide;
  isManualReview: boolean;
  castActive: boolean;
}

export interface RaidUnitState {
  memberId: string;
  name: string;
  classId: string;
  className: string;
  colorHex: string;
  iconKey:
    | 'rogue'
    | 'warrior'
    | 'paladin'
    | 'warlock'
    | 'hunter'
    | 'shaman'
    | 'druid'
    | 'mage'
    | 'priest';
  role: MemberDef['primaryRole'];
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  alive: boolean;
  offline: boolean;
  offlineTimerSec: number;
  tankStacks: number;
  tilt: number;
  totalDamage: number;
  totalHealing: number;
  currentDps: number;
  baseDps: number;
  baseHps: number;
  skill: number;
  temper: number;
  hasTankBadge: boolean;
  hasLeaderCrown: boolean;
  isTargetTank: boolean;
  posX: number;
  posY: number;
  dangerAlertSec: number;
}

export interface ActiveMechanicState {
  id: string;
  name: string;
  zoneType: MechanicZoneType;
  recommendedCommand: RaidCommand;
  intervalSec: number;
  castDurationSec: number;
  nextTriggerSec: number;
  castingRemainingSec: number;
  countered: boolean;
  warnText: string;
  baseDamage: number;
  healsBossPercent: number;
  guide?: MechanicGuide;
}

export interface RaidFloatingText {
  id: string;
  x: number;
  y: number;
  text: string;
  tone: 'good' | 'bad' | 'boss' | 'heal';
  ttlSec: number;
}

export interface RaidChatMessage {
  id: string;
  timeSec: number;
  speaker: string;
  colorHex: string;
  channel: '指挥' | 'YY' | 'DBM' | '系统';
  text: string;
}

export interface RaidDeathRecord {
  timeSec: number;
  memberId: string;
  memberName: string;
  cause: string;
}

export interface RaidUnitBubble {
  memberId: string;
  text: string;
  ttlSec: number;
}

export interface RaidEncounterState {
  bossId: string;
  bossName: string;
  bossSubtitle: string;
  raidName: string;
  arenaStyle: BossDef['arenaStyle'];
  tacticsTip: string;
  victoryHpPct: number;
  victoryQuote: string;
  bossHp: number;
  bossMaxHp: number;
  enrageSec: number;
  elapsedSec: number;
  countdownSec: number;
  status: RaidStatus;
  rngState: number;
  members: RaidUnitState[];
  activeTankId: string | null;
  offTankId: string | null;
  mechanics: ActiveMechanicState[];
  commandCooldowns: Record<RaidCommand, number>;
  leaderVoice: number;
  voiceRegenScale: number;
  rallyHealScale: number;
  defensiveBuffSec: number;
  spreadBuffSec: number;
  bloodlustSec: number;
  bloodlustUsed: boolean;
  bloodlustDurationSec: number;
  bloodlustDpsMult: number;
  defensiveDurationSec: number;
  spotRescueBaseCdSec: number;
  skullBurstScale: number;
  executePhaseDpsBonus: number;
  beaconSec: number;
  beaconX: number;
  beaconY: number;
  skullMarkSec: number;
  skullMarkX: number;
  skullMarkY: number;
  spotRescueCdSec: number;
  rescueHaloMemberId: string | null;
  rescueHaloSec: number;
  legendaryHolderId: string | null;
  raidDifficulty: RaidDifficulty;
  equippedBannerLabel: string | null;
  equippedBannerColor: string | null;
  screenShakeSec: number;
  activeCallout: { command: RaidCommand; label: string; ttlSec: number } | null;
  floatingTexts: RaidFloatingText[];
  unitBubbles: RaidUnitBubble[];
  chatLog: RaidChatMessage[];
  pendingMidEvent: EventDef | null;
  midEventTriggered: boolean;
  triggeredMidEventIds: string[];
  coachModeEnabled: boolean;
  taughtMechanicIds: string[];
  pendingTutorial: PendingMechanicTutorial | null;
  unlockedCodexIds: string[];
  synergySummary: {
    dpsBonus: number;
    hpsBonus: number;
    mitigationBonus: number;
    tiltResistBonus: number;
    commandCdBonus: number;
  };
  metrics: {
    commandsIssued: number;
    commandsMatched: number;
    commandsMissed: number;
    deaths: number;
    deathLog: RaidDeathRecord[];
    bossHealedHp: number;
  };
}

export const RAID_COMMAND_SPECS: Record<
  RaidCommand,
  {
    keyHint: string;
    label: string;
    shortLabel: string;
    cooldownSec: number;
    voiceCost: number;
    shout: string;
  }
> = {
  CALL_TAUNT_SWAP: {
    keyHint: '1',
    label: '喊换T / 嘲讽接怪',
    shortLabel: '喊换T',
    cooldownSec: 7,
    voiceCost: 15,
    shout: '狗团：“副T立刻嘲讽接怪！主T退一步消层数！”',
  },
  CALL_SPREAD_MARK: {
    keyHint: '2',
    label: '标光柱 / 全员分散',
    shortLabel: '分散标光柱',
    cooldownSec: 8,
    voiceCost: 15,
    shout: '狗团：“看星星光柱！远程治疗8码分散，躲开红圈和飓风！”',
  },
  CALL_DEFENSIVE: {
    keyHint: '3',
    label: '喊压大减伤 / 盾墙',
    shortLabel: '压大减伤',
    cooldownSec: 10,
    voiceCost: 20,
    shout: '狗团：“坦克盾墙！牧师刷盾！全团糖红和减伤全部交出来！”',
  },
  CALL_INTERRUPT_FOCUS: {
    keyHint: '4',
    label: '喊打断链 / 秒图腾转火',
    shortLabel: '打断转火',
    cooldownSec: 8,
    voiceCost: 16,
    shout: '狗团：“盗贼法师打断链盯死！火图腾和小怪第一时间集火秒掉！”',
  },
  CALL_RALLY_CALM: {
    keyHint: '5',
    label: '稳心态 / 过不了我包修',
    shortLabel: '安抚稳军心',
    cooldownSec: 12,
    voiceCost: 18,
    shout: '狗团：“别慌别红温！治疗深呼吸，这把过不了今晚修理费我包了！”',
  },
  CALL_BLOODLUST: {
    keyHint: '6',
    label: '🔥 全团嗜血 / 英勇爆发',
    shortLabel: '嗜血爆发',
    cooldownSec: 999,
    voiceCost: 0,
    shout: '狗团：“萨满开嗜血！！爆发药水磕满，12秒全团给我把 Boss 轰穿！”',
  },
};

function computeUnitPosition(
  role: MemberDef['primaryRole'],
  indexInRole: number,
  totalInRole: number,
): { x: number; y: number } {
  const spread = totalInRole > 1 ? indexInRole / (totalInRole - 1) - 0.5 : 0;
  switch (role) {
    case 'tank':
      return { x: 240 + spread * 78, y: 66 };
    case 'melee':
      return { x: 240 + spread * 108, y: 150 + (indexInRole % 2) * 10 };
    case 'ranged':
      return {
        x: indexInRole % 2 === 0 ? 96 + (indexInRole % 3) * 18 : 384 - (indexInRole % 3) * 18,
        y: 120 + spread * 66,
      };
    case 'healer':
      return { x: 240 + spread * 180, y: 194 };
  }
}

export function createRaidEncounter(
  save: SaveEnvelope,
  pack: ContentPack,
  options?: { seedOffset?: number; skipCountdown?: boolean },
): RaidEncounterState {
  const boss = getBossOrDefault(pack, save.campaign.selectedBossId);
  const origin = getCommanderOrigin(save.campaign.commanderOriginId);
  const tb = computeTalentBonuses(save);
  const cb = computeCosmeticBonuses(save);
  const diffSpec = RAID_DIFFICULTIES[save.campaign.raidDifficulty ?? 'standard'];
  const scaledBossMaxHp = Math.round(boss.maxHp * diffSpec.bossHpMult);
  const scaledEnrageSec = Math.round(boss.enrageSec * diffSpec.enrageMult);
  const evalInfo: SquadEvaluation = evaluateSquadComposition(
    pack,
    save.campaign.activeRosterIds,
    boss.id,
    save.campaign.prepBuffs,
    save,
  );

  const classById = new Map(pack.classes.map((c) => [c.id, c]));
  const traitById = new Map(pack.traits.map((t) => [t.id, t]));
  const memberById = new Map(pack.members.map((m) => [m.id, m]));

  const rng = createPrng(
    (save.campaign.rngState + save.campaign.week * 521 + (options?.seedOffset ?? 0)) >>> 0,
  );

  const selectedMembers = save.campaign.activeRosterIds
    .map((id) => memberById.get(id))
    .filter((m): m is MemberDef => Boolean(m))
    .map((m) => resolveEffectiveMemberDef(m, save));

  const roleGroups: Record<MemberDef['primaryRole'], MemberDef[]> = {
    tank: [],
    healer: [],
    melee: [],
    ranged: [],
  };
  for (const m of selectedMembers) {
    roleGroups[m.primaryRole].push(m);
  }

  const hasDedicatedTank = selectedMembers.some((m) => m.primaryRole === 'tank');
  const flexTankId = hasDedicatedTank
    ? null
    : (selectedMembers.find((m) => m.secondaryRole === 'tank')?.id ??
      selectedMembers.find(
        (m) => m.classId === 'warrior' || m.classId === 'paladin' || m.classId === 'druid',
      )?.id ??
      null);
  const hasDedicatedHealer = selectedMembers.some((m) => m.primaryRole === 'healer');
  const flexHealerId = hasDedicatedHealer
    ? null
    : (selectedMembers.find((m) => m.secondaryRole === 'healer')?.id ?? null);

  const members: RaidUnitState[] = selectedMembers.map((m) => {
    const cls = classById.get(m.classId)!;
    const actingTank = m.primaryRole === 'tank' || m.id === flexTankId;
    const actingHealer = m.primaryRole === 'healer' || m.id === flexHealerId;
    const roleList = roleGroups[m.primaryRole];
    const idx = roleList.findIndex((x) => x.id === m.id);
    const pos = computeUnitPosition(
      actingTank ? 'tank' : m.primaryRole,
      Math.max(0, idx),
      Math.max(1, roleList.length),
    );

    let dpsMod = 0;
    let hpsMod = 0;
    for (const tid of m.traitIds) {
      const tr = traitById.get(tid);
      if (tr) {
        dpsMod += tr.dpsMod;
        hpsMod += tr.hpsMod;
      }
    }

    const effectiveIlvl = getMemberEffectiveItemLevel(m, save, pack);
    const gearPieces = (save.campaign.memberGear[m.id] ?? []).length;
    const gearBonus =
      Math.max(0, (effectiveIlvl - m.itemLevel) * 0.018) +
      gearPieces * tb.extraGearDpsPerPiece;
    const bondVal = save.campaign.rosterBond[m.id] ?? 55;
    const bondBonus = bondVal >= 80 ? 0.05 : bondVal >= 65 ? 0.02 : 0;

    const isLegendaryHolder =
      save.campaign.legendaryStage === 4 &&
      save.campaign.legendaryHolderId === m.id;
    const legendarySelfMult = isLegendaryHolder ? 1.2 : 1;
    const starLvl = save.campaign.memberStars?.[m.id] ?? 1;
    const trainLvl = save.campaign.memberTraining?.[m.id] ?? 0;
    const growthMult = (1 + Math.max(0, starLvl - 1) * 0.04) * (1 + trainLvl * 0.08);

    const hpMultiplier = m.primaryRole === 'tank' ? 1.55 : actingTank ? 1.48 : 1;
    const maxHp = Math.round(cls.baseHp * hpMultiplier * (1 + (effectiveIlvl - 60) * 0.016));
    const rawDps =
      m.primaryRole === 'healer'
        ? Math.max(45, m.referenceDps * 0.5 * legendarySelfMult * growthMult)
        : Math.max(
            180,
            m.referenceDps *
              (actingHealer ? 0.65 : actingTank && m.primaryRole !== 'tank' ? 0.82 : 1) *
              (1 + dpsMod * 0.4 + gearBonus + bondBonus) *
              legendarySelfMult *
              growthMult,
          );
    const rawHps =
      actingHealer
        ? Math.round(
            (cls.baseHps || 560) *
              (m.primaryRole === 'healer' ? 1 : 0.88) *
              (0.85 + m.skill / 220) *
              (1 + hpsMod + gearBonus + bondBonus) *
              legendarySelfMult *
              growthMult,
          )
        : m.secondaryRole === 'healer'
          ? Math.round(90 * legendarySelfMult * growthMult)
          : 0;

    return {
      memberId: m.id,
      name: m.name,
      classId: m.classId,
      className: cls.name,
      colorHex: cls.colorHex,
      iconKey: cls.iconKey,
      role: actingTank ? 'tank' : actingHealer ? 'healer' : m.primaryRole,
      hp: maxHp,
      maxHp,
      mp: 100,
      maxMp: 100,
      alive: true,
      offline: false,
      offlineTimerSec: 0,
      tankStacks: 0,
      tilt: Math.max(0, 22 - Math.round(save.campaign.resources.cohesion * 0.2)),
      totalDamage: 0,
      totalHealing: 0,
      currentDps: 0,
      baseDps: rawDps,
      baseHps: rawHps,
      skill: m.skill,
      temper: m.temper,
      hasTankBadge: m.hasTankBadge || actingTank,
      hasLeaderCrown: m.hasLeaderCrown,
      isTargetTank: false,
      posX: pos.x,
      posY: pos.y,
      dangerAlertSec: 0,
    };
  });

  const tanks = members.filter((u) => u.role === 'tank');
  const fallbackTanks = members.filter(
    (u) => u.role !== 'tank' && (u.classId === 'warrior' || u.classId === 'paladin' || u.classId === 'druid'),
  );
  const activeTank = tanks[0] ?? fallbackTanks[0] ?? members[0] ?? null;
  const offTank =
    tanks[1] ??
    fallbackTanks.find((u) => u.memberId !== activeTank?.memberId) ??
    members.find((u) => u.memberId !== activeTank?.memberId) ??
    null;

  if (activeTank) {
    activeTank.isTargetTank = true;
  }

  // 错开各机制初始倒计时，营造紧张清晰的 DBM 节奏
  const mechanics: ActiveMechanicState[] = boss.mechanics.map((m, idx) => ({
    id: m.id,
    name: m.name,
    zoneType: m.zoneType,
    recommendedCommand: m.recommendedCommand,
    intervalSec: m.intervalSec,
    castDurationSec: m.castSec,
    nextTriggerSec: 6.5 + idx * 5.2,
    castingRemainingSec: 0,
    countered: false,
    warnText: m.warnText,
    baseDamage: Math.round(m.baseDamage * diffSpec.bossDamageMult),
    healsBossPercent: m.healsBossPercent ?? 0,
    guide: m.guide,
  }));

  return {
    bossId: boss.id,
    bossName: boss.name,
    bossSubtitle: boss.subtitle,
    raidName: boss.raidName,
    arenaStyle: boss.arenaStyle,
    tacticsTip: boss.tacticsTip ?? '',
    victoryHpPct: boss.victoryHpPct ?? 0,
    victoryQuote: boss.victoryQuote ?? '',
    bossHp: scaledBossMaxHp,
    bossMaxHp: scaledBossMaxHp,
    enrageSec: scaledEnrageSec,
    elapsedSec: 0,
    countdownSec: options?.skipCountdown ? 0 : 3.0,
    status: options?.skipCountdown ? 'running' : 'countdown',
    rngState: rng.getState(),
    members,
    activeTankId: activeTank?.memberId ?? null,
    offTankId: offTank?.memberId ?? null,
    mechanics,
    commandCooldowns: {
      CALL_TAUNT_SWAP: 0,
      CALL_SPREAD_MARK: 0,
      CALL_DEFENSIVE: 0,
      CALL_INTERRUPT_FOCUS: 0,
      CALL_RALLY_CALM: 0,
      CALL_BLOODLUST: 0,
    },
    leaderVoice: 100,
    voiceRegenScale: 1 + origin.combatBonuses.voiceRegenBonus + tb.voiceRegenBonus,
    rallyHealScale: origin.combatBonuses.rallyHealScale,
    defensiveBuffSec: 0,
    spreadBuffSec: 0,
    bloodlustSec: 0,
    bloodlustUsed: false,
    bloodlustDurationSec: tb.bloodlustDurationSec,
    bloodlustDpsMult: tb.bloodlustDpsMult,
    defensiveDurationSec: 6.5 + tb.defensiveExtraSec,
    spotRescueBaseCdSec: tb.spotRescueCdSec,
    skullBurstScale: tb.skullBurstScale,
    executePhaseDpsBonus: tb.executePhaseDpsBonus,
    beaconSec: 0,
    beaconX: 375,
    beaconY: 82,
    skullMarkSec: 0,
    skullMarkX: 240,
    skullMarkY: 108,
    spotRescueCdSec: 0,
    rescueHaloMemberId: null,
    rescueHaloSec: 0,
    legendaryHolderId:
      save.campaign.legendaryStage === 4 ? save.campaign.legendaryHolderId : null,
    raidDifficulty: diffSpec.id,
    equippedBannerLabel: cb.equippedBanner?.shortLabel ?? null,
    equippedBannerColor: cb.equippedBanner?.accentHex ?? null,
    screenShakeSec: 0,
    activeCallout: null,
    floatingTexts: [],
    unitBubbles: [],
    chatLog: [
      {
        id: 'pull-start',
        timeSec: 0,
        speaker: 'DBM 倒数',
        colorHex: '#f59e0b',
        channel: 'DBM',
        text: options?.skipCountdown
          ? `战斗开始！全团集火 ${boss.name}！`
          : `/dbm pull 3 — 3、2、1 偷药水！主T ${activeTank?.name ?? '战士'} 准备接怪！`,
      },
    ],
    pendingMidEvent: null,
    midEventTriggered: false,
    triggeredMidEventIds: [...save.campaign.triggeredEventIds],
    coachModeEnabled: save.campaign.coachModeEnabled ?? true,
    taughtMechanicIds: [...(save.campaign.taughtMechanicIds ?? [])],
    pendingTutorial: null,
    unlockedCodexIds: [],
    synergySummary: {
      dpsBonus:
        evalInfo.totalDpsBonus +
        origin.combatBonuses.dpsBonus +
        tb.raidDpsBonus +
        cb.dpsBonus +
        (diffSpec.playerDpsMult - 1),
      hpsBonus:
        evalInfo.totalHpsBonus +
        origin.combatBonuses.hpsBonus +
        cb.hpsBonus +
        (save.campaign.legendaryStage === 4 && save.campaign.legendaryHolderId ? 0.14 : 0),
      mitigationBonus:
        evalInfo.totalMitigationBonus +
        origin.combatBonuses.mitigationBonus +
        cb.mitigationBonus,
      tiltResistBonus: evalInfo.totalTiltResistBonus,
      commandCdBonus: Math.min(
        0.48,
        evalInfo.totalCommandCdBonus +
          origin.combatBonuses.commandCdBonus +
          tb.commandCdBonus +
          cb.commandCdBonus,
      ),
    },
    metrics: {
      commandsIssued: 0,
      commandsMatched: 0,
      commandsMissed: 0,
      deaths: 0,
      deathLog: [],
      bossHealedHp: 0,
    },
  };
}

let chatLogSeq = 0;

function pushChat(
  log: RaidChatMessage[],
  timeSec: number,
  speaker: string,
  colorHex: string,
  channel: RaidChatMessage['channel'],
  text: string,
): void {
  chatLogSeq += 1;
  log.unshift({
    id: `c-${chatLogSeq}-${Math.round(timeSec * 10)}-${speaker.slice(0, 2)}`,
    timeSec: Number(timeSec.toFixed(1)),
    speaker,
    colorHex,
    channel,
    text,
  });
  if (log.length > 36) {
    log.length = 36;
  }
}

function pushFloat(
  floats: RaidFloatingText[],
  x: number,
  y: number,
  text: string,
  tone: RaidFloatingText['tone'],
): void {
  floats.push({
    id: `f-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    x,
    y,
    text,
    tone,
    ttlSec: 1.9,
  });
  if (floats.length > 14) {
    floats.shift();
  }
}

function cloneEncounter(state: RaidEncounterState): RaidEncounterState {
  return {
    ...state,
    members: state.members.map((u) => ({ ...u })),
    mechanics: state.mechanics.map((m) => ({ ...m })),
    commandCooldowns: { ...state.commandCooldowns },
    activeCallout: state.activeCallout ? { ...state.activeCallout } : null,
    floatingTexts: state.floatingTexts.map((f) => ({ ...f })),
    unitBubbles: state.unitBubbles.map((b) => ({ ...b })),
    chatLog: state.chatLog.slice(),
    triggeredMidEventIds: state.triggeredMidEventIds.slice(),
    taughtMechanicIds: state.taughtMechanicIds.slice(),
    unlockedCodexIds: state.unlockedCodexIds.slice(),
    metrics: {
      ...state.metrics,
      deathLog: state.metrics.deathLog.slice(),
    },
  };
}

/**
 * 玩家直接点击 60FPS 战场画布插入世界光柱（★），引导远程/治疗向光柱安全区靠拢并可实时化解分散类机制！
 */
export function placeWorldBeacon(
  state: RaidEncounterState,
  x: number,
  y: number,
): RaidEncounterState {
  if (state.status !== 'running') return state;
  const clampedX = Math.max(46, Math.min(434, Math.round(x)));
  const clampedY = Math.max(36, Math.min(204, Math.round(y)));
  let next = cloneEncounter(state);
  next.beaconX = clampedX;
  next.beaconY = clampedY;
  next.beaconSec = 6.5;
  next.spreadBuffSec = Math.max(next.spreadBuffSec, 4.5);

  // 让远程与治疗朝光柱周围轻微散开走位
  const ranged = next.members.filter(
    (u) => u.alive && (u.role === 'ranged' || u.role === 'healer'),
  );
  ranged.forEach((u, idx) => {
    const angle = (idx / Math.max(1, ranged.length)) * Math.PI * 2;
    const dist = 26 + (idx % 2) * 18;
    u.posX = Math.max(42, Math.min(438, Math.round(clampedX + Math.cos(angle) * dist)));
    u.posY = Math.max(40, Math.min(206, Math.round(clampedY + Math.sin(angle) * dist * 0.72)));
  });

  pushFloat(next.floatingTexts, clampedX, clampedY - 14, '★ 狗团世界光柱！', 'good');

  // 若正好在读条分散/飓风技能，插光柱直接顺带化解
  let counteredSpread = false;
  for (const mech of next.mechanics) {
    if (
      mech.castingRemainingSec > 0 &&
      !mech.countered &&
      mech.recommendedCommand === 'CALL_SPREAD_MARK'
    ) {
      mech.countered = true;
      counteredSpread = true;
      next.metrics.commandsIssued += 1;
      next.metrics.commandsMatched += 1;
      pushChat(
        next.chatLog,
        next.elapsedSec,
        '狗团',
        '#fbbf24',
        '指挥',
        `★ 战场光柱已标！远程快往光柱点分散，完美躲开【${mech.name}】！`,
      );
    }
  }

  if (!counteredSpread) {
    const latest = next.chatLog[0];
    if (!latest || !latest.text.startsWith('★ 世界光柱') || next.elapsedSec - latest.timeSec >= 2) {
      pushChat(
        next.chatLog,
        next.elapsedSec,
        '狗团',
        '#fbbf24',
        '指挥',
        '★ 世界光柱已插！远程与治疗往星星光柱安全区靠拢！',
      );
    }
  }

  return next;
}

/**
 * 玩家直接点击 60FPS 战场上的图腾/小怪/危急目标挂上魔兽经典 💀 骷髅集火标！
 */
export function placeSkullMark(
  state: RaidEncounterState,
  x: number,
  y: number,
): RaidEncounterState {
  if (state.status !== 'running') return state;
  const next = cloneEncounter(state);
  next.skullMarkX = Math.max(46, Math.min(434, Math.round(x)));
  next.skullMarkY = Math.max(36, Math.min(204, Math.round(y)));
  next.skullMarkSec = 6.0;
  next.screenShakeSec = Math.max(next.screenShakeSec, 0.22);

  if (!next.unlockedCodexIds.includes('codex_raid_skull_micro')) {
    next.unlockedCodexIds.push('codex_raid_skull_micro');
  }

  let counteredFocus = false;
  for (const mech of next.mechanics) {
    if (
      mech.castingRemainingSec > 0 &&
      !mech.countered &&
      mech.recommendedCommand === 'CALL_INTERRUPT_FOCUS'
    ) {
      mech.countered = true;
      counteredFocus = true;
      next.metrics.commandsIssued += 1;
      next.metrics.commandsMatched += 1;
      const burstDmg = Math.round(next.bossMaxHp * 0.022 * next.skullBurstScale);
      next.bossHp = Math.max(0, next.bossHp - burstDmg);
      pushFloat(
        next.floatingTexts,
        next.skullMarkX,
        next.skullMarkY - 14,
        `💀 集火秒杀 -${Math.round(burstDmg / 1000)}k!`,
        'good',
      );
      pushChat(
        next.chatLog,
        next.elapsedSec,
        '狗团',
        '#fbbf24',
        '指挥',
        `💀 骷髅标已挂！全团瞬间集火化解【${mech.name}】！`,
      );
    }
  }

  if (!counteredFocus) {
    const burstDmg = Math.round(next.bossMaxHp * 0.01);
    next.bossHp = Math.max(0, next.bossHp - burstDmg);
    pushFloat(next.floatingTexts, next.skullMarkX, next.skullMarkY - 14, '💀 骷髅集火标!', 'good');
    pushChat(
      next.chatLog,
      next.elapsedSec,
      '狗团',
      '#fbbf24',
      '指挥',
      '💀 骷髅集火标已挂！DPS 全员转火集火！',
    );
  }

  return next;
}

/**
 * 玩家点击残血或红温队友头像/团队框架，触发 8 秒冷却的「狗团点名救场（圣疗/保护）」！
 */
export function spotRescueMember(
  state: RaidEncounterState,
  memberId: string,
): RaidEncounterState {
  if (state.status !== 'running' || state.spotRescueCdSec > 0.05) return state;
  const next = cloneEncounter(state);
  const unit = next.members.find((u) => u.memberId === memberId && u.alive);
  if (!unit) return state;

  next.spotRescueCdSec = next.spotRescueBaseCdSec;
  next.rescueHaloMemberId = unit.memberId;
  next.rescueHaloSec = 3.2;
  const healAmt = Math.round(unit.maxHp * 0.28);
  unit.hp = Math.min(unit.maxHp, unit.hp + healAmt);
  unit.tilt = Math.max(0, unit.tilt - 22);
  unit.dangerAlertSec = 0;

  if (!next.unlockedCodexIds.includes('codex_raid_skull_micro')) {
    next.unlockedCodexIds.push('codex_raid_skull_micro');
  }

  pushFloat(next.floatingTexts, unit.posX, unit.posY - 12, `✨ 圣疗救场 +${healAmt}`, 'heal');
  pushChat(
    next.chatLog,
    next.elapsedSec,
    '狗团',
    '#4ade80',
    '指挥',
    `✨ 点名救场！快给 ${unit.name} 套盾抬满血线，稳住别慌！`,
  );

  return next;
}

export function issueRaidCommand(
  state: RaidEncounterState,
  command: RaidCommand,
): RaidEncounterState {
  if (state.status !== 'running') return state;
  if (command === 'CALL_BLOODLUST' && state.bloodlustUsed) return state;
  const spec = RAID_COMMAND_SPECS[command];
  if (state.commandCooldowns[command] > 0.05) return state;
  if (state.leaderVoice < spec.voiceCost) return state;

  const next = cloneEncounter(state);
  const cdScale = 1 - next.synergySummary.commandCdBonus;
  next.commandCooldowns[command] = Number((spec.cooldownSec * cdScale).toFixed(2));
  next.leaderVoice = Math.max(0, next.leaderVoice - spec.voiceCost);
  next.metrics.commandsIssued += 1;
  next.activeCallout = { command, label: spec.shortLabel, ttlSec: 2.6 };

  pushChat(next.chatLog, next.elapsedSec, '狗团', '#fbbf24', '指挥', spec.shout);

  let matchedAny = false;
  for (const mech of next.mechanics) {
    if (
      mech.castingRemainingSec > 0 &&
      !mech.countered &&
      mech.recommendedCommand === command
    ) {
      mech.countered = true;
      matchedAny = true;
      next.metrics.commandsMatched += 1;
      pushFloat(next.floatingTexts, 240, 88, `完美应对：${mech.name}！`, 'good');
      pushChat(
        next.chatLog,
        next.elapsedSec,
        '团队反馈',
        '#4ade80',
        '系统',
        `指挥精准！成功化解【${mech.name}】，全团士气大振！`,
      );
    }
  }

  switch (command) {
    case 'CALL_TAUNT_SWAP': {
      const aliveTanks = next.members.filter(
        (u) => u.alive && !u.offline && u.memberId !== next.activeTankId,
      );
      const preferredOff =
        aliveTanks.find((u) => u.memberId === next.offTankId) ??
        aliveTanks.find((u) => u.role === 'tank') ??
        aliveTanks.find((u) => u.classId === 'warrior' || u.classId === 'paladin' || u.classId === 'druid');

      if (preferredOff) {
        const prev = next.members.find((u) => u.memberId === next.activeTankId);
        if (prev) {
          prev.isTargetTank = false;
          prev.tankStacks = Math.max(0, prev.tankStacks - 2);
        }
        next.offTankId = prev?.memberId ?? next.offTankId;
        next.activeTankId = preferredOff.memberId;
        preferredOff.isTargetTank = true;
        preferredOff.tankStacks = 0;
        pushFloat(next.floatingTexts, preferredOff.posX, preferredOff.posY - 12, '嘲讽换T!', 'good');
      }
      break;
    }
    case 'CALL_SPREAD_MARK': {
      next.spreadBuffSec = 6.5;
      next.beaconSec = 5.5;
      pushFloat(next.floatingTexts, 365, 92, '★ 分散光柱就位', 'good');
      break;
    }
    case 'CALL_DEFENSIVE': {
      next.defensiveBuffSec = next.defensiveDurationSec;
      pushFloat(next.floatingTexts, 240, 62, '盾墙 & 团队大减伤!', 'good');
      break;
    }
    case 'CALL_INTERRUPT_FOCUS': {
      // 立即对当前引导/图腾机制产生额外压血奖励
      const burstDmg = Math.round(next.bossMaxHp * 0.014);
      next.bossHp = Math.max(0, next.bossHp - burstDmg);
      pushFloat(next.floatingTexts, 240, 118, `集火爆发 -${Math.round(burstDmg / 1000)}k`, 'good');
      break;
    }
    case 'CALL_RALLY_CALM': {
      let revivedOffline = false;
      for (const u of next.members) {
        if (!u.alive) continue;
        u.tilt = Math.max(0, u.tilt - Math.round(28 * next.rallyHealScale));
        u.hp = Math.min(
          u.maxHp,
          u.hp + Math.round(u.maxHp * 0.14 * next.rallyHealScale),
        );
        if (u.offline) {
          u.offline = false;
          u.offlineTimerSec = 0;
          revivedOffline = true;
        }
      }
      pushFloat(next.floatingTexts, 240, 148, '士气拉满！红温大幅下降', 'heal');
      if (revivedOffline) {
        pushChat(
          next.chatLog,
          next.elapsedSec,
          'YY 语音',
          '#38bdf8',
          'YY',
          '离线队友听见狗团开麦包修瞬间重连上线！',
        );
      }
      break;
    }
    case 'CALL_BLOODLUST': {
      next.bloodlustUsed = true;
      next.bloodlustSec = next.bloodlustDurationSec;
      next.screenShakeSec = 0.55;
      if (!next.unlockedCodexIds.includes('codex_raid_bloodlust_rush')) {
        next.unlockedCodexIds.push('codex_raid_bloodlust_rush');
      }
      for (const u of next.members) {
        if (u.alive) u.tilt = Math.max(0, u.tilt - 18);
      }
      const pct = Math.round((next.bloodlustDpsMult - 1) * 100);
      pushFloat(next.floatingTexts, 240, 82, `🔥 全团嗜血 / 英勇爆发！急速 +${pct}%！`, 'boss');
      break;
    }
  }

  if (!matchedAny && command !== 'CALL_RALLY_CALM') {
    for (const u of next.members) {
      if (u.alive) u.tilt = Math.max(0, u.tilt - 4);
    }
  }

  return next;
}

export function resolveMidRaidEventChoice(
  state: RaidEncounterState,
  choiceId: string,
): { state: RaidEncounterState; unlockedCodexIds: string[]; effectSummary: string } {
  if (state.status !== 'paused_event' || !state.pendingMidEvent) {
    return { state, unlockedCodexIds: [], effectSummary: '' };
  }

  const next = cloneEncounter(state);
  const ev = next.pendingMidEvent!;
  const choice = ev.choices.find((c) => c.id === choiceId) ?? ev.choices[0]!;

  if (choice.unlockCodexId && !next.unlockedCodexIds.includes(choice.unlockCodexId)) {
    next.unlockedCodexIds.push(choice.unlockCodexId);
  }

  // 把事件抉择实时转化为战局增益/风险
  const isWarm = ev.tone === 'heartwarming' || (choice.effects.cohesion ?? 0) >= 10;
  for (const u of next.members) {
    if (!u.alive) continue;
    if (isWarm) {
      u.tilt = Math.max(0, u.tilt - 24);
      u.hp = Math.min(u.maxHp, u.hp + Math.round(u.maxHp * 0.22));
    } else {
      u.hp = Math.max(Math.round(u.maxHp * 0.25), u.hp - Math.round(u.maxHp * 0.12));
    }
  }

  if (choice.id === 'burn_boss' || choice.id === 'praise_clutch_mvp') {
    const bonusDmg = Math.round(next.bossMaxHp * 0.05);
    next.bossHp = Math.max(1, next.bossHp - bonusDmg);
    pushFloat(next.floatingTexts, 240, 112, `全团爆发 -${Math.round(bonusDmg / 1000)}k!`, 'good');
  }

  if (ev.id === 'ev_mid_raid_offline_midfight') {
    const beiduofen = next.members.find((m) => m.memberId === 'mem_beiduofen');
    if (beiduofen && beiduofen.alive) {
      beiduofen.offline = true;
      beiduofen.offlineTimerSec = 10;
    }
  }

  pushChat(
    next.chatLog,
    next.elapsedSec,
    '突发事件',
    '#fbbf24',
    '系统',
    `【${ev.title}】${choice.resultText}`,
  );

  next.pendingMidEvent = null;
  next.status = 'running';

  return {
    state: next,
    unlockedCodexIds: choice.unlockCodexId ? [choice.unlockCodexId] : [],
    effectSummary: choice.resultText,
  };
}

/**
 * 战中点击顶部任意 DBM 机制倒计时卡片，随时战术暂停打开该技能的完整教学黑板
 */
export function openMechanicGuideReview(
  state: RaidEncounterState,
  mechanicId: string,
): RaidEncounterState {
  if (state.status !== 'running') return state;
  const mech = state.mechanics.find((m) => m.id === mechanicId);
  if (!mech?.guide) return state;
  const next = cloneEncounter(state);
  next.status = 'paused_tutorial';
  next.pendingTutorial = {
    mechanicId: mech.id,
    name: mech.name,
    bossId: next.bossId,
    bossName: next.bossName,
    raidName: next.raidName,
    recommendedCommand: mech.recommendedCommand,
    warnText: mech.warnText,
    guide: mech.guide,
    isManualReview: true,
    castActive: mech.castingRemainingSec > 0 && !mech.countered,
  };
  return next;
}

/**
 * 玩家读完关键技能机制教学黑板后继续战斗（可选一键立即喊出正确指挥宏形成肌肉记忆！）
 */
export function acknowledgeMechanicTutorial(
  state: RaidEncounterState,
  autoExecuteRecommended: boolean,
): { state: RaidEncounterState; newlyTaughtId: string | null; unlockedCodexIds: string[] } {
  if (state.status !== 'paused_tutorial' || !state.pendingTutorial) {
    return { state, newlyTaughtId: null, unlockedCodexIds: [] };
  }
  const tut = state.pendingTutorial;
  const next = cloneEncounter(state);
  next.pendingTutorial = null;
  next.status = 'running';

  if (!next.taughtMechanicIds.includes(tut.mechanicId)) {
    next.taughtMechanicIds.push(tut.mechanicId);
  }
  const unlockedCodexIds: string[] = [];
  if (!next.unlockedCodexIds.includes('codex_raid_coach_graduate')) {
    next.unlockedCodexIds.push('codex_raid_coach_graduate');
    unlockedCodexIds.push('codex_raid_coach_graduate');
  }

  let finalState = next;
  if (autoExecuteRecommended && tut.castActive) {
    const cmdSpec = RAID_COMMAND_SPECS[tut.recommendedCommand];
    if (next.commandCooldowns[tut.recommendedCommand] > 0) {
      next.commandCooldowns[tut.recommendedCommand] = 0;
    }
    if (next.leaderVoice < cmdSpec.voiceCost) {
      next.leaderVoice = cmdSpec.voiceCost;
    }
    finalState = issueRaidCommand(next, tut.recommendedCommand);
  }
  return {
    state: finalState,
    newlyTaughtId: tut.mechanicId,
    unlockedCodexIds,
  };
}

export function toggleEncounterCoachMode(
  state: RaidEncounterState,
  enabled: boolean,
): RaidEncounterState {
  const next = cloneEncounter(state);
  next.coachModeEnabled = enabled;
  return next;
}

/**
 * 确定性 100ms 步进函数（可由前端定时循环或无头蒙特卡洛测试调用）
 */
export function stepRaidEncounter(
  state: RaidEncounterState,
  dtSec: number,
  pack: ContentPack,
  options?: { disableMidEvents?: boolean },
): RaidEncounterState {
  if (
    state.status === 'victory' ||
    state.status === 'wipe' ||
    state.status === 'paused_event' ||
    state.status === 'paused_tutorial'
  ) {
    return state;
  }

  const next = cloneEncounter(state);
  const rng = createPrng(next.rngState);

  // 处理 DBM 开怪倒数
  if (next.status === 'countdown') {
    next.countdownSec = Math.max(0, next.countdownSec - dtSec);
    if (next.countdownSec <= 0) {
      next.status = 'running';
      pushChat(
        next.chatLog,
        0,
        '狗团',
        '#fbbf24',
        '指挥',
        `开怪！！全团爆发压 ${next.bossName}！注意听我喊技能！`,
      );
    }
    next.rngState = rng.getState();
    return next;
  }

  next.elapsedSec = Number((next.elapsedSec + dtSec).toFixed(2));

  // 冷却、Buff、嗓子恢复与飘字衰减
  next.leaderVoice = Math.min(100, next.leaderVoice + dtSec * 8.2 * next.voiceRegenScale);
  next.defensiveBuffSec = Math.max(0, next.defensiveBuffSec - dtSec);
  next.spreadBuffSec = Math.max(0, next.spreadBuffSec - dtSec);
  next.bloodlustSec = Math.max(0, next.bloodlustSec - dtSec);
  next.beaconSec = Math.max(0, next.beaconSec - dtSec);
  next.skullMarkSec = Math.max(0, next.skullMarkSec - dtSec);
  next.spotRescueCdSec = Math.max(0, next.spotRescueCdSec - dtSec);
  next.rescueHaloSec = Math.max(0, next.rescueHaloSec - dtSec);
  if (next.rescueHaloSec <= 0) next.rescueHaloMemberId = null;
  next.screenShakeSec = Math.max(0, next.screenShakeSec - dtSec);
  if (next.activeCallout) {
    next.activeCallout.ttlSec -= dtSec;
    if (next.activeCallout.ttlSec <= 0) next.activeCallout = null;
  }
  for (const key of Object.keys(next.commandCooldowns) as RaidCommand[]) {
    next.commandCooldowns[key] = Math.max(0, next.commandCooldowns[key] - dtSec);
  }
  for (const ft of next.floatingTexts) {
    ft.ttlSec -= dtSec;
  }
  next.floatingTexts = next.floatingTexts.filter((ft) => ft.ttlSec > 0);
  for (const b of next.unitBubbles) {
    b.ttlSec -= dtSec;
  }
  next.unitBubbles = next.unitBubbles.filter((b) => b.ttlSec > 0);

  // 每隔约 4.5 秒随机让一名存活团员在战场上头顶冒出简短趣味吐槽气泡
  if (next.unitBubbles.length < 2 && rng.next() < dtSec * 0.28) {
    const speaker = rng.pick(next.members.filter((u) => u.alive && !u.offline));
    if (speaker) {
      const def = pack.members.find((m) => m.id === speaker.memberId);
      const shortQuote = def
        ? (rng.pick(def.yyQuotes).split('\n')[0] ?? '').slice(0, 22)
        : '狗团稳住！';
      next.unitBubbles.push({
        memberId: speaker.memberId,
        text: shortQuote,
        ttlSec: 3.0,
      });
    }
  }

  // 更新离线恢复与危险圈倒计时
  for (const u of next.members) {
    if (u.dangerAlertSec > 0) u.dangerAlertSec = Math.max(0, u.dangerAlertSec - dtSec);
    if (u.offline && u.offlineTimerSec > 0) {
      u.offlineTimerSec = Math.max(0, u.offlineTimerSec - dtSec);
      if (u.offlineTimerSec <= 0) {
        u.offline = false;
        pushChat(next.chatLog, next.elapsedSec, u.name, u.colorHex, 'YY', '狗团我重连回来了！');
      }
    }
  }

  const aliveUnits = next.members.filter((u) => u.alive);
  if (aliveUnits.length === 0) {
    next.status = 'wipe';
    next.rngState = rng.getState();
    return next;
  }

  // 1. 团员输出与治疗结算
  let totalTickDmg = 0;
  let totalTickHeal = 0;
  const elapsedSafe = Math.max(1, next.elapsedSec);

  for (const u of aliveUnits) {
    if (u.offline) {
      u.currentDps = 0;
      continue;
    }
    const tiltPenalty = u.tilt >= 80 ? 0.78 : u.tilt >= 50 ? 0.92 : 1.0;
    const lustDpsMult = next.bloodlustSec > 0 ? next.bloodlustDpsMult : 1.0;
    const executeMult =
      next.bossHp / Math.max(1, next.bossMaxHp) <= 0.28 ? 1 + next.executePhaseDpsBonus : 1.0;
    const lustHpsMult = next.bloodlustSec > 0 ? 1.25 : 1.0;
    const variance = 0.88 + rng.next() * 0.24;
    const effectiveDps =
      u.baseDps *
      (1 + next.synergySummary.dpsBonus) *
      lustDpsMult *
      executeMult *
      tiltPenalty *
      variance;
    const tickDmg = effectiveDps * dtSec;
    u.totalDamage += tickDmg;
    u.currentDps = Math.round(u.totalDamage / elapsedSafe);
    totalTickDmg += tickDmg;

    if (u.baseHps > 0) {
      const effectiveHps =
        u.baseHps *
        (1 + next.synergySummary.hpsBonus) *
        lustHpsMult *
        tiltPenalty *
        (0.9 + rng.next() * 0.2);
      const tickHeal = effectiveHps * dtSec;
      u.totalHealing += tickHeal;
      totalTickHeal += tickHeal;
    }
  }

  next.bossHp = Math.max(0, next.bossHp - totalTickDmg);

  // 智能治疗分配（优先抬当前主T与血线最低的存活队友）
  if (totalTickHeal > 0) {
    const injured = aliveUnits
      .filter((u) => u.hp < u.maxHp)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
    let healPool = totalTickHeal;
    for (const target of injured.slice(0, 4)) {
      if (healPool <= 0) break;
      const missing = target.maxHp - target.hp;
      const grant = Math.min(missing, healPool * 0.55 + 120 * dtSec);
      target.hp = Math.min(target.maxHp, target.hp + grant);
      healPool -= grant;
    }
  }

  // 确保有存活主T
  let activeTank = next.members.find(
    (u) => u.memberId === next.activeTankId && u.alive && !u.offline,
  );
  if (!activeTank) {
    activeTank =
      aliveUnits.find((u) => !u.offline && u.role === 'tank') ??
      aliveUnits.find((u) => !u.offline && u.role === 'melee') ??
      aliveUnits[0];
    if (activeTank) {
      for (const u of next.members) u.isTargetTank = false;
      activeTank.isTargetTank = true;
      next.activeTankId = activeTank.memberId;
    }
  }

  // 2. Boss 普攻打击主T（受叠层与大减伤影响）
  const mitigation =
    Math.min(0.75, next.synergySummary.mitigationBonus + (next.defensiveBuffSec > 0 ? 0.45 : 0));

  if (activeTank) {
    const stackMult = 1 + activeTank.tankStacks * 0.32;
    const is20Man = next.members.length > 12;
    const is5Man = next.members.length <= 6;
    const bossMeleeDps = (is20Man ? 780 : is5Man ? 340 : 550) * stackMult * (1 - mitigation);
    activeTank.hp -= bossMeleeDps * dtSec;
    if (activeTank.hp <= 0) {
      killUnit(next, activeTank, `${next.bossName} 高层普攻拍扁（${activeTank.tankStacks}层易伤）`);
    }
  }

  // 3. Boss 机制时间轴推进与结算
  for (const mech of next.mechanics) {
    if (mech.castingRemainingSec > 0) {
      mech.castingRemainingSec -= dtSec;
      if (mech.castingRemainingSec <= 0) {
        mech.castingRemainingSec = 0;
        resolveMechanicImpact(next, mech, mitigation, rng);
        mech.countered = false;
        mech.nextTriggerSec = mech.intervalSec;
      }
    } else {
      mech.nextTriggerSec -= dtSec;
      if (mech.nextTriggerSec <= 0) {
        mech.castingRemainingSec = mech.castDurationSec;
        mech.countered = false;
        pushChat(next.chatLog, next.elapsedSec, 'DBM 预警', '#f87171', 'DBM', mech.warnText);
        pushFloat(next.floatingTexts, 240, 102, `⚠ ${mech.name}`, 'boss');

        // 标记被点名玩家的 2D 警示圈
        if (mech.zoneType === 'ranged_circles' || mech.zoneType === 'cyclone_zone') {
          const rangedAlive = next.members.filter(
            (u) => u.alive && (u.role === 'ranged' || u.role === 'healer'),
          );
          for (const target of rangedAlive.slice(0, 2)) {
            target.dangerAlertSec = mech.castDurationSec;
          }
        }

        // 新副本首次触发关键技能机制 -> 自动战术暂停，详细讲解真实打法与坦克/治疗/DPS 分工！
        if (
          !options?.disableMidEvents &&
          next.coachModeEnabled &&
          mech.guide &&
          !next.taughtMechanicIds.includes(mech.id)
        ) {
          next.taughtMechanicIds.push(mech.id);
          next.pendingTutorial = {
            mechanicId: mech.id,
            name: mech.name,
            bossId: next.bossId,
            bossName: next.bossName,
            raidName: next.raidName,
            recommendedCommand: mech.recommendedCommand,
            warnText: mech.warnText,
            guide: mech.guide,
            isManualReview: false,
            castActive: true,
          };
          next.status = 'paused_tutorial';
          pushChat(
            next.chatLog,
            next.elapsedSec,
            '团长教学',
            '#38bdf8',
            '系统',
            `🎓 首次遭遇【${mech.name}】！已战术暂停展开坦克/治疗/DPS 完整打法教学！`,
          );
          next.rngState = rng.getState();
          return next;
        }
      }
    }
  }

  // 4. 血量降至 ~55% 时触发 1 次战中突发事故暂停事件（极强网游名场面感）
  if (
    !options?.disableMidEvents &&
    !next.midEventTriggered &&
    next.bossHp > 0 &&
    next.bossHp / next.bossMaxHp <= 0.56
  ) {
    const midEvents = pack.events.filter((e) => e.phase === 'raid_mid');
    const freshMid = midEvents.filter(
      (e) => !next.triggeredMidEventIds.includes(e.id),
    );
    const pool = freshMid.length > 0 ? freshMid : midEvents;
    if (pool.length > 0) {
      const picked = rng.pick(pool);
      next.pendingMidEvent = picked;
      next.midEventTriggered = true;
      next.triggeredMidEventIds.push(picked.id);
      next.status = 'paused_event';
      next.rngState = rng.getState();
      return next;
    }
  }

  // 5. 胜负与狂暴判定（支持尼苏斯 10% 血量清醒转友善的真实特殊胜利条件！）
  const remainingAlive = next.members.filter((u) => u.alive);
  const victoryThresholdHp = next.bossMaxHp * (next.victoryHpPct / 100);
  if (next.bossHp <= victoryThresholdHp) {
    next.status = 'victory';
    pushChat(
      next.chatLog,
      next.elapsedSec,
      next.victoryHpPct > 0 ? next.bossName : 'YY 欢呼',
      '#4ade80',
      'YY',
      next.victoryQuote
        ? `${next.victoryQuote} —— 压线 ${next.victoryHpPct}% 成功过关！狗团牛逼！！`
        : `过了！！${next.bossName} 倒了！！狗团牛逼！！快摸尸体出紫装！！`,
    );
  } else if (remainingAlive.length <= Math.max(1, Math.floor(next.members.length * 0.25))) {
    next.status = 'wipe';
    pushChat(
      next.chatLog,
      next.elapsedSec,
      '皮裤套棉裤 指定有缘故',
      '#8788EE',
      'YY',
      '皮裤套棉裤，灭团指定有缘故——大伙跑尸吧，狗团咱复盘再来！',
    );
  } else if (next.elapsedSec >= next.enrageSec) {
    next.status = 'wipe';
    pushChat(
      next.chatLog,
      next.elapsedSec,
      'DBM 预警',
      '#ef4444',
      'DBM',
      `${next.bossName} 进入狂暴状态瞬间清场！输出不够或减员太多！`,
    );
  }

  next.rngState = rng.getState();
  return next;
}

function killUnit(
  state: RaidEncounterState,
  unit: RaidUnitState,
  cause: string,
): void {
  if (!unit.alive) return;
  unit.alive = false;
  unit.hp = 0;
  unit.currentDps = 0;
  state.metrics.deaths += 1;
  state.metrics.deathLog.push({
    timeSec: Number(state.elapsedSec.toFixed(1)),
    memberId: unit.memberId,
    memberName: unit.name,
    cause,
  });

  // 全团红温上升
  const tiltGain = Math.round(12 * (1 - state.synergySummary.tiltResistBonus));
  for (const u of state.members) {
    if (u.alive) u.tilt = Math.min(100, u.tilt + tiltGain);
  }

  pushFloat(state.floatingTexts, unit.posX, unit.posY - 8, `${unit.name} 阵亡!`, 'bad');

  if (unit.memberId === 'mem_hengji') {
    pushChat(
      state.chatLog,
      state.elapsedSec,
      '哼唧姐姐',
      unit.colorHex,
      'YY',
      '？什么意思我怎么又躺了？！奶呢？！谁也别趁机拍我照片啊！！',
    );
  } else {
    pushChat(
      state.chatLog,
      state.elapsedSec,
      '阵亡播报',
      '#fca5a5',
      '系统',
      `${unit.name} 死于【${cause}】！`,
    );
  }
}

function resolveMechanicImpact(
  state: RaidEncounterState,
  mech: ActiveMechanicState,
  mitigation: number,
  rng: ReturnType<typeof createPrng>,
): void {
  const isCountered =
    mech.countered ||
    (mech.recommendedCommand === 'CALL_SPREAD_MARK' && state.spreadBuffSec > 0) ||
    (mech.recommendedCommand === 'CALL_DEFENSIVE' && state.defensiveBuffSec > 0);

  if (!isCountered) {
    state.screenShakeSec = 0.45;
    state.metrics.commandsMissed += 1;
    const tiltJump = Math.round(16 * (1 - state.synergySummary.tiltResistBonus));
    for (const u of state.members) {
      if (u.alive) u.tilt = Math.min(100, u.tilt + tiltJump);
    }
    pushChat(
      state.chatLog,
      state.elapsedSec,
      '团队惨叫',
      '#f87171',
      'YY',
      `狗团漏喊【${mech.name}】了！！全团大掉血！！`,
    );
  }

  const dmgScale = (isCountered ? 0.24 : 1.0) * (1 - mitigation);

  // 梅芙宁静等 Boss 回血机制
  if (mech.healsBossPercent > 0 && !isCountered) {
    const healed = Math.round(state.bossMaxHp * (mech.healsBossPercent / 100));
    state.bossHp = Math.min(state.bossMaxHp, state.bossHp + healed);
    state.metrics.bossHealedHp += healed;
    pushFloat(state.floatingTexts, 240, 100, `Boss 回血 +${Math.round(healed / 1000)}k!`, 'bad');
  }

  const alive = state.members.filter((u) => u.alive);

  if (mech.zoneType === 'tank_cone') {
    const tank = alive.find((u) => u.memberId === state.activeTankId) ?? alive[0];
    if (tank) {
      if (!isCountered) {
        tank.tankStacks += 2;
      } else {
        tank.tankStacks = Math.min(2, tank.tankStacks + 1);
      }
      const stackAmplify = 1 + tank.tankStacks * 0.28;
      const dmg = Math.round(mech.baseDamage * dmgScale * stackAmplify);
      tank.hp -= dmg;
      if (tank.hp <= 0) {
        killUnit(state, tank, `${mech.name}（${tank.tankStacks}层易伤）`);
      }
    }
    return;
  }

  if (
    mech.zoneType === 'ranged_circles' ||
    mech.zoneType === 'cyclone_zone' ||
    mech.zoneType === 'deep_breath'
  ) {
    const candidates = alive.filter((u) => u.role === 'ranged' || u.role === 'healer');
    const targets = candidates.length > 0 ? candidates : alive;
    const is5Man = state.members.length <= 6;
    const hitCount = Math.min(
      targets.length,
      isCountered ? 1 : mech.zoneType === 'deep_breath' ? 5 : is5Man ? 2 : 3,
    );
    // 手法越低越容易吃满技能（哼唧姐姐经典名场面！）
    const sortedByClumsy = [...targets].sort(
      (a, b) => a.skill - b.skill + (rng.next() - 0.5) * 28,
    );
    for (const t of sortedByClumsy.slice(0, hitCount)) {
      const dmg = Math.round(mech.baseDamage * dmgScale * (t.skill < 55 ? 1.25 : 1));
      t.hp -= dmg;
      if (t.hp <= 0) {
        killUnit(state, t, mech.name);
      }
    }
    return;
  }

  // 全团 AOE / 双图腾 / 小怪潮
  for (const u of alive) {
    const dmg = Math.round(
      mech.baseDamage * dmgScale * (u.role === 'tank' ? 0.55 : 0.78),
    );
    u.hp -= dmg;
    if (u.hp <= 0) {
      killUnit(state, u, mech.name);
    }
  }
}

export interface EncounterMvpSummary {
  grade: 'S' | 'A' | 'B';
  hitRatePct: number;
  durationSec: number;
  deaths: number;
  topDps: { memberId: string; name: string; classId: string; colorHex: string; value: number };
  topHealer: { memberId: string; name: string; classId: string; colorHex: string; value: number };
  mainTank: { memberId: string; name: string; classId: string; colorHex: string; value: number };
}

/**
 * 计算本场首领战赛后 MVP 三甲与 S/A/B 狗团指挥评级
 */
export function computeEncounterMvp(state: RaidEncounterState): EncounterMvpSummary {
  const byDps = [...state.members].sort((a, b) => b.totalDamage - a.totalDamage);
  const byHeal = [...state.members].sort((a, b) => b.totalHealing - a.totalHealing);
  const tankUnit =
    state.members.find((u) => u.memberId === state.activeTankId) ??
    state.members.find((u) => u.role === 'tank') ??
    byDps[0]!;
  const dpsUnit = byDps[0]!;
  const healUnit = byHeal[0]!;

  const totalChecks = Math.max(1, state.metrics.commandsMatched + state.metrics.commandsMissed);
  const hitRatePct = Math.round((state.metrics.commandsMatched / totalChecks) * 100);

  let grade: 'S' | 'A' | 'B' = 'B';
  if (state.metrics.deaths === 0 && hitRatePct >= 65) {
    grade = 'S';
  } else if (state.metrics.deaths <= 2 && hitRatePct >= 40) {
    grade = 'A';
  }

  return {
    grade,
    hitRatePct,
    durationSec: Math.round(state.elapsedSec),
    deaths: state.metrics.deaths,
    topDps: {
      memberId: dpsUnit.memberId,
      name: dpsUnit.name,
      classId: dpsUnit.classId,
      colorHex: dpsUnit.colorHex,
      value: dpsUnit.currentDps,
    },
    topHealer: {
      memberId: healUnit.memberId,
      name: healUnit.name,
      classId: healUnit.classId,
      colorHex: healUnit.colorHex,
      value: Math.round(healUnit.totalHealing / Math.max(1, state.elapsedSec)),
    },
    mainTank: {
      memberId: tankUnit.memberId,
      name: tankUnit.name,
      classId: tankUnit.classId,
      colorHex: tankUnit.colorHex,
      value: Math.round(tankUnit.maxHp),
    },
  };
}

/**
 * 将实战中实时累计的团员伤害输出为 Details!「造成伤害」排行榜视图模型
 */
export function getLiveDamageMeter(state: RaidEncounterState): DamageMeterRow[] {
  const sorted = [...state.members].sort((a, b) => b.totalDamage - a.totalDamage);
  const top = Math.max(1, sorted[0]?.totalDamage ?? 1);
  return sorted.slice(0, 10).map((u, idx) => ({
    rank: idx + 1,
    memberId: u.memberId,
    name: u.name,
    classId: u.classId,
    className: u.className,
    iconKey: u.iconKey,
    colorHex: u.colorHex,
    dps: u.currentDps,
    totalDamageWan: Number((u.totalDamage / 10000).toFixed(2)),
    barPercent: Math.max(
      10,
      Math.min(100, Math.round((u.totalDamage / top) * 100)),
    ),
  }));
}
