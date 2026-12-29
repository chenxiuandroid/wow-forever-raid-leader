import { createPrng } from '@wow-rl/core';
import type {
  ContentPack,
  NarrativeRequest,
  NarrativeResponse,
} from '@wow-rl/shared';

export interface NarrativeProvider {
  readonly name: string;
  generate(req: NarrativeRequest, pack: ContentPack): Promise<NarrativeResponse>;
}

/**
 * 离线模板叙事提供者（默认激活，零外部 API 依赖，100% 离线可玩）。
 */
export class TemplateNarrativeProvider implements NarrativeProvider {
  readonly name = 'template-offline';

  async generate(
    req: NarrativeRequest,
    pack: ContentPack,
  ): Promise<NarrativeResponse> {
    const seed = req.seed ?? Date.now();
    const rng = createPrng(seed);
    const member = req.memberId
      ? pack.members.find((m) => m.id === req.memberId) ?? rng.pick(pack.members)
      : rng.pick(pack.members);

    let text: string;
    switch (req.kind) {
      case 'whisper':
        text = rng.pick(member.whisperLines);
        break;
      case 'yy_chatter':
        text = rng.pick(member.yyQuotes);
        break;
      case 'wipe_comfort':
        text = rng.pick([
          `狗团别上火！${req.bossName}刚才就差一点点，大伙喝口水再来一把必过！`,
          `狗团辛苦了，过不了这把修理费咱们分摊，深穴牢底咱一起坐穿！`,
          `皮裤套棉裤，灭团指定有缘故——下把换T早喊一秒，狗团稳住！`,
          `狗团别喝凉水了，我糖门和合剂都备好了，咱们第${req.week}周一定能拿下${req.bossName}！`,
        ]);
        break;
      case 'nga_post':
        text = rng.pick([
          `【无限服热帖】实名表扬咱团狗团！纯均分用爱发电，连灭三把还自掏腰包给大伙发合剂，${member.name}狂打${member.referenceDps}秒伤拿下${req.bossName}！`,
          `【无限服吐槽】集合石禁WCL真像开盲盒，还好今晚进到狗团的车，就是北多酚和小手儿团队框怎么又灰了？`,
          `【无限服名场面】第${req.week}周深穴开门，888帐篷只补20%双倍条被全团群嘲，结果大伙围着篝火愣是聊到了22:36！`,
        ]);
        break;
    }

    return {
      provider: this.name,
      llmFlavorOnly: true,
      kind: req.kind,
      speaker: req.kind === 'nga_post' ? 'NGA 艾泽拉斯议事厅' : member.name,
      speakerClassId: req.kind === 'nga_post' ? undefined : member.classId,
      text,
      generatedAt: new Date().toISOString(),
    };
  }
}

export interface OpenAiCompatLlmConfig {
  baseUrl: string;
  model: string;
  apiKey?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

/**
 * 可选本地 Ollama / OpenAI-Compatible LLM 风味叙事适配器。
 * 严格遵守 LLM 叙事风味隔离红线：
 * 1. 仅输出单条风味文本，严禁参与任何战斗数值、掉落或存档逻辑；
 * 2. 带硬超时保护（默认 3500ms）与离线模板自动降级回退，保证任何网络或模型故障不影响游玩。
 */
export class SafeLlmFlavorProvider implements NarrativeProvider {
  readonly name: string;
  private readonly fallback = new TemplateNarrativeProvider();

  constructor(private readonly cfg: OpenAiCompatLlmConfig) {
    this.name = `llm-compat(${cfg.model})`;
  }

  async generate(
    req: NarrativeRequest,
    pack: ContentPack,
  ): Promise<NarrativeResponse> {
    const member = req.memberId
      ? pack.members.find((m) => m.id === req.memberId) ?? pack.members[0]!
      : pack.members[Math.abs(req.seed ?? Date.now()) % pack.members.length]!;

    const fetchFn = this.cfg.fetchImpl ?? fetch;
    const timeoutMs = this.cfg.timeoutMs ?? 3500;
    const endpoint = `${this.cfg.baseUrl.replace(/\/+$/, '')}/chat/completions`;

    try {
      const prompt = [
        `你是《魔兽世界：无限》团员「${member.name}」（${member.race}），称呼团长为「狗团」。`,
        member.speechStyle ? `说话风格：${member.speechStyle}。` : '',
        `当前第${req.week}周，正在打「${req.bossName}」。`,
        `请用中文写一条简短（15–45字）的${req.kind === 'nga_post' ? 'NGA艾泽拉斯议事厅热帖标题' : req.kind === 'whisper' ? '集合石密语' : req.kind === 'wipe_comfort' ? '灭团温情安慰' : 'YY语音骚话'}，只输出正文。`,
      ]
        .filter(Boolean)
        .join('\n');

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (this.cfg.apiKey) {
        headers.Authorization = `Bearer ${this.cfg.apiKey}`;
      }

      const res = await fetchFn(endpoint, {
        method: 'POST',
        headers,
        signal: AbortSignal.timeout(timeoutMs),
        body: JSON.stringify({
          model: this.cfg.model,
          temperature: 0.85,
          max_tokens: 90,
          messages: [
            { role: 'system', content: '你只输出幽默或温暖的魔兽世界团员短句风味文本。' },
            { role: 'user', content: prompt },
          ],
        }),
      });

      if (!res.ok) {
        throw new Error(`LLM HTTP ${res.status}`);
      }

      const json = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const content = json.choices?.[0]?.message?.content?.trim();
      if (!content) {
        throw new Error('LLM returned empty content');
      }

      return {
        provider: this.name,
        llmFlavorOnly: true,
        kind: req.kind,
        speaker: req.kind === 'nga_post' ? 'NGA 艾泽拉斯议事厅' : member.name,
        speakerClassId: req.kind === 'nga_post' ? undefined : member.classId,
        text: content.slice(0, 140),
        generatedAt: new Date().toISOString(),
      };
    } catch {
      // 任何超时/离线/错误均静默降级至确定性离线模板
      const fb = await this.fallback.generate(req, pack);
      return {
        ...fb,
        provider: `${this.fallback.name}(fallback)`,
      };
    }
  }
}

export function createDefaultNarrativeProvider(): NarrativeProvider {
  const baseUrl = process.env.WOW_RL_LLM_BASE_URL?.trim();
  const model = process.env.WOW_RL_LLM_MODEL?.trim();
  if (baseUrl && model) {
    return new SafeLlmFlavorProvider({
      baseUrl,
      model,
      apiKey: process.env.WOW_RL_LLM_API_KEY?.trim(),
    });
  }
  return new TemplateNarrativeProvider();
}
