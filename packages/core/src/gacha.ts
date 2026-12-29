import type {
  CommanderOriginId,
  ContentPack,
  GuildRouteId,
  MemberDef,
  MemberRarity,
  SaveEnvelope,
} from '@wow-rl/shared';
import { getCommanderOrigin } from './origins.js';
import { createPrng } from './prng.js';

export const PLAYER_AVATAR_ID = 'mem_player_leader';

export const DUNGEON_5_ALL_4_IDS = [
  'boss_d5_vc_vancleef',
  'boss_d5_sm_whitemane',
  'boss_d5_strat_baron',
  'boss_d5_ubrs_drakkisath',
] as const;

export type GachaBannerId = 'love_rookie' | 'steady_friends' | 'whale_legends';

export interface GachaBannerSpec {
  id: GachaBannerId;
  name: string;
  worldShout: string;
  subtitle: string;
  accentHex: string;
  singleHorns: number;
  fiveHorns: number;
  singleGold: number;
  fiveGold: number;
  rates: Record<MemberRarity, number>;
  fiveGuaranteeMin: MemberRarity;
  initialBondBonus: number;
  badge: string;
}

export const GACHA_BANNERS: Record<GachaBannerId, GachaBannerSpec> = {
  love_rookie: {
    id: 'love_rookie',
    name: '初心萌新频道',
    worldShout: '【世界】狗团：“纯均分带萌新！不看 WCL 不毛装，来一起开心打 5 人小本的朋友！”',
    subtitle: '最省钱凑队伍！高概率结识温情老友与绿/蓝卡萌新（附赠初始羁绊 +10，特训可逆袭！）',
    accentHex: '#4ade80',
    singleHorns: 1,
    fiveHorns: 5,
    singleGold: 35,
    fiveGold: 160,
    rates: { SSR: 0.04, SR: 0.18, R: 0.43, N: 0.35 },
    fiveGuaranteeMin: 'R',
    initialBondBonus: 10,
    badge: '萌新温情 · 羁绊+10',
  },
  steady_friends: {
    id: 'steady_friends',
    name: '实力亲友频道',
    worldShout: '【世界】狗团：“固定团招主力！稳健指挥均分效率，来手法靠谱、能上 YY 的战友！”',
    subtitle: '均衡结交 26 位核心老战友与 SR 紫卡中坚，5 连必出 SR 紫卡及以上！',
    accentHex: '#a855f7',
    singleHorns: 1,
    fiveHorns: 5,
    singleGold: 65,
    fiveGold: 290,
    rates: { SSR: 0.09, SR: 0.36, R: 0.40, N: 0.15 },
    fiveGuaranteeMin: 'SR',
    initialBondBonus: 4,
    badge: '5连必出紫卡 SR+',
  },
  whale_legends: {
    id: 'whale_legends',
    name: '重金求腿 / 明星悬赏',
    worldShout: '【世界】狗团：“全服重金悬赏断层大腿与明星主播！包合剂包公修，速来带飞！”',
    subtitle: 'SSR 橙光爆率飙升至 20%！重点结交顶流大腿与 9 位魔兽热门主播，10 抽硬保底 SSR！',
    accentHex: '#f59e0b',
    singleHorns: 2,
    fiveHorns: 9,
    singleGold: 110,
    fiveGold: 490,
    rates: { SSR: 0.20, SR: 0.45, R: 0.30, N: 0.05 },
    fiveGuaranteeMin: 'SR',
    initialBondBonus: 0,
    badge: '20% 橙光 · 10抽必SSR',
  },
};

export interface GuildRouteSpec {
  id: GuildRouteId;
  name: string;
  tagline: string;
  monologue: string;
  accentHex: string;
  badge: string;
  pros: string[];
  cons: string[];
  combatBonuses: {
    dpsBonus: number;
    hpsBonus: number;
    mitigationBonus: number;
    tiltResistBonus: number;
  };
  trainingCostMult: number;
  trainingBonusSkill: number;
  auctionSubsidyRate: number; // 0 for love, 0.15 for pragmatic, 0.35 for black_heart
  weeklyGoldDelta: number;
  weeklyCohesionDelta: number;
  weeklyReputationDelta: number;
  unlockCodexId: string;
}

export const GUILD_ROUTES: Record<GuildRouteId, GuildRouteSpec> = {
  love_power: {
    id: 'love_power',
    name: '💖 用爱发电亲友团',
    tagline: '坚守序章初心 · 一个菜鸟老友都不抛弃',
    monologue: '“当初被毛霸天踢出 YY 时我发过誓：绝不让好兄弟因为装备差、打得慢被嫌弃。就算进度慢一点、公修紧一点，这群人凑在一起开心打本才叫魔兽！”',
    accentHex: '#34d399',
    badge: '坚守初心线',
    pros: [
      '菜鸟特训半价（仅 15G）且每次额外 +4 手法，绿卡也能迅速逆袭！',
      '实战全团治疗 +8%、防红温 +25%，战后羁绊额外 +4',
      '专属温情众筹事件，可冲击「全服传奇良心团」至高结局',
    ],
    cons: [
      '坚持零补贴纯均分，每周公修额外支出 -25G',
      '金库永远紧巴巴，需要靠耐心特训和机制指挥补足硬件差距',
    ],
    combatBonuses: {
      dpsBonus: 0,
      hpsBonus: 0.08,
      mitigationBonus: 0.03,
      tiltResistBonus: 0.25,
    },
    trainingCostMult: 0.5,
    trainingBonusSkill: 4,
    auctionSubsidyRate: 0,
    weeklyGoldDelta: -25,
    weeklyCohesionDelta: 4,
    weeklyReputationDelta: 4,
    unlockCodexId: 'codex_route_love_power',
  },
  pragmatic_gold: {
    id: 'pragmatic_gold',
    name: '⚖️ 效率现实 G 团',
    tagline: '向国服现实妥协 · 制度化补贴与替补考核',
    monologue: '“开荒几周我终于懂了：光靠情怀发不出全团合剂和修理费。收 15% 管理补贴、状态不好的朋友先去替补歇歇……对不起老兄弟，这是为了全团能稳稳过本。”',
    accentHex: '#38bdf8',
    badge: '现实妥协线',
    pros: [
      '拍装稳抽 15% 正规管理公修补贴，金库充裕稳步扩张',
      '实战全团 DPS +8%、减伤 +4%，开荒与伐木容错显著提升',
      '进可冲海加尔峰全通，达成「妥协与效率之间的王牌团长」结局',
    ],
    cons: [
      '制度冷硬，每周团队凝聚力自然 -3，触发“忍痛放老友替补”扎心事件',
      '再也回不到 5 人本时大家嘻嘻哈哈无所顾忌的纯粹氛围',
    ],
    combatBonuses: {
      dpsBonus: 0.08,
      hpsBonus: 0.02,
      mitigationBonus: 0.04,
      tiltResistBonus: 0,
    },
    trainingCostMult: 1,
    trainingBonusSkill: 0,
    auctionSubsidyRate: 0.15,
    weeklyGoldDelta: 20,
    weeklyCohesionDelta: -3,
    weeklyReputationDelta: 0,
    unlockCodexId: 'codex_route_pragmatic_gold',
  },
  black_heart: {
    id: 'black_heart',
    name: '🖤 黑心毛人团',
    tagline: '屠龙少年终成恶龙 · 35% 超级黑金补贴与老板位',
    monologue: '“用爱发电累死累活还挨骂，不如学毛霸天把钱攥在自己手里！35% 超级团双、极品先放我包里保管——有了金山银山，全服大腿排队给我打工！”',
    accentHex: '#f43f5e',
    badge: '黑化恶龙线',
    pros: [
      '拍装黑抽 35% 进自己金库 + 每周额外私吞 +65G，钱多到随便砸穿重金 SSR 卡池！',
      '钞能力压榨全团 DPS +10%，短时间暴富碾压硬件门槛',
      '解锁 NGA 风纪区狂潮事件与「屠龙终成全服公敌恶龙」暗黑结局',
    ],
    cons: [
      '每次结算口碑暴跌 -12、凝聚 -8，老战友心寒疏离',
      '口碑归零将直接触发全服声讨与风纪区翻车结局！',
    ],
    combatBonuses: {
      dpsBonus: 0.10,
      hpsBonus: 0,
      mitigationBonus: 0,
      tiltResistBonus: -0.10,
    },
    trainingCostMult: 1.2,
    trainingBonusSkill: 0,
    auctionSubsidyRate: 0.35,
    weeklyGoldDelta: 65,
    weeklyCohesionDelta: -6,
    weeklyReputationDelta: -10,
    unlockCodexId: 'codex_route_black_heart',
  },
};

export const RARITY_META: Record<
  MemberRarity,
  { label: string; colorHex: string; borderClass: string; bgClass: string; glow: string }
> = {
  N: {
    label: 'N · 绿装萌新',
    colorHex: '#4ade80',
    borderClass: 'border-emerald-500/75',
    bgClass: 'bg-emerald-950/40',
    glow: 'shadow-[0_0_16px_rgba(74,222,128,0.28)]',
  },
  R: {
    label: 'R · 精良战友',
    colorHex: '#38bdf8',
    borderClass: 'border-sky-400/80',
    bgClass: 'bg-sky-950/45',
    glow: 'shadow-[0_0_20px_rgba(56,189,248,0.34)]',
  },
  SR: {
    label: 'SR · 史诗中坚',
    colorHex: '#c084fc',
    borderClass: 'border-purple-400/85',
    bgClass: 'bg-purple-950/50',
    glow: 'shadow-[0_0_26px_rgba(192,132,252,0.45)]',
  },
  SSR: {
    label: 'SSR · 传说大腿',
    colorHex: '#fb923c',
    borderClass: 'border-amber-400',
    bgClass: 'bg-amber-950/55',
    glow: 'shadow-[0_0_36px_rgba(251,146,60,0.65)]',
  },
};

export function getGuildRouteSpec(
  routeId: GuildRouteId | null | undefined,
): GuildRouteSpec | null {
  if (!routeId) return null;
  return GUILD_ROUTES[routeId] ?? null;
}

/**
 * 动态映射玩家本人化身（mem_player_leader）与经过特训后的有效角色档案
 */
export function resolveEffectiveMemberDef(
  member: MemberDef,
  save: SaveEnvelope,
): MemberDef {
  const trainLvl = save.campaign.memberTraining?.[member.id] ?? 0;
  const routeSpec = getGuildRouteSpec(save.campaign.guildRoute);
  const skillPerLvl = 8 + (routeSpec?.trainingBonusSkill ?? 0);
  const trainedSkill = Math.min(99, member.skill + trainLvl * skillPerLvl);

  if (member.id !== PLAYER_AVATAR_ID) {
    return trainLvl > 0 ? { ...member, skill: trainedSkill } : member;
  }

  const originId = save.campaign.commanderOriginId;
  const title = save.campaign.commanderTitle || '狗团';
  const mapByOrigin: Record<
    CommanderOriginId,
    Pick<MemberDef, 'classId' | 'race' | 'primaryRole' | 'secondaryRole' | 'hasTankBadge' | 'referenceDps'>
  > = {
    iron_warrior: {
      classId: 'warrior',
      race: '人类',
      primaryRole: 'tank',
      secondaryRole: 'melee',
      hasTankBadge: true,
      referenceDps: 495,
    },
    holy_paladin: {
      classId: 'paladin',
      race: '人类',
      primaryRole: 'healer',
      secondaryRole: 'tank',
      hasTankBadge: false,
      referenceDps: 240,
    },
    arcane_mage: {
      classId: 'mage',
      race: '人类',
      primaryRole: 'ranged',
      secondaryRole: undefined,
      hasTankBadge: false,
      referenceDps: 635,
    },
    celestial_leader: {
      classId: 'shaman',
      race: '天裔',
      primaryRole: 'ranged',
      secondaryRole: 'healer',
      hasTankBadge: false,
      referenceDps: 565,
    },
  };

  const spec = mapByOrigin[originId] ?? mapByOrigin.iron_warrior;
  return {
    ...member,
    ...spec,
    name: `${title}（你自己）`,
    hasLeaderCrown: true,
    skill: Math.min(99, 88 + trainLvl * skillPerLvl),
  };
}

export function getOwnedMemberIds(save: SaveEnvelope): string[] {
  if (save.campaign.ownedMemberIds && save.campaign.ownedMemberIds.length > 0) {
    return save.campaign.ownedMemberIds;
  }
  return Array.from(
    new Set([...save.campaign.activeRosterIds, ...save.campaign.benchMemberIds]),
  );
}

export interface GachaPullResultItem {
  memberId: string;
  name: string;
  classId: string;
  role: MemberDef['primaryRole'];
  rarity: MemberRarity;
  isNew: boolean;
  newStarLevel: number;
  refundGold: number;
  quote: string;
  autoSlotted: boolean;
}

export interface GachaPullResponse {
  save: SaveEnvelope;
  results: GachaPullResultItem[];
  unlockedCodexIds: string[];
  message: string;
}

function rollRarity(
  rng: ReturnType<typeof createPrng>,
  rates: Record<MemberRarity, number>,
  minRarity?: MemberRarity,
): MemberRarity {
  const order: MemberRarity[] = ['N', 'R', 'SR', 'SSR'];
  const minIdx = minRarity ? order.indexOf(minRarity) : 0;
  const r = rng.next();
  let rolled: MemberRarity = 'N';
  if (r < rates.SSR) rolled = 'SSR';
  else if (r < rates.SSR + rates.SR) rolled = 'SR';
  else if (r < rates.SSR + rates.SR + rates.R) rolled = 'R';
  else rolled = 'N';
  return order.indexOf(rolled) < minIdx ? order[minIdx]! : rolled;
}

/**
 * 魔兽「世界频道喊话 + 集合石酒馆抽卡」：纯无头确定性单抽 / 五连抽（支持号角或金币，绝无真实氪金！）
 */
export function pullTavernGacha(
  save: SaveEnvelope,
  pack: ContentPack,
  bannerId: GachaBannerId,
  count: 1 | 5,
  payWith: 'horn' | 'gold',
): GachaPullResponse {
  const banner = GACHA_BANNERS[bannerId];
  const hornCost = count === 5 ? banner.fiveHorns : banner.singleHorns;
  const goldCost = count === 5 ? banner.fiveGold : banner.singleGold;

  if (payWith === 'horn' && save.campaign.recruitHorns < hornCost) {
    return {
      save,
      results: [],
      unlockedCodexIds: [],
      message: `集结号角不足（需要 ${hornCost} 枚，当前 ${save.campaign.recruitHorns} 枚），可改用公修金币或打副本赚号角！`,
    };
  }
  if (payWith === 'gold' && save.campaign.resources.gold < goldCost) {
    return {
      save,
      results: [],
      unlockedCodexIds: [],
      message: `公修金库不足（需要 ${goldCost}G，当前 ${save.campaign.resources.gold}G）！`,
    };
  }

  const recruitable = pack.members.filter((m) => !m.isPlayerAvatar);
  const byRarity: Record<MemberRarity, MemberDef[]> = {
    N: recruitable.filter((m) => (m.rarity ?? 'R') === 'N'),
    R: recruitable.filter((m) => (m.rarity ?? 'R') === 'R'),
    SR: recruitable.filter((m) => (m.rarity ?? 'R') === 'SR'),
    SSR: recruitable.filter((m) => (m.rarity ?? 'R') === 'SSR'),
  };

  const rng = createPrng(
    (save.campaign.rngState +
      save.campaign.gachaTotalPulls * 733 +
      save.campaign.week * 199 +
      count * 41) >>>
      0,
  );

  const ownedSet = new Set(getOwnedMemberIds(save));
  const active = [...save.campaign.activeRosterIds];
  const bench = [...save.campaign.benchMemberIds];
  const stars: Record<string, number> = { ...save.campaign.memberStars };
  const bonds: Record<string, number> = { ...save.campaign.rosterBond };
  let pity = save.campaign.gachaPity;
  let totalPulls = save.campaign.gachaTotalPulls;
  let refundGoldTotal = 0;

  const currentBoss =
    pack.bosses.find((b) => b.id === save.campaign.selectedBossId) ?? pack.bosses[0]!;
  const maxActiveSize =
    currentBoss.raidSize === 20 && save.campaign.storyAct === 3
      ? 25
      : currentBoss.raidSize;

  const results: GachaPullResultItem[] = [];
  const newlyUnlockedCodex: string[] = [];
  let hitFloor = false;
  const order: MemberRarity[] = ['N', 'R', 'SR', 'SSR'];
  const floorIdx = order.indexOf(banner.fiveGuaranteeMin);

  const memberById = new Map(pack.members.map((m) => [m.id, m]));
  const hasPrimaryRole = (role: 'tank' | 'healer') =>
    Array.from(ownedSet).some((id) => {
      const m = memberById.get(id);
      return m ? resolveEffectiveMemberDef(m, save).primaryRole === role : false;
    });

  for (let i = 0; i < count; i++) {
    totalPulls += 1;
    let rarity: MemberRarity;
    const isLastOfFive = count === 5 && i === count - 1;
    if (pity >= 9 && bannerId === 'whale_legends') {
      rarity = 'SSR';
    } else if (pity >= 14) {
      rarity = 'SSR';
    } else if (isLastOfFive && !hitFloor) {
      rarity = rollRarity(rng, banner.rates, banner.fiveGuaranteeMin);
    } else {
      rarity = rollRarity(rng, banner.rates);
    }

    if (order.indexOf(rarity) >= floorIdx) {
      hitFloor = true;
    }
    if (rarity === 'SSR') {
      pity = 0;
      if (!newlyUnlockedCodex.includes('codex_gacha_first_ssr')) {
        newlyUnlockedCodex.push('codex_gacha_first_ssr');
      }
    } else {
      pity += 1;
    }

    // 防卡死铁三角保底：5 连抽最后 1 抽若玩家全库仍缺专职坦克或专职治疗，自动定向补齐！
    let forcedRole: 'tank' | 'healer' | null = null;
    if (isLastOfFive) {
      if (!hasPrimaryRole('tank')) forcedRole = 'tank';
      else if (!hasPrimaryRole('healer')) forcedRole = 'healer';
    }

    let picked: MemberDef;
    if (forcedRole) {
      const roleUnowned = recruitable.filter(
        (m) => m.primaryRole === forcedRole && !ownedSet.has(m.id),
      );
      const roleSameRarity = roleUnowned.filter((m) => (m.rarity ?? 'R') === rarity);
      const rolePool =
        roleSameRarity.length > 0
          ? roleSameRarity
          : roleUnowned.length > 0
            ? roleUnowned
            : recruitable.filter((m) => m.primaryRole === forcedRole);
      picked = rng.pick(rolePool.length > 0 ? rolePool : recruitable);
    } else {
      const pool = byRarity[rarity].length > 0 ? byRarity[rarity] : recruitable;
      // 优先结交尚未入队的新朋友（前 25 人期 85% 优先新面孔，确保玩家顺畅凑齐 5/10/20 人团队！）
      const unownedPool = pool.filter((m) => !ownedSet.has(m.id));
      const pickPool =
        unownedPool.length > 0 && (ownedSet.size < 25 ? rng.next() < 0.85 : rng.next() < 0.65)
          ? unownedPool
          : pool;
      picked = rng.pick(pickPool);
    }

    const isNew = !ownedSet.has(picked.id);
    let newStarLevel = stars[picked.id] ?? 1;
    let refundGold = 0;
    let autoSlotted = false;

    if (isNew) {
      ownedSet.add(picked.id);
      stars[picked.id] = 1;
      newStarLevel = 1;
      bonds[picked.id] = Math.min(100, 56 + banner.initialBondBonus);
      if (active.length < maxActiveSize) {
        active.push(picked.id);
        autoSlotted = true;
      } else if (!bench.includes(picked.id)) {
        bench.push(picked.id);
      }
    } else {
      if (newStarLevel < 5) {
        newStarLevel += 1;
        stars[picked.id] = newStarLevel;
      } else {
        refundGold = 25;
        refundGoldTotal += 25;
      }
      bonds[picked.id] = Math.min(100, (bonds[picked.id] ?? 55) + 8);
    }

    results.push({
      memberId: picked.id,
      name: picked.name,
      classId: picked.classId,
      role: picked.primaryRole,
      rarity: picked.rarity ?? rarity,
      isNew,
      newStarLevel,
      refundGold,
      quote: picked.whisperLines[0] ?? '狗团带我打本！',
      autoSlotted,
    });
  }

  const nextHorns =
    payWith === 'horn'
      ? Math.max(0, save.campaign.recruitHorns - hornCost)
      : save.campaign.recruitHorns;
  const nextGold =
    (payWith === 'gold' ? save.campaign.resources.gold - goldCost : save.campaign.resources.gold) +
    refundGoldTotal;

  const existingCodex = new Set(save.profile.unlockedCodexIds);
  const actualNewCodex = newlyUnlockedCodex.filter((id) => !existingCodex.has(id));

  const nextSave: SaveEnvelope = {
    ...save,
    campaign: {
      ...save.campaign,
      rngState: rng.getState(),
      recruitHorns: nextHorns,
      gachaPity: pity,
      gachaTotalPulls: totalPulls,
      ownedMemberIds: Array.from(ownedSet),
      activeRosterIds: active,
      benchMemberIds: bench,
      lfgCandidateIds: save.campaign.lfgCandidateIds.filter((id) => !ownedSet.has(id)),
      memberStars: stars,
      rosterBond: bonds,
      resources: {
        ...save.campaign.resources,
        gold: nextGold,
      },
    },
    profile:
      actualNewCodex.length > 0
        ? {
            ...save.profile,
            unlockedCodexIds: [...save.profile.unlockedCodexIds, ...actualNewCodex],
          }
        : save.profile,
  };

  const newCount = results.filter((r) => r.isNew).length;
  const ssrHit = results.some((r) => r.rarity === 'SSR');
  return {
    save: nextSave,
    results,
    unlockedCodexIds: actualNewCodex,
    message: ssrHit
      ? `🟠 酒馆金光爆闪！！本次${count === 5 ? '五连' : '单抽'}结交 ${newCount} 位新战友并迎来传说 SSR 大腿！`
      : `🎴 世界频道招募完成！本次结交 ${newCount} 位新朋友（当前共结交 ${ownedSet.size} 人）！`,
  };
}

/**
 * 世界频道「4=1 急招坦克 / 急招治疗」定向招募专线（1 号角 或 45G 必出对应专职；若破产且真缺该职责，触发 0G 免费萌新救急永不卡死！）
 */
export function recruitTargetedRole(
  save: SaveEnvelope,
  pack: ContentPack,
  role: 'tank' | 'healer',
  payWith: 'horn' | 'gold' | 'free',
): GachaPullResponse {
  const roleLabel = role === 'tank' ? '坦克' : '治疗';
  const ownedSet = new Set(getOwnedMemberIds(save));
  const memberById = new Map(pack.members.map((m) => [m.id, m]));
  const hasAnyDedicatedRole = Array.from(ownedSet).some((id) => {
    const m = memberById.get(id);
    return m ? resolveEffectiveMemberDef(m, save).primaryRole === role : false;
  });

  if (payWith === 'horn' && save.campaign.recruitHorns < 1) {
    return {
      save,
      results: [],
      unlockedCodexIds: [],
      message: `集结号角不足（急招${roleLabel}需 1 枚号角或 45G）。`,
    };
  }
  if (payWith === 'gold' && save.campaign.resources.gold < 45) {
    return {
      save,
      results: [],
      unlockedCodexIds: [],
      message: `公修金库不足 45G（若真缺${roleLabel}且没钱没号角，可点「0G 江湖救急」摇萌新来扛！）。`,
    };
  }
  if (payWith === 'free' && hasAnyDedicatedRole) {
    return {
      save,
      results: [],
      unlockedCodexIds: [],
      message: `你公会里已经有专职${roleLabel}啦，点「一键标准编队」就能上阵！`,
    };
  }

  const rng = createPrng(
    (save.campaign.rngState + save.campaign.gachaTotalPulls * 911 + (role === 'tank' ? 101 : 202)) >>>
      0,
  );

  const candidatesAll = pack.members.filter(
    (m) => !m.isPlayerAvatar && m.primaryRole === role,
  );
  const unowned = candidatesAll.filter((m) => !ownedSet.has(m.id));
  const freeRookies = unowned.filter((m) => (m.rarity ?? 'R') === 'N');
  const pool =
    payWith === 'free'
      ? freeRookies.length > 0
        ? freeRookies
        : unowned.length > 0
          ? unowned
          : candidatesAll
      : unowned.length > 0
        ? unowned
        : candidatesAll;

  const picked = rng.pick(pool);
  const isNew = !ownedSet.has(picked.id);
  const stars = { ...save.campaign.memberStars };
  const bonds = { ...save.campaign.rosterBond };
  let newStarLevel = stars[picked.id] ?? 1;
  let refundGold = 0;

  if (isNew) {
    ownedSet.add(picked.id);
    stars[picked.id] = 1;
    newStarLevel = 1;
    bonds[picked.id] = 64;
  } else if (newStarLevel < 5) {
    newStarLevel += 1;
    stars[picked.id] = newStarLevel;
    bonds[picked.id] = Math.min(100, (bonds[picked.id] ?? 55) + 8);
  } else {
    refundGold = 25;
  }

  // 直接把急招来的坦克/治疗编进主力（若主力已满且缺该职责，自动替下最后一位 DPS 进替补！）
  const active = [...save.campaign.activeRosterIds];
  const bench = [...save.campaign.benchMemberIds];
  let autoSlotted = false;
  const currentBoss =
    pack.bosses.find((b) => b.id === save.campaign.selectedBossId) ?? pack.bosses[0]!;
  const maxActive =
    currentBoss.raidSize === 20 && save.campaign.storyAct === 3
      ? 25
      : currentBoss.raidSize;

  if (!active.includes(picked.id)) {
    if (active.length < maxActive) {
      active.push(picked.id);
      autoSlotted = true;
    } else {
      const swapIdx = [...active]
        .reverse()
        .findIndex((id) => {
          const m = memberById.get(id);
          if (!m) return false;
          const eff = resolveEffectiveMemberDef(m, save);
          return eff.primaryRole !== 'tank' && eff.primaryRole !== 'healer';
        });
      if (swapIdx >= 0) {
        const realIdx = active.length - 1 - swapIdx;
        const benchedId = active[realIdx]!;
        active[realIdx] = picked.id;
        if (!bench.includes(benchedId)) bench.unshift(benchedId);
        autoSlotted = true;
      } else if (!bench.includes(picked.id)) {
        bench.unshift(picked.id);
      }
    }
  }

  const existingCodex = new Set(save.profile.unlockedCodexIds);
  const actualNewCodex =
    (picked.rarity ?? 'R') === 'SSR' && !existingCodex.has('codex_gacha_first_ssr')
      ? ['codex_gacha_first_ssr']
      : [];

  const nextSave: SaveEnvelope = {
    ...save,
    campaign: {
      ...save.campaign,
      rngState: rng.getState(),
      recruitHorns:
        payWith === 'horn'
          ? Math.max(0, save.campaign.recruitHorns - 1)
          : save.campaign.recruitHorns,
      gachaTotalPulls: save.campaign.gachaTotalPulls + 1,
      ownedMemberIds: Array.from(ownedSet),
      activeRosterIds: active,
      benchMemberIds: bench.filter((id) => !active.includes(id)),
      memberStars: stars,
      rosterBond: bonds,
      resources: {
        ...save.campaign.resources,
        gold:
          (payWith === 'gold'
            ? save.campaign.resources.gold - 45
            : save.campaign.resources.gold) + refundGold,
      },
    },
    profile:
      actualNewCodex.length > 0
        ? {
            ...save.profile,
            unlockedCodexIds: [...save.profile.unlockedCodexIds, ...actualNewCodex],
          }
        : save.profile,
  };

  const resultItem: GachaPullResultItem = {
    memberId: picked.id,
    name: picked.name,
    classId: picked.classId,
    role: picked.primaryRole,
    rarity: picked.rarity ?? 'R',
    isNew,
    newStarLevel,
    refundGold,
    quote: picked.whisperLines[0] ?? '狗团听说你 4=1 缺人，我来了！',
    autoSlotted,
  };

  return {
    save: nextSave,
    results: [resultItem],
    unlockedCodexIds: actualNewCodex,
    message:
      payWith === 'free'
        ? `🆘 江湖救急成功！热心萌新${roleLabel}【${picked.name}】0G 免费火速进组顶上！`
        : `📢 世界频道 4=1 急招成功！专职${roleLabel}【${picked.name}】火速进组${autoSlotted ? '并已排入出战阵容' : ''}！`,
  };
}

/**
 * 手把手菜鸟特训：花费 30G（用爱发电线半价 15G）教战友手法，永久 +8 手法 / +3 装等 / +8% 战力，满 3 阶破茧成蝶！
 */
export function trainRookieMember(
  save: SaveEnvelope,
  pack: ContentPack,
  memberId: string,
): { save: SaveEnvelope; unlockedCodexIds: string[]; message: string } {
  const member = pack.members.find((m) => m.id === memberId);
  if (!member) {
    return { save, unlockedCodexIds: [], message: '未找到该团员档案。' };
  }
  const curLvl = save.campaign.memberTraining?.[memberId] ?? 0;
  if (curLvl >= 3) {
    return {
      save,
      unlockedCodexIds: [],
      message: `${member.name} 已完成全部 3 阶狗团手法特训，早已脱胎换骨！`,
    };
  }
  const routeSpec = getGuildRouteSpec(save.campaign.guildRoute);
  const cost = Math.round(30 * (routeSpec?.trainingCostMult ?? 1));
  if (save.campaign.resources.gold < cost) {
    return {
      save,
      unlockedCodexIds: [],
      message: `公修金库不足（特训需 ${cost}G，当前 ${save.campaign.resources.gold}G）。`,
    };
  }

  const nextLvl = curLvl + 1;
  const nextBond = Math.min(100, (save.campaign.rosterBond[memberId] ?? 55) + 8);
  const unlockIds = nextLvl >= 3 ? ['codex_rookie_awakening'] : [];
  const existing = new Set(save.profile.unlockedCodexIds);
  const actualNew = unlockIds.filter((id) => !existing.has(id));

  const nextSave: SaveEnvelope = {
    ...save,
    campaign: {
      ...save.campaign,
      memberTraining: {
        ...save.campaign.memberTraining,
        [memberId]: nextLvl,
      },
      rosterBond: {
        ...save.campaign.rosterBond,
        [memberId]: nextBond,
      },
      resources: {
        ...save.campaign.resources,
        gold: save.campaign.resources.gold - cost,
        cohesion: Math.min(100, save.campaign.resources.cohesion + 4),
      },
    },
    profile:
      actualNew.length > 0
        ? {
            ...save.profile,
            unlockedCodexIds: [...save.profile.unlockedCodexIds, ...actualNew],
          }
        : save.profile,
  };

  return {
    save: nextSave,
    unlockedCodexIds: actualNew,
    message:
      nextLvl >= 3
        ? `🦋 破茧成蝶！！${member.name} 特训满阶（Lv.3），永久 +9 装等 / +24% 战力，昔日菜鸟蜕变为公会王牌！`
        : `🎓 狗团手把手带 ${member.name} 练木桩打手法（-${cost}G）！特训升至 Lv.${nextLvl}/3（永久 +3 装等 / +8% 战力）！`,
  };
}

/**
 * 中期现实十字路口：三选一锁定公会灵魂路线（用爱发电 / 效率现实G团 / 黑心毛人团）
 */
export function chooseGuildRoute(
  save: SaveEnvelope,
  routeId: GuildRouteId,
): { save: SaveEnvelope; unlockedCodexIds: string[]; message: string } {
  const spec = GUILD_ROUTES[routeId];
  const existing = new Set(save.profile.unlockedCodexIds);
  const actualNew = existing.has(spec.unlockCodexId) ? [] : [spec.unlockCodexId];

  const immediateGold =
    routeId === 'black_heart' ? 120 : routeId === 'pragmatic_gold' ? 40 : 0;
  const immediateCohesion =
    routeId === 'love_power' ? 12 : routeId === 'black_heart' ? -12 : -2;
  const immediateRep =
    routeId === 'love_power' ? 10 : routeId === 'black_heart' ? -18 : 0;
  const nextLootRule =
    routeId === 'love_power'
      ? 'equal_split'
      : 'leader_subsidy';

  const nextSave: SaveEnvelope = {
    ...save,
    campaign: {
      ...save.campaign,
      guildRoute: routeId,
      lootRule: nextLootRule,
      resources: {
        ...save.campaign.resources,
        gold: save.campaign.resources.gold + immediateGold,
        cohesion: Math.max(0, Math.min(100, save.campaign.resources.cohesion + immediateCohesion)),
        reputation: Math.max(0, Math.min(100, save.campaign.resources.reputation + immediateRep)),
      },
    },
    profile:
      actualNew.length > 0
        ? {
            ...save.profile,
            unlockedCodexIds: [...save.profile.unlockedCodexIds, ...actualNew],
          }
        : save.profile,
  };

  return {
    save: nextSave,
    unlockedCodexIds: actualNew,
    message: `🧭 公会已定调为【${spec.name}】——${spec.tagline}！`,
  };
}

export interface ActProgressionStatus {
  currentAct: 1 | 2 | 3;
  ownedCount: number;
  clearedD5Count: number;
  barrowKillsCount: number;
  canPromote: boolean;
  nextAct: 2 | 3 | null;
  requirementText: string;
  needsRouteChoice: boolean;
}

export function getActProgressionStatus(save: SaveEnvelope): ActProgressionStatus {
  const currentAct = save.campaign.storyAct ?? 2;
  const ownedCount = getOwnedMemberIds(save).length;
  const clearedD5Count = (save.campaign.clearedDungeon5Ids ?? []).length;
  const barrowKillsCount = save.campaign.defeatedBossIds.filter((id) =>
    id.startsWith('boss_barrow_'),
  ).length;

  const needsRouteChoice =
    currentAct >= 2 && save.campaign.guildRoute === null;

  if (currentAct === 1) {
    const canPromote = ownedCount >= 10 && clearedD5Count >= 1;
    return {
      currentAct: 1,
      ownedCount,
      clearedD5Count,
      barrowKillsCount,
      canPromote,
      nextAct: 2,
      requirementText: `晋级 10 人深穴条件：结交战友 ${ownedCount}/10 人 · 通关 5 人小本 ${clearedD5Count}/1 座`,
      needsRouteChoice: false,
    };
  }
  if (currentAct === 2) {
    const canPromote = ownedCount >= 20 && barrowKillsCount >= 2;
    return {
      currentAct: 2,
      ownedCount,
      clearedD5Count,
      barrowKillsCount,
      canPromote,
      nextAct: 3,
      requirementText: `晋级 20/25 人海加尔峰条件：结交战友 ${ownedCount}/20 人 · 击杀深穴首领 ${barrowKillsCount}/2 位`,
      needsRouteChoice,
    };
  }
  return {
    currentAct: 3,
    ownedCount,
    clearedD5Count,
    barrowKillsCount,
    canPromote: false,
    nextAct: null,
    requirementText: '已晋级终幕 Act 3 · 20/25 人大团本征途（海加尔峰 & 赛季终局）',
    needsRouteChoice,
  };
}

/**
 * 晋级团队规模幕次（Act 1 5人小队 -> Act 2 10人深穴 -> Act 3 20/25人海加尔峰）
 */
export function promoteStoryAct(
  save: SaveEnvelope,
  pack: ContentPack,
): { save: SaveEnvelope; unlockedCodexIds: string[]; message: string } {
  const status = getActProgressionStatus(save);
  if (!status.canPromote || !status.nextAct) {
    return {
      save,
      unlockedCodexIds: [],
      message: `尚未满足晋级条件：${status.requirementText}`,
    };
  }

  const nextAct = status.nextAct;
  const nextBossId =
    nextAct === 2 ? 'boss_barrow_chillhowl' : 'boss_hyjal_bandalar';
  const targetBossExists = pack.bosses.some((b) => b.id === nextBossId);
  const bonusHorns = nextAct === 2 ? 5 : 6;
  const unlockIds = nextAct === 2 ? ['codex_act1_dungeon_master'] : [];
  const existing = new Set(save.profile.unlockedCodexIds);
  const actualNew = unlockIds.filter((id) => !existing.has(id));

  const nextSave: SaveEnvelope = {
    ...save,
    campaign: {
      ...save.campaign,
      storyAct: nextAct,
      selectedBossId: targetBossExists ? nextBossId : save.campaign.selectedBossId,
      recruitHorns: save.campaign.recruitHorns + bonusHorns,
      resources: {
        ...save.campaign.resources,
        cohesion: Math.min(100, save.campaign.resources.cohesion + 10),
        reputation: Math.min(100, save.campaign.resources.reputation + 10),
      },
    },
    profile:
      actualNew.length > 0
        ? {
            ...save.profile,
            unlockedCodexIds: [...save.profile.unlockedCodexIds, ...actualNew],
          }
        : save.profile,
  };

  return {
    save: nextSave,
    unlockedCodexIds: actualNew,
    message:
      nextAct === 2
        ? `🎺 正式建团！！五人草台小队扩编为【Act 2 · 10人深穴开荒团】，获赠 +${bonusHorns} 集结号角，并迎来国服团长路线抉择！`
        : `🔥 史诗扩编！！公会晋级【Act 3 · 20/25人海加尔峰大团】，获赠 +${bonusHorns} 集结号角，全员集结冲刺世界之树！`,
  };
}

/**
 * 全新「从零起家（独自 1 人被黑心团长坑惨起步）」出身立誓建团！
 */
export function startZeroToHeroCampaign(
  save: SaveEnvelope,
  pack: ContentPack,
  params: {
    commanderTitle: string;
    guildName: string;
    originId: CommanderOriginId;
  },
): { save: SaveEnvelope; unlockedCodexIds: string[]; message: string } {
  const origin = getCommanderOrigin(params.originId);
  const title = params.commanderTitle.trim() || '狗团';
  const guild = params.guildName.trim() || '不毛装草根五人小队';
  const firstD5 =
    pack.bosses.find((b) => b.id === 'boss_d5_vc_vancleef')?.id ??
    pack.bosses[0]!.id;

  const existing = new Set(save.profile.unlockedCodexIds);
  const actualNew = existing.has('codex_prologue_betrayed')
    ? []
    : ['codex_prologue_betrayed'];

  const nextSave: SaveEnvelope = {
    ...save,
    campaign: {
      ...save.campaign,
      commanderTitle: title,
      commanderOriginId: origin.id,
      guildName: guild,
      setupCompleted: true,
      phase: 'PREP_RECRUIT',
      storyAct: 1,
      guildRoute: null,
      selectedBossId: firstD5,
      prepActionsLeft: origin.startingPrepActions,
      resources: {
        ...origin.startingResources,
        gold: Math.max(180, origin.startingResources.gold - 40),
        reputation: 45,
        cohesion: 75,
      },
      ownedMemberIds: [PLAYER_AVATAR_ID],
      activeRosterIds: [PLAYER_AVATAR_ID],
      benchMemberIds: [],
      lfgCandidateIds: [],
      recruitHorns: 6,
      gachaPity: 0,
      gachaTotalPulls: 0,
      memberStars: { [PLAYER_AVATAR_ID]: 1 },
      memberTraining: {},
      clearedDungeon5Ids: [],
      rosterBond: { [PLAYER_AVATAR_ID]: 100 },
    },
    profile:
      actualNew.length > 0
        ? {
            ...save.profile,
            unlockedCodexIds: [...save.profile.unlockedCodexIds, ...actualNew],
          }
        : save.profile,
  };

  return {
    save: nextSave,
    unlockedCodexIds: actualNew,
    message: `🔥 ${title} 攥紧仅剩的启动金与 6 枚集结号角独自站在酒馆门前！快去「🎴 酒馆抽卡招募」结交你的第一批 5 人小本伙伴吧！`,
  };
}
