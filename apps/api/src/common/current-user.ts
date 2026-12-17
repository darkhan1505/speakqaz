import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export class AuthUser {
  id: string;
  email: string;
}

export const CurrentUser = createParamDecorator((_d: unknown, ctx: ExecutionContext): AuthUser => {
  return ctx.switchToHttp().getRequest().user as AuthUser;
});
