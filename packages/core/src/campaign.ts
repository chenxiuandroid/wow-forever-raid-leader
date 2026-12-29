import type {
  BossDef,
  CommanderOriginId,
  ContentPack,
  EventDef,
  ItemDef,
  LootRule,
  MemberDef,
  RaidDifficulty,
  ResourceDelta,
  SaveEnvelope,
  SaveResources,
  WeekHistoryEntry,
} from '@wow-rl/shared';
import type { DamageMeterRow } from './meter.js';
import {
  DUNGEON_5_ALL_4_IDS,
  PLAYER_AVATAR_ID,
  getGuildRouteSpec,
  getOwnedMemberIds,
  resolveEffectiveMemberDef,
} from './gacha.js';
import { getCommanderOrigin } from './origins.js';
import { createPrng } from './prng.js';
import {
  GUILD_COSMETICS,
  RAID_DIFFICULTIES,
  computeCosmeticBonuses,
} from './stable.js';
import {
  COMMANDER_TALENTS,
  computeTalentBonuses,
  getTalentPointStatus,
} from './talents.js';

export type PrepSupplyKey = 'flasks' | 'resistPotions' | 'brooch' | 'repairBot';

export interface PrepSupplySpec {
  key: PrepSupplyKey;
  name: string;
  costGold: number;
  description: string;
}

export const PREP_SUPPLIES: readonly PrepSupplySpec[] = [
  {
    key: 'flasks',
    name: '自然侵攻合剂补给',
    costGold: 45,
    description: '全团 DPS +12%、治疗量 +10%（用死亡莲花与梦魇草炼制）',
  },
  {
    key: 'resistPotions',
    name: '冰抗 / 自然抗药水箱',
    costGold: 35,
    description: '首领机制伤害 -15%，有效减少双冰刺与飓风减员',
  },
  {
    key: 'brooch',
    name: '守望者胸针材料补贴',
    costGold: 50,
    description: '团队凝聚 +8、服务器口碑 +6，全员进本无阻',
  },
  {
    key: 'repairBot',
    name: '战地修理机器人 74A',
    costGold: 30,
    description: '团灭红温减半、减少 40% 修理费消耗',
  },
] as const;

export interface SquadSynergy {
  id: string;
  name: string;
  description: string;
  dpsBonus: number;
  hpsBonus: number;
  mitigationBonus: number;
  tiltResistBonus: number;
  commandCdBonus: number;
}

export interface SquadEvaluation {
  boss: BossDef;
  total: number;
  required: number;
  tanks: number;
  healers: number;
  melee: number;
  ranged: number;
  recommendedTanks: number;
  recommendedHealers: number;
  synergies: SquadSynergy[];
  warnings: string[];
  canLaunch: boolean;
  totalDpsBonus: number;
  totalHpsBonus: number;
  totalMitigationBonus: number;
  totalTiltResistBonus: number;
  totalCommandCdBonus: number;
}

export interface ReadyCheckMemberResult {
  memberId: string;
  name: string;
  classId: string;
  status: 'ready' | 'afk' | 'offline';
  remark: string;
}

export interface ReadyCheckReport {
  results: ReadyCheckMemberResult[];
  readyCount: number;
  afkCount: number;
  offlineCount: number;
  allReady: boolean;
  unlockedCodexIds: string[];
}

export interface LootAuctionItem {
  item: ItemDef;
  startingBid: number;
  finalBid: number;
  winnerId: string | null;
  winnerName: string;
  winnerClassId?: string;
  passed: boolean;
  settled?: boolean;
  hypeUsed?: boolean;
  discountUsed?: boolean;
  contenderIds?: string[];
  bidLog: string[];
}

const NON_EQUIPPABLE_ITEM_IDS = new Set([
  'item_forever_flask_nature',
  'item_undermine_real',
  'item_888_tent_voucher',
]);

export function getItemLevelBonus(item: ItemDef): number {
  if (typeof item.itemLevelBonus === 'number') return item.itemLevelBonus;
  if (item.quality === 'legendary') return 7;
  if (item.quality === 'epic') return 4;
  if (item.quality === 'rare') return 2;
  return 1;
}

export const BARROW_DEEPS_ALL_9_IDS = [
  'boss_barrow_chillhowl',
  'boss_barrow_tangleclaw',
  'boss_barrow_spiders',
  'boss_barrow_well',
  'boss_barrow_amethrax',
  'boss_barrow_songwood',
  'boss_barrow_ravus_darlissa',
  'boss_barrow_sonia',
  'boss_barrow_umbrinoth',
] as const;

export const HYJAL_SUMMIT_ALL_13_IDS = [
  'boss_hyjal_bandalar',
  'boss_hyjal_gloomlurker',
  'boss_hyjal_gharalis',
  'boss_hyjal_kathris',
  'boss_hyjal_decay_ancient',
  'boss_hyjal_timelost',
  'boss_hyjal_sylvestris',
  'boss_hyjal_anara',
  'boss_hyjal_minderel',
  'boss_hyjal_stillwind',
  'boss_hyjal_thorns_council',
  'boss_hyjal_nythus',
  'boss_hyjal_wild_king',
] as const;

export const ALL_23_GRAND_SLAM_IDS = [
  ...BARROW_DEEPS_ALL_9_IDS,
  ...HYJAL_SUMMIT_ALL_13_IDS,
  'boss_onyxia_revamp',
] as const;

export const PURIFY_GEAR_ILVL_BONUS = 4;
export const LEGENDARY_STAFF_ILVL_BONUS = 12;

export interface LegendaryStageSpec {
  stage: 1 | 2 | 3 | 4;
  title: string;
  subtitle: string;
  costGold: number;
  lore: string;
  rewardText: string;
}

export const LEGENDARY_STAFF_STAGES: readonly LegendaryStageSpec[] = [
  {
    stage: 1,
    title: '一阶 · 诺达希尔深湖寻种',
    subtitle: '潜入世界之树湖底寻回【世界之树种子】（若已首杀缚梦者尼苏斯免金库费！）',
    costGold: 40,
    lore: '海加尔山树屋二楼诺鲁指引：从尼苏斯梦境中解脱的枝干需浸润诺达希尔圣湖之水。',
    rewardText: '解锁橙杖胚子 · 团队凝聚 +6、心态 +4',
  },
  {
    stage: 2,
    title: '二阶 · 月光林地月亮井通灵',
    subtitle: '前往怒风兽穴月亮井，与沉睡德鲁伊通灵净化为【世界之树枝干】',
    costGold: 60,
    lore: '月光照耀翡翠林海，艾拉伦·星林与全团老战友一同低声吟唱唤醒古老自然之力。',
    rewardText: '凝聚 +8、服务器口碑 +6',
  },
  {
    stage: 3,
    title: '三阶 · 六大专业全公会合铸祭器',
    subtitle: '炼金/锻造/附魔/工程/制皮/裁缝六大满级专业联手铸造仪式圣器',
    costGold: 90,
    lore: '纯净月亮井水、黑铁火盆、小精灵灯笼、观月者透镜、荣耀之鼓、星辰裹尸布齐聚营地！',
    rewardText: '凝聚 +10、口碑 +10、心态 +6',
  },
  {
    stage: 4,
    title: '终阶 · 阿克蒙德幻象试炼 & 橙杖加冕',
    subtitle: '集齐 25 片不朽之叶完成荒野灌注，铸成装等 72 传说《塔德拉米尔·低语之木》！',
    costGold: 110,
    lore: '全服刷屏金橙神光！持有者永久 +12 装等，且实战常驻「小精灵愈合光球」为全团 +14% HPS！',
    rewardText: '传说橙杖加冕 · 点亮橙杖图鉴 · 实战全团小精灵光球 +14% HPS！',
  },
] as const;

export const LEGENDARY_ELIGIBLE_CLASSES = new Set([
  'priest',
  'shaman',
  'druid',
  'mage',
  'paladin',
]);

export interface PartyGroupReport {
  groupIndex: number;
  label: string;
  memberIds: string[];
  activeBuffs: Array<{
    id: string;
    label: string;
    dpsBonus: number;
    hpsBonus: number;
    mitigationBonus: number;
  }>;
}

export interface PartyTacticsEvaluation {
  groups: PartyGroupReport[];
  totalDpsBonus: number;
  totalHpsBonus: number;
  totalMitigationBonus: number;
}

/**
 * 暴雪经典 5 人小队编排战术检测：
 * - 任意 5 人队含 萨满 + >=2 近战 -> ⚡ 风怒近战队（全团 +4% DPS，可叠至 +12%）
 * - 1 队含 坦克 + 牧师/圣骑/萨满 -> 🛡️ 主坦防恐链（全团减伤 +5%、治疗 +6%）
 * - 任意 5 人队含 法师 + >=2 法系/治疗 -> ✨ 奥术智慧法系队（全团 +4% DPS，可叠至 +8%）
 */
export function evaluatePartyTactics(
  pack: ContentPack,
  rosterIds: readonly string[],
): PartyTacticsEvaluation {
  const memberById = new Map(pack.members.map((m) => [m.id, m]));
  const groupCount = Math.max(1, Math.ceil(rosterIds.length / 5));
  const groups: PartyGroupReport[] = [];

  let windfuryParties = 0;
  let casterParties = 0;
  let tankWardActive = false;

  for (let g = 0; g < groupCount; g++) {
    const sliceIds = rosterIds.slice(g * 5, g * 5 + 5);
    const members = sliceIds
      .map((id) => memberById.get(id))
      .filter((m): m is MemberDef => Boolean(m));

    const activeBuffs: PartyGroupReport['activeBuffs'] = [];
    const hasShaman = members.some((m) => m.classId === 'shaman');
    const meleeCount = members.filter(
      (m) =>
        m.primaryRole === 'melee' ||
        (m.primaryRole === 'tank' && (m.classId === 'warrior' || m.classId === 'paladin')),
    ).length;

    if (hasShaman && meleeCount >= 2 && windfuryParties < 3) {
      windfuryParties += 1;
      activeBuffs.push({
        id: `party_wf_${g}`,
        label: '⚡ 小队风怒 (+3% DPS)',
        dpsBonus: 0.03,
        hpsBonus: 0,
        mitigationBonus: 0,
      });
    }

    if (
      g === 0 &&
      members.some((m) => m.primaryRole === 'tank') &&
      members.some((m) => m.classId === 'priest' || m.classId === 'paladin' || m.classId === 'shaman')
    ) {
      tankWardActive = true;
      activeBuffs.push({
        id: 'party_tank_ward',
        label: '🛡️ 主坦防恐结界 (+2% 减伤 / +3% 治疗)',
        dpsBonus: 0,
        hpsBonus: 0.03,
        mitigationBonus: 0.02,
      });
    }

    const hasMage = members.some((m) => m.classId === 'mage');
    const casterCount = members.filter(
      (m) => m.classId === 'mage' || m.classId === 'warlock' || m.classId === 'priest' || m.classId === 'druid',
    ).length;
    if (hasMage && casterCount >= 2 && casterParties < 2) {
      casterParties += 1;
      activeBuffs.push({
        id: `party_arcane_${g}`,
        label: '✨ 奥术法系队 (+3% DPS)',
        dpsBonus: 0.03,
        hpsBonus: 0,
        mitigationBonus: 0,
      });
    }

    groups.push({
      groupIndex: g + 1,
      label: `第 ${g + 1} 小队`,
      memberIds: sliceIds,
      activeBuffs,
    });
  }

  return {
    groups,
    totalDpsBonus: Number((windfuryParties * 0.03 + casterParties * 0.03).toFixed(3)),
    totalHpsBonus: tankWardActive ? 0.03 : 0,
    totalMitigationBonus: tankWardActive ? 0.02 : 0,
  };
}

/**
 * 战前布阵 4 队排班器：交换两名主力团员的小队站位以精确配齐风怒队与主坦防恐队
 */
export function swapActiveRosterSlots(
  save: SaveEnvelope,
  pack: ContentPack,
  indexA: number,
  indexB: number,
): CampaignActionResult {
  const roster = [...save.campaign.activeRosterIds];
  if (
    indexA === indexB ||
    indexA < 0 ||
    indexB < 0 ||
    indexA >= roster.length ||
    indexB >= roster.length
  ) {
    return { save, unlockedCodexIds: [], message: '站位未发生变化。' };
  }
  const idA = roster[indexA]!;
  const idB = roster[indexB]!;
  roster[indexA] = idB;
  roster[indexB] = idA;

  const memberById = new Map(pack.members.map((m) => [m.id, m]));
  const nameA = memberById.get(idA)?.name ?? idA;
  const nameB = memberById.get(idB)?.name ?? idB;

  const nextTactics = evaluatePartyTactics(pack, roster);
  const hasAnyPartyBuff = nextTactics.groups.some((g) => g.activeBuffs.length > 0);

  const draft: SaveEnvelope = {
    ...save,
    campaign: {
      ...save.campaign,
      activeRosterIds: roster,
    },
  };
  const { save: withCodex, newlyUnlocked } = hasAnyPartyBuff
    ? unlockCodexIds(draft, ['codex_party_tactics_master'])
    : { save: draft, newlyUnlocked: [] as string[] };

  return {
    save: withCodex,
    unlockedCodexIds: newlyUnlocked,
    message: `⚔️ 已互换 ${nameA} 与 ${nameB} 的小队站位！（当前小队光环：DPS +${Math.round(nextTactics.totalDpsBonus * 100)}% / 减伤 +${Math.round(nextTactics.totalMitigationBonus * 100)}%）`,
  };
}

/**
 * 推进无限服首个传说治疗法杖《塔德拉米尔·低语之木》四阶段公会锻造仪式
 */
export function advanceLegendaryStage(
  save: SaveEnvelope,
  pack: ContentPack,
  holderId?: string,
): CampaignActionResult {
  const curStage = save.campaign.legendaryStage;
  if (curStage >= 4) {
    if (holderId) {
      return crownLegendaryHolder(save, pack, holderId);
    }
    return {
      save,
      unlockedCodexIds: [],
      message: '传说橙杖《塔德拉米尔·低语之木》已铸成，随时可选择心仪治疗/法系英雄佩戴加冕！',
    };
  }

  const nextSpec = LEGENDARY_STAFF_STAGES[curStage]!;
  const tb = computeTalentBonuses(save);
  const nythusDiscount =
    nextSpec.stage === 1 && save.campaign.defeatedBossIds.includes('boss_hyjal_nythus');
  const cost = nythusDiscount
    ? 0
    : Math.round(nextSpec.costGold * (1 - tb.supplyDiscountRate));

  const nextStage = nextSpec.stage;
  let chosenHolder = save.campaign.legendaryHolderId;
  if (nextStage === 4) {
    const ownedIds = [...save.campaign.activeRosterIds, ...save.campaign.benchMemberIds];
    const fallbackHolder =
      holderId && ownedIds.includes(holderId)
        ? holderId
        : ownedIds.find((id) => {
            const m = pack.members.find((x) => x.id === id);
            return m && m.primaryRole === 'healer';
          }) ?? ownedIds[0] ?? null;
    chosenHolder = fallbackHolder;
  }

  const delta: ResourceDelta =
    nextStage === 1
      ? { gold: -cost, cohesion: 6, sanity: 4 }
      : nextStage === 2
        ? { gold: -cost, cohesion: 8, reputation: 6 }
        : nextStage === 3
          ? { gold: -cost, cohesion: 10, reputation: 10, sanity: 6 }
          : { gold: -cost, cohesion: 16, reputation: 18, sanity: 12 };

  const draft: SaveEnvelope = {
    ...save,
    campaign: {
      ...save.campaign,
      legendaryStage: nextStage,
      legendaryHolderId: chosenHolder,
      resources: applyResourceDelta(save.campaign.resources, delta),
    },
  };

  const { save: withCodex, newlyUnlocked } =
    nextStage === 4
      ? unlockCodexIds(draft, ['codex_legendary_taldramir'])
      : { save: draft, newlyUnlocked: [] as string[] };

  const holderName = chosenHolder
    ? (pack.members.find((m) => m.id === chosenHolder)?.name ?? chosenHolder)
    : '';

  return {
    save: withCodex,
    unlockedCodexIds: newlyUnlocked,
    message:
      nextStage === 4
        ? `🌟 全服沸腾！！传说橙杖《塔德拉米尔·低语之木》铸成并正式加冕予 ${holderName}（+${LEGENDARY_STAFF_ILVL_BONUS} 装等 / 实战全团小精灵光球 +14% HPS）！`
        : `✨ 橙杖仪轨推进至【${nextSpec.title}】${cost > 0 ? `（-${cost}G）` : '（尼苏斯首杀免材料费！）'}！`,
  };
}

export function setCoachModeEnabled(
  save: SaveEnvelope,
  enabled: boolean,
): CampaignActionResult {
  return {
    save: {
      ...save,
      campaign: {
        ...save.campaign,
        coachModeEnabled: enabled,
      },
    },
    unlockedCodexIds: [],
    message: enabled
      ? '🎓 已开启「新副本首次关键机制自动暂停教学」——每次初见新技能都将详细拆解坦/奶/DPS 分工！'
      : '⚡ 已关闭自动暂停教学（战斗中仍可随时点击任意 DBM 机制胶囊查看详细攻略）。',
  };
}

export function resetBossTutorials(
  save: SaveEnvelope,
  pack: ContentPack,
  bossId: string,
): CampaignActionResult {
  const boss = getBossOrDefault(pack, bossId);
  const bossMechIds = new Set(boss.mechanics.map((m) => m.id));
  const remaining = (save.campaign.taughtMechanicIds ?? []).filter(
    (id) => !bossMechIds.has(id),
  );
  return {
    save: {
      ...save,
      campaign: {
        ...save.campaign,
        coachModeEnabled: true,
        taughtMechanicIds: remaining,
      },
    },
    unlockedCodexIds: [],
    message: `🔄 已重置【${boss.name}】全部 ${boss.mechanics.length} 项机制教学记录！进本后将重新逐项暂停详细教学！`,
  };
}

export function setRaidDifficulty(
  save: SaveEnvelope,
  difficulty: RaidDifficulty,
): CampaignActionResult {
  const spec = RAID_DIFFICULTIES[difficulty];
  return {
    save: {
      ...save,
      campaign: {
        ...save.campaign,
        raidDifficulty: difficulty,
      },
    },
    unlockedCodexIds: [],
    message: `⚔️ 已切换团本挑战词缀为【${spec.name}】：${spec.description}`,
  };
}

/**
 * 在公会马厩与战旗馆解锁（购买或免费领取成就款）并装备坐骑或公会战旗！
 */
export function unlockOrEquipCosmetic(
  save: SaveEnvelope,
  cosmeticId: string,
): CampaignActionResult {
  const def = GUILD_COSMETICS.find((c) => c.id === cosmeticId);
  if (!def) {
    return { save, unlockedCodexIds: [], message: '未找到该坐骑或战旗档案。' };
  }

  const alreadyUnlocked = save.campaign.unlockedCosmeticIds.includes(def.id);
  const freeEligible = Boolean(def.isFreeUnlocked?.(save));
  const tb = computeTalentBonuses(save);
  const cost =
    alreadyUnlocked || freeEligible
      ? 0
      : Math.round(def.costGold * (1 - tb.supplyDiscountRate));

  const nextUnlocked = alreadyUnlocked
    ? save.campaign.unlockedCosmeticIds
    : [...save.campaign.unlockedCosmeticIds, def.id];

  const draft: SaveEnvelope = {
    ...save,
    campaign: {
      ...save.campaign,
      unlockedCosmeticIds: nextUnlocked,
      equippedMountId:
        def.slot === 'mount' ? def.id : save.campaign.equippedMountId,
      equippedBannerId:
        def.slot === 'banner' ? def.id : save.campaign.equippedBannerId,
      resources:
        cost > 0
          ? applyResourceDelta(save.campaign.resources, {
              gold: -cost,
              cohesion: 4,
              reputation: 4,
            })
          : save.campaign.resources,
    },
  };

  const { save: withCodex, newlyUnlocked } = unlockCodexIds(draft, [
    'codex_guild_stable_collector',
  ]);

  return {
    save: withCodex,
    unlockedCodexIds: newlyUnlocked,
    message: alreadyUnlocked
      ? `🐴 已换装【${def.name}】，营地与团本战场牌面拉满！`
      : freeEligible
        ? `🏆 凭团本成就免费领取并装备了【${def.name}】！`
        : `✨ 公会购置并装备了【${def.name}】（-${cost}G），凝聚 +4、口碑 +4！`,
  };
}

export function crownLegendaryHolder(
  save: SaveEnvelope,
  pack: ContentPack,
  memberId: string,
): CampaignActionResult {
  if (save.campaign.legendaryStage < 4) {
    return { save, unlockedCodexIds: [], message: '请先完成四阶段公会锻造仪轨，再将橙杖授勋给团员！' };
  }
  const member = pack.members.find((m) => m.id === memberId);
  if (!member) {
    return { save, unlockedCodexIds: [], message: '未找到该团员档案。' };
  }
  const nextSave: SaveEnvelope = {
    ...save,
    campaign: {
      ...save.campaign,
      legendaryHolderId: member.id,
      rosterBond: {
        ...save.campaign.rosterBond,
        [member.id]: Math.min(100, (save.campaign.rosterBond[member.id] ?? 60) + 12),
      },
    },
  };
  return {
    save: nextSave,
    unlockedCodexIds: [],
    message: `🌟 狗团已将公会传说橙杖《塔德拉米尔·低语之木》正式授勋给 ${member.name}（永久 +${LEGENDARY_STAFF_ILVL_BONUS} 装等）！`,
  };
}

export interface PurifyDungeonInfo {
  dungeonName: string;
  bossName: string;
  shortLabel: string;
}

export function getPurifyDungeonForItem(
  item: Pick<ItemDef, 'name' | 'slot'>,
): PurifyDungeonInfo {
  const s = `${item.slot} ${item.name}`;
  if (s.includes('头') || s.includes('冠')) {
    return { dungeonName: '黑石塔上层（UBRS）', bossName: '达基萨斯将军', shortLabel: '黑上净化' };
  }
  if (s.includes('胸') || s.includes('甲') || s.includes('袍')) {
    return { dungeonName: '塑造者之台（安戈洛新5人本）', bossName: '泰坦守望者', shortLabel: '泰坦本净化' };
  }
  if (s.includes('肩')) {
    return { dungeonName: '斯坦索姆（血色+亡灵区）', bossName: '瑞文戴尔男爵', shortLabel: '斯坦索姆净化' };
  }
  if (s.includes('脚') || s.includes('靴') || s.includes('鞋')) {
    return { dungeonName: '通灵学院', bossName: '院长加丁', shortLabel: '通灵净化' };
  }
  if (s.includes('手') || s.includes('护手')) {
    return { dungeonName: '厄运之槌西区', bossName: '伊莫塔尔', shortLabel: '厄运西净化' };
  }
  return { dungeonName: '厄运之槌北区（完美贡品）', bossName: '戈多克大王', shortLabel: '厄运北净化' };
}

/**
 * 计算团员穿戴紫装/橙装（及 5 人本圣光净化加成）后的实时有效装等
 */
export function getMemberEffectiveItemLevel(
  member: Pick<MemberDef, 'id' | 'itemLevel'>,
  save: SaveEnvelope,
  pack: ContentPack,
): number {
  const gearIds = save.campaign.memberGear[member.id] ?? [];
  const purifiedSet = new Set(save.campaign.purifiedGear[member.id] ?? []);
  const itemById = new Map(pack.items.map((i) => [i.id, i]));
  let bonus = 0;
  for (const gid of gearIds) {
    const it = itemById.get(gid);
    if (it) {
      bonus += getItemLevelBonus(it);
      if (purifiedSet.has(gid)) {
        bonus += PURIFY_GEAR_ILVL_BONUS;
      }
    }
  }
  if (
    save.campaign.legendaryStage === 4 &&
    save.campaign.legendaryHolderId === member.id
  ) {
    bonus += LEGENDARY_STAFF_ILVL_BONUS;
  }
  const stars = save.campaign.memberStars?.[member.id] ?? 1;
  if (stars > 1) {
    bonus += (stars - 1) * 2;
  }
  const training = save.campaign.memberTraining?.[member.id] ?? 0;
  if (training > 0) {
    bonus += training * 3;
  }
  return Math.min(100, member.itemLevel + bonus);
}

/**
 * 无限服特色 5 人本 T1 圣光净化仪轨：花 30G（药剂师天赋 7 折）带团员刷 5 人本净化一件已穿戴装备，永久 +4 装等！
 */
export function purifyMemberGearItem(
  save: SaveEnvelope,
  pack: ContentPack,
  memberId: string,
  itemId: string,
): CampaignActionResult {
  const member = pack.members.find((m) => m.id === memberId);
  const item = pack.items.find((i) => i.id === itemId);
  if (!member || !item) {
    return { save, unlockedCodexIds: [], message: '未找到对应团员或装备档案。' };
  }
  const ownedGear = save.campaign.memberGear[memberId] ?? [];
  if (!ownedGear.includes(itemId)) {
    return { save, unlockedCodexIds: [], message: `${member.name} 尚未穿戴 [${item.name}]。` };
  }
  const purified = save.campaign.purifiedGear[memberId] ?? [];
  if (purified.includes(itemId)) {
    return { save, unlockedCodexIds: [], message: `[${item.name}] 已完成 5 人本圣光净化，焕发金色神圣光辉！` };
  }
  const tb = computeTalentBonuses(save);
  const cost = Math.round(30 * (1 - tb.supplyDiscountRate));
  const dungeon = getPurifyDungeonForItem(item);
  const beforeIlvl = getMemberEffectiveItemLevel(member, save, pack);
  const nextBond = Math.min(100, (save.campaign.rosterBond[memberId] ?? 55) + 6);

  const draft: SaveEnvelope = {
    ...save,
    campaign: {
      ...save.campaign,
      resources: applyResourceDelta(save.campaign.resources, {
        gold: -cost,
        cohesion: 5,
        reputation: 4,
        sanity: 3,
      }),
      rosterBond: {
        ...save.campaign.rosterBond,
        [memberId]: nextBond,
      },
      purifiedGear: {
        ...save.campaign.purifiedGear,
        [memberId]: [...purified, itemId],
      },
    },
  };
  const afterIlvl = getMemberEffectiveItemLevel(member, draft, pack);
  const { save: withCodex, newlyUnlocked } = unlockCodexIds(draft, [
    'codex_t1_purification',
  ]);
  return {
    save: withCodex,
    unlockedCodexIds: newlyUnlocked,
    message: `✨ 5人本极速通关【${dungeon.dungeonName}】斩杀 ${dungeon.bossName}（-${cost}G）！${member.name} 的 [${item.name}] 圣光净化成功，装等 ${beforeIlvl} → ${afterIlvl}（+${PURIFY_GEAR_ILVL_BONUS}）！`,
  };
}

export interface DummyParseResult {
  rows: DamageMeterRow[];
  totalRaidDps: number;
  totalDamageWan: number;
  durationSec: number;
  usedBloodlust: boolean;
  buffTags: string[];
  banter: Array<{
    speaker: string;
    memberId: string;
    classId: string;
    colorHex: string;
    text: string;
  }>;
}

/**
 * 营地木桩 30 秒爆发打榜（纯无头确定性计算：完整吃满已穿紫装 + 圣光净化装等 + 小队光环 + 狗团天赋 + 可选嗜血！）
 */
export function simulateDummyParse(
  save: SaveEnvelope,
  pack: ContentPack,
  options?: { useBloodlust?: boolean },
): CampaignActionResult<DummyParseResult> {
  const useBloodlust = options?.useBloodlust ?? false;
  const durationSec = 30;
  const origin = getCommanderOrigin(save.campaign.commanderOriginId);
  const tb = computeTalentBonuses(save);
  const evalInfo = evaluateSquadComposition(
    pack,
    save.campaign.activeRosterIds,
    save.campaign.selectedBossId,
    save.campaign.prepBuffs,
  );
  const rng = createPrng(
    (save.campaign.rngState +
      save.campaign.week * 1013 +
      (useBloodlust ? 7777 : 3333) +
      Object.values(save.campaign.memberGear).reduce((s, a) => s + a.length * 97, 0) +
      Object.values(save.campaign.purifiedGear).reduce((s, a) => s + a.length * 211, 0)) >>>
      0,
  );

  const classById = new Map(pack.classes.map((c) => [c.id, c]));
  const traitById = new Map(pack.traits.map((t) => [t.id, t]));
  const memberById = new Map(pack.members.map((m) => [m.id, m]));

  const hasWindfury = evalInfo.synergies.some((s) => s.id === 'syn_windfury_melee');
  const lustAvgMult = useBloodlust
    ? 1 + (tb.bloodlustDpsMult - 1) * Math.min(1, tb.bloodlustDurationSec / durationSec)
    : 1;

  const squadMult =
    (1 +
      evalInfo.totalDpsBonus +
      origin.combatBonuses.dpsBonus +
      tb.raidDpsBonus) *
    lustAvgMult;

  const buffTags: string[] = [];
  if (evalInfo.synergies.length > 0) {
    for (const syn of evalInfo.synergies) {
      if (syn.dpsBonus > 0) buffTags.push(`${syn.name} +${Math.round(syn.dpsBonus * 100)}%`);
    }
  }
  if (tb.raidDpsBonus > 0) {
    buffTags.push(`天赋·风怒编队学 +${Math.round(tb.raidDpsBonus * 100)}%`);
  }
  if (save.campaign.prepBuffs.flasked) {
    buffTags.push('自然侵攻合剂 +12%');
  }
  if (useBloodlust) {
    buffTags.push(
      `🔥 嗜血爆发 (${tb.bloodlustDurationSec}s +${Math.round((tb.bloodlustDpsMult - 1) * 100)}%)`,
    );
  }
  const purifiedTotal = save.campaign.activeRosterIds.reduce(
    (s, id) => s + (save.campaign.purifiedGear[id]?.length ?? 0),
    0,
  );
  if (purifiedTotal > 0) {
    buffTags.push(`✨ 已净化圣光紫装 ×${purifiedTotal}`);
  }

  const rawUnits = save.campaign.activeRosterIds
    .map((id) => memberById.get(id))
    .filter((m): m is MemberDef => Boolean(m))
    .map((m) => {
      const cls = classById.get(m.classId)!;
      let traitDps = 0;
      for (const tid of m.traitIds) {
        traitDps += traitById.get(tid)?.dpsMod ?? 0;
      }
      const effIlvl = getMemberEffectiveItemLevel(m, save, pack);
      const bond = save.campaign.rosterBond[m.id] ?? 55;
      const bondMult = bond >= 80 ? 1.05 : bond >= 65 ? 1.02 : 1;
      const ilvlMult = 1 + (effIlvl - 58) * 0.025;
      const base =
        m.primaryRole === 'healer'
          ? Math.max(95, m.referenceDps * 0.35 + cls.baseDps * 0.25)
          : Math.max(m.referenceDps, cls.baseDps);
      const variance = 0.94 + rng.next() * 0.14;
      const dps = Math.round(
        Math.max(80, base * ilvlMult * (1 + traitDps) * bondMult * squadMult * variance),
      );
      const totalDamage = dps * durationSec;
      return {
        member: m,
        cls,
        dps,
        totalDamage,
      };
    })
    .sort((a, b) => b.dps - a.dps);

  const topDps = Math.max(1, rawUnits[0]?.dps ?? 1);
  const rows: DamageMeterRow[] = rawUnits.slice(0, 10).map((u, idx) => ({
    rank: idx + 1,
    memberId: u.member.id,
    name: u.member.name,
    classId: u.member.classId,
    className: u.cls.name,
    iconKey: u.cls.iconKey,
    colorHex: u.cls.colorHex,
    dps: u.dps,
    totalDamageWan: Number((u.totalDamage / 10000).toFixed(2)),
    barPercent: Math.max(12, Math.min(100, Math.round((u.dps / topDps) * 100))),
  }));

  const totalRaidDps = rawUnits.reduce((s, u) => s + u.dps, 0);
  const totalDamageWan = Number(((totalRaidDps * durationSec) / 10000).toFixed(1));

  const banter: DummyParseResult['banter'] = [];
  if (rawUnits[0]) {
    banter.push({
      speaker: rawUnits[0].member.name,
      memberId: rawUnits[0].member.id,
      classId: rawUnits[0].member.classId,
      colorHex: rawUnits[0].cls.colorHex,
      text: useBloodlust
        ? `开嗜血打木桩狂轰 ${rawUnits[0].dps} 秒伤！狗团快进本，我现在手热得发烫！`
        : `${rawUnits[0].dps} 秒伤榜一拿下！谁还敢抢我风怒萨的位置？`,
    });
  }
  if (rawUnits[1]) {
    banter.push({
      speaker: rawUnits[1].member.name,
      memberId: rawUnits[1].member.id,
      classId: rawUnits[1].member.classId,
      colorHex: rawUnits[1].cls.colorHex,
      text: `才差 ${Math.max(1, (rawUnits[0]?.dps ?? 0) - rawUnits[1].dps)} 秒伤！刚才少触发一次暴击，进本我必反超！`,
    });
  }
  const bottomDps = [...rawUnits].reverse().find((u) => u.member.primaryRole !== 'healer') ?? rawUnits[rawUnits.length - 1];
  if (bottomDps && bottomDps.member.id !== rawUnits[0]?.member.id) {
    banter.push({
      speaker: bottomDps.member.name,
      memberId: bottomDps.member.id,
      classId: bottomDps.member.classId,
      colorHex: bottomDps.cls.colorHex,
      text:
        bottomDps.member.id === 'mem_hengji'
          ? '？？？？？谁截木桩图还往下拉的！人家刚才切了奶德天赋好不好！！'
          : '木桩又不会躲技能，我这叫留大招进本再打，狗团别盯着统计表看！',
    });
  }

  const { save: withCodex, newlyUnlocked } = unlockCodexIds(save, [
    'codex_dummy_parse_god',
  ]);

  return {
    save: {
      ...withCodex,
      campaign: { ...withCodex.campaign, rngState: rng.getState() },
    },
    unlockedCodexIds: newlyUnlocked,
    message: `🪵 营地木桩 30 秒打榜完成！全团秒伤 ${totalRaidDps.toLocaleString()} DPS，榜一 ${rows[0]?.name ?? '主力'} (${rows[0]?.dps ?? 0} 秒伤)！`,
    data: {
      rows,
      totalRaidDps,
      totalDamageWan,
      durationSec,
      usedBloodlust: useBloodlust,
      buffTags,
      banter,
    },
  };
}

/**
 * 狗团在英雄检视面板亲自请战友喝一杯营地麦酒（每周每人限 1 次，-15G，+10 羁绊，解锁温情图鉴）
 */
export function treatMemberCampfireAle(
  save: SaveEnvelope,
  pack: ContentPack,
  memberId: string,
): CampaignActionResult {
  const member = pack.members.find((m) => m.id === memberId);
  if (!member) {
    return { save, unlockedCodexIds: [], message: '未找到该团员档案。' };
  }
  if (save.campaign.treatedMemberIds.includes(memberId)) {
    return {
      save,
      unlockedCodexIds: [],
      message: `本周已经请 ${member.name} 喝过营地麦酒啦，下周 CD 再碰杯！`,
    };
  }
  const tb = computeTalentBonuses(save);
  const cost = tb.aleCostGold;
  const curBond = save.campaign.rosterBond[memberId] ?? 55;
  const nextBond = Math.min(100, curBond + tb.aleBondGain);
  const draft: SaveEnvelope = {
    ...save,
    campaign: {
      ...save.campaign,
      resources: applyResourceDelta(save.campaign.resources, {
        gold: -cost,
        cohesion: tb.aleCohesionGain,
        sanity: 2,
      }),
      rosterBond: {
        ...save.campaign.rosterBond,
        [memberId]: nextBond,
      },
      treatedMemberIds: [...save.campaign.treatedMemberIds, memberId],
    },
  };
  const { save: withCodex, newlyUnlocked } = unlockCodexIds(draft, [
    'codex_heart_campfire_ale',
  ]);
  return {
    save: withCodex,
    unlockedCodexIds: newlyUnlocked,
    message: `🍺 狗团请 ${member.name} 喝了一杯热腾腾的铁炉堡麦酒（-${cost}G）！羁绊升至 ${nextBond}/100，凝聚 +${tb.aleCohesionGain}！`,
  };
}

export function investCommanderTalent(
  save: SaveEnvelope,
  talentId: string,
): CampaignActionResult {
  const def = COMMANDER_TALENTS.find((t) => t.id === talentId);
  if (!def) {
    return { save, unlockedCodexIds: [], message: '未找到该天赋节点。' };
  }
  const pts = getTalentPointStatus(save);
  if (pts.available <= 0) {
    return { save, unlockedCodexIds: [], message: '当前没有剩余指挥天赋点，击败更多首领即可获得！' };
  }
  const curRank = save.campaign.commanderTalents[talentId] ?? 0;
  if (curRank >= def.maxRank) {
    return { save, unlockedCodexIds: [], message: `天赋「${def.name}」已点满！` };
  }
  const draft: SaveEnvelope = {
    ...save,
    campaign: {
      ...save.campaign,
      commanderTalents: {
        ...save.campaign.commanderTalents,
        [talentId]: curRank + 1,
      },
    },
  };
  const { save: withCodex, newlyUnlocked } = unlockCodexIds(draft, [
    'codex_meme_talent_master',
  ]);
  return {
    save: withCodex,
    unlockedCodexIds: newlyUnlocked,
    message: `🌟 已点亮指挥天赋「${def.name}」(${curRank + 1}/${def.maxRank})！`,
  };
}

export function resetCommanderTalents(save: SaveEnvelope): CampaignActionResult {
  const pts = getTalentPointStatus(save);
  if (pts.spent === 0) {
    return { save, unlockedCodexIds: [], message: '尚未投入任何天赋点，无需洗点。' };
  }
  const nextSave: SaveEnvelope = {
    ...save,
    campaign: {
      ...save.campaign,
      resources: applyResourceDelta(save.campaign.resources, { gold: -20 }),
      commanderTalents: {},
    },
  };
  return {
    save: nextSave,
    unlockedCodexIds: [],
    message: `🔄 职业训练师收了 20G 洗点费，已返还全部 ${pts.spent} 点狗团天赋！`,
  };
}

export interface LootSettlementLedger {
  bossId: string;
  bossName: string;
  lootRule: LootRule;
  items: LootAuctionItem[];
  totalPotGold: number;
  leaderSubsidyGold: number;
  repairCostGold: number;
  perMemberSplitGold: number;
  guildBankNetGold: number;
  resourceEffects: ResourceDelta;
  closingShout: string;
  unlockedCodexIds: string[];
}

export interface NgaPostSummary {
  headline: string;
  author: string;
  body: string;
  replies: Array<{ author: string; classId?: string; text: string }>;
}

export interface CampaignActionResult<T = undefined> {
  save: SaveEnvelope;
  unlockedCodexIds: string[];
  message: string;
  data?: T;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(v)));
}

export function applyResourceDelta(
  res: SaveResources,
  delta: ResourceDelta,
): SaveResources {
  return {
    sanity: clamp(res.sanity + (delta.sanity ?? 0), 0, 100),
    gold: res.gold + (delta.gold ?? 0),
    silver: res.silver,
    cohesion: clamp(res.cohesion + (delta.cohesion ?? 0), 0, 100),
    reputation: clamp(res.reputation + (delta.reputation ?? 0), 0, 100),
  };
}

export function unlockCodexIds(
  save: SaveEnvelope,
  ids: readonly (string | undefined)[],
): { save: SaveEnvelope; newlyUnlocked: string[] } {
  const existing = new Set(save.profile.unlockedCodexIds);
  const newlyUnlocked: string[] = [];
  for (const id of ids) {
    if (id && !existing.has(id)) {
      existing.add(id);
      newlyUnlocked.push(id);
    }
  }
  if (newlyUnlocked.length === 0) {
    return { save, newlyUnlocked };
  }
  return {
    save: {
      ...save,
      profile: {
        ...save.profile,
        unlockedCodexIds: [...save.profile.unlockedCodexIds, ...newlyUnlocked],
      },
    },
    newlyUnlocked,
  };
}

export function getBossOrDefault(pack: ContentPack, bossId: string): BossDef {
  return pack.bosses.find((b) => b.id === bossId) ?? pack.bosses[0]!;
}

export function evaluateSquadComposition(
  pack: ContentPack,
  rosterIds: readonly string[],
  bossId: string,
  prepBuffs?: SaveEnvelope['campaign']['prepBuffs'],
  save?: SaveEnvelope,
): SquadEvaluation {
  const boss = getBossOrDefault(pack, bossId);
  const memberById = new Map<string, MemberDef>(pack.members.map((m) => [m.id, m]));
  const roster = rosterIds
    .map((id) => memberById.get(id))
    .filter((m): m is MemberDef => Boolean(m))
    .map((m) => (save ? resolveEffectiveMemberDef(m, save) : m));

  let tanks = 0;
  let healers = 0;
  let melee = 0;
  let ranged = 0;
  let flexTanks = 0;
  let flexHealers = 0;
  const flexTankNames: string[] = [];
  const flexHealerNames: string[] = [];
  let hasShaman = false;
  let hasWarlock = false;
  let hasCrownDeputy = false;
  let interruptCount = 0;
  let chillCount = 0;

  for (const m of roster) {
    if (m.primaryRole === 'tank') tanks++;
    else if (m.primaryRole === 'healer') healers++;
    else if (m.primaryRole === 'melee') melee++;
    else ranged++;

    if (m.primaryRole !== 'tank' && m.secondaryRole === 'tank') {
      flexTanks++;
      flexTankNames.push(m.name.split(' ')[0]!);
    }
    if (m.primaryRole !== 'healer' && m.secondaryRole === 'healer') {
      flexHealers++;
      flexHealerNames.push(m.name.split(' ')[0]!);
    }

    if (m.classId === 'shaman') hasShaman = true;
    if (m.classId === 'warlock') hasWarlock = true;
    if (m.hasLeaderCrown) hasCrownDeputy = true;
    if (m.traitIds.includes('trait_interrupt_lover') || m.classId === 'rogue') {
      interruptCount++;
    }
    if (
      m.traitIds.includes('trait_snack_chill') ||
      m.traitIds.includes('trait_campfire_healer')
    ) {
      chillCount++;
    }
  }

  const synergies: SquadSynergy[] = [];
  if (hasShaman && melee >= 2) {
    synergies.push({
      id: 'syn_windfury_melee',
      name: '风怒图腾菜刀队',
      description: '萨满配近战物理组：全团 DPS +10%',
      dpsBonus: 0.1,
      hpsBonus: 0,
      mitigationBonus: 0,
      tiltResistBonus: 0,
      commandCdBonus: 0,
    });
  }
  if (hasWarlock) {
    synergies.push({
      id: 'syn_warlock_cookies',
      name: '术士糖门后勤',
      description: '治疗石与灵魂石就位：减伤 +6%，治疗 +5%',
      dpsBonus: 0,
      hpsBonus: 0.05,
      mitigationBonus: 0.06,
      tiltResistBonus: 0,
      commandCdBonus: 0,
    });
  }
  if (interruptCount >= 2) {
    synergies.push({
      id: 'syn_interrupt_chain',
      name: '职业打断链',
      description: '多名打断好手盯读条：DPS +5%，指挥冷却 -8%',
      dpsBonus: 0.05,
      hpsBonus: 0,
      mitigationBonus: 0,
      tiltResistBonus: 0,
      commandCdBonus: 0.08,
    });
  }
  if (hasCrownDeputy) {
    synergies.push({
      id: 'syn_crown_deputy',
      name: '皇冠副指挥辅助',
      description: '安霍尔盯时间轴做水：指挥冷却 -14%，治疗 +4%',
      dpsBonus: 0.02,
      hpsBonus: 0.04,
      mitigationBonus: 0,
      tiltResistBonus: 0.05,
      commandCdBonus: 0.14,
    });
  }
  if (chillCount >= 2) {
    synergies.push({
      id: 'syn_chill_vibe',
      name: '篝火降血压光环',
      description: '氛围组暖场兜底：团员红温增速 -20%',
      dpsBonus: 0,
      hpsBonus: 0,
      mitigationBonus: 0,
      tiltResistBonus: 0.2,
      commandCdBonus: 0,
    });
  }

  const recommendedTanks = boss.raidSize >= 20 ? 3 : boss.raidSize === 5 ? 1 : 2;
  const recommendedHealers = boss.raidSize >= 20 ? 4 : boss.raidSize === 5 ? 1 : 2;
  const minRequiredSize = boss.raidSize >= 20 ? 15 : boss.raidSize === 5 ? 4 : 8;
  const effectiveTanks = tanks + flexTanks;
  const effectiveHealers = healers + flexHealers;

  const warnings: string[] = [];
  if (roster.length < boss.raidSize) {
    warnings.push(
      `当前仅 ${roster.length}/${boss.raidSize} 人（${roster.length < minRequiredSize ? '人数过少无法开团' : '少人硬打压力偏高'}）`,
    );
  }
  if (effectiveTanks === 0) {
    warnings.push(`缺少坦克（当前 0，可去酒馆「4=1 急招坦克」或编入带副T职业如大漠/失信/柠檬味）`);
  } else if (tanks === 0 && flexTanks > 0) {
    warnings.push(`副职客串主T（由 ${flexTankNames.slice(0, 2).join('/')} 切防/熊形态扛怪，可直接开团！）`);
  } else if (tanks < recommendedTanks) {
    warnings.push(`专职坦克偏少（当前 ${tanks}，建议 ${recommendedTanks} 名）`);
  }
  if (effectiveHealers === 0) {
    warnings.push(`缺少治疗（当前 0，可去酒馆「4=1 急招治疗」或编入副奶）`);
  } else if (healers === 0 && flexHealers > 0) {
    warnings.push(`副职客串主奶（由 ${flexHealerNames.slice(0, 2).join('/')} 切奶加血，可直接开团！）`);
  } else if (healers < recommendedHealers) {
    warnings.push(`专职治疗偏紧（当前 ${healers}，建议 ${recommendedHealers} 名）`);
  }

  const partyTactics = evaluatePartyTactics(pack, rosterIds);
  const routeSpec = save ? getGuildRouteSpec(save.campaign.guildRoute) : null;

  const totalDpsBonus =
    synergies.reduce((s, x) => s + x.dpsBonus, 0) +
    partyTactics.totalDpsBonus +
    (routeSpec?.combatBonuses.dpsBonus ?? 0) +
    (prepBuffs?.flasked ? 0.12 : 0);
  const totalHpsBonus =
    synergies.reduce((s, x) => s + x.hpsBonus, 0) +
    partyTactics.totalHpsBonus +
    (routeSpec?.combatBonuses.hpsBonus ?? 0) +
    (prepBuffs?.flasked ? 0.1 : 0);
  const totalMitigationBonus =
    synergies.reduce((s, x) => s + x.mitigationBonus, 0) +
    partyTactics.totalMitigationBonus +
    (routeSpec?.combatBonuses.mitigationBonus ?? 0) +
    (prepBuffs?.resistPotions ? 0.15 : 0);
  const totalTiltResistBonus =
    synergies.reduce((s, x) => s + x.tiltResistBonus, 0) +
    (routeSpec?.combatBonuses.tiltResistBonus ?? 0) +
    (prepBuffs?.repairBot ? 0.2 : 0);
  const totalCommandCdBonus = Math.min(
    0.35,
    synergies.reduce((s, x) => s + x.commandCdBonus, 0),
  );

  return {
    boss,
    total: roster.length,
    required: boss.raidSize,
    tanks,
    healers,
    melee,
    ranged,
    recommendedTanks,
    recommendedHealers,
    synergies,
    warnings,
    canLaunch:
      roster.length >= minRequiredSize &&
      effectiveTanks >= 1 &&
      effectiveHealers >= 1,
    totalDpsBonus,
    totalHpsBonus,
    totalMitigationBonus,
    totalTiltResistBonus,
    totalCommandCdBonus,
  };
}

export function finalizeCharacterCreation(
  save: SaveEnvelope,
  pack: ContentPack,
  params: {
    commanderTitle: string;
    guildName: string;
    originId: CommanderOriginId;
    starterRosterIds: string[];
  },
): CampaignActionResult {
  const origin = getCommanderOrigin(params.originId);
  const validIds = new Set(pack.members.map((m) => m.id));
  const picked = Array.from(
    new Set(params.starterRosterIds.filter((id) => validIds.has(id))),
  ).slice(0, 10);

  if (picked.length < 8) {
    return {
      save,
      unlockedCodexIds: [],
      message: `首发开荒班底至少需要选满 8 人（推荐 10 人），当前仅 ${picked.length} 人`,
    };
  }

  const pickedSet = new Set(picked);
  const benchMemberIds = pack.members
    .filter(
      (m) =>
        m.castTier !== 'pug_blindbox' &&
        m.castTier !== 'rookie_pug' &&
        !m.isPlayerAvatar &&
        !pickedSet.has(m.id),
    )
    .map((m) => m.id);
  const lfgCandidateIds = pack.members
    .filter((m) => m.castTier === 'pug_blindbox' && !pickedSet.has(m.id))
    .slice(0, 4)
    .map((m) => m.id);

  const rosterBond: Record<string, number> = { ...save.campaign.rosterBond };
  for (const m of pack.members) {
    if (pickedSet.has(m.id)) {
      rosterBond[m.id] = 62;
    } else if (m.castTier !== 'pug_blindbox') {
      rosterBond[m.id] = rosterBond[m.id] ?? 50;
    }
  }

  const title = params.commanderTitle.trim() || '狗团';
  const guild = params.guildName.trim() || '长生寓深穴开荒大队';

  const nextSave: SaveEnvelope = {
    ...save,
    campaign: {
      ...save.campaign,
      commanderTitle: title,
      commanderOriginId: origin.id,
      guildName: guild,
      setupCompleted: true,
      phase: 'PREP_RECRUIT',
      storyAct: 2,
      selectedBossId: 'boss_barrow_chillhowl',
      prepActionsLeft: origin.startingPrepActions,
      resources: { ...origin.startingResources },
      ownedMemberIds: Array.from(new Set([...picked, ...benchMemberIds])),
      activeRosterIds: picked,
      benchMemberIds,
      lfgCandidateIds,
      rosterBond,
    },
  };

  return {
    save: nextSave,
    unlockedCodexIds: [],
    message: `${title}（${origin.name}）已正式建团「${guild}」，首发 ${picked.length} 人集结深穴营地！`,
  };
}

export function selectTargetBoss(
  save: SaveEnvelope,
  pack: ContentPack,
  bossId: string,
): CampaignActionResult {
  const boss = getBossOrDefault(pack, bossId);
  const maxActive =
    boss.raidSize === 20 && save.campaign.storyAct === 3 ? 25 : boss.raidSize;
  let active = [...save.campaign.activeRosterIds];
  let bench = [...save.campaign.benchMemberIds];

  if (active.length > maxActive) {
    const overflow = active.slice(maxActive);
    active = active.slice(0, maxActive);
    bench = [...overflow, ...bench];
  }

  return {
    save: {
      ...save,
      campaign: {
        ...save.campaign,
        selectedBossId: boss.id,
        activeRosterIds: active,
        benchMemberIds: bench,
      },
    },
    unlockedCodexIds: [],
    message: `已锁定本周攻坚目标：${boss.raidName} · ${boss.name}（目标人数 ${boss.raidSize}${maxActive > boss.raidSize ? '–25' : ''} 人）`,
  };
}

export function autoFillRoster(
  save: SaveEnvelope,
  pack: ContentPack,
): CampaignActionResult {
  const boss = getBossOrDefault(pack, save.campaign.selectedBossId);
  const absentSet = new Set(save.campaign.absentMemberIds);
  const ownedIds = getOwnedMemberIds(save);
  const poolIds = ownedIds.filter((id) => !absentSet.has(id));

  const memberById = new Map(pack.members.map((m) => [m.id, m]));
  const available = poolIds
    .map((id) => memberById.get(id))
    .filter((m): m is MemberDef => Boolean(m))
    .map((m) => resolveEffectiveMemberDef(m, save));

  const targetSize = boss.raidSize;
  const needTanks = targetSize >= 20 ? 3 : targetSize === 5 ? 1 : 2;
  const needHealers = targetSize >= 20 ? 5 : targetSize === 5 ? 1 : 3;

  const picked: MemberDef[] = [];
  const pickedSet = new Set<string>();

  // 若玩家本人化身已加入队伍，始终优先站在 1 号位亲自领队！
  const playerAvatar = available.find((m) => m.id === PLAYER_AVATAR_ID);
  if (playerAvatar) {
    picked.push(playerAvatar);
    pickedSet.add(playerAvatar.id);
  }

  const pickByRole = (role: MemberDef['primaryRole'], targetRoleCount: number) => {
    const already = picked.filter(
      (m) => m.primaryRole === role || m.secondaryRole === role,
    ).length;
    const need = Math.max(0, targetRoleCount - already);
    if (need <= 0) return;
    const primaryCandidates = available
      .filter((m) => !pickedSet.has(m.id) && m.primaryRole === role)
      .sort((a, b) => b.skill - a.skill);
    const flexCandidates = available
      .filter(
        (m) => !pickedSet.has(m.id) && m.primaryRole !== role && m.secondaryRole === role,
      )
      .sort((a, b) => b.skill - a.skill);
    for (const c of [...primaryCandidates, ...flexCandidates].slice(0, need)) {
      if (picked.length >= targetSize) break;
      picked.push(c);
      pickedSet.add(c.id);
    }
  };

  pickByRole('tank', needTanks);
  pickByRole('healer', needHealers);

  // 尽量补入副T（如失信被执行/大漠）与高伤主力
  const remaining = available
    .filter((m) => !pickedSet.has(m.id))
    .sort((a, b) => (b.referenceDps + b.skill * 3) - (a.referenceDps + a.skill * 3));

  for (const m of remaining) {
    if (picked.length >= targetSize) break;
    picked.push(m);
    pickedSet.add(m.id);
  }

  const nextActive = picked.map((m) => m.id);
  const nextBench = ownedIds.filter((id) => !pickedSet.has(id));

  return {
    save: {
      ...save,
      campaign: {
        ...save.campaign,
        activeRosterIds: nextActive,
        benchMemberIds: nextBench,
      },
    },
    unlockedCodexIds: [],
    message: `已按 ${boss.raidName} 标准配置一键编排 ${nextActive.length}/${targetSize} 人出战阵容！`,
  };
}

export function toggleRosterMember(
  save: SaveEnvelope,
  pack: ContentPack,
  memberId: string,
): CampaignActionResult {
  const boss = getBossOrDefault(pack, save.campaign.selectedBossId);
  const maxActive =
    boss.raidSize === 20 && save.campaign.storyAct === 3 ? 25 : boss.raidSize;
  const member = pack.members.find((m) => m.id === memberId);
  if (!member) {
    return { save, unlockedCodexIds: [], message: '未找到指定团员' };
  }

  const isActive = save.campaign.activeRosterIds.includes(memberId);
  if (isActive) {
    return {
      save: {
        ...save,
        campaign: {
          ...save.campaign,
          activeRosterIds: save.campaign.activeRosterIds.filter((id) => id !== memberId),
          benchMemberIds: [memberId, ...save.campaign.benchMemberIds.filter((id) => id !== memberId)],
        },
      },
      unlockedCodexIds: [],
      message: `已将 ${member.name} 调至替补席`,
    };
  }

  if (save.campaign.absentMemberIds.includes(memberId)) {
    return {
      save,
      unlockedCodexIds: [],
      message: `${member.name} 本周已批准请假，无法排入主力名单`,
    };
  }

  if (save.campaign.activeRosterIds.length >= maxActive) {
    return {
      save,
      unlockedCodexIds: [],
      message: `当前 ${boss.raidName} 名单已满 ${maxActive} 人，请先移出 1 人再替换`,
    };
  }

  return {
    save: {
      ...save,
      campaign: {
        ...save.campaign,
        activeRosterIds: [...save.campaign.activeRosterIds, memberId],
        benchMemberIds: save.campaign.benchMemberIds.filter((id) => id !== memberId),
      },
    },
    unlockedCodexIds: [],
    message: `已将 ${member.name} 编入主力出战阵容`,
  };
}

export function inspectLfgCandidate(
  save: SaveEnvelope,
  pack: ContentPack,
  memberId: string,
): CampaignActionResult {
  const member = pack.members.find((m) => m.id === memberId);
  if (!member) {
    return { save, unlockedCodexIds: [], message: '集合石中未找到该求组玩家' };
  }
  if (save.campaign.inspectedMemberIds.includes(memberId)) {
    return { save, unlockedCodexIds: [], message: `${member.name} 已查过成分，隐藏词条已全部公开` };
  }
  if (save.campaign.prepActionsLeft <= 0) {
    return { save, unlockedCodexIds: [], message: '本周整备行动点已用完，可直接入组或进入开团布阵' };
  }

  const codexToUnlock: string[] = ['codex_meme_blind_lfg'];
  if (member.traitIds.includes('trait_silent_carry')) {
    codexToUnlock.push('codex_warm_silent_carry');
  }
  if (member.traitIds.includes('trait_rp_immersed')) {
    codexToUnlock.push('codex_meme_rp_clash');
  }

  const updated: SaveEnvelope = {
    ...save,
    campaign: {
      ...save.campaign,
      prepActionsLeft: save.campaign.prepActionsLeft - 1,
      inspectedMemberIds: [...save.campaign.inspectedMemberIds, memberId],
    },
  };
  const { save: withCodex, newlyUnlocked } = unlockCodexIds(updated, codexToUnlock);

  const traitNames = member.traitIds
    .map((tid) => pack.traits.find((t) => t.id === tid)?.name ?? tid)
    .join('、');

  return {
    save: withCodex,
    unlockedCodexIds: newlyUnlocked,
    message: `密语验货完成！${member.name} 真实手法 ${member.skill}，词条暴露：[${traitNames}]`,
  };
}

export function recruitLfgCandidate(
  save: SaveEnvelope,
  pack: ContentPack,
  memberId: string,
): CampaignActionResult {
  const member = pack.members.find((m) => m.id === memberId);
  if (!member) {
    return { save, unlockedCodexIds: [], message: '未找到该集合石求组玩家' };
  }
  if (!save.campaign.lfgCandidateIds.includes(memberId)) {
    return { save, unlockedCodexIds: [], message: `${member.name} 已经入团` };
  }

  const boss = getBossOrDefault(pack, save.campaign.selectedBossId);
  const hasRoomInActive = save.campaign.activeRosterIds.length < boss.raidSize;
  const nextActive = hasRoomInActive
    ? [...save.campaign.activeRosterIds, memberId]
    : save.campaign.activeRosterIds;
  const nextBench = hasRoomInActive
    ? save.campaign.benchMemberIds
    : [memberId, ...save.campaign.benchMemberIds];

  const codexToUnlock: string[] = ['codex_meme_blind_lfg'];
  if (member.traitIds.includes('trait_celestial_glider')) {
    codexToUnlock.push('codex_meme_celestial_glide');
  }
  if (member.traitIds.includes('trait_rp_immersed')) {
    codexToUnlock.push('codex_meme_rp_clash');
  }
  if (member.traitIds.includes('trait_silent_carry')) {
    codexToUnlock.push('codex_warm_silent_carry');
  }

  const nextSave: SaveEnvelope = {
    ...save,
    campaign: {
      ...save.campaign,
      lfgCandidateIds: save.campaign.lfgCandidateIds.filter((id) => id !== memberId),
      inspectedMemberIds: Array.from(
        new Set([...save.campaign.inspectedMemberIds, memberId]),
      ),
      ownedMemberIds: Array.from(new Set([...getOwnedMemberIds(save), memberId])),
      activeRosterIds: nextActive,
      benchMemberIds: nextBench,
      rosterBond: {
        ...save.campaign.rosterBond,
        [memberId]: 45,
      },
    },
  };
  const { save: withCodex, newlyUnlocked } = unlockCodexIds(nextSave, codexToUnlock);

  return {
    save: withCodex,
    unlockedCodexIds: newlyUnlocked,
    message: `盲盒开箱！已邀请 ${member.name} 加入${hasRoomInActive ? '主力出战名单' : '公会替补席'}`,
  };
}

export function purchasePrepSupply(
  save: SaveEnvelope,
  supplyKey: PrepSupplyKey,
): CampaignActionResult {
  const spec = PREP_SUPPLIES.find((s) => s.key === supplyKey);
  if (!spec) {
    return { save, unlockedCodexIds: [], message: '未知补给项' };
  }

  const flagKey: keyof SaveEnvelope['campaign']['prepBuffs'] =
    supplyKey === 'flasks'
      ? 'flasked'
      : supplyKey === 'resistPotions'
        ? 'resistPotions'
        : supplyKey === 'brooch'
          ? 'broochReady'
          : 'repairBot';

  if (save.campaign.prepBuffs[flagKey]) {
    return { save, unlockedCodexIds: [], message: `本周已购置「${spec.name}」` };
  }

  const tb = computeTalentBonuses(save);
  const actualCost = Math.round(spec.costGold * (1 - tb.supplyDiscountRate));

  const delta: ResourceDelta = {
    gold: -actualCost,
    cohesion: supplyKey === 'brooch' ? 8 : 3,
    reputation: supplyKey === 'brooch' ? 6 : 1,
  };

  const nextSave: SaveEnvelope = {
    ...save,
    campaign: {
      ...save.campaign,
      resources: applyResourceDelta(save.campaign.resources, delta),
      prepBuffs: {
        ...save.campaign.prepBuffs,
        [flagKey]: true,
      },
    },
  };

  return {
    save: nextSave,
    unlockedCodexIds: [],
    message: `已从公修金库支出 ${actualCost}G${tb.supplyDiscountRate > 0 ? '（药剂师7折）' : ''} 购置「${spec.name}」`,
  };
}

export function drawNextEvent(
  save: SaveEnvelope,
  pack: ContentPack,
  phase: EventDef['phase'],
): { event: EventDef | null; nextRngState: number } {
  const rng = createPrng(save.campaign.rngState || save.campaign.seed + save.campaign.week * 97);
  const triggered = new Set(save.campaign.triggeredEventIds);
  const currentAct = save.campaign.storyAct ?? 2;
  const route = save.campaign.guildRoute;
  const candidates = pack.events.filter(
    (e) =>
      e.phase === phase &&
      (!e.minAct || e.minAct <= currentAct) &&
      (!e.routeTag || e.routeTag === route),
  );
  if (candidates.length === 0) {
    return { event: null, nextRngState: rng.getState() };
  }

  // 若已选定路线，优先抽取未触发过的路线专属现实两难事件
  if (phase === 'prep' && route) {
    const freshRoute = candidates.filter((e) => e.routeTag === route && !triggered.has(e.id));
    if (freshRoute.length > 0 && rng.next() < 0.65) {
      return { event: rng.pick(freshRoute), nextRngState: rng.getState() };
    }
  }

  // 若处于 Act 1 5人草创期，优先触发草创萌新与毛霸天嘲讽剧情事件
  if (phase === 'prep' && currentAct === 1) {
    const freshAct1 = candidates.filter((e) => e.minAct === 1 && !triggered.has(e.id));
    if (freshAct1.length > 0) {
      return { event: rng.pick(freshAct1), nextRngState: rng.getState() };
    }
  }

  // 若哼唧姐姐在团里且尚未触发本周请假事件，按其 leaveChance 优先抽取经典请假条
  if (phase === 'prep') {
    const owned = getOwnedMemberIds(save);
    const hengji = owned.includes('mem_hengji')
      ? pack.members.find((m) => m.id === 'mem_hengji')
      : undefined;
    const hengjiLeaveEv = candidates.find(
      (e) => e.id === 'ev_hengji_chronic_leave' && !triggered.has(e.id),
    );
    if (hengji && hengjiLeaveEv && rng.next() < (hengji.leaveChance || 0.45)) {
      return { event: hengjiLeaveEv, nextRngState: rng.getState() };
    }
  }

  const fresh = candidates.filter((e) => !triggered.has(e.id));
  const pool = fresh.length > 0 ? fresh : candidates;
  const picked = rng.pick(pool);
  return { event: picked, nextRngState: rng.getState() };
}

export function resolveEventChoice(
  save: SaveEnvelope,
  pack: ContentPack,
  eventId: string,
  choiceId: string,
  consumePrepAction = false,
): CampaignActionResult<{ resultText: string; effects: ResourceDelta }> {
  const ev = pack.events.find((e) => e.id === eventId);
  if (!ev) {
    return { save, unlockedCodexIds: [], message: '未找到对应事件' };
  }
  const choice = ev.choices.find((c) => c.id === choiceId);
  if (!choice) {
    return { save, unlockedCodexIds: [], message: '未找到对应选项' };
  }

  let activeRosterIds = [...save.campaign.activeRosterIds];
  let benchMemberIds = [...save.campaign.benchMemberIds];
  let absentMemberIds = [...save.campaign.absentMemberIds];

  // 特殊联动：批准哼唧姐姐美容养颜请假时，本周真实标为请假移出主力
  if (ev.id === 'ev_hengji_chronic_leave' && choice.id === 'approve_leave') {
    if (!absentMemberIds.includes('mem_hengji')) {
      absentMemberIds.push('mem_hengji');
    }
    if (activeRosterIds.includes('mem_hengji')) {
      activeRosterIds = activeRosterIds.filter((id) => id !== 'mem_hengji');
      if (!benchMemberIds.includes('mem_hengji')) {
        benchMemberIds.push('mem_hengji');
      }
    }
  }

  const nextSave: SaveEnvelope = {
    ...save,
    campaign: {
      ...save.campaign,
      prepActionsLeft: consumePrepAction
        ? Math.max(0, save.campaign.prepActionsLeft - 1)
        : save.campaign.prepActionsLeft,
      resources: applyResourceDelta(save.campaign.resources, choice.effects),
      activeRosterIds,
      benchMemberIds,
      absentMemberIds,
      triggeredEventIds: Array.from(
        new Set([...save.campaign.triggeredEventIds, ev.id]),
      ),
    },
  };

  const { save: withCodex, newlyUnlocked } = unlockCodexIds(nextSave, [
    choice.unlockCodexId,
  ]);

  return {
    save: withCodex,
    unlockedCodexIds: newlyUnlocked,
    message: choice.resultText,
    data: {
      resultText: choice.resultText,
      effects: choice.effects,
    },
  };
}

export function setLootRule(
  save: SaveEnvelope,
  lootRule: LootRule,
): CampaignActionResult {
  const label =
    lootRule === 'equal_split'
      ? '纯均分团（用爱发电）'
      : lootRule === 'leader_subsidy'
        ? '团长 10% 补贴团'
        : '亲友全需 / Roll 点团';
  return {
    save: {
      ...save,
      campaign: {
        ...save.campaign,
        lootRule,
      },
    },
    unlockedCodexIds: [],
    message: `分配制度已设为：${label}`,
  };
}

export function runReadyCheck(
  save: SaveEnvelope,
  pack: ContentPack,
): CampaignActionResult<ReadyCheckReport> {
  const rng = createPrng(
    (save.campaign.rngState ^ (save.campaign.week * 1337)) >>> 0,
  );
  const memberById = new Map(pack.members.map((m) => [m.id, m]));
  const traitById = new Map(pack.traits.map((t) => [t.id, t]));

  const results: ReadyCheckMemberResult[] = [];
  let offlineTriggered = false;

  for (const id of save.campaign.activeRosterIds) {
    const m = memberById.get(id);
    if (!m) continue;

    const dcChance = m.traitIds.reduce(
      (sum, tid) => sum + (traitById.get(tid)?.disconnectChanceMod ?? 0),
      0,
    );
    const roll = rng.next();

    if (m.isOfflineMeme && roll < Math.max(0.45, dcChance + 0.3)) {
      offlineTriggered = true;
      results.push({
        memberId: m.id,
        name: m.name,
        classId: m.classId,
        status: 'offline',
        remark: '经典灰色离线块！路由器/快递突袭中……',
      });
    } else if (m.id === 'mem_hengji' && roll < 0.55) {
      results.push({
        memberId: m.id,
        name: m.name,
        classId: m.classId,
        status: 'afk',
        remark: '？狗团等我三秒，我切个鸟天赋还是奶天赋啊？！',
      });
    } else if (roll < dcChance) {
      offlineTriggered = true;
      results.push({
        memberId: m.id,
        name: m.name,
        classId: m.classId,
        status: 'offline',
        remark: '暂时掉线，正在重连战网',
      });
    } else if (roll > 0.94) {
      results.push({
        memberId: m.id,
        name: m.name,
        classId: m.classId,
        status: 'afk',
        remark: '切出去倒杯水，喊一声秒回',
      });
    } else {
      results.push({
        memberId: m.id,
        name: m.name,
        classId: m.classId,
        status: 'ready',
        remark: '已就位，药水合剂齐备',
      });
    }
  }

  const readyCount = results.filter((r) => r.status === 'ready').length;
  const afkCount = results.filter((r) => r.status === 'afk').length;
  const offlineCount = results.filter((r) => r.status === 'offline').length;

  const baseSave: SaveEnvelope = {
    ...save,
    campaign: {
      ...save.campaign,
      rngState: rng.getState(),
    },
  };
  const { save: withCodex, newlyUnlocked } = unlockCodexIds(
    baseSave,
    offlineTriggered ? ['codex_meme_offline_frame'] : [],
  );

  return {
    save: withCodex,
    unlockedCodexIds: newlyUnlocked,
    message:
      offlineCount === 0 && afkCount === 0
        ? `全员 ${readyCount}/${results.length} 就位确认（/rc）全绿！随时可 /dbm pull 5 开怪！`
        : `/rc 就位结果：${readyCount} 绿勾 / ${afkCount} 问号 / ${offlineCount} 离线，狗团决定催一下还是直接强开！`,
    data: {
      results,
      readyCount,
      afkCount,
      offlineCount,
      allReady: afkCount === 0 && offlineCount === 0,
      unlockedCodexIds: newlyUnlocked,
    },
  };
}

export function generateLootSettlement(
  save: SaveEnvelope,
  pack: ContentPack,
  bossId: string,
  wipeCount: number,
): { ledger: LootSettlementLedger; nextRngState: number } {
  const boss = getBossOrDefault(pack, bossId);
  const table =
    pack.lootTables.find((t) => t.id === boss.lootTableId) ?? pack.lootTables[0]!;
  const itemById = new Map(pack.items.map((i) => [i.id, i]));
  const memberById = new Map(pack.members.map((m) => [m.id, m]));
  const activeMembers = save.campaign.activeRosterIds
    .map((id) => memberById.get(id))
    .filter((m): m is MemberDef => Boolean(m));

  const rng = createPrng(
    (save.campaign.rngState + save.campaign.week * 409 + wipeCount * 31) >>> 0,
  );

  const diffSpec = RAID_DIFFICULTIES[save.campaign.raidDifficulty ?? 'standard'];
  const dropCount = table.dropCount + diffSpec.extraLootDrops;

  const items: LootAuctionItem[] = [];
  for (let i = 0; i < dropCount; i++) {
    const pickedEntry = rng.weightedPick(table.entries);
    const item = itemById.get(pickedEntry.itemId)!;
    const startingBid = Math.max(
      50,
      Math.round(item.basePriceGold * 0.6 * diffSpec.lootPotMult),
    );

    if (save.campaign.lootRule === 'roll_friends') {
      const winner = activeMembers.length > 0 ? rng.pick(activeMembers) : null;
      const rollScore = rng.int(65, 100);
      items.push({
        item,
        startingBid: 0,
        finalBid: 0,
        winnerId: winner?.id ?? null,
        winnerName: winner?.name ?? '全团分解',
        winnerClassId: winner?.classId,
        passed: !winner,
        bidLog: winner
          ? [
              `狗团：亲友 Roll 团，${item.name} 需求 Roll 点开始！`,
              `${winner.name} 掷出了 ${rollScore} 点（1-100），欢呼收下！`,
            ]
          : ['全团无人需求，分解成大块魔光碎片存入公修。'],
      });
      continue;
    }

    // 模拟 G 团真实竞价飙价过程（若掉落毛风专属火抗战靴，毛风必参拍！）
    const bidders = activeMembers.filter((m) => !m.traitIds.includes('trait_pug_200dps'));
    const maofengInRaid = bidders.find((m) => m.id === 'str_maofeng');
    const rollPass = rng.next();
    if (bidders.length === 0 || (rollPass < 0.08 && !(item.id === 'item_maofeng_fire_boots' && maofengInRaid))) {
      items.push({
        item,
        startingBid,
        finalBid: 0,
        winnerId: null,
        winnerName: '流拍分解',
        passed: true,
        settled: true,
        contenderIds: [],
        bidLog: [
          `狗团：${item.name}，${startingBid}G 起拍，3、2、1……`,
          '冰法只吃低保：太贵了 P 了 P 了，狗团直接分解吧。',
        ],
      });
      continue;
    }

    const bidderA =
      item.id === 'item_maofeng_fire_boots' && maofengInRaid
        ? maofengInRaid
        : rng.pick(bidders);
    const others = bidders.filter((b) => b.id !== bidderA.id);
    const bidderB = others.length > 0 ? rng.pick(others) : bidderA;
    const contenderIds = Array.from(new Set([bidderA.id, bidderB.id]));

    const rounds = rng.int(1, 3);
    let currentBid = startingBid;
    const bidLog: string[] = [
      `狗团：摸出 [${item.name}]！${startingBid}G 起拍，每次加价 20G，老板出手！`,
      bidderA.id === 'str_maofeng' && item.id === 'item_maofeng_fire_boots'
        ? `${bidderA.name}：${currentBid}G！火抗双靴我必拿，兄弟们给我个面子！`
        : `${bidderA.name}：${currentBid}G，先出个底价！`,
    ];

    let leader = bidderA;
    for (let r = 0; r < rounds; r++) {
      if (bidderB.id === bidderA.id) break;
      const contender = leader.id === bidderA.id ? bidderB : bidderA;
      currentBid += rng.int(2, 5) * 20;
      leader = contender;
      bidLog.push(
        `${contender.name}：${currentBid}G！狗团这件我必拿，别跟我抢！`,
      );
    }
    bidLog.push(`狗团：当前最高 ${currentBid}G（${leader.name}），狗团请敲锤或起哄抬价！`);

    items.push({
      item,
      startingBid,
      finalBid: currentBid,
      winnerId: leader.id,
      winnerName: leader.name,
      winnerClassId: leader.classId,
      passed: false,
      settled: false,
      hypeUsed: false,
      discountUsed: false,
      contenderIds,
      bidLog,
    });
  }

  const totalPotGold = items.reduce((s, it) => s + it.finalBid, 0);
  const baseRepair = Math.round(
    (18 + wipeCount * 22) * (save.campaign.prepBuffs.repairBot ? 0.6 : 1),
  );
  const memberCount = Math.max(1, activeMembers.length);

  let leaderSubsidyGold = 0;
  let perMemberSplitGold = 0;
  let guildBankNetGold = 0;
  let resourceEffects: ResourceDelta = {};
  const unlockedCodexIds: string[] = [];

  if (boss.id === 'boss_barrow_chillhowl') {
    unlockedCodexIds.push('codex_raid_chillhowl_kill');
  } else if (boss.id === 'boss_barrow_tangleclaw') {
    unlockedCodexIds.push('codex_raid_tangleclaw_totems');
  } else if (boss.id === 'boss_barrow_sonia') {
    unlockedCodexIds.push('codex_raid_sonia_cheese');
  } else if (boss.id === 'boss_hyjal_thorns_council') {
    unlockedCodexIds.push('codex_raid_hyjal_council');
  } else if (boss.id === 'boss_hyjal_wild_king') {
    unlockedCodexIds.push('codex_raid_wild_king_kill');
  } else if (boss.id === 'boss_barrow_umbrinoth') {
    unlockedCodexIds.push('codex_raid_umbrinoth_kill');
  } else if (boss.id === 'boss_hyjal_nythus') {
    unlockedCodexIds.push('codex_raid_nythus_awake');
  } else if (boss.id === 'boss_onyxia_revamp') {
    unlockedCodexIds.push('codex_raid_onyxia_kill');
  } else if (boss.id === 'boss_barrow_spiders') {
    unlockedCodexIds.push('codex_raid_spiders_kill');
  } else if (boss.id === 'boss_barrow_well') {
    unlockedCodexIds.push('codex_raid_well_kill');
  } else if (boss.id === 'boss_barrow_amethrax') {
    unlockedCodexIds.push('codex_raid_amethrax_kill');
  } else if (boss.id === 'boss_barrow_songwood') {
    unlockedCodexIds.push('codex_raid_songwood_timestop');
  } else if (boss.id === 'boss_barrow_ravus_darlissa') {
    unlockedCodexIds.push('codex_raid_ravus_twins');
  } else if (boss.id === 'boss_hyjal_bandalar') {
    unlockedCodexIds.push('codex_raid_bandalar_kill');
  } else if (boss.id === 'boss_hyjal_kathris') {
    unlockedCodexIds.push('codex_raid_kathris_kill');
  } else if (boss.id === 'boss_hyjal_anara') {
    unlockedCodexIds.push('codex_raid_anara_singularity');
  } else if (boss.id === 'boss_hyjal_stillwind') {
    unlockedCodexIds.push('codex_raid_stillwind_cliff');
  } else if (boss.id === 'boss_hyjal_gloomlurker') {
    unlockedCodexIds.push('codex_raid_gloomlurker_mist');
  } else if (boss.id === 'boss_hyjal_gharalis') {
    unlockedCodexIds.push('codex_raid_gharalis_boiling');
  } else if (boss.id === 'boss_hyjal_decay_ancient') {
    unlockedCodexIds.push('codex_raid_decay_snake');
  } else if (boss.id === 'boss_hyjal_timelost') {
    unlockedCodexIds.push('codex_raid_timelost_trio');
  } else if (boss.id === 'boss_hyjal_sylvestris') {
    unlockedCodexIds.push('codex_raid_sylvestris_bond');
  } else if (boss.id === 'boss_hyjal_minderel') {
    unlockedCodexIds.push('codex_raid_minderel_bear');
  }

  if (diffSpec.unlockCodexId) {
    unlockedCodexIds.push(diffSpec.unlockCodexId);
  }
  if (items.some((i) => i.item.id === 'item_undermine_real')) {
    unlockedCodexIds.push('codex_meme_undermine_real');
  }

  const routeSpec = getGuildRouteSpec(save.campaign.guildRoute);
  if (routeSpec && routeSpec.id === 'black_heart') {
    leaderSubsidyGold = Math.round(totalPotGold * routeSpec.auctionSubsidyRate);
    const distributable = Math.max(0, totalPotGold - leaderSubsidyGold - baseRepair);
    perMemberSplitGold = Math.floor(distributable / memberCount);
    guildBankNetGold = leaderSubsidyGold + perMemberSplitGold;
    resourceEffects = {
      gold: guildBankNetGold,
      sanity: 4,
      cohesion: -8,
      reputation: -12 + diffSpec.bonusReputation,
    };
  } else if (save.campaign.lootRule === 'equal_split') {
    const distributable = Math.max(0, totalPotGold - baseRepair);
    perMemberSplitGold = Math.floor(distributable / memberCount);
    // 狗团自己也能分一份工资，加上一点公修结余
    guildBankNetGold = perMemberSplitGold + (totalPotGold > 0 ? Math.min(25, totalPotGold - perMemberSplitGold * memberCount) : -baseRepair);
    resourceEffects = {
      gold: guildBankNetGold,
      sanity: 10,
      cohesion: routeSpec?.id === 'love_power' ? 14 : 10,
      reputation: (routeSpec?.id === 'love_power' ? 10 : 8) + diffSpec.bonusReputation,
    };
    unlockedCodexIds.push('codex_meme_love_power');
  } else if (save.campaign.lootRule === 'leader_subsidy') {
    const rate = routeSpec?.id === 'pragmatic_gold' ? routeSpec.auctionSubsidyRate : 0.12;
    leaderSubsidyGold = Math.round(totalPotGold * rate);
    const distributable = Math.max(0, totalPotGold - leaderSubsidyGold - baseRepair);
    perMemberSplitGold = Math.floor(distributable / memberCount);
    guildBankNetGold = leaderSubsidyGold + perMemberSplitGold;
    resourceEffects = {
      gold: guildBankNetGold,
      sanity: 6,
      cohesion: -2,
      reputation: -3 + diffSpec.bonusReputation,
    };
  } else {
    // 亲友 Roll 团：零拍卖金，极高凝聚力与温情
    guildBankNetGold = -baseRepair;
    resourceEffects = {
      gold: guildBankNetGold,
      sanity: 12,
      cohesion: 14,
      reputation: 6 + diffSpec.bonusReputation,
    };
  }

  const closingShout =
    save.campaign.lootRule === 'roll_friends'
      ? `狗团：恭喜拿到装备的兄弟！公修扣了 ${baseRepair}G，CD 已黑，下周四老时间见！`
      : `狗团：总拍 ${totalPotGold}G，扣除公修 ${baseRepair}G${leaderSubsidyGold > 0 ? ` 与团补 ${leaderSubsidyGold}G` : ''}，人均工资 ${perMemberSplitGold}G 已发！CD 已黑，大伙早点睡别起湿疹！`;

  return {
    ledger: {
      bossId: boss.id,
      bossName: boss.name,
      lootRule: save.campaign.lootRule,
      items,
      totalPotGold,
      leaderSubsidyGold,
      repairCostGold: baseRepair,
      perMemberSplitGold,
      guildBankNetGold,
      resourceEffects,
      closingShout,
      unlockedCodexIds,
    },
    nextRngState: rng.getState(),
  };
}

/**
 * 狗团互动式 G 团拍装台决策：
 * - hammer：立刻敲锤成交
 * - hype：狗团起哄抬价（72% 成功再榨 +20% 飙价并解锁金牌拍卖师图鉴；28% 老板喊太黑砍价 -10%）
 * - discount：友情底价让利（-25% 价格，凝聚力 +6、口碑 +3）
 */
export function applyAuctionDecision(
  ledger: LootSettlementLedger,
  itemIndex: number,
  action: 'hammer' | 'hype' | 'discount',
  save: SaveEnvelope,
): { ledger: LootSettlementLedger; banner: string; newlyUnlockedCodexId?: string } {
  const nextItems = ledger.items.map((it) => ({ ...it, bidLog: [...it.bidLog] }));
  const target = nextItems[itemIndex];
  if (!target || target.passed || target.settled) {
    return { ledger, banner: '该件装备已成交。' };
  }

  let extraCohesion = 0;
  let extraReputation = 0;
  let newlyUnlockedCodexId: string | undefined;
  let banner = '';

  if (action === 'hammer') {
    target.settled = true;
    target.bidLog.push(
      `🔨 狗团敲锤：${target.finalBid > 0 ? `${target.finalBid}G ` : ''}一次、两次、三次成交！恭喜 ${target.winnerName} 喜提新装备！`,
    );
    banner = `🔨 [${target.item.name}] 正式成交，已穿戴至 ${target.winnerName}！`;
  } else if (action === 'hype') {
    const tb = computeTalentBonuses(save);
    const rng = createPrng((save.campaign.rngState + itemIndex * 137 + target.finalBid * 17) >>> 0);
    target.hypeUsed = true;
    if (rng.next() < tb.auctionHypeChance) {
      const bump = Math.max(40, Math.round((target.finalBid * tb.auctionHypeBumpRate) / 10) * 10);
      target.finalBid += bump;
      target.settled = true;
      newlyUnlockedCodexId = 'codex_meme_auction_hype';
      target.bidLog.push(
        `🔥 狗团起哄：“这件毕业装下个 CD 都不一定再出，再加一口带走！”`,
        `${target.winnerName} 咬牙加码：${target.finalBid}G！狗团你嘴太会说了，成交！`,
      );
      banner = `🔥 狗团起哄成功！[${target.item.name}] 飙升 +${bump}G，以 ${target.finalBid}G 成交！`;
    } else {
      const drop = Math.max(20, Math.round((target.finalBid * 0.1) / 10) * 10);
      target.finalBid = Math.max(target.startingBid, target.finalBid - drop);
      target.settled = true;
      target.bidLog.push(
        `😅 狗团起哄抬价过猛，${target.winnerName} 直呼“太黑了P了P了！”，最终优惠 -${drop}G 留住老板成交！`,
      );
      banner = `😅 抬价翻车小让利 -${drop}G，[${target.item.name}] 以 ${target.finalBid}G 成交给 ${target.winnerName}！`;
    }
  } else {
    target.discountUsed = true;
    const cut = Math.round((target.finalBid * 0.25) / 10) * 10;
    target.finalBid = Math.max(0, target.finalBid - cut);
    target.settled = true;
    extraCohesion = 6;
    extraReputation = 3;
    target.bidLog.push(
      `🎁 狗团友情让利 -${cut}G！${target.winnerName} 感动大喊：“狗团大气！下周合剂我包了！”`,
    );
    banner = `🎁 友情底价成交！凝聚 +6、口碑 +3，[${target.item.name}] 已穿戴至 ${target.winnerName}！`;
  }

  const memberCount = Math.max(1, save.campaign.activeRosterIds.length);
  const totalPotGold = nextItems.reduce((s, it) => s + it.finalBid, 0);
  const baseRepair = ledger.repairCostGold;
  let leaderSubsidyGold = 0;
  let perMemberSplitGold = 0;
  let guildBankNetGold = 0;
  let resourceEffects: ResourceDelta = { ...ledger.resourceEffects };

  if (ledger.lootRule === 'equal_split') {
    const distributable = Math.max(0, totalPotGold - baseRepair);
    perMemberSplitGold = Math.floor(distributable / memberCount);
    guildBankNetGold =
      perMemberSplitGold +
      (totalPotGold > 0
        ? Math.min(25, totalPotGold - perMemberSplitGold * memberCount)
        : -baseRepair);
    resourceEffects = {
      gold: guildBankNetGold,
      sanity: 10,
      cohesion: (resourceEffects.cohesion ?? 10) + extraCohesion,
      reputation: (resourceEffects.reputation ?? 8) + extraReputation,
    };
  } else if (ledger.lootRule === 'leader_subsidy') {
    leaderSubsidyGold = Math.round(totalPotGold * 0.12);
    const distributable = Math.max(0, totalPotGold - leaderSubsidyGold - baseRepair);
    perMemberSplitGold = Math.floor(distributable / memberCount);
    guildBankNetGold = leaderSubsidyGold + perMemberSplitGold;
    resourceEffects = {
      gold: guildBankNetGold,
      sanity: 6,
      cohesion: (resourceEffects.cohesion ?? -2) + extraCohesion,
      reputation: (resourceEffects.reputation ?? -3) + extraReputation,
    };
  } else {
    guildBankNetGold = -baseRepair;
    resourceEffects = {
      gold: guildBankNetGold,
      sanity: 12,
      cohesion: (resourceEffects.cohesion ?? 14) + extraCohesion,
      reputation: (resourceEffects.reputation ?? 6) + extraReputation,
    };
  }

  const unlockedCodexIds = newlyUnlockedCodexId
    ? Array.from(new Set([...ledger.unlockedCodexIds, newlyUnlockedCodexId]))
    : ledger.unlockedCodexIds;

  return {
    ledger: {
      ...ledger,
      items: nextItems,
      totalPotGold,
      leaderSubsidyGold,
      perMemberSplitGold,
      guildBankNetGold,
      resourceEffects,
      unlockedCodexIds,
      closingShout:
        ledger.lootRule === 'roll_friends'
          ? `狗团：恭喜拿到装备的兄弟！公修扣了 ${baseRepair}G，CD 已黑，下周四老时间见！`
          : `狗团：总拍 ${totalPotGold}G，扣除公修 ${baseRepair}G${leaderSubsidyGold > 0 ? ` 与团补 ${leaderSubsidyGold}G` : ''}，人均工资 ${perMemberSplitGold}G 已发！CD 已黑！`,
    },
    banner,
    newlyUnlockedCodexId,
  };
}

export function buildNgaWeekSummary(
  save: SaveEnvelope,
  pack: ContentPack,
  entry: WeekHistoryEntry,
): NgaPostSummary {
  const isKill = entry.outcome === 'kill';
  const headline = isKill
    ? `【无限服战报】第${entry.week}周长生寓狗团${entry.wipes === 0 ? '零灭一把' : `鏖战${entry.wipes + 1}把`}拿下${entry.bossName}！${entry.topDpsName}狂打${entry.topDpsValue}秒伤`
    : `【无限服坐牢日记】第${entry.week}周深穴${entry.bossName}灭了${entry.wipes}把含泪散团，狗团嗓子已冒烟`;

  const body = isKill
    ? `今晚 22:36 准时通关 ${entry.bossName}！${save.campaign.lootRule === 'equal_split' ? '狗团坚持纯均分用爱发电，连补贴都没拿！' : save.campaign.lootRule === 'roll_friends' ? '亲友全需 Roll 点其乐融融！' : '拍装总计 ' + entry.lootPotGold + 'G，分完工资大伙围着篝火又吹了半小时牛。'}`
    : `开荒不易，本周在 ${entry.bossName} 遗憾交了学费。不过 YY 里没人互相甩锅，大伙约好下周把药水合剂拉满再来复仇！`;

  const replies: NgaPostSummary['replies'] = [
    {
      author: '夜雨声贼烦 憨憨之手',
      classId: 'rogue',
      text: isKill
        ? `狗团牛逼！下周继续冲榜，谁也别想抢我伤害第一！`
        : `没事狗团，下把双贼打断盯死点，稳过！`,
    },
    {
      author: '皮裤套棉裤 指定有缘故',
      classId: 'warlock',
      text: isKill
        ? `皮裤套棉裤，首杀指定有缘故——今晚狗团换T喊得比 DBM 还准！`
        : `皮裤套棉裤，坐牢指定有缘故——下周我多备两颗糖和顺口溜！`,
    },
    {
      author: '柠檬味 气泡水',
      classId: 'druid',
      text: `狗团辛苦啦～不管过没过，和大家一起打本吹牛才是最开心的！`,
    },
  ];

  // 若哼唧姐姐也在团，补充灵魂回复
  if (save.campaign.activeRosterIds.includes('mem_hengji')) {
    replies.push({
      author: '哼唧姐姐',
      classId: 'druid',
      text: `？？？？？？？？？？谁又把底部伤害统计截图发NGA了！不能往上看吗，非得往下看！`,
    });
  } else if (save.campaign.absentMemberIds.includes('mem_hengji')) {
    replies.push({
      author: '哼唧姐姐',
      classId: 'druid',
      text: `？今晚美容养颜请个假你们就偷偷首杀了？！下周新CD必须带我！！`,
    });
  }

  return {
    headline,
    author: `${save.campaign.guildName} · 匿名团员`,
    body,
    replies,
  };
}

export function evaluateEndingId(save: SaveEnvelope): string | null {
  if (save.campaign.resources.sanity <= 0) {
    return 'codex_ending_rage_quit';
  }
  if (
    save.campaign.guildRoute === 'black_heart' &&
    save.campaign.resources.reputation <= 0
  ) {
    return 'codex_ending_black_dragon';
  }
  if (
    save.campaign.resources.gold < -150 ||
    save.campaign.resources.reputation <= 0
  ) {
    return 'codex_ending_nga_drama';
  }
  if (!save.campaign.endlessMode && save.campaign.week >= save.campaign.maxSeasonWeeks) {
    if (save.campaign.guildRoute === 'black_heart') {
      return 'codex_ending_black_dragon';
    }
    if (
      save.campaign.defeatedBossIds.includes('boss_hyjal_wild_king') ||
      save.campaign.defeatedBossIds.includes('boss_hyjal_thorns_council')
    ) {
      return 'codex_ending_hyjal_legend';
    }
    if (save.campaign.guildRoute === 'pragmatic_gold') {
      return 'codex_ending_pragmatic_ace';
    }
    return 'codex_ending_love_leader';
  }
  return null;
}

export function finalizeWeekOutcome(
  save: SaveEnvelope,
  pack: ContentPack,
  params: {
    outcome: 'kill' | 'disband';
    wipes: number;
    durationSec: number;
    topDpsName: string;
    topDpsValue: number;
    ledger?: LootSettlementLedger;
    extraCodexIds?: string[];
    encounterUnits?: Array<{ memberId: string; currentDps: number; alive: boolean }>;
  },
): CampaignActionResult<{ entry: WeekHistoryEntry; ngaPost: NgaPostSummary; endingId: string | null }> {
  const boss = getBossOrDefault(pack, save.campaign.selectedBossId);
  const effects: ResourceDelta =
    params.outcome === 'kill' && params.ledger
      ? params.ledger.resourceEffects
      : {
          sanity: -12,
          gold: -Math.round((20 + params.wipes * 12) * (save.campaign.prepBuffs.repairBot ? 0.6 : 1)),
          cohesion: -6,
          reputation: -4,
        };

  const entry: WeekHistoryEntry = {
    week: save.campaign.week,
    bossId: boss.id,
    bossName: boss.name,
    outcome: params.outcome,
    wipes: params.wipes,
    durationSec: Math.round(params.durationSec),
    lootPotGold: params.ledger?.totalPotGold ?? 0,
    topDpsName: params.topDpsName,
    topDpsValue: Math.round(params.topDpsValue),
    ngaHeadline: '',
  };

  const nextResources = applyResourceDelta(save.campaign.resources, effects);
  const nextDefeated =
    params.outcome === 'kill'
      ? Array.from(new Set([...save.campaign.defeatedBossIds, boss.id]))
      : save.campaign.defeatedBossIds;

  const nextBonds = { ...save.campaign.rosterBond };
  const routeBondExtra =
    params.outcome === 'kill' && save.campaign.guildRoute === 'love_power' ? 4 : 0;
  for (const id of save.campaign.activeRosterIds) {
    const cur = nextBonds[id] ?? 50;
    nextBonds[id] = clamp(cur + (params.outcome === 'kill' ? 6 : 2) + routeBondExtra, 0, 100);
  }
  const is5ManBoss = boss.raidSize === 5;
  const hornsReward = params.outcome === 'kill' ? (is5ManBoss ? 2 : 3) : 1;
  const nextClearedD5 =
    params.outcome === 'kill' && is5ManBoss
      ? Array.from(new Set([...(save.campaign.clearedDungeon5Ids ?? []), boss.id]))
      : (save.campaign.clearedDungeon5Ids ?? []);

  // 真正把中标紫装/橙装穿戴到对应团员身上，并记录生涯战绩！
  const nextMemberGear: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(save.campaign.memberGear)) {
    nextMemberGear[k] = [...v];
  }
  const nextMemberStats = { ...save.campaign.memberStats };
  for (const id of save.campaign.activeRosterIds) {
    const prev = nextMemberStats[id] ?? { kills: 0, peakDps: 0, goldSpent: 0, deaths: 0 };
    const unitSnap = params.encounterUnits?.find((u) => u.memberId === id);
    nextMemberStats[id] = {
      kills: prev.kills + (params.outcome === 'kill' ? 1 : 0),
      peakDps: Math.max(prev.peakDps, Math.round(unitSnap?.currentDps ?? 0)),
      goldSpent: prev.goldSpent,
      deaths: prev.deaths + (unitSnap && !unitSnap.alive ? 1 : 0),
    };
  }
  if (params.outcome === 'kill' && params.ledger) {
    for (const lot of params.ledger.items) {
      if (lot.passed || !lot.winnerId) continue;
      if (!NON_EQUIPPABLE_ITEM_IDS.has(lot.item.id)) {
        const curGear = nextMemberGear[lot.winnerId] ?? [];
        if (!curGear.includes(lot.item.id)) {
          nextMemberGear[lot.winnerId] = [...curGear, lot.item.id].slice(-6);
        }
      }
      const prevStat = nextMemberStats[lot.winnerId] ?? {
        kills: 0,
        peakDps: 0,
        goldSpent: 0,
        deaths: 0,
      };
      nextMemberStats[lot.winnerId] = {
        ...prevStat,
        goldSpent: prevStat.goldSpent + lot.finalBid,
      };
      if (lot.discountUsed) {
        nextBonds[lot.winnerId] = clamp((nextBonds[lot.winnerId] ?? 55) + 10, 0, 100);
      }
    }
  }

  let draft: SaveEnvelope = {
    ...save,
    campaign: {
      ...save.campaign,
      phase: 'WEEK_SUMMARY',
      resources: nextResources,
      rosterBond: nextBonds,
      memberGear: nextMemberGear,
      memberStats: nextMemberStats,
      defeatedBossIds: nextDefeated,
      clearedDungeon5Ids: nextClearedD5,
      recruitHorns: (save.campaign.recruitHorns ?? 0) + hornsReward,
      currentWeekWipes: params.wipes,
    },
    profile: {
      ...save.profile,
      totalWeeksPlayed: save.profile.totalWeeksPlayed + 1,
      totalBossKills:
        save.profile.totalBossKills + (params.outcome === 'kill' ? 1 : 0),
      totalWipes: save.profile.totalWipes + params.wipes,
    },
  };

  const ngaPost = buildNgaWeekSummary(draft, pack, entry);
  entry.ngaHeadline = ngaPost.headline;
  draft = {
    ...draft,
    campaign: {
      ...draft.campaign,
      weekHistory: [entry, ...draft.campaign.weekHistory],
    },
  };

  const endingId = evaluateEndingId(draft);
  const barrowFullCleared = BARROW_DEEPS_ALL_9_IDS.every((id) =>
    nextDefeated.includes(id),
  );
  const hyjalFullCleared = HYJAL_SUMMIT_ALL_13_IDS.every((id) =>
    nextDefeated.includes(id),
  );
  const grandSlam23 = ALL_23_GRAND_SLAM_IDS.every((id) =>
    nextDefeated.includes(id),
  );
  const allCodexToUnlock = [
    ...(params.ledger?.unlockedCodexIds ?? []),
    ...(params.extraCodexIds ?? []),
    ...(barrowFullCleared ? ['codex_raid_barrow_9_of_9'] : []),
    ...(hyjalFullCleared ? ['codex_raid_hyjal_13_of_13'] : []),
    ...(grandSlam23 ? ['codex_raid_grand_slam_23'] : []),
    ...(endingId ? [endingId] : []),
  ];

  const { save: withCodex, newlyUnlocked } = unlockCodexIds(draft, allCodexToUnlock);
  const finalSave: SaveEnvelope = {
    ...withCodex,
    campaign: {
      ...withCodex.campaign,
      activeEndingId: endingId,
    },
    profile: {
      ...withCodex.profile,
      achievedEndings: endingId
        ? Array.from(new Set([...withCodex.profile.achievedEndings, endingId]))
        : withCodex.profile.achievedEndings,
    },
  };

  return {
    save: finalSave,
    unlockedCodexIds: newlyUnlocked,
    message:
      params.outcome === 'kill'
        ? `第 ${save.campaign.week} 周结算完成！${boss.name} 已被记录进公会荣誉墙！`
        : `第 ${save.campaign.week} 周遗憾散团，复盘总结已发至 NGA 议事厅。`,
    data: { entry, ngaPost, endingId },
  };
}

export function advanceToNextWeek(
  save: SaveEnvelope,
  pack: ContentPack,
  options?: { enableEndless?: boolean },
): CampaignActionResult {
  const nextWeek = save.campaign.week + 1;
  const rng = createPrng((save.campaign.rngState + nextWeek * 7919) >>> 0);

  // 刷新尚未加入公会的集合石盲盒候选人
  const owned = new Set([
    ...save.campaign.activeRosterIds,
    ...save.campaign.benchMemberIds,
  ]);
  const unownedPugs = pack.members
    .filter((m) => m.castTier === 'pug_blindbox' && !owned.has(m.id))
    .map((m) => m.id);

  // 自动推荐随进度解锁的下一个首领（Act 1 优先推荐 5 人小本，Act 2/3 推进全部 23 大真实首领）
  const bossOrder =
    save.campaign.storyAct === 1
      ? [...DUNGEON_5_ALL_4_IDS]
      : [...ALL_23_GRAND_SLAM_IDS];
  const nextUndefeated = bossOrder.find(
    (id) =>
      pack.bosses.some((b) => b.id === id) &&
      !save.campaign.defeatedBossIds.includes(id),
  );
  const recommendedBossId = nextUndefeated ?? save.campaign.selectedBossId;

  const origin = getCommanderOrigin(save.campaign.commanderOriginId);
  const tb = computeTalentBonuses(save);
  const cb = computeCosmeticBonuses(save);
  const routeSpec = getGuildRouteSpec(save.campaign.guildRoute);

  const nextSave: SaveEnvelope = {
    ...save,
    campaign: {
      ...save.campaign,
      week: nextWeek,
      endlessMode: options?.enableEndless ? true : save.campaign.endlessMode,
      activeEndingId: null,
      phase: 'PREP_RECRUIT',
      selectedBossId: recommendedBossId,
      prepActionsLeft: origin.startingPrepActions,
      recruitHorns: (save.campaign.recruitHorns ?? 0) + 1,
      rngState: rng.getState(),
      prepBuffs: {
        flasked: false,
        resistPotions: false,
        broochReady: false,
        repairBot: false,
      },
      absentMemberIds: [],
      treatedMemberIds: [],
      lfgCandidateIds: unownedPugs.slice(0, 4),
      currentWeekWipes: 0,
      resources: applyResourceDelta(save.campaign.resources, {
        sanity: 6 + tb.weeklySanityBonus + cb.weeklySanity,
        gold: routeSpec?.weeklyGoldDelta ?? 0,
        cohesion: cb.weeklyCohesion + (routeSpec?.weeklyCohesionDelta ?? 0),
        reputation:
          tb.weeklyReputationBonus +
          cb.weeklyReputation +
          (routeSpec?.weeklyReputationDelta ?? 0),
      }),
    },
  };

  return {
    save: nextSave,
    unlockedCodexIds: [],
    message: `新 CD 刷新！欢迎来到第 ${nextWeek} 周，狗团心态略微恢复（+6），开始本周整备吧！`,
  };
}
