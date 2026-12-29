import type { RaidDifficulty, SaveEnvelope } from '@wow-rl/shared';

export type CosmeticSlot = 'mount' | 'banner';

export interface GuildCosmeticDef {
  id: string;
  slot: CosmeticSlot;
  name: string;
  shortLabel: string;
  subtitle: string;
  costGold: number;
  freeUnlockHint?: string;
  isFreeUnlocked?: (save: SaveEnvelope) => boolean;
  accentHex: string;
  artUrl: string;
  dpsBonus: number;
  hpsBonus: number;
  mitigationBonus: number;
  commandCdBonus: number;
  weeklySanity: number;
  weeklyCohesion: number;
  weeklyReputation: number;
}

export const GUILD_COSMETICS: readonly GuildCosmeticDef[] = [
  // 4 款艾泽拉斯经典公会坐骑/营地牌面
  {
    id: 'mount_kodo_guild',
    slot: 'mount',
    name: '千金马 / 装甲科多兽大队',
    shortLabel: '千金马大队',
    subtitle: '告别两条腿跑深穴！每周开局全团心态 +4，指挥冷却 -4%',
    costGold: 80,
    accentHex: '#F59E0B',
    artUrl: '/art/bg-camp.jpg',
    dpsBonus: 0,
    hpsBonus: 0,
    mitigationBonus: 0,
    commandCdBonus: 0.04,
    weeklySanity: 4,
    weeklyCohesion: 2,
    weeklyReputation: 0,
  },
  {
    id: 'mount_wintersaber',
    slot: 'mount',
    name: '冬泉谷霜刃豹坐骑队',
    shortLabel: '冬泉霜刃豹',
    subtitle: '冬泉谷声望刷爆的象征！全团实战 DPS +3%、口碑每周 +3',
    costGold: 110,
    freeUnlockHint: '击败深穴任意 3 位首领可免费领取',
    isFreeUnlocked: (save) =>
      save.campaign.defeatedBossIds.filter((id) => id.startsWith('boss_barrow_')).length >= 3,
    accentHex: '#38BDF8',
    artUrl: '/art/arena-frost.jpg',
    dpsBonus: 0.03,
    hpsBonus: 0,
    mitigationBonus: 0,
    commandCdBonus: 0,
    weeklySanity: 0,
    weeklyCohesion: 2,
    weeklyReputation: 3,
  },
  {
    id: 'mount_deathcharger',
    slot: 'mount',
    name: '斯坦索姆瑞文戴尔死亡军马',
    shortLabel: '死亡军马',
    subtitle: '刷 5 人本净化顺手出货的欧皇坐骑！全团减伤 +3%、治疗 +3%',
    costGold: 130,
    freeUnlockHint: '完成任意 1 件装备 5 人本圣光净化可免费领取',
    isFreeUnlocked: (save) =>
      Object.values(save.campaign.purifiedGear).some((arr) => arr.length > 0),
    accentHex: '#A855F7',
    artUrl: '/art/arena-shadow.jpg',
    dpsBonus: 0,
    hpsBonus: 0.03,
    mitigationBonus: 0.03,
    commandCdBonus: 0,
    weeklySanity: 2,
    weeklyCohesion: 2,
    weeklyReputation: 2,
  },
  {
    id: 'mount_celestial_wings',
    slot: 'mount',
    name: '泽风天裔黄金滑翔翼阵',
    shortLabel: '天裔滑翔翼',
    subtitle: '无限服新种族牌面！狗团喊话宏冷却 -6%，全团 DPS +2%',
    costGold: 120,
    accentHex: '#34D399',
    artUrl: '/art/cmd-celestial.jpg',
    dpsBonus: 0.02,
    hpsBonus: 0,
    mitigationBonus: 0,
    commandCdBonus: 0.06,
    weeklySanity: 2,
    weeklyCohesion: 0,
    weeklyReputation: 3,
  },

  // 4 款公会战旗 / 营地圣物（直接挂在营地与 60FPS 实战画布上！）
  {
    id: 'relic_888_tent_deluxe',
    slot: 'banner',
    name: '888 镀金豪华露营帐篷',
    shortLabel: '888镀金帐篷',
    subtitle: '虽然只有 20% 休息条，但摆在营地与团本里牌面拉满！每周凝聚 +4、口碑 +4',
    costGold: 88,
    accentHex: '#FBBF24',
    artUrl: '/art/cg-tent-888.jpg',
    dpsBonus: 0.01,
    hpsBonus: 0.02,
    mitigationBonus: 0,
    commandCdBonus: 0,
    weeklySanity: 3,
    weeklyCohesion: 4,
    weeklyReputation: 4,
  },
  {
    id: 'banner_onyxia_head',
    slot: 'banner',
    name: '暴风城 / 奥格龙头庆典战旗',
    shortLabel: '屠龙者战旗',
    subtitle: '插在团本战场的屠龙者旗帜！全团实战 DPS +4%，每周口碑 +4',
    costGold: 140,
    freeUnlockHint: '击败奥妮克希亚后可免费领取',
    isFreeUnlocked: (save) =>
      save.campaign.defeatedBossIds.includes('boss_onyxia_revamp'),
    accentHex: '#F97316',
    artUrl: '/art/cg-raid-victory.jpg',
    dpsBonus: 0.04,
    hpsBonus: 0,
    mitigationBonus: 0,
    commandCdBonus: 0,
    weeklySanity: 2,
    weeklyCohesion: 3,
    weeklyReputation: 4,
  },
  {
    id: 'banner_barrow_9',
    slot: 'banner',
    name: '沃达纳尔守望者征服军旗',
    shortLabel: '守望者军旗',
    subtitle: '深穴硬核开荒团荣誉战旗！全团治疗 +4%、减伤 +3%',
    costGold: 130,
    freeUnlockHint: '累计击败 5 位不同首领后可免费领取',
    isFreeUnlocked: (save) => save.campaign.defeatedBossIds.length >= 5,
    accentHex: '#22D3EE',
    artUrl: '/art/arena-totem.jpg',
    dpsBonus: 0,
    hpsBonus: 0.04,
    mitigationBonus: 0.03,
    commandCdBonus: 0,
    weeklySanity: 2,
    weeklyCohesion: 4,
    weeklyReputation: 2,
  },
  {
    id: 'banner_taldramir_guild',
    slot: 'banner',
    name: '塔德拉米尔世界树公会战袍',
    shortLabel: '世界树战袍',
    subtitle: '橙杖公会的无上荣光！全团 DPS +3%、治疗 +4%、每周口碑 +6',
    costGold: 160,
    freeUnlockHint: '完成传说橙杖《塔德拉米尔》四阶锻造后可免费领取',
    isFreeUnlocked: (save) => save.campaign.legendaryStage >= 4,
    accentHex: '#FB923C',
    artUrl: '/art/boss-wildking.jpg',
    dpsBonus: 0.03,
    hpsBonus: 0.04,
    mitigationBonus: 0.02,
    commandCdBonus: 0,
    weeklySanity: 4,
    weeklyCohesion: 5,
    weeklyReputation: 6,
  },
] as const;

export interface RaidDifficultySpec {
  id: RaidDifficulty;
  name: string;
  badge: string;
  description: string;
  bossHpMult: number;
  bossDamageMult: number;
  enrageMult: number;
  playerDpsMult: number;
  extraLootDrops: number;
  lootPotMult: number;
  bonusReputation: number;
  unlockCodexId?: string;
}

export const RAID_DIFFICULTIES: Record<RaidDifficulty, RaidDifficultySpec> = {
  standard: {
    id: 'standard',
    name: '12/16 热修标准版',
    badge: '推荐标准',
    description: '标准无限服数值与掉落，开荒与伐木节奏最均衡。',
    bossHpMult: 1,
    bossDamageMult: 1,
    enrageMult: 1,
    playerDpsMult: 1,
    extraLootDrops: 0,
    lootPotMult: 1,
    bonusReputation: 0,
  },
  launch_day_hell: {
    id: 'launch_day_hell',
    name: '12/10 开服初版地狱',
    badge: '🔥 硬核+1紫装',
    description: '复刻暴雪热修前地狱数值：Boss 血量 +28%、伤害 +22%，但掉落 +1 件且拍装总池 +45%！',
    bossHpMult: 1.28,
    bossDamageMult: 1.22,
    enrageMult: 1.05,
    playerDpsMult: 1,
    extraLootDrops: 1,
    lootPotMult: 1.45,
    bonusReputation: 10,
    unlockCodexId: 'codex_raid_launch_day_hell',
  },
  speedrun_challenge: {
    id: 'speedrun_challenge',
    name: '⚡ 极限竞速冲榜',
    badge: '⚡ 竞速+15口碑',
    description: '狂暴线压缩至 75%！全团激活二细竞速狂热（DPS +15%），击败额外 +15 服务器口碑！',
    bossHpMult: 1.08,
    bossDamageMult: 1.08,
    enrageMult: 0.75,
    playerDpsMult: 1.15,
    extraLootDrops: 0,
    lootPotMult: 1.2,
    bonusReputation: 15,
    unlockCodexId: 'codex_raid_speedrun_legend',
  },
};

export interface CosmeticBonusSummary {
  dpsBonus: number;
  hpsBonus: number;
  mitigationBonus: number;
  commandCdBonus: number;
  weeklySanity: number;
  weeklyCohesion: number;
  weeklyReputation: number;
  equippedMount: GuildCosmeticDef | null;
  equippedBanner: GuildCosmeticDef | null;
}

export function computeCosmeticBonuses(save: SaveEnvelope): CosmeticBonusSummary {
  const mount = save.campaign.equippedMountId
    ? (GUILD_COSMETICS.find((c) => c.id === save.campaign.equippedMountId) ?? null)
    : null;
  const banner = save.campaign.equippedBannerId
    ? (GUILD_COSMETICS.find((c) => c.id === save.campaign.equippedBannerId) ?? null)
    : null;

  const active = [mount, banner].filter((x): x is GuildCosmeticDef => Boolean(x));
  return {
    dpsBonus: active.reduce((s, c) => s + c.dpsBonus, 0),
    hpsBonus: active.reduce((s, c) => s + c.hpsBonus, 0),
    mitigationBonus: active.reduce((s, c) => s + c.mitigationBonus, 0),
    commandCdBonus: active.reduce((s, c) => s + c.commandCdBonus, 0),
    weeklySanity: active.reduce((s, c) => s + c.weeklySanity, 0),
    weeklyCohesion: active.reduce((s, c) => s + c.weeklyCohesion, 0),
    weeklyReputation: active.reduce((s, c) => s + c.weeklyReputation, 0),
    equippedMount: mount,
    equippedBanner: banner,
  };
}
