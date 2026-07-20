/**
 * @productos/shared
 *
 * Shared TypeScript types and enums imported by BOTH the client and the server.
 * The enum string values here are the single source of truth — the client badge
 * variants/CSS tokens and the Prisma schema must mirror them exactly.
 */

export const SHARED_PACKAGE = '@productos/shared';

export * from './enums';
export * from './models';
