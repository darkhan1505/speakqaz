/** Fail fast on bad env values; warn on risky ones. */
export function validateEnv(env: NodeJS.ProcessEnv = process.env): void {
  const errors: string[] = [];
  const num = (k: string) => {
    const v = env[k];
    if (v !== undefined && v !== '' && !(Number.isFinite(Number(v)) && Number(v) >= 0)) errors.push(`${k} must be a non-negative number (got "${v}")`);
  };
  if (!env.DATABASE_URL) errors.push('DATABASE_URL is required');
  if (env.NODE_ENV === 'production' && (!env.JWT_SECRET || env.JWT_SECRET.startsWith('dev-only'))) {
    errors.push('JWT_SECRET must be set to a strong secret in production');
  }
  const provider = env.AI_PROVIDER?.trim();
  if (provider && !['anthropic', 'openai-compatible', 'mock'].includes(provider)) {
    errors.push(`AI_PROVIDER must be anthropic | openai-compatible | mock (got "${provider}")`);
  }
  if (provider === 'openai-compatible' && env.AI_API_KEY && !env.AI_BASE_URL) errors.push('AI_BASE_URL is required for openai-compatible');
  for (const k of ['PORT', 'FREE_TUTOR_MSGS_PER_DAY', 'PRO_TUTOR_MSGS_PER_DAY', 'AI_DAILY_BUDGET_USD', 'AI_DAILY_LIMIT', 'AI_BUDGET_USD', 'AI_MAX_OUTPUT_TOKENS',
    'AI_PRICE_IN_PER_MTOK', 'AI_PRICE_OUT_PER_MTOK', 'AI_RULE_CLEAN_MAX_WORDS', 'THROTTLE_AUTH_PER_MIN', 'THROTTLE_TUTOR_PER_MIN']) num(k);
  if (errors.length) throw new Error(`Invalid environment:\n - ${errors.join('\n - ')}`);
}
