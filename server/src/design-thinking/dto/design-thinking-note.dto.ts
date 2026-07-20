import { ApiProperty } from '@nestjs/swagger';
import { DesignThinkingStep } from '@prisma/client';

/**
 * DesignThinkingNote response shape. Matches the @productos/shared `DesignThinkingNote`
 * interface exactly — ISO date strings.
 */
export class DesignThinkingNoteDto {
  @ApiProperty({ example: 'dt_empathize_proj_1' }) id!: string;
  @ApiProperty({ example: 'proj_1' }) projectId!: string;
  @ApiProperty({ enum: DesignThinkingStep, example: 'empathize' }) step!: DesignThinkingStep;
  @ApiProperty({ example: 'Interviewed 5 beta users about onboarding pain.' }) notes!: string;
  @ApiProperty({ example: false }) completed!: boolean;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
}
