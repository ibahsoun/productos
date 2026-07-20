import { Module } from '@nestjs/common';
import { TodosController } from './todos.controller';
import { TodosService } from './todos.service';

/** Project todos feature. PrismaService comes from the global PrismaModule. */
@Module({
  controllers: [TodosController],
  providers: [TodosService],
})
export class TodosModule {}
