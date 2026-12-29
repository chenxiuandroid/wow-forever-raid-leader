import type { SaveEnvelope } from '@wow-rl/shared';

export type TalentTreeKey = 'iron' | 'speed' | 'gold';

export interface CommanderTalentDef {
  id: string;
  tree: TalentTreeKey;
  tier: 1 | 2 | 3;
  name: string;
  maxRank: number;
  iconKey: string;
  summary: string;
}

export interface CommanderTalentBonuses {
  voiceRegenBonus: number;
  commandCdBonus: number;
  defensiveExtraSec: number;
  spotRescueCdSec: number;
  supplyDiscountRate: number;
  raidDpsBonus: number;
  skullBurstScale: number;
  bloodlustDurationSec: number;
  bloodlustDpsMult: number;
  executePhaseDpsBonus: number;
  auctionHypeChance: number;
  auctionHypeBumpRate: number;
  aleCostGold: number;
  aleBondGain: number;
  aleCohesionGain: number;
  weeklyReputationBonus: number;
  weeklySanityBonus: number;
  extraGearDpsPerPiece: number;
}

export const COMMANDER_TALENT_TREES: Array<{
  key: TalentTreeKey;
  title: string;
  subtitle: string;
  accentHex: string;
}> = [
  {
    key: 'iron',
    title: '🛡️ 铁血指挥系',
    subtitle: '铁嗓减伤 · 药剂打折 · 极速救场',
    accentHex: '#60A5FA',
  },
  {
    key: 'speed',
    title: '⚔️ 竞速爆发系',
    subtitle: '风怒增伤 · 16秒嗜血 · 斩杀冲榜',
    accentHex: '#F97316',
  },
  {
    key: 'gold',
    title: '💰 财神交际系',
    subtitle: '金牌抬价 · 双倍麦酒 · 全服口碑',
    accentHex: '#FBBF24',
  },
];

export const COMMANDER_TALENTS: readonly CommanderTalentDef[] = [
  // 铁血指挥系
  {
    id: 't_iron_voice',
    tree: 'iron',
    tier: 1,
    name: '铁嗓功',
    maxRank: 2,
    iconKey: 'voice',
    summary: '每级：狗团嗓子恢复 +25%，全部喊话宏冷却 -8%。',
  },
  {
    id: 't_iron_shield',
    tree: 'iron',
    tier: 2,
    name: '盾墙大师',
    maxRank: 1,
    iconKey: 'shield',
    summary: '[3] 压大减伤持续 +2.5 秒，点血条救场冷却缩短至 5.5 秒。',
  },
  {
    id: 't_iron_alchemist',
    tree: 'iron',
    tier: 3,
    name: '全团药剂师',
    maxRank: 1,
    iconKey: 'alchemist',
    summary: '地精战前补给车所有合剂、抗药与修理机器人永久享 7 折！',
  },

  // 竞速爆发系
  {
    id: 't_speed_windfury',
    tree: 'speed',
    tier: 1,
    name: '风怒编队学',
    maxRank: 2,
    iconKey: 'windfury',
    summary: '每级：全团实战 DPS +6%，挂 💀 骷髅标集火爆发伤害大幅提升。',
  },
  {
    id: 't_speed_bloodlust',
    tree: 'speed',
    tier: 2,
    name: '极限嗜血',
    maxRank: 1,
    iconKey: 'bloodlust',
    summary: '[6] 全团嗜血持续延长至 16 秒，急速增伤飙升至 +48%！',
  },
  {
    id: 't_speed_execute',
    tree: 'speed',
    tier: 3,
    name: '斩杀之王',
    maxRank: 1,
    iconKey: 'execute',
    summary: '首领血量低于 28% 自动进入全团斩杀期，全员 DPS 额外 +18%！',
  },

  // 财神交际系
  {
    id: 't_gold_auction',
    tree: 'gold',
    tier: 1,
    name: '金牌拍卖话术',
    maxRank: 1,
    iconKey: 'auction',
    summary: '互动 G 团「起哄抬价」成功率升至 90%，单次抬价溢价提升至 +28%！',
  },
  {
    id: 't_gold_ale',
    tree: 'gold',
    tier: 2,
    name: '篝火交际花',
    maxRank: 1,
    iconKey: 'ale',
    summary: '请喝营地麦酒降至 10G，羁绊暴涨 +18、团队凝聚 +6！',
  },
  {
    id: 't_gold_reputation',
    tree: 'gold',
    tier: 3,
    name: '全服好口碑',
    maxRank: 1,
    iconKey: 'reputation',
    summary: '每周新 CD 自动 +4 心态与 +5 口碑，且每件穿戴紫装额外 +1.5% 实战威力！',
  },
] as const;

export function getTalentPointStatus(save: SaveEnvelope): {
  totalEarned: number;
  spent: number;
  available: number;
} {
  const maxPossible = COMMANDER_TALENTS.reduce((s, t) => s + t.maxRank, 0);
  const totalEarned = Math.min(maxPossible, 1 + save.profile.totalBossKills);
  const spent = Object.values(save.campaign.commanderTalents).reduce(
    (s, r) => s + Math.max(0, r),
    0,
  );
  return {
    totalEarned,
    spent,
    available: Math.max(0, totalEarned - spent),
  };
}

export function computeTalentBonuses(save: SaveEnvelope): CommanderTalentBonuses {
  const t = save.campaign.commanderTalents;
  const rVoice = t.t_iron_voice ?? 0;
  const rShield = t.t_iron_shield ?? 0;
  const rAlch = t.t_iron_alchemist ?? 0;
  const rWind = t.t_speed_windfury ?? 0;
  const rLust = t.t_speed_bloodlust ?? 0;
  const rExec = t.t_speed_execute ?? 0;
  const rAuc = t.t_gold_auction ?? 0;
  const rAle = t.t_gold_ale ?? 0;
  const rRep = t.t_gold_reputation ?? 0;

  return {
    voiceRegenBonus: rVoice * 0.25,
    commandCdBonus: rVoice * 0.08,
    defensiveExtraSec: rShield > 0 ? 2.5 : 0,
    spotRescueCdSec: rShield > 0 ? 5.5 : 8.0,
    supplyDiscountRate: rAlch > 0 ? 0.3 : 0,
    raidDpsBonus: rWind * 0.06,
    skullBurstScale: rWind > 0 ? 1 + rWind * 0.4 : 1,
    bloodlustDurationSec: rLust > 0 ? 16 : 12,
    bloodlustDpsMult: rLust > 0 ? 1.48 : 1.38,
    executePhaseDpsBonus: rExec > 0 ? 0.18 : 0,
    auctionHypeChance: rAuc > 0 ? 0.9 : 0.72,
    auctionHypeBumpRate: rAuc > 0 ? 0.28 : 0.2,
    aleCostGold: rAle > 0 ? 10 : 15,
    aleBondGain: rAle > 0 ? 18 : 10,
    aleCohesionGain: rAle > 0 ? 6 : 3,
    weeklyReputationBonus: rRep > 0 ? 5 : 0,
    weeklySanityBonus: rRep > 0 ? 4 : 0,
    extraGearDpsPerPiece: rRep > 0 ? 0.015 : 0,
  };
}
