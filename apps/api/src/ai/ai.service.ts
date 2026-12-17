import { createHash } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { todayStart } from '../common/time.js';
import { AnthropicProvider } from './anthropic.provider.js';
import { MockProvider } from './mock.provider.js';
import { OpenAiCompatibleProvider } from './openai.provider.js';
import type { AiProvider, ChatMsg } from './provider.js';

export type { ChatMsg } from './provider.js';

export function buildProvider(env: NodeJS.ProcessEnv = process.env): AiProvider {
  const want = env.AI_PROVIDER?.trim() || (env.AI_API_KEY || env.ANTHROPIC_API_KEY ? 'anthropic' : 'mock');
  const model = env.AI_MODEL?.trim() || env.ANTHROPIC_MODEL?.trim() || 'claude-haiku-5-5';
  if (want === 'anthropic') {
    const key = (env.ANTHROPIC_API_KEY || env.AI_API_KEY)?.trim();
    if (key) return new AnthropicProvider(key, model);
  } else if (want === 'openai-compatible') {
    const key = env.AI_API_KEY?.trim();
    const base = env.AI_BASE_URL?.trim();
    if (key && base) return new OpenAiCompatibleProvider(base, key, env.AI_MODEL?.trim() || 'gpt-4o-mini');
  }
  return new MockProvider();
}

export function normalizeForCache(s: string): string {
  return s.toLowerCase().replace(/[^\p{L}\p{N}\s']/gu, ' ').replace(/\s+/g, ' ').trim();
}

export interface JsonCall<T> {
  userId?: string;
  kind: 'tutor' | 'pronunciation' | 'report';
  system: string;
  messages: ChatMsg[];
  validate: (v: unknown) => T | null;
  maxTokens?: number;
  temperature?: number;
  /** When set, results are cached under sha256(provider + normalized(cacheText)). */
  cacheText?: string;
}

export interface JsonResult<T> {
  value: T;
  cacheHit: boolean;
}

@Injectable()
export class AiService {
  private readonly log = new Logger('AI');
  readonly provider: AiProvider = buildProvider();
  private readonly maxOut = Number(process.env.AI_MAX_OUTPUT_TOKENS) || 600;
  private readonly priceIn = Number(process.env.AI_PRICE_IN_PER_MTOK) || 1;
  private readonly priceOut = Number(process.env.AI_PRICE_OUT_PER_MTOK) || 5;
  private readonly dailyBudget = Number(process.env.AI_DAILY_BUDGET_USD) || 0; // 0 = unlimited
  /** Total budget for the whole pilot in USD (AI_BUDGET_USD); 0 = unlimited. */
  private readonly totalBudget = Number(process.env.AI_BUDGET_USD) || 0;
  private spentCache = { at: 0, usd: 0 };
  private totalCache = { at: 0, usd: 0 };

  constructor(private readonly prisma: PrismaService) {
    if (!this.provider.live) this.log.warn('No AI provider key configured; using rules/mock only (zero LLM cost)');
    else this.log.log(`AI provider: ${this.provider.name} model=${this.provider.model}`);
  }

  get enabled(): boolean {
    return this.provider.live;
  }

  get providerName(): string {
    return this.provider.name;
  }

  async spentToday(fresh = false): Promise<number> {
    if (!fresh && Date.now() - this.spentCache.at < 15000) return this.spentCache.usd;
    const r = await this.prisma.aiUsage.aggregate({ _sum: { estCostUsd: true }, where: { createdAt: { gte: todayStart() } } });
    this.spentCache = { at: Date.now(), usd: r._sum.estCostUsd ?? 0 };
    return this.spentCache.usd;
  }

  async spentTotal(): Promise<number> {
    if (Date.now() - this.totalCache.at < 15000) return this.totalCache.usd;
    const r = await this.prisma.aiUsage.aggregate({ _sum: { estCostUsd: true } });
    this.totalCache = { at: Date.now(), usd: r._sum.estCostUsd ?? 0 };
    return this.totalCache.usd;
  }

  /** True when the LLM may be called now (live provider, daily and total budgets not exhausted). */
  async llmAllowed(): Promise<boolean> {
    if (!this.provider.live) return false;
    if (this.dailyBudget > 0 && (await this.spentToday()) >= this.dailyBudget) return false;
    if (this.totalBudget > 0 && (await this.spentTotal()) >= this.totalBudget) return false;
    return true;
  }

  estCost(inTok: number, outTok: number): number {
    return (inTok * this.priceIn + outTok * this.priceOut) / 1_000_000;
  }

  /** Record a call (or rule hit / cache hit) in AiUsage. Never throws. */
  async logUsage(p: {
    userId?: string; kind: string; provider?: string; model?: string; inputTokens?: number; outputTokens?: number;
    cacheHit?: boolean; ruleHit?: boolean;
  }): Promise<void> {
    const inputTokens = p.inputTokens ?? 0;
    const outputTokens = p.outputTokens ?? 0;
    try {
      await this.prisma.aiUsage.create({
        data: {
          userId: p.userId ?? null, kind: p.kind,
          provider: p.provider ?? this.provider.name, model: p.model ?? this.provider.model,
          inputTokens, outputTokens, estCostUsd: this.estCost(inputTokens, outputTokens),
          cacheHit: !!p.cacheHit, ruleHit: !!p.ruleHit,
        },
      });
      this.spentCache.at = 0;
      this.totalCache.at = 0;
      if (inputTokens || outputTokens) {
        this.log.log(
          `usage kind=${p.kind} model=${p.model ?? this.provider.model} in=${inputTokens} out=${outputTokens} cost=$${this.estCost(inputTokens, outputTokens).toFixed(5)}`,
        );
      }
    } catch (e) {
      this.log.warn(`usage log failed: ${(e as Error).message}`);
    }
  }

  /**
   * Cache lookup, then (if allowed) one LLM call with JSON output and at most one repair retry.
   * Returns null when no LLM is available / allowed / the output is unusable: callers fall back to rules.
   */
  async json<T>(c: JsonCall<T>): Promise<JsonResult<T> | null> {
    const key = c.cacheText
      ? createHash('sha256').update(`${this.provider.name}:${this.provider.model}:${c.kind}:${normalizeForCache(c.cacheText)}`).digest('hex')
      : null;
    if (key) {
      const hit = await this.prisma.aiCache.findUnique({ where: { key } });
      if (hit) {
        const v = c.validate(hit.value);
        if (v) {
          void this.prisma.aiCache.update({ where: { key }, data: { hits: { increment: 1 } } }).catch(() => undefined);
          await this.logUsage({ userId: c.userId, kind: c.kind, cacheHit: true });
          return { value: v, cacheHit: true };
        }
      }
    }
    if (!(await this.llmAllowed())) return null;

    const system = `${c.system}\nRespond with ONLY one valid JSON object, no markdown.`;
    const maxTokens = c.maxTokens ?? this.maxOut;
    let messages = c.messages;
    for (let attempt = 0; attempt < 2; attempt++) {
      let res;
      try {
        res = await this.provider.complete({ system, messages, maxTokens, json: true, temperature: c.temperature });
      } catch (err) {
        this.log.warn(`${this.provider.name} call failed: ${(err as Error).message}`);
        return null;
      }
      await this.logUsage({ userId: c.userId, kind: c.kind, inputTokens: res.inputTokens, outputTokens: res.outputTokens });
      const parsed = parseJson(res.text);
      const ok = parsed === undefined ? null : c.validate(parsed);
      if (ok) {
        if (key) {
          await this.prisma.aiCache
            .upsert({ where: { key }, create: { key, provider: this.provider.name, value: parsed as object }, update: { value: parsed as object } })
            .catch(() => undefined);
        }
        return { value: ok, cacheHit: false };
      }
      messages = [...c.messages, { role: 'assistant', content: res.text || '{}' }, { role: 'user', content: 'Invalid. Return ONLY the corrected JSON.' }];
    }
    return null;
  }

  /** Plain-text call (used for Pro report summaries). Null when unavailable. */
  async text(userId: string | undefined, kind: 'report', system: string, user: string, maxTokens = 250): Promise<string | null> {
    if (!(await this.llmAllowed())) return null;
    try {
      const res = await this.provider.complete({ system, messages: [{ role: 'user', content: user }], maxTokens });
      await this.logUsage({ userId, kind, inputTokens: res.inputTokens, outputTokens: res.outputTokens });
      return res.text || null;
    } catch (err) {
      this.log.warn(`${this.provider.name} call failed: ${(err as Error).message}`);
      return null;
    }
  }
}

function parseJson(raw: string): unknown {
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start < 0 || end <= start) return undefined;
  try {
    return JSON.parse(raw.slice(start, end + 1));
  } catch {
    return undefined;
  }
}
