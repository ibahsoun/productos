import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

/**
 * Payload to create/replace the environment of one kind. Plain string url (not @IsUrl)
 * on purpose — localhost / LAN links are valid here.
 */
export class UpsertEnvironmentDto {
  @ApiProperty({ example: 'https://dev.example.com' })
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  url!: string;

  @ApiPropertyOptional({ example: 'tester@example.com', description: 'Demo/test account.' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  username?: string;

  @ApiPropertyOptional({ example: 'demo-password', description: 'Demo/test account.' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  password?: string;

  @ApiPropertyOptional({ example: 'Resets nightly.' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}
