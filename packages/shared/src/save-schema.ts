import { z } from 'zod';
import { CommanderOriginSchema, GuildRouteIdSchema } from './schema.js';

export const WeekPhaseSchema = z.enum([
  'PROLOGUE',
  'CHARACTER_CREATE',
  'PREP_RECRUIT',
  'RAID_BRIEFING',
  'RAID_COMBAT',
  'RAID_WIPE_RECOVERY',
  'POST_RAID_LOOT',
  'WEEK_SUMMARY',
]);
export type WeekPhase = z.infer<typeof WeekPhaseSchema>;

export const LootRuleSchema = z.enum(['equal_split', 'leader_subsidy', 'roll_friends']);
export type LootRule = z.infer<typeof LootRuleSchema>;

export const RaidDifficultySchema = z.enum([
  'standard',
  'launch_day_hell',
  'speedrun_challenge',
]);
export type RaidDifficulty = z.infer<typeof RaidDifficultySchema>;

export const SaveResourcesSchema = z.object({
  sanity: z.number().int().min(0).max(100),
  gold: z.number().int(),
  silver: z.number().int().min(0).max(99),
  cohesion: z.number().int().min(0).max(100),
  reputation: z.number().int().min(0).max(100),
});
export type SaveResources = z.infer<typeof SaveResourcesSchema>;

export const PrepBuffsSchema = z.object({
  flasked: z.boolean().default(false),
  resistPotions: z.boolean().default(false),
  broochReady: z.boolean().default(false),
  repairBot: z.boolean().default(false),
});
export type PrepBuffs = z.infer<typeof PrepBuffsSchema>;

export const MemberCareerStatsSchema = z.object({
  kills: z.number().int().nonnegative().default(0),
  peakDps: z.number().nonnegative().default(0),
  goldSpent: z.number().int().nonnegative().default(0),
  deaths: z.number().int().nonnegative().default(0),
});
export type MemberCareerStats = z.infer<typeof MemberCareerStatsSchema>;

export const WeekHistoryEntrySchema = z.object({
  week: z.number().int().min(1),
  bossId: z.string().min(1),
  bossName: z.string().min(1),
  outcome: z.enum(['kill', 'disband']),
  wipes: z.number().int().nonnegative(),
  durationSec: z.number().nonnegative(),
  lootPotGold: z.number().int().nonnegative(),
  topDpsName: z.string(),
  topDpsValue: z.number().nonnegative(),
  ngaHeadline: z.string(),
});
export type WeekHistoryEntry = z.infer<typeof WeekHistoryEntrySchema>;

export const SaveCampaignSchema = z.object({
  commanderTitle: z.string().min(1).default('狗团'),
  commanderOriginId: CommanderOriginSchema.default('iron_warrior'),
  setupCompleted: z.boolean().default(false),
  guildName: z.string().min(1).default('长生寓深穴开荒大队'),
  week: z.number().int().min(1),
  maxSeasonWeeks: z.number().int().min(4).default(8),
  endlessMode: z.boolean().default(false),
  phase: WeekPhaseSchema,
  selectedBossId: z.string().min(1).default('boss_barrow_chillhowl'),
  prepActionsLeft: z.number().int().min(0).default(3),
  seed: z.number().int(),
  rngState: z.number().int().nonnegative(),
  resources: SaveResourcesSchema,
  prepBuffs: PrepBuffsSchema.default({
    flasked: false,
    resistPotions: false,
    broochReady: false,
    repairBot: false,
  }),
  activeRosterIds: z.array(z.string().min(1)),
  benchMemberIds: z.array(z.string().min(1)).default([]),
  lfgCandidateIds: z.array(z.string().min(1)).default([]),
  inspectedMemberIds: z.array(z.string().min(1)).default([]),
  absentMemberIds: z.array(z.string().min(1)).default([]),
  rosterBond: z.record(z.string(), z.number().int().min(0).max(100)),
  memberGear: z.record(z.string(), z.array(z.string().min(1))).default({}),
  purifiedGear: z.record(z.string(), z.array(z.string().min(1))).default({}),
  memberStats: z.record(z.string(), MemberCareerStatsSchema).default({}),
  treatedMemberIds: z.array(z.string().min(1)).default([]),
  commanderTalents: z.record(z.string(), z.number().int().min(0).max(3)).default({}),
  legendaryStage: z.number().int().min(0).max(4).default(0),
  legendaryHolderId: z.string().min(1).nullable().default(null),
  raidDifficulty: RaidDifficultySchema.default('standard'),
  unlockedCosmeticIds: z.array(z.string().min(1)).default([]),
  equippedMountId: z.string().min(1).nullable().default(null),
  equippedBannerId: z.string().min(1).nullable().default(null),
  coachModeEnabled: z.boolean().default(true),
  taughtMechanicIds: z.array(z.string().min(1)).default([]),
  storyAct: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(2),
  guildRoute: GuildRouteIdSchema.nullable().default(null),
  ownedMemberIds: z.array(z.string().min(1)).default([]),
  recruitHorns: z.number().int().nonnegative().default(6),
  gachaPity: z.number().int().nonnegative().default(0),
  gachaTotalPulls: z.number().int().nonnegative().default(0),
  memberStars: z.record(z.string(), z.number().int().min(1).max(5)).default({}),
  memberTraining: z.record(z.string(), z.number().int().min(0).max(3)).default({}),
  clearedDungeon5Ids: z.array(z.string().min(1)).default([]),
  lootRule: LootRuleSchema,
  triggeredEventIds: z.array(z.string()),
  defeatedBossIds: z.array(z.string()).default([]),
  currentWeekWipes: z.number().int().nonnegative().default(0),
  activeEndingId: z.string().min(1).nullable().default(null),
  weekHistory: z.array(WeekHistoryEntrySchema).default([]),
});
export type SaveCampaign = z.infer<typeof SaveCampaignSchema>;

export const SaveProfileSchema = z.object({
  unlockedCodexIds: z.array(z.string().min(1)),
  achievedEndings: z.array(z.string().min(1)),
  totalWeeksPlayed: z.number().int().nonnegative(),
  totalBossKills: z.number().int().nonnegative(),
  totalWipes: z.number().int().nonnegative(),
});
export type SaveProfile = z.infer<typeof SaveProfileSchema>;

export const SaveEnvelopeSchema = z.object({
  schemaVersion: z.number().int().min(1),
  slotId: z.string().regex(/^[a-zA-Z0-9_-]{1,32}$/),
  savedAt: z.string().min(1),
  campaign: SaveCampaignSchema,
  profile: SaveProfileSchema,
});
export type SaveEnvelope = z.infer<typeof SaveEnvelopeSchema>;

export const SaveSlotMetaSchema = z.object({
  slotId: z.string(),
  savedAt: z.string(),
  week: z.number().int(),
  phase: WeekPhaseSchema,
  guildName: z.string(),
  codexCount: z.number().int().nonnegative(),
  hasBackup: z.boolean(),
});
export type SaveSlotMeta = z.infer<typeof SaveSlotMetaSchema>;

export const NarrativeKindSchema = z.enum([
  'whisper',
  'yy_chatter',
  'nga_post',
  'wipe_comfort',
]);
export type NarrativeKind = z.infer<typeof NarrativeKindSchema>;

export const NarrativeRequestSchema = z.object({
  kind: NarrativeKindSchema,
  memberId: z.string().min(1).optional(),
  week: z.number().int().min(1).default(1),
  bossName: z.string().min(1).default('寒嚎'),
  seed: z.number().int().optional(),
});
export type NarrativeRequest = z.infer<typeof NarrativeRequestSchema>;

export const NarrativeResponseSchema = z.object({
  provider: z.string(),
  llmFlavorOnly: z.literal(true),
  kind: NarrativeKindSchema,
  speaker: z.string(),
  speakerClassId: z.string().optional(),
  text: z.string(),
  generatedAt: z.string(),
});
export type NarrativeResponse = z.infer<typeof NarrativeResponseSchema>;

export const HealthResponseSchema = z.object({
  ok: z.literal(true),
  service: z.string(),
  version: z.string(),
  narrativeProvider: z.string(),
  llmFlavorOnly: z.literal(true),
  contentSummary: z.object({
    classes: z.number().int(),
    traits: z.number().int(),
    members: z.number().int(),
    events: z.number().int(),
    bosses: z.number().int(),
    items: z.number().int(),
    lootTables: z.number().int(),
    codex: z.number().int(),
  }),
});
export type HealthResponse = z.infer<typeof HealthResponseSchema>;
