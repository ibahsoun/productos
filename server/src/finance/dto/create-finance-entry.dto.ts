import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { FinanceKind } from '@prisma/client';
import { IsEnum, IsInt, IsOptional, IsString, Matches, MaxLength, Min } from 'class-validator';

/** Payload to create a finance entry (one monthly investment/revenue/expense line). */
export class CreateFinanceEntryDto {
  @ApiProperty({ example: '2026-07', description: 'Calendar month, "YYYY-MM".' })
  @IsString()
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, {
    message: 'month must be a calendar month in "YYYY-MM" format, e.g. "2026-07"',
  })
  month!: string;

  @ApiProperty({ enum: FinanceKind, example: FinanceKind.revenue })
  @IsEnum(FinanceKind)
  kind!: FinanceKind;

  @ApiProperty({
    minimum: 0,
    example: 1500,
    description: 'Whole currency units; positive magnitude — `kind` carries the direction.',
  })
  @IsInt()
  @Min(0)
  amount!: number;

  @ApiPropertyOptional({ example: 'Subscriptions' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  category?: string;

  @ApiPropertyOptional({ example: 'Monthly SaaS subscriptions revenue.' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}
