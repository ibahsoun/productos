import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import type { User } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from './decorators/current-user.decorator';
import type { RegisterDto } from './dto/register.dto';
import type { LoginDto } from './dto/login.dto';
import type { AuthResultDto, AuthTokensDto, UserProfileDto } from './dto/auth-response.dto';
import type { AccessTokenPayload } from './strategies/jwt.strategy';

const BCRYPT_ROUNDS = 10;

interface RefreshTokenPayload {
  sub: string;
  type: 'refresh';
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  /** Hash a plaintext password (bcrypt). */
  static hashPassword(plain: string): Promise<string> {
    return bcrypt.hash(plain, BCRYPT_ROUNDS);
  }

  // --- Public API used by the controller -----------------------------------

  async register(dto: RegisterDto): Promise<AuthResultDto> {
    const email = dto.email.toLowerCase();

    // One account per email — globally unique now that each user owns a workspace.
    const existing = await this.prisma.user.findFirst({ where: { email } });
    if (existing) {
      throw new ConflictException('An account with that email already exists.');
    }

    // Every new user gets their OWN isolated, empty workspace — no shared data.
    const suffix = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    const workspace = await this.prisma.workspace.create({
      data: {
        id: `ws_${suffix}`,
        name: `${dto.name}'s Workspace`,
        slug: `ws-${suffix}`,
      },
    });
    const user = await this.prisma.user.create({
      data: {
        id: `user_${suffix}`,
        workspaceId: workspace.id,
        email,
        name: dto.name,
        role: 'Owner',
        passwordHash: await AuthService.hashPassword(dto.password),
      },
    });

    return this.buildAuthResult(user);
  }

  async login(dto: LoginDto): Promise<AuthResultDto> {
    const user = await this.prisma.user.findFirst({
      where: { email: dto.email.toLowerCase() },
    });
    // Same error whether the email is unknown or the password is wrong (no enumeration).
    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Invalid email or password.');
    }
    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) {
      throw new UnauthorizedException('Invalid email or password.');
    }
    return this.buildAuthResult(user);
  }

  async refresh(refreshToken: string): Promise<AuthTokensDto> {
    let payload: RefreshTokenPayload;
    try {
      payload = await this.jwt.verifyAsync<RefreshTokenPayload>(refreshToken, {
        secret: this.config.get<string>('JWT_REFRESH_SECRET') ?? 'dev-refresh-secret',
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token.');
    }
    if (payload.type !== 'refresh') {
      throw new UnauthorizedException('Invalid token type.');
    }
    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) {
      throw new UnauthorizedException('Account no longer exists.');
    }
    return this.issueTokens(user);
  }

  /** Re-read the user for the `me` endpoint, stripped of the password hash. */
  async me(authUser: AuthUser): Promise<UserProfileDto> {
    const user = await this.prisma.user.findUnique({ where: { id: authUser.id } });
    if (!user) {
      throw new UnauthorizedException('Account no longer exists.');
    }
    return this.toProfile(user);
  }

  // --- Helpers --------------------------------------------------------------

  private async buildAuthResult(user: User): Promise<AuthResultDto> {
    const tokens = await this.issueTokens(user);
    return { ...tokens, user: this.toProfile(user) };
  }

  private async issueTokens(user: User): Promise<AuthTokensDto> {
    const accessPayload: AccessTokenPayload = {
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      workspaceId: user.workspaceId,
      type: 'access',
    };
    const refreshPayload: RefreshTokenPayload = { sub: user.id, type: 'refresh' };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(accessPayload, {
        secret: this.config.get<string>('JWT_ACCESS_SECRET') ?? 'dev-access-secret',
        // Env-provided durations ('15m', '7d'); the ms-typed `expiresIn` widens a
        // plain string, so cast through the runtime-accepted string form.
        expiresIn: this.ttl('JWT_ACCESS_TTL', '15m'),
      }),
      this.jwt.signAsync(refreshPayload, {
        secret: this.config.get<string>('JWT_REFRESH_SECRET') ?? 'dev-refresh-secret',
        expiresIn: this.ttl('JWT_REFRESH_TTL', '7d'),
      }),
    ]);
    return { accessToken, refreshToken };
  }

  /** Read a JWT TTL from env (e.g. '15m', '7d'), typed for jsonwebtoken's signOptions. */
  private ttl(key: string, fallback: string): number {
    return (this.config.get<string>(key) ?? fallback) as unknown as number;
  }

  /** Project a User row to the public profile — the passwordHash never leaves here. */
  private toProfile(user: User): UserProfileDto {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      workspaceId: user.workspaceId,
    };
  }
}
