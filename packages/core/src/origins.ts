import type { CommanderOriginId, SaveResources } from '@wow-rl/shared';

export interface CommanderOriginDef {
  id: CommanderOriginId;
  name: string;
  subtitle: string;
  portraitUrl: string;
  classLabel: string;
  accentColor: string;
  passiveTitle: string;
  passiveDesc: string;
  startingResources: SaveResources;
  startingPrepActions: number;
  combatBonuses: {
    dpsBonus: number;
    hpsBonus: number;
    mitigationBonus: number;
    commandCdBonus: number;
    voiceRegenBonus: number;
    rallyHealScale: number;
  };
}

export const COMMANDER_ORIGINS: readonly CommanderOriginDef[] = [
  {
    id: 'iron_warrior',
    name: '铁血防战 · 老狗团',
    subtitle: '十年盾墙老指挥，扛得住寒嚎也扛得住 NGA 节奏',
    portraitUrl: '/art/cmd-warrior.jpg',
    classLabel: '防战出身',
    accentColor: '#C69B6D',
    passiveTitle: '被动：盾墙铁律',
    passiveDesc: '全团减伤 +6%，指挥宏冷却 -10%，初始心态 92 抗压拉满。',
    startingResources: {
      sanity: 92,
      gold: 249,
      silver: 11,
      cohesion: 80,
      reputation: 64,
    },
    startingPrepActions: 3,
    combatBonuses: {
      dpsBonus: 0.02,
      hpsBonus: 0,
      mitigationBonus: 0.06,
      commandCdBonus: 0.1,
      voiceRegenBonus: 0,
      rallyHealScale: 1,
    },
  },
  {
    id: 'holy_paladin',
    name: '圣光包修 · 暖心狗团',
    subtitle: '“最后一把过不了我包修！” 艾泽拉斯最硬核的温柔',
    portraitUrl: '/art/cmd-paladin.jpg',
    classLabel: '圣骑出身',
    accentColor: '#F48CBA',
    passiveTitle: '被动：圣光兜底',
    passiveDesc: '初始金库 339G、凝聚 86，全团治疗 +10%，安抚回血效果 +45%。',
    startingResources: {
      sanity: 86,
      gold: 339,
      silver: 11,
      cohesion: 86,
      reputation: 68,
    },
    startingPrepActions: 3,
    combatBonuses: {
      dpsBonus: 0,
      hpsBonus: 0.1,
      mitigationBonus: 0.03,
      commandCdBonus: 0,
      voiceRegenBonus: 0.05,
      rallyHealScale: 1.45,
    },
  },
  {
    id: 'arcane_mage',
    name: '皇冠法爷 · 嘴强狗团',
    subtitle: '自带面包桌与毒舌复盘，打本讲效率也讲节目效果',
    portraitUrl: '/art/cmd-mage.jpg',
    classLabel: '法师出身',
    accentColor: '#3FC7EB',
    passiveTitle: '被动：奥术算计',
    passiveDesc: '每周整备行动点 +1（共 4 点），全团 DPS +8%，极速压狂暴。',
    startingResources: {
      sanity: 78,
      gold: 279,
      silver: 11,
      cohesion: 75,
      reputation: 64,
    },
    startingPrepActions: 4,
    combatBonuses: {
      dpsBonus: 0.08,
      hpsBonus: 0,
      mitigationBonus: 0,
      commandCdBonus: 0.08,
      voiceRegenBonus: 0.1,
      rallyHealScale: 1,
    },
  },
  {
    id: 'celestial_leader',
    name: '泽风天裔 · 无限新贵',
    subtitle: '展翅滑翔自带地脉急速，人脉遍布全服的社交天花板',
    portraitUrl: '/art/cmd-celestial.jpg',
    classLabel: '天裔出身',
    accentColor: '#34D399',
    passiveTitle: '被动：地脉共振',
    passiveDesc: '初始口碑 76，狗团嗓子恢复 +35%，指挥冷却 -12%，全团输出 +4%。',
    startingResources: {
      sanity: 85,
      gold: 289,
      silver: 11,
      cohesion: 80,
      reputation: 76,
    },
    startingPrepActions: 3,
    combatBonuses: {
      dpsBonus: 0.04,
      hpsBonus: 0.04,
      mitigationBonus: 0.02,
      commandCdBonus: 0.12,
      voiceRegenBonus: 0.35,
      rallyHealScale: 1.1,
    },
  },
];

export function getCommanderOrigin(id: CommanderOriginId): CommanderOriginDef {
  return COMMANDER_ORIGINS.find((o) => o.id === id) ?? COMMANDER_ORIGINS[0]!;
}
