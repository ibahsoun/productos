import { PartialType } from '@nestjs/swagger';
import { CreateTaskDto } from './create-task.dto';

/**
 * All create fields, each optional. A present field with `null` clears it
 * (assignee/dueDate/etc.); an absent field is left unchanged. The Kanban drag
 * PATCHes just `{ status }`.
 */
export class UpdateTaskDto extends PartialType(CreateTaskDto) {}
