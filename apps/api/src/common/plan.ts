export interface PlanFields {
  plan: string;
  proUntil: Date | null;
}

/** Pro if plan is 'pro' and (no expiry or expiry in the future). */
export function isPro(u: PlanFields, now = new Date()): boolean {
  return u.plan === 'pro' && (!u.proUntil || u.proUntil > now);
}

/** New proUntil after granting `days` of Pro (stacks on remaining time). */
export function extendPro(u: PlanFields, days: number, now = new Date()): Date {
  const base = isPro(u, now) && u.proUntil ? u.proUntil : now;
  return new Date(base.getTime() + days * 86400000);
}
