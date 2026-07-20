import { ApiProperty } from '@nestjs/swagger';

/**
 * ProjectTodo response shape. Matches the @productos/shared `ProjectTodo` interface
 * exactly — ISO date strings — so the client types line up 1:1.
 */
export class ProjectTodoDto {
  @ApiProperty({ example: 'ptodo_1' }) id!: string;
  @ApiProperty({ example: 'proj_1' }) projectId!: string;
  @ApiProperty({ example: 'Set up CI pipeline' }) title!: string;
  @ApiProperty({ example: false }) done!: boolean;
  @ApiProperty({ example: 0 }) order!: number;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
}
