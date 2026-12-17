export interface ChatMsg {
  role: 'user' | 'assistant';
  content: string;
}

export interface CompletionRequest {
  system: string;
  messages: ChatMsg[];
  maxTokens: number;
  json?: boolean;
  /** Sampling temperature (lower = more deterministic). */
  temperature?: number;
}

export interface Completion {
  text: string;
  inputTokens: number;
  outputTokens: number;
}

/** A pluggable LLM backend. Throws on transport/API errors. */
export interface AiProvider {
  readonly name: 'anthropic' | 'openai-compatible' | 'mock';
  readonly model: string;
  /** false for the mock provider: callers use their deterministic fallbacks. */
  readonly live: boolean;
  complete(req: CompletionRequest): Promise<Completion>;
}
