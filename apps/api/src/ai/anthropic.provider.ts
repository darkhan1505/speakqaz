import Anthropic from '@anthropic-ai/sdk';
import type { AiProvider, Completion, CompletionRequest } from './provider.js';

export class AnthropicProvider implements AiProvider {
  readonly name = 'anthropic' as const;
  readonly live = true;
  private readonly client: Anthropic;

  constructor(apiKey: string, readonly model: string) {
    this.client = new Anthropic({ apiKey });
  }

  async complete(req: CompletionRequest): Promise<Completion> {
    const res = await this.client.messages.create({
      model: this.model,
      max_tokens: req.maxTokens,
      system: req.system,
      messages: req.messages,
      // Newer models reject `temperature` and think by default (hidden thinking eats max_tokens and
      // truncates the JSON), so thinking is turned off: the tutor needs fast, short, direct answers.
      thinking: { type: 'disabled' },
    });
    return {
      text: res.content.map((b) => (b.type === 'text' ? b.text : '')).join('').trim(),
      inputTokens: res.usage?.input_tokens ?? 0,
      outputTokens: res.usage?.output_tokens ?? 0,
    };
  }
}
