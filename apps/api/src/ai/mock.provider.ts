import type { AiProvider, Completion } from './provider.js';

/** No-LLM provider. `live` is false so callers use deterministic rule/template fallbacks. */
export class MockProvider implements AiProvider {
  readonly name = 'mock' as const;
  readonly live = false;
  readonly model = 'mock';
  async complete(): Promise<Completion> {
    throw new Error('mock provider cannot complete');
  }
}
