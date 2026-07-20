import { ApiProperty } from '@nestjs/swagger';
import { IsJWT } from 'class-validator';

export class RefreshDto {
  @ApiProperty({ description: 'A valid refresh token previously issued by login/register/refresh.' })
  @IsJWT()
  refreshToken!: string;
}
