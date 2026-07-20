import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

export class RegisterDto {
  @ApiProperty({ example: 'newuser@productos.dev' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'Jordan Rivera', minLength: 2 })
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name!: string;

  @ApiProperty({ example: 'password123', minLength: 8, description: 'Plaintext; hashed with bcrypt server-side.' })
  @IsString()
  @MinLength(8)
  @MaxLength(72) // bcrypt only considers the first 72 bytes.
  password!: string;
}
