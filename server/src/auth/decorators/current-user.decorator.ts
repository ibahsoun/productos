import { createParamDecorator, type ExecutionContext } from '@nestjs/common';

/** Shape attached to `req.user` by the JwtStrategy after validating an access token. */
export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: string;
  workspaceId: string;
}

/**
 * Injects the authenticated user (set by JwtStrategy) into a handler param.
 * `@CurrentUser() user: AuthUser` — or `@CurrentUser('workspaceId') id: string`.
 */
export const CurrentUser = createParamDecorator(
  (data: keyof AuthUser | undefined, ctx: ExecutionContext): AuthUser | string => {
    const request = ctx.switchToHttp().getRequest<{ user: AuthUser }>();
    return data ? request.user[data] : request.user;
  },
);
