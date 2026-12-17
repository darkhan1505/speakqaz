import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

export const EVENT_NAMES = [
  'signup', 'login', 'lesson_start', 'lesson_complete', 'placement_complete', 'tutor_message', 'pronunciation',
  'quota_hit', 'referral_redeem', 'friend_request', 'friend_accept', 'class_join', 'goal_set',
  'page_view', 'paywall_view', 'upgrade_click', 'share', 'install_prompt',
] as const;
export type EventName = (typeof EVENT_NAMES)[number];

@Injectable()
export class EventsService {
  private readonly log = new Logger('Events');
  constructor(private readonly prisma: PrismaService) {}

  /** Fire-and-forget safe: never throws. */
  async emit(name: EventName, userId: string | null | undefined, props?: Record<string, unknown>): Promise<void> {
    try {
      await this.prisma.event.create({ data: { name, userId: userId ?? null, props: (props ?? undefined) as object | undefined } });
    } catch (e) {
      this.log.warn(`emit ${name} failed: ${(e as Error).message}`);
    }
  }
}
