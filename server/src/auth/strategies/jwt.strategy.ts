import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { AuthUser } from '../decorators/current-user.decorator';

/** Claims carried by an access token. */
export interface AccessTokenPayload {
  sub: string; // user id
  email: string;
  name: string;
  role: string;
  workspaceId: string;
  type: 'access';
}

/**
 * Validates the Bearer access token on every guarded request. Passport verifies the
 * signature/expiry against JWT_ACCESS_SECRET, then `validate()` shapes `req.user`.
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('JWT_ACCESS_SECRET') ?? 'dev-access-secret',
    });
  }

  validate(payload: AccessTokenPayload): AuthUser {
    // Reject refresh tokens presented as access tokens.
    if (payload.type !== 'access') {
      throw new UnauthorizedException('Invalid token type');
    }
    return {
      id: payload.sub,
      email: payload.email,
      name: payload.name,
      role: payload.role,
      workspaceId: payload.workspaceId,
    };
  }
}
