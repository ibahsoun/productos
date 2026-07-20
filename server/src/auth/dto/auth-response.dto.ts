import { ApiProperty } from '@nestjs/swagger';

/** The authenticated user profile. Never includes the password hash. */
export class UserProfileDto {
  @ApiProperty({ example: 'user_1' })
  id!: string;

  @ApiProperty({ example: 'alex@productos.dev' })
  email!: string;

  @ApiProperty({ example: 'Alex Chen' })
  name!: string;

  @ApiProperty({ example: 'Project Lead' })
  role!: string;

  @ApiProperty({ example: 'ws_1', description: '4.3 services scope every query by this id.' })
  workspaceId!: string;
}

/** Token pair returned by login / register / refresh. */
export class AuthTokensDto {
  @ApiProperty({ description: 'Short-lived bearer token for the Authorization header.' })
  accessToken!: string;

  @ApiProperty({ description: 'Long-lived token used to obtain a new access token.' })
  refreshToken!: string;
}

/** Login / register response: tokens + the signed-in user. */
export class AuthResultDto extends AuthTokensDto {
  @ApiProperty({ type: UserProfileDto })
  user!: UserProfileDto;
}
