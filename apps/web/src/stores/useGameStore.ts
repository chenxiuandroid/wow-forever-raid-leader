import {
  acknowledgeMechanicTutorial,
  advanceLegendaryStage,
  advanceToNextWeek,
  applyAuctionDecision,
  applyResourceDelta,
  autoFillRoster,
  chooseGuildRoute,
  computeEncounterMvp,
  createInitialSave,
  createRaidEncounter,
  crownLegendaryHolder,
  drawNextEvent,
  finalizeCharacterCreation,
  finalizeWeekOutcome,
  generateLootSettlement,
  getLiveDamageMeter,
  inspectLfgCandidate,
  investCommanderTalent,
  issueRaidCommand,
  openMechanicGuideReview,
  parseAndMigrateSave,
  placeSkullMark,
  placeWorldBeacon,
  promoteStoryAct,
  pullTavernGacha,
  purchasePrepSupply,
  purifyMemberGearItem,
  recruitLfgCandidate,
  recruitTargetedRole,
  resetBossTutorials,
  resetCommanderTalents,
  resolveEventChoice,
  resolveMidRaidEventChoice,
  runReadyCheck,
  selectTargetBoss,
  serializeSave,
  setCoachModeEnabled,
  setLootRule,
  setRaidDifficulty,
  simulateDummyParse,
  spotRescueMember,
  startZeroToHeroCampaign,
  stepRaidEncounter,
  swapActiveRosterSlots,
  toggleEncounterCoachMode,
  toggleRosterMember,
  trainRookieMember,
  treatMemberCampfireAle,
  unlockCodexIds,
  unlockOrEquipCosmetic,
  type DummyParseResult,
  type EncounterMvpSummary,
  type GachaBannerId,
  type GachaPullResultItem,
  type LootSettlementLedger,
  type NgaPostSummary,
  type PrepSupplyKey,
  type RaidEncounterState,
  type ReadyCheckReport,
} from '@wow-rl/core';
import type {
  CodexEntry,
  CommanderOriginId,
  EventDef,
  GuildRouteId,
  HealthResponse,
  LootRule,
  NarrativeKind,
  NarrativeResponse,
  RaidCommand,
  RaidDifficulty,
  SaveEnvelope,
  SaveSlotMeta,
} from '@wow-rl/shared';
import { create } from 'zustand';
import { raidSfx } from '../audio/sfx';
import { getBundledContentPack } from '../data/content';

const LOCAL_FALLBACK_PREFIX = 'wow_rl_v5_save_';
const LOCAL_SLOT_IDS = ['slot-1', 'slot-2', 'slot-3'] as const;

function safeStorageGet(key: string): string | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

function safeStorageSet(key: string, value: string): boolean {
  try {
    if (typeof window === 'undefined') return false;
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function isLocalApiHost(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '::1' ||
    host.startsWith('192.168.') ||
    host.startsWith('10.')
  );
}

async function fetchWithTimeout(
  url: string,
  init?: RequestInit,
  timeoutMs = 1800,
): Promise<Response> {
  if (typeof AbortController === 'undefined') {
    return fetch(url, init);
  }
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

function listLocalFallbackSlots(): SaveSlotMeta[] {
  const found: SaveSlotMeta[] = [];
  for (const slotId of LOCAL_SLOT_IDS) {
    const raw = safeStorageGet(`${LOCAL_FALLBACK_PREFIX}${slotId}`);
    if (!raw) continue;
    try {
      const parsed = parseAndMigrateSave(raw);
      found.push({
        slotId,
        savedAt: parsed.savedAt,
        guildName: parsed.campaign.guildName,
        week: parsed.campaign.week,
        phase: parsed.campaign.phase,
        codexCount: parsed.profile.unlockedCodexIds.length,
        hasBackup: false,
      });
    } catch {
      // 忽略损坏的旧本地槽位
    }
  }
  return found.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}

export interface ChatterLine {
  id: string;
  channel: 'YY语音' | '密语' | 'NGA' | '团队';
  speaker: string;
  colorHex: string;
  text: string;
  provider: string;
}

interface GameStoreState {
  save: SaveEnvelope;
  selectedMemberId: string;
  activePrepEvent: EventDef | null;
  lastEventBanner: string | null;
  readyCheckReport: ReadyCheckReport | null;
  encounter: RaidEncounterState | null;
  raidPaused: boolean;
  raidSpeed: 0.5 | 1 | 2 | 3;
  autoAssist: boolean;
  lootLedger: LootSettlementLedger | null;
  encounterMvp: EncounterMvpSummary | null;
  lootRevealed: boolean;
  weekNgaPost: NgaPostSummary | null;
  postRaidEvent: EventDef | null;
  postRaidEventDone: boolean;

  serverOnline: boolean;
  serverHealth: HealthResponse | null;
  availableSlots: SaveSlotMeta[];
  saveNotice: string;
  busy: boolean;
  chatterFeed: ChatterLine[];
  codexOpen: boolean;
  saveModalOpen: boolean;
  worldMapOpen: boolean;
  talentModalOpen: boolean;
  guildHallOpen: boolean;
  dummyModalOpen: boolean;
  legendaryModalOpen: boolean;
  stableModalOpen: boolean;
  posterModalOpen: boolean;
  gachaModalOpen: boolean;
  lastGachaResults: GachaPullResultItem[];
  routeModalOpen: boolean;
  lastDummyParse: DummyParseResult | null;
  inspectedMemberId: string | null;
  codexToasts: CodexEntry[];

  bootstrap: () => Promise<void>;
  refreshSlots: () => Promise<void>;
  saveToSlot: (slotId?: string, silent?: boolean) => Promise<void>;
  loadFromSlot: (slotId: string) => Promise<void>;
  importSaveJson: (rawText: string) => Promise<void>;
  startNewSeason: (keepProfile?: boolean) => Promise<void>;
  fetchFlavorLine: (kind: NarrativeKind, memberId?: string) => Promise<void>;
  setWorldMapOpen: (open: boolean) => void;
  setTalentModalOpen: (open: boolean) => void;
  setGuildHallOpen: (open: boolean) => void;
  openDummyModal: () => void;
  closeDummyModal: () => void;
  runDummyParse: (useBloodlust?: boolean) => void;
  setLegendaryModalOpen: (open: boolean) => void;
  setStableModalOpen: (open: boolean) => void;
  setGachaModalOpen: (open: boolean) => void;
  doGachaPull: (bannerId: GachaBannerId, count: 1 | 5, payWith: 'horn' | 'gold') => void;
  doTargetedRecruit: (role: 'tank' | 'healer', payWith: 'horn' | 'gold' | 'free') => void;
  trainMember: (memberId: string) => void;
  setRouteModalOpen: (open: boolean) => void;
  selectGuildRoute: (routeId: GuildRouteId) => void;
  promoteAct: () => void;
  finishPrologue: () => void;
  completeZeroToHeroOrigin: (params: {
    commanderTitle: string;
    guildName: string;
    originId: CommanderOriginId;
  }) => Promise<void>;
  openPosterModal: () => void;
  closePosterModal: () => void;
  selectCosmetic: (cosmeticId: string) => void;
  changeDifficulty: (diff: RaidDifficulty) => void;
  advanceLegendary: (holderId?: string) => void;
  crownLegendary: (memberId: string) => void;
  swapPartySlots: (indexA: number, indexB: number) => void;
  investTalent: (talentId: string) => void;
  respecTalents: () => void;
  openInspectMember: (memberId: string) => void;
  closeInspectMember: () => void;
  treatAle: (memberId: string) => void;
  purifyGear: (memberId: string, itemId: string) => void;

  // 开局选人起号
  completeCharacterCreate: (params: {
    commanderTitle: string;
    guildName: string;
    originId: CommanderOriginId;
    starterRosterIds: string[];
  }) => Promise<void>;

  selectMember: (id: string) => void;
  setCodexOpen: (open: boolean) => void;
  setSaveModalOpen: (open: boolean) => void;
  dismissToast: (codexId: string) => void;

  // 周中营地整备
  chooseBoss: (bossId: string) => void;
  autoFillSquad: () => void;
  toggleMemberInSquad: (memberId: string) => void;
  inspectCandidate: (memberId: string) => void;
  recruitCandidate: (memberId: string) => void;
  buySupply: (key: PrepSupplyKey) => void;
  triggerPrepEvent: () => void;
  answerPrepEvent: (choiceId: string) => void;
  enterBriefing: () => void;
  backToPrep: () => void;

  // 战前布阵
  changeLootRule: (rule: LootRule) => void;
  executeReadyCheck: () => void;
  waitForReadyCheck: () => void;
  launchRaidCombat: () => void;

  // 半即时 60FPS 团战
  toggleRaidPause: () => void;
  toggleAutoAssist: () => void;
  toggleCoachMode: () => void;
  resetCurrentBossTutorials: () => void;
  inspectMechanicGuide: (mechanicId: string) => void;
  acknowledgeTutorial: (autoCast: boolean) => void;
  setRaidSpeed: (speed: 0.5 | 1 | 2 | 3) => void;
  tickRaid: (dtSec: number) => void;
  castCommanderMacro: (cmd: RaidCommand) => void;
  dropWorldBeacon: (x: number, y: number) => void;
  markSkullTarget: (x: number, y: number) => void;
  rescueUnit: (memberId: string) => void;
  answerMidRaidEvent: (choiceId: string) => void;

  // 灭团复盘
  retryBossEncounter: (buyMoraleBoost: boolean) => void;
  disbandAfterWipe: () => void;

  // 摸尸分赃与互动拍卖
  revealBossLoot: () => void;
  decideAuctionLot: (itemIndex: number, action: 'hammer' | 'hype' | 'discount') => void;
  quickSettleAllAuctions: () => void;
  confirmLootAndSummarize: () => void;

  // 周末复盘
  answerPostRaidEvent: (choiceId: string) => void;
  goToNextWeek: (enableEndless?: boolean) => Promise<void>;
}

const { pack } = getBundledContentPack();
const classColorById = new Map(pack.classes.map((c) => [c.id, c.colorHex]));
const codexById = new Map(pack.codex.map((c) => [c.id, c]));

const initialFeed: ChatterLine[] = [
  {
    id: 'init-1',
    channel: '团队',
    speaker: '夜雨声贼烦 憨憨之手',
    colorHex: '#FFF468',
    text: '狗团快开组！878秒伤已热身完毕，今天寒嚎必须出匕首！',
    provider: 'template-offline',
  },
  {
    id: 'init-2',
    channel: 'YY语音',
    speaker: '棒半仙 老叁',
    colorHex: '#3FC7EB',
    text: '狗团信我老叁一回！今晚绝对一把过，不过我当场倒立！',
    provider: 'template-offline',
  },
  {
    id: 'init-3',
    channel: 'YY语音',
    speaker: '哼唧姐姐',
    colorHex: '#FF7C0A',
    text: '压力大时候打奶，压力小时候打鸟，狗团今晚真开深穴啊？！',
    provider: 'template-offline',
  },
];

function channelOf(kind: NarrativeKind): ChatterLine['channel'] {
  switch (kind) {
    case 'whisper':
      return '密语';
    case 'nga_post':
      return 'NGA';
    case 'wipe_comfort':
      return '团队';
    default:
      return 'YY语音';
  }
}

function enqueueCodexToasts(
  existing: CodexEntry[],
  ids: readonly string[],
): CodexEntry[] {
  const next = [...existing];
  let added = false;
  for (const id of ids) {
    const entry = codexById.get(id);
    if (entry && !next.some((x) => x.id === id)) {
      next.push(entry);
      added = true;
    }
  }
  if (added) {
    raidSfx.playCodexUnlock();
  }
  return next.slice(-4);
}

const initialSave = createInitialSave(pack, { slotId: 'slot-1', zeroToHero: true });

export const useGameStore = create<GameStoreState>((set, get) => ({
  save: initialSave,
  selectedMemberId: 'mem_yeyu_hanhan',
  activePrepEvent: null,
  lastEventBanner: null,
  readyCheckReport: null,
  encounter: null,
  raidPaused: false,
  raidSpeed: 1,
  autoAssist: false,
  lootLedger: null,
  encounterMvp: null,
  lootRevealed: false,
  weekNgaPost: null,
  postRaidEvent: null,
  postRaidEventDone: false,

  serverOnline: false,
  serverHealth: null,
  availableSlots: [],
  saveNotice: '请先捏出你的「狗团」出身并挑选首发 10 人班底！',
  busy: false,
  chatterFeed: initialFeed,
  codexOpen: false,
  saveModalOpen: false,
  worldMapOpen: false,
  talentModalOpen: false,
  guildHallOpen: false,
  dummyModalOpen: false,
  legendaryModalOpen: false,
  stableModalOpen: false,
  posterModalOpen: false,
  gachaModalOpen: false,
  lastGachaResults: [],
  routeModalOpen: false,
  lastDummyParse: null,
  inspectedMemberId: null,
  codexToasts: [],

  setWorldMapOpen: (open) => set({ worldMapOpen: open }),
  setTalentModalOpen: (open) => set({ talentModalOpen: open }),
  setGuildHallOpen: (open) => set({ guildHallOpen: open }),
  openDummyModal: () => {
    set({ dummyModalOpen: true });
    get().runDummyParse(false);
  },
  closeDummyModal: () => set({ dummyModalOpen: false }),
  setLegendaryModalOpen: (open) => set({ legendaryModalOpen: open }),
  setStableModalOpen: (open) => set({ stableModalOpen: open }),
  setGachaModalOpen: (open) =>
    set((s) => ({
      gachaModalOpen: open,
      lastGachaResults: open ? s.lastGachaResults : [],
    })),
  doGachaPull: (bannerId, count, payWith) => {
    const res = pullTavernGacha(get().save, pack, bannerId, count, payWith);
    if (res.results.length > 0) {
      if (res.results.some((r) => r.rarity === 'SSR')) {
        raidSfx.playCodexUnlock();
      } else {
        raidSfx.playLootReveal();
      }
    }
    set((s) => ({
      save: res.save,
      lastGachaResults: res.results.length > 0 ? res.results : s.lastGachaResults,
      lastEventBanner: res.message,
      codexToasts: enqueueCodexToasts(s.codexToasts, res.unlockedCodexIds),
    }));
    if (res.results.length > 0) {
      void get().saveToSlot(undefined, true);
    }
  },
  doTargetedRecruit: (role, payWith) => {
    const res = recruitTargetedRole(get().save, pack, role, payWith);
    if (res.results.length > 0) {
      raidSfx.playLootReveal();
    }
    set((s) => ({
      save: res.save,
      lastGachaResults: res.results.length > 0 ? res.results : s.lastGachaResults,
      lastEventBanner: res.message,
      codexToasts: enqueueCodexToasts(s.codexToasts, res.unlockedCodexIds),
    }));
    if (res.results.length > 0) {
      void get().saveToSlot(undefined, true);
    }
  },
  trainMember: (memberId) => {
    const res = trainRookieMember(get().save, pack, memberId);
    if (res.save !== get().save) {
      raidSfx.playCodexUnlock();
    }
    set((s) => ({
      save: res.save,
      lastEventBanner: res.message,
      codexToasts: enqueueCodexToasts(s.codexToasts, res.unlockedCodexIds),
    }));
    if (res.save !== get().save) {
      void get().saveToSlot(undefined, true);
    }
  },
  setRouteModalOpen: (open) => set({ routeModalOpen: open }),
  selectGuildRoute: (routeId) => {
    const res = chooseGuildRoute(get().save, routeId);
    raidSfx.playPullHorn();
    set((s) => ({
      save: res.save,
      routeModalOpen: false,
      lastEventBanner: res.message,
      codexToasts: enqueueCodexToasts(s.codexToasts, res.unlockedCodexIds),
    }));
    void get().saveToSlot(undefined, true);
  },
  promoteAct: () => {
    const res = promoteStoryAct(get().save, pack);
    if (res.save !== get().save) {
      raidSfx.playCodexUnlock();
    }
    const shouldPromptRoute =
      res.save.campaign.storyAct >= 2 && res.save.campaign.guildRoute === null;
    set((s) => ({
      save: res.save,
      routeModalOpen: shouldPromptRoute,
      lastEventBanner: res.message,
      codexToasts: enqueueCodexToasts(s.codexToasts, res.unlockedCodexIds),
    }));
    if (res.save !== get().save) {
      void get().saveToSlot(undefined, true);
    }
  },
  finishPrologue: () => {
    set((s) => ({
      save: {
        ...s.save,
        campaign: {
          ...s.save.campaign,
          phase: 'CHARACTER_CREATE',
        },
      },
    }));
  },
  completeZeroToHeroOrigin: async (params) => {
    const res = startZeroToHeroCampaign(get().save, pack, params);
    raidSfx.playPullHorn();
    const drawn = drawNextEvent(res.save, pack, 'prep');
    const nextSave: SaveEnvelope = {
      ...res.save,
      campaign: { ...res.save.campaign, rngState: drawn.nextRngState },
    };
    set((s) => ({
      save: nextSave,
      activePrepEvent: drawn.event,
      lastEventBanner: res.message,
      readyCheckReport: null,
      encounter: null,
      codexToasts: enqueueCodexToasts(s.codexToasts, res.unlockedCodexIds),
    }));
    await get().saveToSlot(nextSave.slotId, true);
  },
  openPosterModal: () => {
    const { save: withCodex, newlyUnlocked } = unlockCodexIds(get().save, [
      'codex_poster_commemorative',
    ]);
    set((s) => ({
      save: withCodex,
      posterModalOpen: true,
      codexToasts: enqueueCodexToasts(s.codexToasts, newlyUnlocked),
    }));
    if (newlyUnlocked.length > 0) {
      void get().saveToSlot(undefined, true);
    }
  },
  closePosterModal: () => set({ posterModalOpen: false }),
  selectCosmetic: (cosmeticId) => {
    const res = unlockOrEquipCosmetic(get().save, cosmeticId);
    if (res.save !== get().save) {
      raidSfx.playLootReveal();
    }
    set((s) => ({
      save: res.save,
      lastEventBanner: res.message,
      codexToasts: enqueueCodexToasts(s.codexToasts, res.unlockedCodexIds),
    }));
    void get().saveToSlot(undefined, true);
  },
  changeDifficulty: (diff) => {
    const res = setRaidDifficulty(get().save, diff);
    raidSfx.playCommandMacro();
    set({ save: res.save, lastEventBanner: res.message });
  },
  advanceLegendary: (holderId) => {
    const res = advanceLegendaryStage(get().save, pack, holderId);
    if (res.save !== get().save) {
      raidSfx.playLootReveal();
    }
    set((s) => ({
      save: res.save,
      lastEventBanner: res.message,
      codexToasts: enqueueCodexToasts(s.codexToasts, res.unlockedCodexIds),
    }));
    void get().saveToSlot(undefined, true);
  },
  crownLegendary: (memberId) => {
    const res = crownLegendaryHolder(get().save, pack, memberId);
    if (res.save !== get().save) {
      raidSfx.playCodexUnlock();
    }
    set({ save: res.save, lastEventBanner: res.message });
    void get().saveToSlot(undefined, true);
  },
  swapPartySlots: (indexA, indexB) => {
    const res = swapActiveRosterSlots(get().save, pack, indexA, indexB);
    if (res.save !== get().save) {
      raidSfx.playCommandMacro();
    }
    set((s) => ({
      save: res.save,
      lastEventBanner: res.message,
      codexToasts: enqueueCodexToasts(s.codexToasts, res.unlockedCodexIds),
    }));
  },
  runDummyParse: (useBloodlust = false) => {
    const res = simulateDummyParse(get().save, pack, { useBloodlust });
    if (useBloodlust) {
      raidSfx.playBloodlust();
    } else {
      raidSfx.playPullHorn();
    }
    set((s) => ({
      save: res.save,
      lastDummyParse: res.data ?? null,
      lastEventBanner: res.message,
      codexToasts: enqueueCodexToasts(s.codexToasts, res.unlockedCodexIds),
    }));
    void get().saveToSlot(undefined, true);
  },
  investTalent: (talentId) => {
    const res = investCommanderTalent(get().save, talentId);
    if (res.save !== get().save) {
      raidSfx.playCodexUnlock();
    }
    set((s) => ({
      save: res.save,
      lastEventBanner: res.message,
      codexToasts: enqueueCodexToasts(s.codexToasts, res.unlockedCodexIds),
    }));
    void get().saveToSlot(undefined, true);
  },
  respecTalents: () => {
    const res = resetCommanderTalents(get().save);
    if (res.save !== get().save) {
      raidSfx.playCommandMacro();
    }
    set({ save: res.save, lastEventBanner: res.message });
    void get().saveToSlot(undefined, true);
  },
  openInspectMember: (memberId) => set({ inspectedMemberId: memberId }),
  closeInspectMember: () => set({ inspectedMemberId: null }),
  treatAle: (memberId) => {
    const res = treatMemberCampfireAle(get().save, pack, memberId);
    if (res.save !== get().save) {
      raidSfx.playRescue();
    }
    set((s) => ({
      save: res.save,
      lastEventBanner: res.message,
      codexToasts: enqueueCodexToasts(s.codexToasts, res.unlockedCodexIds),
    }));
    void get().saveToSlot(undefined, true);
  },
  purifyGear: (memberId, itemId) => {
    const res = purifyMemberGearItem(get().save, pack, memberId, itemId);
    if (res.save !== get().save) {
      raidSfx.playLootReveal();
    }
    set((s) => ({
      save: res.save,
      lastEventBanner: res.message,
      codexToasts: enqueueCodexToasts(s.codexToasts, res.unlockedCodexIds),
    }));
    void get().saveToSlot(undefined, true);
  },

  bootstrap: async () => {
    if (!isLocalApiHost()) {
      set({
        serverOnline: false,
        serverHealth: null,
        availableSlots: listLocalFallbackSlots(),
      });
      return;
    }
    try {
      const res = await fetchWithTimeout('/api/health');
      if (!res.ok) throw new Error('health failed');
      const health = (await res.json()) as HealthResponse;
      set({ serverOnline: true, serverHealth: health });
      await get().refreshSlots();
    } catch {
      set({
        serverOnline: false,
        serverHealth: null,
        availableSlots: listLocalFallbackSlots(),
      });
    }
  },

  refreshSlots: async () => {
    if (!isLocalApiHost()) {
      set({ availableSlots: listLocalFallbackSlots(), serverOnline: false });
      return;
    }
    try {
      const res = await fetchWithTimeout('/api/saves');
      if (!res.ok) throw new Error('saves failed');
      const data = (await res.json()) as { ok: boolean; slots: SaveSlotMeta[] };
      if (data.ok) {
        set({ availableSlots: data.slots, serverOnline: true });
      }
    } catch {
      set({ availableSlots: listLocalFallbackSlots(), serverOnline: false });
    }
  },

  completeCharacterCreate: async (params) => {
    const res = finalizeCharacterCreation(get().save, pack, params);
    if (res.save.campaign.phase !== 'PREP_RECRUIT') {
      set({ lastEventBanner: res.message });
      return;
    }
    raidSfx.playPullHorn();
    const drawn = drawNextEvent(res.save, pack, 'prep');
    const nextSave: SaveEnvelope = {
      ...res.save,
      campaign: { ...res.save.campaign, rngState: drawn.nextRngState },
    };
    set({
      save: nextSave,
      activePrepEvent: drawn.event,
      lastEventBanner: res.message,
      readyCheckReport: null,
      encounter: null,
    });
    await get().saveToSlot(nextSave.slotId, true);
  },

  saveToSlot: async (slotId, silent = false) => {
    const targetSlot = slotId ?? get().save.slotId;
    const current = get().save;
    const nextSave: SaveEnvelope = {
      ...current,
      slotId: targetSlot,
      savedAt: new Date().toISOString(),
    };
    if (!isLocalApiHost()) {
      const savedOk = safeStorageSet(
        `${LOCAL_FALLBACK_PREFIX}${targetSlot}`,
        serializeSave(nextSave),
      );
      set({
        save: nextSave,
        serverOnline: false,
        availableSlots: listLocalFallbackSlots(),
        saveNotice: savedOk
          ? `已自动保存至浏览器本地槽位 ${targetSlot}（刷新不丢进度）`
          : `当前浏览器禁止本地存储，本次进度暂存于内存`,
      });
      return;
    }
    if (!silent) set({ busy: true });
    try {
      const res = await fetchWithTimeout(`/api/saves/${targetSlot}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextSave),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as {
        ok: boolean;
        save: SaveEnvelope;
        hasBackup: boolean;
      };
      safeStorageSet(
        `${LOCAL_FALLBACK_PREFIX}${targetSlot}`,
        serializeSave(data.save),
      );
      set({
        save: data.save,
        serverOnline: true,
        saveNotice: `已原子写入本地服务端 saves/${targetSlot}.json${data.hasBackup ? '（含 .bak 备份）' : ''}`,
      });
      await get().refreshSlots();
    } catch {
      safeStorageSet(
        `${LOCAL_FALLBACK_PREFIX}${targetSlot}`,
        serializeSave(nextSave),
      );
      set({
        save: nextSave,
        serverOnline: false,
        availableSlots: listLocalFallbackSlots(),
        saveNotice: `服务端离线，已自动写入浏览器本地槽位 ${targetSlot}`,
      });
    } finally {
      if (!silent) set({ busy: false });
    }
  },

  loadFromSlot: async (slotId) => {
    set({ busy: true });
    try {
      if (!isLocalApiHost()) {
        throw new Error('static host');
      }
      const res = await fetchWithTimeout(`/api/saves/${slotId}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { ok: boolean; save: SaveEnvelope };
      const migrated = parseAndMigrateSave(data.save);
      const safePhase =
        migrated.campaign.phase === 'RAID_COMBAT' ||
        migrated.campaign.phase === 'RAID_WIPE_RECOVERY' ||
        migrated.campaign.phase === 'POST_RAID_LOOT'
          ? 'RAID_BRIEFING'
          : migrated.campaign.phase;
      const hydrated: SaveEnvelope = {
        ...migrated,
        campaign: { ...migrated.campaign, phase: safePhase },
      };
      const drawn =
        safePhase === 'PREP_RECRUIT'
          ? drawNextEvent(hydrated, pack, 'prep')
          : { event: null, nextRngState: hydrated.campaign.rngState };
      set({
        save: hydrated,
        activePrepEvent: drawn.event,
        readyCheckReport: null,
        encounter: null,
        lootLedger: null,
        lootRevealed: false,
        weekNgaPost: null,
        postRaidEvent: null,
        postRaidEventDone: false,
        saveModalOpen: false,
        serverOnline: true,
        saveNotice: `已读取 saves/${slotId}.json（第 ${hydrated.campaign.week} 周 · v${hydrated.schemaVersion}）`,
      });
    } catch {
      const localRaw = safeStorageGet(`${LOCAL_FALLBACK_PREFIX}${slotId}`);
      if (localRaw) {
        const migrated = parseAndMigrateSave(localRaw);
        const safePhase =
          migrated.campaign.phase === 'RAID_COMBAT' ||
          migrated.campaign.phase === 'RAID_WIPE_RECOVERY' ||
          migrated.campaign.phase === 'POST_RAID_LOOT'
            ? 'RAID_BRIEFING'
            : migrated.campaign.phase;
        set({
          save: { ...migrated, campaign: { ...migrated.campaign, phase: safePhase } },
          encounter: null,
          readyCheckReport: null,
          lootLedger: null,
          saveModalOpen: false,
          saveNotice: `已从浏览器本地槽位 ${slotId} 恢复第 ${migrated.campaign.week} 周存档`,
        });
      } else {
        set({ saveNotice: `槽位 ${slotId} 尚无存档` });
      }
    } finally {
      set({ busy: false });
    }
  },

  importSaveJson: async (rawText) => {
    try {
      const migrated = parseAndMigrateSave(rawText);
      const safePhase =
        migrated.campaign.phase === 'RAID_COMBAT' ||
        migrated.campaign.phase === 'POST_RAID_LOOT'
          ? 'RAID_BRIEFING'
          : migrated.campaign.phase;
      const nextSave: SaveEnvelope = {
        ...migrated,
        campaign: { ...migrated.campaign, phase: safePhase },
      };
      set({
        save: nextSave,
        encounter: null,
        readyCheckReport: null,
        lootLedger: null,
        saveModalOpen: false,
        saveNotice: `导入存档成功！已迁移至 v${nextSave.schemaVersion}（第 ${nextSave.campaign.week} 周）`,
      });
      await get().saveToSlot(nextSave.slotId, true);
    } catch (err) {
      set({
        saveNotice: `导入失败：${err instanceof Error ? err.message : 'JSON 非法'}`,
      });
    }
  },

  startNewSeason: async (keepProfile = true) => {
    const prev = get().save;
    const fresh = createInitialSave(pack, {
      slotId: prev.slotId,
      seed: Math.floor(Date.now() % 100000000),
      zeroToHero: true,
    });
    const nextSave: SaveEnvelope = keepProfile
      ? { ...fresh, profile: prev.profile }
      : fresh;
    set({
      save: nextSave,
      activePrepEvent: null,
      lastEventBanner: '开启从零起家新周目！已保留全部永久回忆录图鉴，重温从 1 人被坑到组建 25 人大团之路！',
      readyCheckReport: null,
      encounter: null,
      lootLedger: null,
      lootRevealed: false,
      weekNgaPost: null,
      postRaidEvent: null,
      postRaidEventDone: false,
      lastGachaResults: [],
      saveModalOpen: false,
    });
  },

  fetchFlavorLine: async (kind, memberId) => {
    set({ busy: true });
    const boss =
      pack.bosses.find((b) => b.id === get().save.campaign.selectedBossId) ??
      pack.bosses[0]!;
    try {
      if (!isLocalApiHost()) {
        throw new Error('static host');
      }
      const res = await fetchWithTimeout('/api/narrative/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind,
          memberId,
          week: get().save.campaign.week,
          bossName: boss.name,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payload = (await res.json()) as NarrativeResponse;
      const line: ChatterLine = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        channel: channelOf(kind),
        speaker: payload.speaker,
        colorHex: payload.speakerClassId
          ? (classColorById.get(payload.speakerClassId) ?? '#E5E7EB')
          : '#F59E0B',
        text: payload.text,
        provider: payload.provider,
      };
      set((s) => ({
        serverOnline: true,
        chatterFeed: [line, ...s.chatterFeed].slice(0, 14),
      }));
    } catch {
      const target =
        pack.members.find((m) => m.id === memberId) ??
        pack.members[Math.floor(Math.random() * pack.members.length)]!;
      const line: ChatterLine = {
        id: `${Date.now()}-fb`,
        channel: channelOf(kind),
        speaker: target.name,
        colorHex: classColorById.get(target.classId) ?? '#E5E7EB',
        text:
          kind === 'whisper'
            ? target.whisperLines[0]!
            : target.yyQuotes[0]!,
        provider: 'browser-fallback',
      };
      set((s) => ({
        serverOnline: false,
        chatterFeed: [line, ...s.chatterFeed].slice(0, 14),
      }));
    } finally {
      set({ busy: false });
    }
  },

  selectMember: (id) => set({ selectedMemberId: id }),
  setCodexOpen: (open) => set({ codexOpen: open }),
  setSaveModalOpen: (open) => set({ saveModalOpen: open }),
  dismissToast: (codexId) =>
    set((s) => ({ codexToasts: s.codexToasts.filter((t) => t.id !== codexId) })),

  chooseBoss: (bossId) => {
    const res = selectTargetBoss(get().save, pack, bossId);
    set({ save: res.save, lastEventBanner: res.message, readyCheckReport: null });
  },

  autoFillSquad: () => {
    const res = autoFillRoster(get().save, pack);
    set({ save: res.save, lastEventBanner: res.message, readyCheckReport: null });
  },

  toggleMemberInSquad: (memberId) => {
    const res = toggleRosterMember(get().save, pack, memberId);
    set({ save: res.save, lastEventBanner: res.message, readyCheckReport: null });
  },

  inspectCandidate: (memberId) => {
    const res = inspectLfgCandidate(get().save, pack, memberId);
    set((s) => ({
      save: res.save,
      lastEventBanner: res.message,
      codexToasts: enqueueCodexToasts(s.codexToasts, res.unlockedCodexIds),
    }));
  },

  recruitCandidate: (memberId) => {
    const res = recruitLfgCandidate(get().save, pack, memberId);
    set((s) => ({
      save: res.save,
      lastEventBanner: res.message,
      codexToasts: enqueueCodexToasts(s.codexToasts, res.unlockedCodexIds),
    }));
  },

  buySupply: (key) => {
    const res = purchasePrepSupply(get().save, key);
    set({ save: res.save, lastEventBanner: res.message });
  },

  triggerPrepEvent: () => {
    const s = get();
    if (s.save.campaign.prepActionsLeft <= 0) {
      set({ lastEventBanner: '本周整备行动点已用完，点击传送门去开团吧！' });
      return;
    }
    const drawn = drawNextEvent(s.save, pack, 'prep');
    set({
      save: {
        ...s.save,
        campaign: { ...s.save.campaign, rngState: drawn.nextRngState },
      },
      activePrepEvent: drawn.event,
    });
  },

  answerPrepEvent: (choiceId) => {
    const ev = get().activePrepEvent;
    if (!ev) return;
    const res = resolveEventChoice(get().save, pack, ev.id, choiceId, true);
    set((s) => ({
      save: res.save,
      activePrepEvent: null,
      lastEventBanner: `【${ev.title}】${res.message}`,
      codexToasts: enqueueCodexToasts(s.codexToasts, res.unlockedCodexIds),
    }));
  },

  enterBriefing: () => {
    set((s) => ({
      save: {
        ...s.save,
        campaign: { ...s.save.campaign, phase: 'RAID_BRIEFING' },
      },
      readyCheckReport: null,
    }));
    void get().saveToSlot(undefined, true);
  },

  backToPrep: () => {
    set((s) => ({
      save: {
        ...s.save,
        campaign: { ...s.save.campaign, phase: 'PREP_RECRUIT' },
      },
      readyCheckReport: null,
    }));
  },

  changeLootRule: (rule) => {
    const res = setLootRule(get().save, rule);
    set({ save: res.save, lastEventBanner: res.message });
  },

  executeReadyCheck: () => {
    const res = runReadyCheck(get().save, pack);
    set((s) => ({
      save: res.save,
      readyCheckReport: res.data ?? null,
      lastEventBanner: res.message,
      codexToasts: enqueueCodexToasts(s.codexToasts, res.unlockedCodexIds),
    }));
  },

  waitForReadyCheck: () => {
    const report = get().readyCheckReport;
    if (!report) return;
    const fixedResults = report.results.map((r) => ({
      ...r,
      status: 'ready' as const,
      remark: r.status === 'ready' ? r.remark : '被狗团催回来了，已点绿勾！',
    }));
    set((s) => ({
      save: {
        ...s.save,
        campaign: {
          ...s.save.campaign,
          resources: applyResourceDelta(s.save.campaign.resources, { sanity: -2 }),
        },
      },
      readyCheckReport: {
        ...report,
        results: fixedResults,
        readyCount: fixedResults.length,
        afkCount: 0,
        offlineCount: 0,
        allReady: true,
      },
      lastEventBanner: '术士拉门催人上线，全员绿勾就位！狗团心态 -2。',
    }));
  },

  launchRaidCombat: () => {
    const s = get();
    raidSfx.playPullHorn();
    raidSfx.setBgmScene('combat');
    const enc = createRaidEncounter(s.save, pack, {
      seedOffset: s.save.campaign.currentWeekWipes * 97,
    });
    set({
      save: {
        ...s.save,
        campaign: { ...s.save.campaign, phase: 'RAID_COMBAT' },
      },
      encounter: enc,
      encounterMvp: null,
      raidPaused: false,
      raidSpeed: 1,
      lootLedger: null,
      lootRevealed: false,
    });
  },

  toggleRaidPause: () => set((s) => ({ raidPaused: !s.raidPaused })),
  toggleAutoAssist: () => set((s) => ({ autoAssist: !s.autoAssist })),
  toggleCoachMode: () => {
    const s = get();
    const nextEnabled = !(s.save.campaign.coachModeEnabled ?? true);
    const res = setCoachModeEnabled(s.save, nextEnabled);
    const nextEnc = s.encounter
      ? toggleEncounterCoachMode(s.encounter, nextEnabled)
      : null;
    set({
      save: res.save,
      encounter: nextEnc,
      lastEventBanner: res.message,
    });
    void get().saveToSlot(undefined, true);
  },
  resetCurrentBossTutorials: () => {
    const s = get();
    const res = resetBossTutorials(s.save, pack, s.save.campaign.selectedBossId);
    set({
      save: res.save,
      lastEventBanner: res.message,
    });
    void get().saveToSlot(undefined, true);
  },
  inspectMechanicGuide: (mechanicId) => {
    const enc = get().encounter;
    if (!enc || enc.status !== 'running') return;
    const opened = openMechanicGuideReview(enc, mechanicId);
    if (opened !== enc) {
      set({ encounter: opened });
    }
  },
  acknowledgeTutorial: (autoCast) => {
    const s = get();
    const enc = s.encounter;
    if (!enc || enc.status !== 'paused_tutorial') return;
    const wasCastActive = Boolean(enc.pendingTutorial?.castActive);
    const resolved = acknowledgeMechanicTutorial(enc, autoCast);
    if (autoCast && wasCastActive) {
      raidSfx.playCommandMacro();
    }
    const existingTaught = s.save.campaign.taughtMechanicIds ?? [];
    const mergedTaught =
      resolved.newlyTaughtId && !existingTaught.includes(resolved.newlyTaughtId)
        ? [...existingTaught, resolved.newlyTaughtId]
        : existingTaught;
    const saveWithTaught: SaveEnvelope = {
      ...s.save,
      campaign: {
        ...s.save.campaign,
        taughtMechanicIds: mergedTaught,
      },
    };
    const { save: withCodex, newlyUnlocked } = unlockCodexIds(
      saveWithTaught,
      resolved.unlockedCodexIds,
    );
    set((curr) => ({
      save: withCodex,
      encounter: resolved.state,
      codexToasts: enqueueCodexToasts(curr.codexToasts, newlyUnlocked),
    }));
    void get().saveToSlot(undefined, true);
  },
  setRaidSpeed: (speed) => set({ raidSpeed: speed }),

  tickRaid: (dtSec) => {
    const s = get();
    if (!s.encounter || s.raidPaused) return;
    if (s.encounter.status !== 'countdown' && s.encounter.status !== 'running') return;

    let currentEnc = s.encounter;
    // 副团安霍尔协助代喊（保留轻微反应延迟，手动喊宏仍更快更易稳拿 S 级！）
    if (s.autoAssist && currentEnc.status === 'running') {
      for (const m of currentEnc.mechanics) {
        if (
          m.castingRemainingSec > 0 &&
          m.castingRemainingSec <= m.castDurationSec - 0.7 &&
          !m.countered
        ) {
          const assisted = issueRaidCommand(currentEnc, m.recommendedCommand);
          if (assisted !== currentEnc) {
            raidSfx.playCommandMacro();
            currentEnc = assisted;
          }
        }
      }
      const alive = currentEnc.members.filter((u) => u.alive);
      const avgTilt = alive.reduce((sum, u) => sum + u.tilt, 0) / Math.max(1, alive.length);
      if (avgTilt >= 55) {
        currentEnc = issueRaidCommand(currentEnc, 'CALL_RALLY_CALM');
      }
    }

    const nextEnc = stepRaidEncounter(currentEnc, dtSec, pack);
    set({ encounter: nextEnc });

    if (nextEnc.status === 'victory' || nextEnc.status === 'wipe') {
      raidSfx.setBgmScene('camp');
      const mvp = nextEnc.status === 'victory' ? computeEncounterMvp(nextEnc) : null;
      const codexPool = [
        ...nextEnc.unlockedCodexIds,
        ...(mvp?.grade === 'S' ? ['codex_raid_s_rank_master'] : []),
      ];
      const mergedTaught = Array.from(
        new Set([...(s.save.campaign.taughtMechanicIds ?? []), ...nextEnc.taughtMechanicIds]),
      );
      const saveWithTaught: SaveEnvelope = {
        ...s.save,
        campaign: {
          ...s.save.campaign,
          taughtMechanicIds: mergedTaught,
        },
      };
      const { save: withCodex, newlyUnlocked } = unlockCodexIds(saveWithTaught, codexPool);
      if (nextEnc.status === 'victory') {
        const { ledger, nextRngState } = generateLootSettlement(
          withCodex,
          pack,
          nextEnc.bossId,
          withCodex.campaign.currentWeekWipes,
        );
        set((curr) => ({
          save: {
            ...withCodex,
            campaign: {
              ...withCodex.campaign,
              phase: 'POST_RAID_LOOT',
              rngState: nextRngState,
            },
          },
          lootLedger: ledger,
          encounterMvp: mvp,
          lootRevealed: false,
          codexToasts: enqueueCodexToasts(curr.codexToasts, newlyUnlocked),
        }));
        void get().saveToSlot(undefined, true);
      } else {
        set((curr) => ({
          save: {
            ...withCodex,
            campaign: {
              ...withCodex.campaign,
              phase: 'RAID_WIPE_RECOVERY',
              currentWeekWipes: withCodex.campaign.currentWeekWipes + 1,
              resources: applyResourceDelta(withCodex.campaign.resources, {
                sanity: -8,
                cohesion: -3,
              }),
            },
          },
          codexToasts: enqueueCodexToasts(curr.codexToasts, newlyUnlocked),
        }));
      }
    }
  },

  castCommanderMacro: (cmd) => {
    const enc = get().encounter;
    if (!enc) return;
    const nextEnc = issueRaidCommand(enc, cmd);
    if (nextEnc !== enc) {
      if (cmd === 'CALL_BLOODLUST') {
        raidSfx.playBloodlust();
      } else {
        raidSfx.playCommandMacro();
      }
    }
    set({ encounter: nextEnc });
  },

  dropWorldBeacon: (x, y) => {
    const enc = get().encounter;
    if (!enc || enc.status !== 'running') return;
    raidSfx.playCommandMacro();
    set({ encounter: placeWorldBeacon(enc, x, y) });
  },

  markSkullTarget: (x, y) => {
    const enc = get().encounter;
    if (!enc || enc.status !== 'running') return;
    raidSfx.playCommandMacro();
    set({ encounter: placeSkullMark(enc, x, y) });
  },

  rescueUnit: (memberId) => {
    const enc = get().encounter;
    if (!enc || enc.status !== 'running') return;
    const nextEnc = spotRescueMember(enc, memberId);
    if (nextEnc !== enc) {
      raidSfx.playRescue();
    }
    set({ encounter: nextEnc });
  },

  answerMidRaidEvent: (choiceId) => {
    const enc = get().encounter;
    if (!enc) return;
    const resolved = resolveMidRaidEventChoice(enc, choiceId);
    const { save: withCodex, newlyUnlocked } = unlockCodexIds(
      get().save,
      resolved.unlockedCodexIds,
    );
    set((s) => ({
      save: withCodex,
      encounter: resolved.state,
      codexToasts: enqueueCodexToasts(s.codexToasts, newlyUnlocked),
    }));
  },

  retryBossEncounter: (buyMoraleBoost) => {
    const s = get();
    let nextSave = s.save;
    let newlyUnlocked: string[] = [];
    if (buyMoraleBoost) {
      const boosted: SaveEnvelope = {
        ...nextSave,
        campaign: {
          ...nextSave.campaign,
          resources: applyResourceDelta(nextSave.campaign.resources, {
            gold: -25,
            sanity: 12,
            cohesion: 10,
            reputation: 4,
          }),
          prepBuffs: { ...nextSave.campaign.prepBuffs, repairBot: true },
        },
      };
      const unlocked = unlockCodexIds(boosted, ['codex_warm_cover_repairs']);
      nextSave = unlocked.save;
      newlyUnlocked = unlocked.newlyUnlocked;
    }

    raidSfx.playPullHorn();
    const enc = createRaidEncounter(nextSave, pack, {
      seedOffset: nextSave.campaign.currentWeekWipes * 131 + 17,
    });
    set((curr) => ({
      save: {
        ...nextSave,
        campaign: { ...nextSave.campaign, phase: 'RAID_COMBAT' },
      },
      encounter: enc,
      raidPaused: false,
      raidSpeed: 1,
      codexToasts: enqueueCodexToasts(curr.codexToasts, newlyUnlocked),
    }));
  },

  disbandAfterWipe: () => {
    const s = get();
    const enc = s.encounter;
    const meter = enc ? getLiveDamageMeter(enc) : [];
    const top = meter[0];
    const res = finalizeWeekOutcome(s.save, pack, {
      outcome: 'disband',
      wipes: Math.max(1, s.save.campaign.currentWeekWipes),
      durationSec: enc?.elapsedSec ?? 60,
      topDpsName: top?.name ?? '夜雨声贼烦 憨憨之手',
      topDpsValue: top?.dps ?? 878,
    });
    const postEv = drawNextEvent(res.save, pack, 'post_raid');
    set((curr) => ({
      save: {
        ...res.save,
        campaign: { ...res.save.campaign, rngState: postEv.nextRngState },
      },
      weekNgaPost: res.data?.ngaPost ?? null,
      postRaidEvent: postEv.event,
      postRaidEventDone: false,
      codexToasts: enqueueCodexToasts(curr.codexToasts, res.unlockedCodexIds),
    }));
    void get().saveToSlot(undefined, true);
  },

  revealBossLoot: () => {
    raidSfx.playLootReveal();
    set({ lootRevealed: true });
  },

  decideAuctionLot: (itemIndex, action) => {
    const s = get();
    if (!s.lootLedger) return;
    const res = applyAuctionDecision(s.lootLedger, itemIndex, action, s.save);
    raidSfx.playGavel();
    const newlyIds = res.newlyUnlockedCodexId ? [res.newlyUnlockedCodexId] : [];
    const { save: withCodex, newlyUnlocked } = unlockCodexIds(s.save, newlyIds);
    set((curr) => ({
      save: withCodex,
      lootLedger: res.ledger,
      lastEventBanner: res.banner,
      codexToasts: enqueueCodexToasts(curr.codexToasts, newlyUnlocked),
    }));
  },

  quickSettleAllAuctions: () => {
    const s = get();
    if (!s.lootLedger) return;
    let cur = s.lootLedger;
    for (let i = 0; i < cur.items.length; i++) {
      if (!cur.items[i]?.passed && !cur.items[i]?.settled) {
        cur = applyAuctionDecision(cur, i, 'hammer', s.save).ledger;
      }
    }
    raidSfx.playGavel();
    set({
      lootLedger: cur,
      lastEventBanner: '⚡ 狗团一键敲锤完成全部拍装，战利品已配发给中标战友！',
    });
  },

  confirmLootAndSummarize: () => {
    const s = get();
    let ledger = s.lootLedger;
    const enc = s.encounter;
    if (!ledger) return;

    for (let i = 0; i < ledger.items.length; i++) {
      if (!ledger.items[i]?.passed && !ledger.items[i]?.settled) {
        ledger = applyAuctionDecision(ledger, i, 'hammer', s.save).ledger;
      }
    }

    const meter = enc ? getLiveDamageMeter(enc) : [];
    const top = meter[0];
    const res = finalizeWeekOutcome(s.save, pack, {
      outcome: 'kill',
      wipes: s.save.campaign.currentWeekWipes,
      durationSec: enc?.elapsedSec ?? 90,
      topDpsName: top?.name ?? '夜雨声贼烦 憨憨之手',
      topDpsValue: top?.dps ?? 878,
      ledger,
      extraCodexIds: enc?.unlockedCodexIds ?? [],
      encounterUnits: enc?.members.map((u) => ({
        memberId: u.memberId,
        currentDps: u.currentDps,
        alive: u.alive,
      })),
    });

    const postEv = drawNextEvent(res.save, pack, 'post_raid');
    set((curr) => ({
      save: {
        ...res.save,
        campaign: { ...res.save.campaign, rngState: postEv.nextRngState },
      },
      weekNgaPost: res.data?.ngaPost ?? null,
      postRaidEvent: postEv.event,
      postRaidEventDone: false,
      codexToasts: enqueueCodexToasts(curr.codexToasts, res.unlockedCodexIds),
    }));
    void get().saveToSlot(undefined, true);
  },

  answerPostRaidEvent: (choiceId) => {
    const ev = get().postRaidEvent;
    if (!ev || get().postRaidEventDone) return;
    const res = resolveEventChoice(get().save, pack, ev.id, choiceId, false);
    set((s) => ({
      save: res.save,
      postRaidEventDone: true,
      lastEventBanner: `【${ev.title}】${res.message}`,
      codexToasts: enqueueCodexToasts(s.codexToasts, res.unlockedCodexIds),
    }));
    void get().saveToSlot(undefined, true);
  },

  goToNextWeek: async (enableEndless = false) => {
    const res = advanceToNextWeek(get().save, pack, { enableEndless });
    const drawn = drawNextEvent(res.save, pack, 'prep');
    set({
      save: {
        ...res.save,
        campaign: { ...res.save.campaign, rngState: drawn.nextRngState },
      },
      activePrepEvent: drawn.event,
      lastEventBanner: res.message,
      readyCheckReport: null,
      encounter: null,
      lootLedger: null,
      lootRevealed: false,
      weekNgaPost: null,
      postRaidEvent: null,
      postRaidEventDone: false,
    });
    await get().saveToSlot(undefined, true);
  },
}));
