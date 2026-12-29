import { createInitialSave, parseAndMigrateSave, serializeSave } from '@wow-rl/core';
import type {
  HealthResponse,
  NarrativeKind,
  NarrativeResponse,
  SaveEnvelope,
} from '@wow-rl/shared';
import { create } from 'zustand';
import { getBundledContentPack } from '../data/content';

const LOCAL_FALLBACK_KEY = 'wow_rl_save_slot_1';

export interface ChatterLine {
  id: string;
  channel: 'YY语音' | '密语' | 'NGA' | '团队';
  speaker: string;
  colorHex: string;
  text: string;
  provider: string;
}

interface ShellState {
  save: SaveEnvelope;
  selectedMemberId: string;
  rosterViewMode: 'frame20' | 'all';
  serverOnline: boolean;
  serverHealth: HealthResponse | null;
  saveStatusMessage: string;
  chatterFeed: ChatterLine[];
  busy: boolean;
  selectMember: (id: string) => void;
  setRosterViewMode: (mode: 'frame20' | 'all') => void;
  checkServerHealth: () => Promise<void>;
  saveToLocalSlot: () => Promise<void>;
  loadFromLocalSlot: () => Promise<void>;
  fetchFlavorLine: (kind: NarrativeKind, memberId?: string) => Promise<void>;
}

const { pack } = getBundledContentPack();
const classColorById = new Map(pack.classes.map((c) => [c.id, c.colorHex]));
const initialSave = createInitialSave(pack, { slotId: 'slot-1' });

const initialFeed: ChatterLine[] = [
  {
    id: 'init-1',
    channel: '团队',
    speaker: '夜雨声贼烦 憨憨之手',
    colorHex: '#FFF468',
    text: '狗团快开怪！878秒伤已热身完毕，今天寒嚎必须出匕首！',
    provider: 'template-offline',
  },
  {
    id: 'init-2',
    channel: 'YY语音',
    speaker: '皮裤套棉裤 指定有缘故',
    colorHex: '#8788EE',
    text: '皮裤套棉裤，开团指定有缘故——狗团，北多酚和小手儿怎么又灰了？',
    provider: 'template-offline',
  },
  {
    id: 'init-3',
    channel: 'YY语音',
    speaker: '柠檬味 气泡水',
    colorHex: '#FF7C0A',
    text: '狗团别着急，晚上22:36大伙都辛苦了，打完去营地篝火边烤烤火～',
    provider: 'template-offline',
  },
  {
    id: 'init-4',
    channel: '密语',
    speaker: '哼唧姐姐',
    colorHex: '#FF7C0A',
    text: '？\n狗团什么意思，今晚真开深穴啊？！\n我美容养颜啊？！今晚先请个假，下周新cd我必来！',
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

export const useShellStore = create<ShellState>((set, get) => ({
  save: initialSave,
  selectedMemberId: 'mem_yeyu_hanhan',
  rosterViewMode: 'all',
  serverOnline: false,
  serverHealth: null,
  saveStatusMessage: '尚未手动落盘（当前为初始第 1 周预览状态）',
  chatterFeed: initialFeed,
  busy: false,

  selectMember: (id) => set({ selectedMemberId: id }),
  setRosterViewMode: (mode) => set({ rosterViewMode: mode }),

  checkServerHealth: async () => {
    try {
      const res = await fetch('/api/health');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const health = (await res.json()) as HealthResponse;
      set({
        serverOnline: true,
        serverHealth: health,
      });
    } catch {
      set({
        serverOnline: false,
        serverHealth: null,
      });
    }
  },

  saveToLocalSlot: async () => {
    set({ busy: true });
    const current = get().save;
    const nextSave: SaveEnvelope = {
      ...current,
      savedAt: new Date().toISOString(),
    };
    try {
      const res = await fetch(`/api/saves/${nextSave.slotId}`, {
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
      localStorage.setItem(LOCAL_FALLBACK_KEY, serializeSave(data.save));
      set({
        save: data.save,
        serverOnline: true,
        saveStatusMessage: `已原子写入本地服务端 saves/${data.save.slotId}.json${data.hasBackup ? '（已自动轮转 .bak 备份）' : ''}`,
      });
    } catch {
      localStorage.setItem(LOCAL_FALLBACK_KEY, serializeSave(nextSave));
      set({
        save: nextSave,
        serverOnline: false,
        saveStatusMessage: '本地服务端离线，已自动降级写入浏览器 localStorage 兜底存档',
      });
    } finally {
      set({ busy: false });
    }
  },

  loadFromLocalSlot: async () => {
    set({ busy: true });
    const slotId = get().save.slotId;
    try {
      const res = await fetch(`/api/saves/${slotId}`);
      if (res.status === 404) {
        set({
          serverOnline: true,
          saveStatusMessage: `本地服务端尚无 ${slotId}.json，请先点击“保存槽位”`,
        });
        return;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { ok: boolean; save: SaveEnvelope };
      const migrated = parseAndMigrateSave(data.save);
      set({
        save: migrated,
        serverOnline: true,
        saveStatusMessage: `已从本地服务端读取 saves/${slotId}.json（schemaVersion v${migrated.schemaVersion}）`,
      });
    } catch {
      const cached = localStorage.getItem(LOCAL_FALLBACK_KEY);
      if (cached) {
        const migrated = parseAndMigrateSave(cached);
        set({
          save: migrated,
          serverOnline: false,
          saveStatusMessage: `本地服务端离线，已从浏览器兜底存档恢复（第 ${migrated.campaign.week} 周）`,
        });
      } else {
        set({
          serverOnline: false,
          saveStatusMessage: '本地服务端离线且浏览器尚无存档，请先保存一次',
        });
      }
    } finally {
      set({ busy: false });
    }
  },

  fetchFlavorLine: async (kind, memberId) => {
    set({ busy: true });
    try {
      const res = await fetch('/api/narrative/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind,
          memberId,
          week: get().save.campaign.week,
          bossName: '寒嚎',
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
        chatterFeed: [line, ...s.chatterFeed].slice(0, 10),
      }));
    } catch {
      const target =
        pack.members.find((m) => m.id === memberId) ??
        pack.members[Math.floor(Math.random() * pack.members.length)]!;
      const fallbackText =
        kind === 'whisper'
          ? target.whisperLines[0]!
          : target.yyQuotes[0]!;
      const line: ChatterLine = {
        id: `${Date.now()}-offline`,
        channel: channelOf(kind),
        speaker: target.name,
        colorHex: classColorById.get(target.classId) ?? '#E5E7EB',
        text: fallbackText,
        provider: 'browser-fallback',
      };
      set((s) => ({
        serverOnline: false,
        chatterFeed: [line, ...s.chatterFeed].slice(0, 10),
      }));
    } finally {
      set({ busy: false });
    }
  },
}));
