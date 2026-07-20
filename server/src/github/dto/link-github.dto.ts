import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

/**
 * Payload to link a GitHub repo to a project. The token is optional (public repos
 * work without one); it is encrypted at rest and never echoed back to clients.
 */
export class LinkGithubDto {
  @ApiProperty({ example: 'acme-inc', description: 'Repo owner (user or org).' })
  @IsString()
  @Matches(/^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/, {
    message: 'repoOwner must be a valid GitHub user/org name',
  })
  @MaxLength(100)
  repoOwner!: string;

  @ApiProperty({ example: 'checkout-service' })
  @IsString()
  @Matches(/^[A-Za-z0-9._-]+$/, { message: 'repoName must be a valid GitHub repo name' })
  @MaxLength(150)
  repoName!: string;

  @ApiPropertyOptional({ description: 'Branch to read from; omit for the default branch.' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  branch?: string;

  @ApiPropertyOptional({
    description: 'Path of the requirements markdown file in the repo.',
    default: 'business-requirements.md',
  })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  @Matches(/^(?!\/)(?!.*\.\.)[^\s]+$/, { message: 'filePath must be a relative path without ".."' })
  filePath?: string;

  @ApiPropertyOptional({
    description: 'GitHub personal access token (needed for private repos). Stored encrypted.',
  })
  @IsOptional()
  @IsString()
  @MinLength(4)
  @MaxLength(300)
  token?: string;
}

export class SyncGithubDto {
  @ApiPropertyOptional({
    description: 'Re-run task generation even if the file has not changed since the last sync.',
    default: false,
  })
  @IsOptional()
  force?: boolean;
}
