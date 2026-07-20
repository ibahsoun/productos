import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

/** Payload to create a project todo. */
export class CreateTodoDto {
  @ApiProperty({ example: 'Set up CI pipeline' })
  @IsString()
  @MinLength(1)
  @MaxLength(300)
  title!: string;
}
