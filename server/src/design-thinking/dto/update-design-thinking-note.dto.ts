import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

/** Payload to upsert one design-thinking step's note. All fields optional. */
export class UpdateDesignThinkingNoteDto {
  @ApiPropertyOptional({ example: 'Interviewed 5 beta users about onboarding pain.' })
  @IsOptional()
  @IsString()
  @MaxLength(10_000)
  notes?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  completed?: boolean;
}
