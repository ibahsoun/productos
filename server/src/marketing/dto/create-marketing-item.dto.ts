import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsInt, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';
// Prisma enums mirror @productos/shared exactly and are runtime objects.
import { MarketingKind, MarketingStatus } from '@prisma/client';

/** Payload to create a marketing item (collaboration or growth offer). */
export class CreateMarketingItemDto {
  @ApiProperty({ example: 'Refer & Earn — free month per referral' })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title!: string;

  @ApiProperty({ enum: MarketingKind, example: 'referral' })
  @IsEnum(MarketingKind)
  kind!: MarketingKind;

  @ApiPropertyOptional({ example: '@devinfluencer', description: 'Who it is with (creator handle, org name…).' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  partner?: string;

  @ApiPropertyOptional({ enum: MarketingStatus, example: 'idea', default: 'idea' })
  @IsOptional()
  @IsEnum(MarketingStatus)
  status?: MarketingStatus;

  @ApiPropertyOptional({ minimum: 0, example: 500, description: 'Planned budget in whole currency units.' })
  @IsOptional()
  @IsInt()
  @Min(0)
  budget?: number;

  @ApiPropertyOptional({ example: 'https://example.com/campaign' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  link?: string;

  @ApiPropertyOptional({ example: 'Launch alongside the beta wave.' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}
