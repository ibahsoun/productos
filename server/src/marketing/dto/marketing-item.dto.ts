import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { MarketingKind, MarketingStatus } from '@prisma/client';

/**
 * MarketingItem response shape. Matches the @productos/shared `MarketingItem`
 * interface exactly — ISO date strings, optionals omitted when null.
 */
export class MarketingItemDto {
  @ApiProperty({ example: 'mkt_1' }) id!: string;
  @ApiProperty({ example: 'proj_1' }) projectId!: string;
  @ApiProperty({ example: 'Refer & Earn — free month per referral' }) title!: string;
  @ApiProperty({ enum: MarketingKind, example: 'referral' }) kind!: MarketingKind;
  @ApiPropertyOptional({ example: '@devinfluencer' }) partner?: string;
  @ApiProperty({ enum: MarketingStatus, example: 'idea' }) status!: MarketingStatus;
  @ApiPropertyOptional({ minimum: 0, example: 500 }) budget?: number;
  @ApiPropertyOptional({ example: 'https://example.com/campaign' }) link?: string;
  @ApiPropertyOptional({ example: 'Launch alongside the beta wave.' }) notes?: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
}
