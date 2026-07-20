import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Client-safe projection of a GithubIntegration row (the token never leaves the server). */
export class GithubIntegrationViewDto {
  @ApiProperty() projectId!: string;
  @ApiProperty() repoOwner!: string;
  @ApiProperty() repoName!: string;
  @ApiPropertyOptional({ nullable: true }) branch!: string | null;
  @ApiProperty() filePath!: string;
  @ApiProperty({ description: 'Whether a PAT is stored for this repo.' }) hasToken!: boolean;
  @ApiPropertyOptional({ nullable: true }) lastSyncedAt!: string | null;
  @ApiPropertyOptional({ nullable: true }) lastSyncNote!: string | null;
  @ApiPropertyOptional({ nullable: true }) lastSyncError!: string | null;
}

export class GithubStatusDto {
  @ApiProperty() linked!: boolean;
  @ApiPropertyOptional({ type: GithubIntegrationViewDto, nullable: true })
  integration!: GithubIntegrationViewDto | null;
}

export class GithubSyncResultDto {
  @ApiProperty({ enum: ['synced', 'up_to_date'] }) status!: 'synced' | 'up_to_date';
  @ApiProperty() createdCount!: number;
  @ApiProperty({ type: [String] }) createdTitles!: string[];
  @ApiProperty() note!: string;
}
