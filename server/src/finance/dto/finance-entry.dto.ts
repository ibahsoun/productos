import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { FinanceKind } from '@prisma/client';

/**
 * FinanceEntry response shape. Matches the @productos/shared `FinanceEntry` interface
 * exactly — ISO date strings — so the client types line up 1:1.
 */
export class FinanceEntryDto {
  @ApiProperty({ example: 'fin_1' }) id!: string;
  @ApiProperty({ example: 'proj_1' }) projectId!: string;
  @ApiProperty({ example: '2026-07', description: 'Calendar month, "YYYY-MM".' }) month!: string;
  @ApiProperty({ enum: FinanceKind, example: FinanceKind.revenue }) kind!: FinanceKind;
  @ApiPropertyOptional({ example: 'Subscriptions' }) category?: string;
  @ApiPropertyOptional({ example: 'Monthly SaaS subscriptions revenue.' }) description?: string;
  @ApiProperty({
    minimum: 0,
    example: 1500,
    description: 'Whole currency units; positive magnitude — `kind` carries the direction.',
  })
  amount!: number;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
}
