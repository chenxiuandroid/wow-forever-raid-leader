import { z } from 'zod';

export const RoleSchema = z.enum(['tank', 'healer', 'melee', 'ranged']);
export type Role = z.infer<typeof RoleSchema>;

export const RaceSchema = z.enum([
  '人类',
  '矮人',
  '暗夜精灵',
  '侏儒',
  '兽人',
  '牛头人',
  '巨魔',
  '被遗忘者',
  '天裔',
]);
export type Race = z.infer<typeof RaceSchema>;

export const RaidCommandSchema = z.enum([
  'CALL_TAUNT_SWAP',
  'CALL_SPREAD_MARK',
  'CALL_DEFENSIVE',
  'CALL_INTERRUPT_FOCUS',
  'CALL_RALLY_CALM',
  'CALL_BLOODLUST',
]);
export type RaidCommand = z.infer<typeof RaidCommandSchema>;

export const ClassDefSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  colorHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  iconKey: z.enum([
    'rogue',
    'warrior',
    'paladin',
    'warlock',
    'hunter',
    'shaman',
    'druid',
    'mage',
    'priest',
  ]),
  allowedRoles: z.array(RoleSchema).min(1),
  allowedRaces: z.array(RaceSchema).min(1),
  baseHp: z.number().int().positive(),
  baseDps: z.number().nonnegative(),
  baseHps: z.number().nonnegative(),
});
export type ClassDef = z.infer<typeof ClassDefSchema>;

export const TraitDefSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  category: z.enum(['meme', 'heartwarming', 'skill']),
  visibility: z.enum(['public', 'hidden']),
  description: z.string().min(1),
  dpsMod: z.number().default(0),
  hpsMod: z.number().default(0),
  tiltResistMod: z.number().default(0),
  disconnectChanceMod: z.number().default(0),
  leaveChanceMod: z.number().min(0).max(1).default(0),
  codexId: z.string().min(1).optional(),
});
export type TraitDef = z.infer<typeof TraitDefSchema>;

export const CastTierSchema = z.enum([
  'regular',
  'featured_support',
  'streamer_guest',
  'pug_blindbox',
  'rookie_pug',
  'player_avatar',
]);
export type CastTier = z.infer<typeof CastTierSchema>;

export const MemberRaritySchema = z.enum(['N', 'R', 'SR', 'SSR']);
export type MemberRarity = z.infer<typeof MemberRaritySchema>;

export const GuildRouteIdSchema = z.enum([
  'love_power',
  'pragmatic_gold',
  'black_heart',
]);
export type GuildRouteId = z.infer<typeof GuildRouteIdSchema>;

export const CommanderOriginSchema = z.enum([
  'iron_warrior',
  'holy_paladin',
  'arcane_mage',
  'celestial_leader',
]);
export type CommanderOriginId = z.infer<typeof CommanderOriginSchema>;

export const MemberDefSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  nickname: z.string().min(1).optional(),
  parodyHint: z.string().min(1).optional(),
  castTier: CastTierSchema.default('regular'),
  rarity: MemberRaritySchema.default('R'),
  isPlayerAvatar: z.boolean().default(false),
  classId: z.string().min(1),
  race: RaceSchema,
  primaryRole: RoleSchema,
  secondaryRole: RoleSchema.optional(),
  itemLevel: z.number().int().min(45).max(100),
  referenceDps: z.number().nonnegative(),
  referenceTotalDamageWan: z.number().nonnegative().optional(),
  meterRank: z.number().int().positive().optional(),
  isStarterCore: z.boolean(),
  isOfflineMeme: z.boolean().default(false),
  hasLeaderCrown: z.boolean().default(false),
  hasTankBadge: z.boolean().default(false),
  skill: z.number().int().min(1).max(100),
  temper: z.number().int().min(1).max(100),
  leaveChance: z.number().min(0).max(1).default(0),
  speechStyle: z.string().min(1).optional(),
  traitIds: z.array(z.string().min(1)).min(1),
  whisperLines: z.array(z.string().min(1)).min(1),
  yyQuotes: z.array(z.string().min(1)).min(1),
  backstory: z.string().min(1),
});
export type MemberDef = z.infer<typeof MemberDefSchema>;

export const ResourceDeltaSchema = z.object({
  sanity: z.number().int().optional(),
  gold: z.number().int().optional(),
  cohesion: z.number().int().optional(),
  reputation: z.number().int().optional(),
});
export type ResourceDelta = z.infer<typeof ResourceDeltaSchema>;

export const EventChoiceSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  resultText: z.string().min(1),
  effects: ResourceDeltaSchema,
  unlockCodexId: z.string().min(1).optional(),
});
export type EventChoice = z.infer<typeof EventChoiceSchema>;

export const EventDefSchema = z.object({
  id: z.string().min(1),
  phase: z.enum(['prep', 'raid_mid', 'post_raid']),
  tone: z.enum(['meme', 'heartwarming', 'mixed']),
  routeTag: GuildRouteIdSchema.optional(),
  minAct: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
  title: z.string().min(1),
  description: z.string().min(1),
  speakerMemberId: z.string().min(1).optional(),
  choices: z.array(EventChoiceSchema).min(2),
});
export type EventDef = z.infer<typeof EventDefSchema>;

export const MechanicZoneTypeSchema = z.enum([
  'tank_cone',
  'ranged_circles',
  'raid_aoe',
  'add_spawn',
  'totem_spawn',
  'snowball_line',
  'cyclone_zone',
  'heal_channel',
  'deep_breath',
  'dream_window',
]);
export type MechanicZoneType = z.infer<typeof MechanicZoneTypeSchema>;

export const MechanicGuideSchema = z.object({
  mechanicDetail: z.string().min(1),
  tankTask: z.string().min(1),
  healerTask: z.string().min(1),
  dpsTask: z.string().min(1),
  wipeTrap: z.string().min(1),
});
export type MechanicGuide = z.infer<typeof MechanicGuideSchema>;

export const BossMechanicSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  intervalSec: z.number().positive(),
  castSec: z.number().nonnegative(),
  warnText: z.string().min(1),
  recommendedCommand: RaidCommandSchema,
  zoneType: MechanicZoneTypeSchema,
  baseDamage: z.number().int().positive(),
  healsBossPercent: z.number().min(0).max(25).default(0),
  guide: MechanicGuideSchema.optional(),
});
export type BossMechanic = z.infer<typeof BossMechanicSchema>;

export const BossArenaStyleSchema = z.enum([
  'frost_cave',
  'totem_grove',
  'shadow_prison',
  'hyjal_council',
  'wild_summit',
  'abyss_vault',
  'onyxia_lair',
]);
export type BossArenaStyle = z.infer<typeof BossArenaStyleSchema>;

export const BossDefSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  subtitle: z.string().min(1),
  raidName: z.string().min(1),
  raidSize: z.union([z.literal(5), z.literal(10), z.literal(20), z.literal(25)]),
  storyAct: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
  arenaStyle: BossArenaStyleSchema.default('frost_cave'),
  recommendedWeek: z.number().int().min(1).default(1),
  tacticsTip: z.string().min(1).optional(),
  victoryHpPct: z.number().min(0).max(40).default(0),
  victoryQuote: z.string().min(1).optional(),
  maxHp: z.number().int().positive(),
  enrageSec: z.number().int().positive(),
  mechanics: z.array(BossMechanicSchema).min(1),
  lootTableId: z.string().min(1),
});
export type BossDef = z.infer<typeof BossDefSchema>;

export const ItemDefSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  quality: z.enum(['uncommon', 'rare', 'epic', 'legendary']),
  slot: z.string().min(1),
  basePriceGold: z.number().int().nonnegative(),
  itemLevelBonus: z.number().int().min(0).max(12).optional(),
  flavorText: z.string().min(1),
});
export type ItemDef = z.infer<typeof ItemDefSchema>;

export const LootEntrySchema = z.object({
  itemId: z.string().min(1),
  weight: z.number().positive(),
});

export const LootTableDefSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  dropCount: z.number().int().positive(),
  entries: z.array(LootEntrySchema).min(1),
});
export type LootTableDef = z.infer<typeof LootTableDefSchema>;

export const CodexVolumeSchema = z.enum([
  'meme',
  'heartwarming',
  'raid_moment',
  'ending',
]);
export type CodexVolume = z.infer<typeof CodexVolumeSchema>;

export const CodexEntrySchema = z.object({
  id: z.string().min(1),
  volume: CodexVolumeSchema,
  title: z.string().min(1),
  summary: z.string().min(1),
  unlockHint: z.string().min(1),
  quote: z.string().min(1),
});
export type CodexEntry = z.infer<typeof CodexEntrySchema>;

export const ContentPackSchema = z.object({
  classes: z.array(ClassDefSchema).min(1),
  traits: z.array(TraitDefSchema).min(1),
  members: z.array(MemberDefSchema).min(1),
  events: z.array(EventDefSchema).min(1),
  bosses: z.array(BossDefSchema).min(1),
  items: z.array(ItemDefSchema).min(1),
  lootTables: z.array(LootTableDefSchema).min(1),
  codex: z.array(CodexEntrySchema).min(1),
});
export type ContentPack = z.infer<typeof ContentPackSchema>;

export interface ContentPackSummary {
  classes: number;
  traits: number;
  members: number;
  events: number;
  bosses: number;
  items: number;
  lootTables: number;
  codex: number;
}
