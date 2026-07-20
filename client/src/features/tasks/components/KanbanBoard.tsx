import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  getFirstCollision,
  pointerWithin,
  rectIntersection,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type UniqueIdentifier,
} from '@dnd-kit/core';
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import type { Task, TaskStatus } from '@productos/shared';
import { TASK_STATUSES } from '@productos/shared';
import { useUpdateTask } from '../api/useTaskMutations';
import { KanbanColumn } from './KanbanColumn';
import { KanbanCardOverlay } from './KanbanCard';

type Columns = Record<TaskStatus, string[]>;

const EMPTY_COLUMNS: Columns = { todo: [], in_progress: [], review: [], done: [] };

function isStatus(id: UniqueIdentifier): id is TaskStatus {
  return (TASK_STATUSES as readonly string[]).includes(id as string);
}

/**
 * Rebuild the column→ordered-ids map from the (filtered) task list, preserving the
 * existing drag order for ids that remain in the same status. New tasks are appended
 * to their status column; removed tasks fall out. This keeps a manual reorder stable
 * across the refetch that follows an optimistic status change.
 */
function buildColumns(tasks: Task[], prev: Columns): Columns {
  const next: Columns = { todo: [], in_progress: [], review: [], done: [] };
  const statusOf = new Map(tasks.map((t) => [t.id, t.status]));
  const placed = new Set<string>();

  for (const status of TASK_STATUSES) {
    for (const id of prev[status]) {
      if (statusOf.get(id) === status) {
        next[status].push(id);
        placed.add(id);
      }
    }
  }
  for (const task of tasks) {
    if (!placed.has(task.id)) next[task.status].push(task.id);
  }
  return next;
}

interface KanbanBoardProps {
  tasks: Task[];
  memberName: (id: string) => string;
  projectName: (id: string) => string;
  onOpenTask: (task: Task) => void;
}

export function KanbanBoard({ tasks, memberName, projectName, onOpenTask }: KanbanBoardProps) {
  const updateTask = useUpdateTask();

  const taskMap = useMemo(() => new Map(tasks.map((t) => [t.id, t])), [tasks]);
  const [columns, setColumns] = useState<Columns>(() => buildColumns(tasks, EMPTY_COLUMNS));
  const [activeId, setActiveId] = useState<UniqueIdentifier | null>(null);

  const dragging = useRef(false);
  const clonedColumns = useRef<Columns | null>(null);
  const lastOverId = useRef<UniqueIdentifier | null>(null);
  const recentlyMovedToNewContainer = useRef(false);

  // Reconcile with incoming data, but never while a drag is mid-flight (the optimistic
  // cache update would otherwise reshuffle the board under the pointer).
  useEffect(() => {
    if (dragging.current) return;
    setColumns((prev) => buildColumns(tasks, prev));
  }, [tasks]);

  useEffect(() => {
    requestAnimationFrame(() => {
      recentlyMovedToNewContainer.current = false;
    });
  }, [columns]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const findContainer = useCallback(
    (id: UniqueIdentifier): TaskStatus | undefined => {
      if (isStatus(id)) return id;
      return TASK_STATUSES.find((s) => columns[s].includes(id as string));
    },
    [columns],
  );

  /**
   * Pointer-first collision detection. When the pointer is over a column's empty gap
   * the column id wins (so empty columns are valid targets); when it's over a card,
   * we resolve to the nearest card within that column for precise insertion.
   */
  const collisionDetection: CollisionDetection = useCallback(
    (args) => {
      const pointerIntersections = pointerWithin(args);
      const intersections =
        pointerIntersections.length > 0 ? pointerIntersections : rectIntersection(args);
      let overId = getFirstCollision(intersections, 'id');

      if (overId != null) {
        if (isStatus(overId)) {
          const containerItems = columns[overId];
          if (containerItems.length > 0) {
            overId =
              closestCenter({
                ...args,
                droppableContainers: args.droppableContainers.filter(
                  (c) => c.id !== overId && containerItems.includes(c.id as string),
                ),
              })[0]?.id ?? overId;
          }
        }
        lastOverId.current = overId;
        return [{ id: overId }];
      }

      // Fall back to the last known target while moving into a freshly-entered column.
      if (recentlyMovedToNewContainer.current) lastOverId.current = activeId;
      return lastOverId.current ? [{ id: lastOverId.current }] : [];
    },
    [activeId, columns],
  );

  function onDragStart({ active }: DragStartEvent) {
    dragging.current = true;
    clonedColumns.current = columns;
    setActiveId(active.id);
  }

  function onDragOver({ active, over }: DragOverEvent) {
    const overId = over?.id;
    if (overId == null || isStatus(active.id)) return;

    const overContainer = findContainer(overId);
    const activeContainer = findContainer(active.id);
    if (!overContainer || !activeContainer || activeContainer === overContainer) return;

    setColumns((prev) => {
      const activeItems = prev[activeContainer];
      const overItems = prev[overContainer];
      const overIndex = overItems.indexOf(overId as string);

      let newIndex: number;
      if (isStatus(overId)) {
        // Hovering the empty gap / column body → append to the end.
        newIndex = overItems.length;
      } else {
        const isBelow =
          over &&
          active.rect.current.translated &&
          active.rect.current.translated.top > over.rect.top + over.rect.height / 2;
        newIndex = overIndex >= 0 ? overIndex + (isBelow ? 1 : 0) : overItems.length;
      }

      recentlyMovedToNewContainer.current = true;
      return {
        ...prev,
        [activeContainer]: activeItems.filter((id) => id !== active.id),
        [overContainer]: [
          ...overItems.slice(0, newIndex),
          active.id as string,
          ...overItems.slice(newIndex),
        ],
      };
    });
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    dragging.current = false;
    setActiveId(null);

    const activeContainer = findContainer(active.id);
    if (!activeContainer || over == null) return;

    const overContainer = findContainer(over.id);
    if (!overContainer) return;

    // Final within-column ordering.
    setColumns((prev) => {
      const items = prev[overContainer];
      const activeIndex = items.indexOf(active.id as string);
      const overIndex = isStatus(over.id) ? items.length - 1 : items.indexOf(over.id as string);
      if (activeIndex !== overIndex && activeIndex !== -1 && overIndex !== -1) {
        return { ...prev, [overContainer]: arrayMove(items, activeIndex, overIndex) };
      }
      return prev;
    });

    // Persist the column move (status change) optimistically. Reorders within the same
    // column are session-local (the Task model has no order field).
    const storedStatus = taskMap.get(active.id as string)?.status;
    if (storedStatus && storedStatus !== overContainer) {
      updateTask.mutate({ id: active.id as string, patch: { status: overContainer } });
    }
  }

  function onDragCancel() {
    dragging.current = false;
    if (clonedColumns.current) setColumns(clonedColumns.current);
    clonedColumns.current = null;
    setActiveId(null);
  }

  const activeTask = activeId ? taskMap.get(activeId as string) : undefined;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetection}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={onDragCancel}
    >
      <div className="flex gap-4 overflow-x-auto pb-2">
        {TASK_STATUSES.map((status) => (
          <KanbanColumn
            key={status}
            status={status}
            taskIds={columns[status]}
            taskMap={taskMap}
            assigneeName={memberName}
            projectName={projectName}
            onOpenTask={onOpenTask}
          />
        ))}
      </div>

      <DragOverlay>
        {activeTask ? (
          <KanbanCardOverlay
            task={activeTask}
            assigneeName={memberName}
            projectName={projectName}
          />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
