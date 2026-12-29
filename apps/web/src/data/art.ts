import type {
  CodexEntry,
  CommanderOriginId,
  EventDef,
  ItemDef,
  MemberDef,
  RaidCommand,
} from '@wow-rl/shared';

const ART_BASE_OVERRIDE = (
  (import.meta.env.VITE_ART_BASE_URL as string | undefined) ?? ''
).trim();
const BASE_PREFIX = (
  ART_BASE_OVERRIDE || (import.meta.env.BASE_URL ?? '/')
).replace(/\/?$/, '/');

/**
 * 兼容根目录本地开发 (/)、GitHub Pages 子路径 (/wow-forever-raid-leader/) 及自定义图床 (VITE_ART_BASE_URL) 的静态资源路径解析器
 */
export function resolveArtUrl(rawPath: string): string {
  if (!rawPath) return rawPath;
  if (/^(https?:|data:|blob:)/.test(rawPath)) return rawPath;
  if (BASE_PREFIX !== '/' && rawPath.startsWith(BASE_PREFIX)) return rawPath;
  return `${BASE_PREFIX}${rawPath.replace(/^\/+/, '')}`;
}

function mapArtValues<T extends Record<string, string>>(obj: T): T {
  const out = {} as Record<string, string>;
  for (const [k, v] of Object.entries(obj)) {
    out[k] = resolveArtUrl(v);
  }
  return out as T;
}

export const ART_BACKDROPS = mapArtValues({
  title: '/art/bg-title.jpg',
  camp: '/art/bg-camp.jpg',
  lootChest: '/art/loot-chest.jpg',
});

export const STORY_CG = mapArtValues({
  spiritHealer: '/art/cg-spirit-healer.jpg',
  tent888: '/art/cg-tent-888.jpg',
  meetingStone: '/art/cg-meeting-stone.jpg',
  bonfireToast: '/art/cg-bonfire-toast.jpg',
  ngaTavern: '/art/cg-nga-tavern.jpg',
  streamerMic: '/art/cg-streamer-mic.jpg',
  raidVictory: '/art/cg-raid-victory.jpg',
  goblinSupplies: '/art/cg-supplies-goblin.jpg',
});

export const ARENA_MAP_BY_STYLE: Record<string, string> = mapArtValues({
  frost_cave: '/art/arena-frost.jpg',
  totem_grove: '/art/arena-totem.jpg',
  shadow_prison: '/art/arena-shadow.jpg',
  hyjal_council: '/art/arena-thorns.jpg',
  wild_summit: '/art/arena-wildking.jpg',
  abyss_vault: '/art/arena-shadow.jpg',
  onyxia_lair: '/art/arena-totem.jpg',
});

export const BOSS_ART_BY_ID: Record<string, string> = mapArtValues({
  boss_barrow_chillhowl: '/art/boss-chillhowl.jpg',
  boss_barrow_tangleclaw: '/art/boss-tangleclaw.jpg',
  boss_barrow_spiders: '/art/boss-thorns.jpg',
  boss_barrow_well: '/art/boss-chillhowl.jpg',
  boss_barrow_amethrax: '/art/arena-frost.jpg',
  boss_barrow_songwood: '/art/arena-shadow.jpg',
  boss_barrow_ravus_darlissa: '/art/boss-sonia.jpg',
  boss_barrow_sonia: '/art/boss-sonia.jpg',
  boss_barrow_umbrinoth: '/art/boss-sonia.jpg',
  boss_hyjal_bandalar: '/art/boss-tangleclaw.jpg',
  boss_hyjal_gloomlurker: '/art/arena-shadow.jpg',
  boss_hyjal_gharalis: '/art/boss-chillhowl.jpg',
  boss_hyjal_kathris: '/art/arena-shadow.jpg',
  boss_hyjal_decay_ancient: '/art/boss-thorns.jpg',
  boss_hyjal_timelost: '/art/boss-wildking.jpg',
  boss_hyjal_sylvestris: '/art/arena-thorns.jpg',
  boss_hyjal_anara: '/art/arena-frost.jpg',
  boss_hyjal_minderel: '/art/boss-chillhowl.jpg',
  boss_hyjal_stillwind: '/art/arena-wildking.jpg',
  boss_hyjal_thorns_council: '/art/boss-thorns.jpg',
  boss_hyjal_nythus: '/art/boss-thorns.jpg',
  boss_hyjal_wild_king: '/art/boss-wildking.jpg',
  boss_onyxia_revamp: '/art/boss-wildking.jpg',
  boss_d5_vc_vancleef: '/art/arena-shadow.jpg',
  boss_d5_sm_whitemane: '/art/arena-totem.jpg',
  boss_d5_strat_baron: '/art/boss-sonia.jpg',
  boss_d5_ubrs_drakkisath: '/art/boss-wildking.jpg',
});

export const TALENT_ICON_BY_KEY: Record<string, string> = mapArtValues({
  voice: '/art/cmd-warrior.jpg',
  shield: '/art/mem-wudi.jpg',
  alchemist: '/art/cg-supplies-goblin.jpg',
  windfury: '/art/str-heihuanxi.jpg',
  bloodlust: '/art/str-erxi.jpg',
  execute: '/art/str-yeluo.jpg',
  auction: '/art/loot-chest.jpg',
  ale: '/art/cg-bonfire-toast.jpg',
  reputation: '/art/cg-raid-victory.jpg',
});

export const ORIGIN_ART_BY_ID: Record<CommanderOriginId, string> = mapArtValues({
  iron_warrior: '/art/cmd-warrior.jpg',
  holy_paladin: '/art/cmd-paladin.jpg',
  arcane_mage: '/art/cmd-mage.jpg',
  celestial_leader: '/art/cmd-celestial.jpg',
});

export const CLASS_ART_BY_ID: Record<string, string> = mapArtValues({
  rogue: '/art/cls-rogue.jpg',
  warrior: '/art/cls-warrior.jpg',
  paladin: '/art/cls-paladin.jpg',
  warlock: '/art/cls-warlock.jpg',
  hunter: '/art/cls-hunter.jpg',
  shaman: '/art/cls-shaman.jpg',
  druid: '/art/cls-druid.jpg',
  mage: '/art/cls-mage.jpg',
  priest: '/art/cls-priest.jpg',
});

/**
 * 17 位独立专属立绘（9 位魔兽热门主播致敬嘉宾 + 8 位核心明星老战友）
 */
export const MEMBER_ART_BY_ID: Record<string, string> = mapArtValues({
  // 9 位魔兽热门主播整活嘉宾
  str_bangbanxian: '/art/str-bangbanxian.jpg',
  str_maofeng: '/art/str-maofeng.jpg',
  str_huaimuyang: '/art/str-huaimuyang.jpg',
  str_yeluo: '/art/str-yeluo.jpg',
  str_heihuanxi: '/art/str-heihuanxi.jpg',
  str_erxi: '/art/str-erxi.jpg',
  str_xiayige: '/art/str-xiayige.jpg',
  str_pingguoniu: '/art/str-qingpingguo.jpg',
  str_laodao: '/art/str-laodao.jpg',
  // 8 位核心明星战友
  mem_hengji: '/art/mem-hengji.jpg',
  mem_yeyu_hanhan: '/art/mem-yeyu.jpg',
  mem_jiduo: '/art/mem-jiduo.jpg',
  mem_guituizhi: '/art/mem-guituizhi.jpg',
  mem_wudi: '/art/mem-wudi.jpg',
  mem_anhuoer: '/art/mem-anhor.jpg',
  mem_bate: '/art/mem-bate.jpg',
  mem_beiduofen: '/art/mem-beiduofen.jpg',
});

/**
 * 6 大团长指挥宏专属暴雪风手绘图标（含第 6 格终极大招：全团嗜血/英勇）
 */
export const COMMAND_ICON_BY_CMD: Record<RaidCommand, string> = mapArtValues({
  CALL_TAUNT_SWAP: '/art/mem-guituizhi.jpg',
  CALL_SPREAD_MARK: '/art/icon-cmd-beacon.jpg',
  CALL_DEFENSIVE: '/art/mem-wudi.jpg',
  CALL_INTERRUPT_FOCUS: '/art/str-yeluo.jpg',
  CALL_RALLY_CALM: '/art/cg-bonfire-toast.jpg',
  CALL_BLOODLUST: '/art/str-erxi.jpg',
});

export function getMemberPortraitUrl(
  member: Pick<MemberDef, 'classId' | 'race'> & { id?: string },
): string {
  if (member.id && MEMBER_ART_BY_ID[member.id]) {
    return MEMBER_ART_BY_ID[member.id]!;
  }
  if (member.race === '天裔' && (member.classId === 'mage' || member.classId === 'hunter')) {
    return resolveArtUrl('/art/cmd-celestial.jpg');
  }
  return CLASS_ART_BY_ID[member.classId] ?? resolveArtUrl('/art/cls-warrior.jpg');
}

export function getMemberPortraitById(memberId: string, classId?: string): string {
  if (MEMBER_ART_BY_ID[memberId]) {
    return MEMBER_ART_BY_ID[memberId]!;
  }
  if (classId && CLASS_ART_BY_ID[classId]) {
    return CLASS_ART_BY_ID[classId]!;
  }
  return resolveArtUrl('/art/cls-warrior.jpg');
}

export function getBossArtUrl(bossId: string): string {
  return BOSS_ART_BY_ID[bossId] ?? resolveArtUrl('/art/boss-chillhowl.jpg');
}

export function getArenaMapUrl(arenaStyle: string): string {
  return ARENA_MAP_BY_STYLE[arenaStyle] ?? resolveArtUrl('/art/arena-frost.jpg');
}

/**
 * 为 26 个营地/战中/战后事件智能匹配专属 16:9 绘卷级剧情 CG
 */
export function getEventArtworkUrl(event: Pick<EventDef, 'id' | 'title' | 'tone' | 'speakerMemberId'>): string {
  const key = `${event.id} ${event.title}`.toLowerCase();
  if (key.includes('888') || key.includes('tent') || key.includes('帐篷')) {
    return STORY_CG.tent888;
  }
  if (
    key.includes('lfg') ||
    key.includes('blind') ||
    key.includes('集合石') ||
    key.includes('盲盒') ||
    key.includes('排骨') ||
    key.includes('wcl')
  ) {
    return STORY_CG.meetingStone;
  }
  if (
    key.includes('streamer') ||
    key.includes('bangbanxian') ||
    key.includes('maofeng') ||
    key.includes('heihuanxi') ||
    key.includes('erxi') ||
    key.includes('xiayige') ||
    key.includes('laodao') ||
    key.includes('huaimuyang') ||
    key.includes('主播') ||
    key.includes('火抗') ||
    key.includes('相声') ||
    key.includes('舅舅') ||
    key.includes('毒奶') ||
    key.includes('咕咕')
  ) {
    return STORY_CG.streamerMic;
  }
  if (
    key.includes('offline') ||
    key.includes('disconnect') ||
    key.includes('离线') ||
    key.includes('掉线') ||
    key.includes('跑尸') ||
    key.includes('grey') ||
    key.includes('灰色方块')
  ) {
    return STORY_CG.spiritHealer;
  }
  if (
    key.includes('supply') ||
    key.includes('brooch') ||
    key.includes('flask') ||
    key.includes('胸针') ||
    key.includes('合剂') ||
    key.includes('地精') ||
    key.includes('药')
  ) {
    return STORY_CG.goblinSupplies;
  }
  if (key.includes('nga') || key.includes('热帖') || key.includes('风纪') || key.includes('节奏')) {
    return STORY_CG.ngaTavern;
  }
  if (key.includes('loot') || key.includes('分g') || key.includes('紫装') || key.includes('装备')) {
    return ART_BACKDROPS.lootChest;
  }
  if (event.tone === 'heartwarming' || key.includes('篝火') || key.includes('合照') || key.includes('温情') || key.includes('包修')) {
    return STORY_CG.bonfireToast;
  }
  if (key.includes('hengji') || key.includes('哼唧')) {
    return STORY_CG.bonfireToast;
  }
  return STORY_CG.ngaTavern;
}

/**
 * 为 14 件紫装/橙装智能匹配画风一致的装备图标
 */
export function getLootItemIconUrl(item: Pick<ItemDef, 'id' | 'name' | 'slot' | 'quality'>): string {
  return resolveArtUrl(getRawLootItemIconUrl(item));
}

function getRawLootItemIconUrl(item: Pick<ItemDef, 'id' | 'name' | 'slot' | 'quality'>): string {
  const text = `${item.id} ${item.name} ${item.slot}`.toLowerCase();
  if (item.id === 'item_maofeng_fire_boots') return '/art/str-maofeng.jpg';
  if (item.id === 'item_onyxia_head') return '/art/cg-raid-victory.jpg';
  if (item.id === 'item_nythus_branch') return '/art/mem-hengji.jpg';
  if (item.id === 'item_umbrinoth_abyss_eye') return '/art/boss-sonia.jpg';
  if (item.id === 'item_onyxia_hide_bag') return '/art/cg-supplies-goblin.jpg';
  if (item.id === 'item_spider_venom_ring') return '/art/str-yeluo.jpg';
  if (item.id === 'item_khalith_silk_boots') return '/art/str-huaimuyang.jpg';
  if (item.id === 'item_well_infinite_orb') return '/art/mem-bate.jpg';
  if (item.id === 'item_fungal_rot_staff') return '/art/str-bangbanxian.jpg';
  if (item.id === 'item_amethrax_crystal_shield') return '/art/mem-guituizhi.jpg';
  if (item.id === 'item_amethrax_geode_wand') return '/art/mem-anhor.jpg';
  if (item.id === 'item_songwood_timestop_cloak') return '/art/str-maofeng.jpg';
  if (item.id === 'item_songwood_arcane_band') return '/art/icon-cmd-beacon.jpg';
  if (item.id === 'item_t1_gloves_token') return '/art/loot-chest.jpg';
  if (item.id === 'item_darlissa_velvet_whip') return '/art/boss-sonia.jpg';
  if (item.id === 'item_bandalar_thorns_buckler') return '/art/mem-wudi.jpg';
  if (item.id === 'item_t1_shoulders_token') return '/art/loot-chest.jpg';
  if (item.id === 'item_kathris_haunted_blade') return '/art/str-erxi.jpg';
  if (item.id === 'item_anara_lunar_prism') return '/art/icon-cmd-beacon.jpg';
  if (item.id === 'item_t1_boots_token') return '/art/str-maofeng.jpg';
  if (item.id === 'item_stillwind_cliff_bow') return '/art/cls-hunter.jpg';
  if (item.id === 'item_gloom_mist_ring') return '/art/icon-cmd-beacon.jpg';
  if (item.id === 'item_gharalis_elune_pearl') return '/art/mem-anhor.jpg';
  if (item.id === 'item_decay_fungal_robe') return '/art/cls-warlock.jpg';
  if (item.id === 'item_timelost_chronoblade') return '/art/str-yeluo.jpg';
  if (item.id === 'item_sylvestris_storm_quiver') return '/art/cls-hunter.jpg';
  if (item.id === 'item_alaro_crystal_mace') return '/art/mem-bate.jpg';
  if (text.includes('匕首') || text.includes('爪') || text.includes('刃') || text.includes('dagger')) {
    return '/art/str-yeluo.jpg';
  }
  if (text.includes('弓') || text.includes('弩') || text.includes('箭')) {
    return '/art/cls-hunter.jpg';
  }
  if (text.includes('法杖') || text.includes('魔杖') || text.includes('杖')) {
    return '/art/cls-mage.jpg';
  }
  if (text.includes('盾') || text.includes('壁垒')) {
    return '/art/mem-guituizhi.jpg';
  }
  if (text.includes('锤') || text.includes('剑') || text.includes('斧')) {
    return '/art/str-erxi.jpg';
  }
  if (text.includes('靴') || text.includes('鞋')) {
    return '/art/str-maofeng.jpg';
  }
  if (text.includes('图腾') || text.includes('萨')) {
    return '/art/str-heihuanxi.jpg';
  }
  if (text.includes('合剂') || text.includes('药') || text.includes('flask')) {
    return STORY_CG.goblinSupplies;
  }
  if (text.includes('代币') || text.includes('雷亚尔') || text.includes('袋') || text.includes('币')) {
    return '/art/str-heihuanxi.jpg';
  }
  if (text.includes('饰品') || text.includes('胸针') || text.includes('徽记') || text.includes('戒指') || text.includes('项链')) {
    return '/art/icon-cmd-beacon.jpg';
  }
  if (text.includes('冠') || text.includes('头') || text.includes('肩') || text.includes('甲') || text.includes('袍')) {
    return '/art/loot-chest.jpg';
  }
  return '/art/loot-chest.jpg';
}

/**
 * 为 38 条《无限服百态回忆录》图鉴配置全彩手绘封面画，打造实体油画图鉴册体验！
 */
export function getCodexArtworkUrl(entry: Pick<CodexEntry, 'id' | 'title' | 'volume'>): string {
  return resolveArtUrl(getRawCodexArtworkUrl(entry));
}

function getRawCodexArtworkUrl(entry: Pick<CodexEntry, 'id' | 'title' | 'volume'>): string {
  const key = `${entry.id} ${entry.title}`.toLowerCase();

  // 专属主播图鉴
  if (key.includes('bangbanxian') || key.includes('棒半仙') || key.includes('毒奶')) return '/art/str-bangbanxian.jpg';
  if (key.includes('maofeng') || key.includes('毛风') || key.includes('火抗')) return '/art/str-maofeng.jpg';
  if (key.includes('huaimuyang') || key.includes('坏木羊') || key.includes('攻略')) return '/art/str-huaimuyang.jpg';
  if (key.includes('yeluo') || key.includes('叶落') || key.includes('教科书')) return '/art/str-yeluo.jpg';
  if (key.includes('heihuanxi') || key.includes('黑欢喜') || key.includes('相声')) return '/art/str-heihuanxi.jpg';
  if (key.includes('erxi') || key.includes('二细') || key.includes('竞速')) return '/art/str-erxi.jpg';
  if (key.includes('xiayige') || key.includes('夏一鸽') || key.includes('鸽')) return '/art/str-xiayige.jpg';
  if (key.includes('qingpingguo') || key.includes('青苹果') || key.includes('编年史')) return '/art/str-qingpingguo.jpg';
  if (key.includes('laodao') || key.includes('老刀') || key.includes('舅舅')) return '/art/str-laodao.jpg';

  // 专属战友图鉴
  if (key.includes('hengji') || key.includes('哼唧') || key.includes('请假')) return '/art/mem-hengji.jpg';
  if (key.includes('yeyu') || key.includes('夜雨') || key.includes('878')) return '/art/mem-yeyu.jpg';
  if (key.includes('beiduofen') || key.includes('北多酚') || key.includes('灰色') || key.includes('离线')) return '/art/mem-beiduofen.jpg';
  if (key.includes('anhor') || key.includes('安霍尔')) return '/art/mem-anhor.jpg';
  if (key.includes('bate') || key.includes('霸特')) return '/art/mem-bate.jpg';

  // 专属首领图鉴
  if (key.includes('chillhowl') || key.includes('寒嚎')) return '/art/boss-chillhowl.jpg';
  if (key.includes('tangleclaw') || key.includes('纠爪') || key.includes('图腾')) return '/art/boss-tangleclaw.jpg';
  if (key.includes('sonia') || key.includes('索尼娅')) return '/art/boss-sonia.jpg';
  if (key.includes('umbrinoth') || key.includes('翁布里诺斯') || key.includes('老九')) return '/art/arena-shadow.jpg';
  if (key.includes('nythus') || key.includes('尼苏斯') || key.includes('清醒')) return '/art/arena-thorns.jpg';
  if (key.includes('onyxia') || key.includes('奥妮克希亚') || key.includes('黑龙') || key.includes('龙头') || key.includes('50dkp')) return '/art/cg-raid-victory.jpg';
  if (key.includes('thorns') || key.includes('荆棘') || key.includes('议会')) return '/art/boss-thorns.jpg';
  if (key.includes('wild') || key.includes('荒野之王')) return '/art/boss-wildking.jpg';
  if (key.includes('bloodlust') || key.includes('嗜血')) return '/art/str-erxi.jpg';
  if (key.includes('skull') || key.includes('骷髅')) return '/art/icon-cmd-beacon.jpg';
  if (key.includes('auction') || key.includes('拍卖')) return '/art/str-heihuanxi.jpg';
  if (key.includes('ale') || key.includes('麦酒')) return STORY_CG.bonfireToast;
  if (key.includes('spider') || key.includes('双蛛')) return '/art/boss-thorns.jpg';
  if (key.includes('well') || key.includes('悲伤之井')) return '/art/arena-frost.jpg';
  if (key.includes('amethrax') || key.includes('阿梅斯拉克斯')) return '/art/arena-frost.jpg';
  if (key.includes('songwood') || key.includes('歌木')) return '/art/arena-shadow.jpg';
  if (key.includes('ravus') || key.includes('萨亚德双子')) return '/art/boss-sonia.jpg';
  if (key.includes('barrow_9') || key.includes('9/9')) return STORY_CG.raidVictory;
  if (key.includes('purif') || key.includes('净化')) return '/art/loot-chest.jpg';
  if (key.includes('dummy') || key.includes('木桩')) return '/art/mem-yeyu.jpg';
  if (key.includes('bandalar') || key.includes('班达拉尔')) return '/art/boss-tangleclaw.jpg';
  if (key.includes('kathris') || key.includes('卡斯里斯')) return '/art/arena-shadow.jpg';
  if (key.includes('anara') || key.includes('阿娜拉')) return '/art/arena-frost.jpg';
  if (key.includes('stillwind') || key.includes('静风')) return '/art/arena-wildking.jpg';
  if (key.includes('taldramir') || key.includes('橙杖') || key.includes('塔德拉米尔')) return '/art/mem-bate.jpg';
  if (key.includes('party_tactics') || key.includes('4 队')) return '/art/str-heihuanxi.jpg';
  if (key.includes('gloomlurker') || key.includes('老暮暗')) return '/art/arena-shadow.jpg';
  if (key.includes('gharalis') || key.includes('加拉里斯')) return '/art/boss-chillhowl.jpg';
  if (key.includes('decay') || key.includes('腐朽古树')) return '/art/boss-thorns.jpg';
  if (key.includes('timelost') || key.includes('迷时军团')) return '/art/boss-wildking.jpg';
  if (key.includes('sylvestris') || key.includes('风暴怨灵')) return '/art/arena-thorns.jpg';
  if (key.includes('minderel') || key.includes('敏德雷尔') || key.includes('白熊')) return STORY_CG.bonfireToast;
  if (key.includes('azuregos') || key.includes('蓝龙')) return '/art/arena-frost.jpg';
  if (key.includes('kazzak') || key.includes('卡扎克')) return '/art/boss-sonia.jpg';
  if (key.includes('hyjal_13') || key.includes('grand_slam')) return STORY_CG.raidVictory;
  if (key.includes('stable') || key.includes('千金马')) return STORY_CG.tent888;
  if (key.includes('launch_day_hell') || key.includes('地狱老兵')) return '/art/boss-sonia.jpg';
  if (key.includes('speedrun') || key.includes('竞速冲榜')) return '/art/str-erxi.jpg';
  if (key.includes('poster') || key.includes('海报')) return STORY_CG.bonfireToast;
  if (key.includes('coach') || key.includes('讲本团长')) return '/art/mem-anhor.jpg';
  if (key.includes('prologue_betrayed') || key.includes('背刺')) return STORY_CG.ngaTavern;
  if (key.includes('gacha_first_ssr') || key.includes('金光一闪')) return STORY_CG.meetingStone;
  if (key.includes('rookie_awakening') || key.includes('破茧成蝶')) return STORY_CG.bonfireToast;
  if (key.includes('act1_dungeon_master') || key.includes('五人小本')) return STORY_CG.raidVictory;
  if (key.includes('route_love_power')) return STORY_CG.bonfireToast;
  if (key.includes('route_pragmatic_gold') || key.includes('pragmatic_ace')) return STORY_CG.goblinSupplies;
  if (key.includes('route_black_heart') || key.includes('black_dragon')) return '/art/boss-sonia.jpg';
  if (key.includes('s_rank') || key.includes('传奇狗团')) return STORY_CG.raidVictory;
  if (key.includes('talent') || key.includes('洗点')) return '/art/cmd-warrior.jpg';

  // 主题剧情 CG 映射
  if (key.includes('888') || key.includes('帐篷')) return STORY_CG.tent888;
  if (key.includes('blind') || key.includes('lfg') || key.includes('盲盒') || key.includes('集合石')) return STORY_CG.meetingStone;
  if (key.includes('wipe') || key.includes('坐牢') || key.includes('灭团') || key.includes('跑尸')) return STORY_CG.spiritHealer;
  if (key.includes('nga') || key.includes('风纪') || key.includes('口碑')) return STORY_CG.ngaTavern;
  if (key.includes('brooch') || key.includes('胸针') || key.includes('合剂') || key.includes('药')) return STORY_CG.goblinSupplies;
  if (key.includes('loot') || key.includes('黑手') || key.includes('分g') || key.includes('用爱发电')) return ART_BACKDROPS.lootChest;
  if (key.includes('celestial') || key.includes('天裔')) return '/art/cmd-celestial.jpg';

  // 按卷默认匹配
  if (entry.volume === 'ending') return STORY_CG.raidVictory;
  if (entry.volume === 'heartwarming') return STORY_CG.bonfireToast;
  if (entry.volume === 'raid_moment') return '/art/arena-frost.jpg';
  return STORY_CG.streamerMic;
}
