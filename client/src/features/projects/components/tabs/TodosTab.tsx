import { useState, type FormEvent } from 'react';
import { ListTodo, Plus, Trash2 } from 'lucide-react';
import type { Project, ProjectTodo } from '@productos/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/EmptyState';
import { Widget } from '@/components/Widget';
import { cn } from '@/lib/utils';
import {
  useCreateTodo,
  useDeleteTodo,
  useTodos,
  useUpdateTodo,
} from '../../api/useTodos';

/** A lightweight per-project checklist: add, check off, delete. */
export function TodosTab({ project }: { project: Project }) {
  const todos = useTodos(project.id);
  const createTodo = useCreateTodo(project.id);
  const [title, setTitle] = useState('');

  const items = todos.data ?? [];
  const doneCount = items.filter((t) => t.done).length;

  const addTodo = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || createTodo.isPending) return;
    createTodo.mutate(trimmed, { onSuccess: () => setTitle('') });
  };

  return (
    <Widget
      title="Todos"
      icon={ListTodo}
      error={todos.isError}
      onRetry={() => todos.refetch()}
      action={
        items.length > 0 ? (
          <span className="text-xs tabular-nums text-muted-foreground">
            {doneCount} of {items.length} done
          </span>
        ) : undefined
      }
    >
      <div className="space-y-4">
        <form onSubmit={addTodo} className="flex items-center gap-2">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Add a todo…"
            aria-label="New todo title"
          />
          <Button
            type="submit"
            size="sm"
            className="h-9 shrink-0"
            disabled={!title.trim() || createTodo.isPending}
          >
            <Plus /> Add
          </Button>
        </form>

        {todos.isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={ListTodo}
            title="No todos yet"
            description="Add a first item to start the project checklist."
          />
        ) : (
          <ul className="divide-y divide-border">
            {items.map((todo) => (
              <TodoRow key={todo.id} todo={todo} projectId={project.id} />
            ))}
          </ul>
        )}
      </div>
    </Widget>
  );
}

function TodoRow({ todo, projectId }: { todo: ProjectTodo; projectId: string }) {
  const updateTodo = useUpdateTodo(projectId);
  const deleteTodo = useDeleteTodo(projectId);

  return (
    <li className="group flex items-center gap-3 py-2.5">
      <input
        type="checkbox"
        checked={todo.done}
        onChange={(e) => updateTodo.mutate({ id: todo.id, patch: { done: e.target.checked } })}
        aria-label={`Mark “${todo.title}” as ${todo.done ? 'not done' : 'done'}`}
        className="size-4 shrink-0 cursor-pointer accent-primary"
      />
      <span
        className={cn(
          'min-w-0 flex-1 truncate text-sm',
          todo.done ? 'text-muted-foreground line-through' : 'text-foreground',
        )}
      >
        {todo.title}
      </span>
      <Button
        variant="ghost"
        size="icon"
        className="size-8 text-muted-foreground opacity-0 transition-opacity hover:text-destructive focus-visible:opacity-100 group-hover:opacity-100"
        aria-label={`Delete “${todo.title}”`}
        onClick={() => deleteTodo.mutate(todo.id)}
        disabled={deleteTodo.isPending}
      >
        <Trash2 />
      </Button>
    </li>
  );
}
