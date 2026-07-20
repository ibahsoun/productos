import { SetMetadata } from '@nestjs/common';

/** Metadata key the global JwtAuthGuard checks to skip authentication. */
export const IS_PUBLIC_KEY = 'isPublic';

/**
 * Marks a route (or whole controller) as open — the global JwtAuthGuard lets it
 * through without a valid access token. Use on login/register/refresh and health.
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
