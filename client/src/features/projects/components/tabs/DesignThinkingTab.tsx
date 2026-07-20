import { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  FlaskConical,
  Heart,
  Lightbulb,
  Target,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import type { DesignThinkingNote, DesignThinkingStep, Project } from '@productos/shared';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/ErrorState';
import { cn } from '@/lib/utils';
import { useDesignThinking, useUpdateDesignThinkingStep } from '../../api/useDesignThinking';

interface StepMeta {
  label: string;
  icon: LucideIcon;
  blurb: string;
  prompts: string[];
}

const STEP_META: Record<DesignThinkingStep, StepMeta> = {
  empathize: {
    label: 'Empathize',
    icon: Heart,
    blurb:
      'Talk to 5–10 potential users before writing any code. Your goal is to understand their world — listen for problems, don’t pitch your idea.',
    prompts: [
      'What are their biggest pain points around this problem?',
      'What do they do today instead — spreadsheets, workarounds, a competitor?',
      'How painful is it really: a minor annoyance, or something they’d pay to fix?',
    ],
  },
  define: {
    label: 'Define',
    icon: Target,
    blurb:
      'Distill what you heard into one sharp problem statement. A good definition names the user, their need, and the insight behind it.',
    prompts: [
      'Who exactly has this problem (role, context, company size)?',
      'Complete the sentence: “[User] needs a way to [need] because [insight].”',
      'What is explicitly out of scope for the first version?',
    ],
  },
  ideate: {
    label: 'Ideate',
    icon: Lightbulb,
    blurb:
      'Generate many possible solutions before committing to one. Go for quantity first — judge and narrow down later.',
    prompts: [
      'What are 10 different ways you could solve the defined problem?',
      'Which idea is the simplest thing that could possibly work?',
      'What would the ideal solution look like with no technical constraints?',
    ],
  },
  prototype: {
    label: 'Prototype',
    icon: Wrench,
    blurb:
      'Build the cheapest thing that makes the idea tangible — a clickable mockup, a landing page, or a rough demo. Not production code.',
    prompts: [
      'What single core flow must the prototype demonstrate?',
      'What can you fake (data, backend, auth) to put it in front of users this week?',
      'Would a landing-page smoke test validate demand before you build anything?',
    ],
  },
  test: {
    label: 'Test',
    icon: FlaskConical,
    blurb:
      'Put the prototype in front of real users and watch what they do. You’re validating both the problem and the solution — be ready to loop back.',
    prompts: [
      'What must users do (not just say) for you to call the idea validated?',
      'Where do testers hesitate, stall, or misunderstand the flow?',
      'Based on the results: persevere, pivot, or park the idea?',
    ],
  },
};

/** Guided design-thinking flow: 5 steps with prompts, persisted notes and completion. */
export function DesignThinkingTab({ project }: { project: Project }) {
  const designThinking = useDesignThinking(project.id);

  if (designThinking.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-16 w-full" />
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-48 w-full" />
        ))}
      </div>
    );
  }

  if (designThinking.isError) {
    return (
      <ErrorState
        title="Couldn’t load design thinking notes"
        onRetry={() => designThinking.refetch()}
      />
    );
  }

  const notes = designThinking.data ?? [];
  const completedCount = notes.filter((n) => n.completed).length;

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <p className="text-sm font-semibold">Find and validate your product idea</p>
            <p className="text-xs text-muted-foreground">
              Work through the five design-thinking steps in order — it’s normal to loop back.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Progress value={(completedCount / 5) * 100} className="w-28" />
            <span className="whitespace-nowrap text-xs tabular-nums text-muted-foreground">
              {completedCount} of 5 steps complete
            </span>
          </div>
        </CardContent>
      </Card>

      <ol className="space-y-4">
        {notes.map((note, index) => (
          <StepCard key={note.step} note={note} index={index} projectId={project.id} />
        ))}
      </ol>
    </div>
  );
}

function StepCard({
  note,
  index,
  projectId,
}: {
  note: DesignThinkingNote;
  index: number;
  projectId: string;
}) {
  const meta = STEP_META[note.step];
  const updateStep = useUpdateDesignThinkingStep(projectId);
  const [draft, setDraft] = useState(note.notes);
  const Icon = meta.icon;
  const notesId = `dt-notes-${note.step}`;

  const saveNotes = () => {
    if (draft !== note.notes) {
      updateStep.mutate({ step: note.step, patch: { notes: draft } });
    }
  };

  return (
    <li>
      <Card
        className={cn(
          'transition-colors',
          note.completed && 'border-emerald-500/40 bg-emerald-500/5',
        )}
      >
        <CardHeader className="flex-row items-center justify-between gap-3 space-y-0 p-5 pb-3">
          <CardTitle className="flex min-w-0 items-center gap-2.5 text-base font-semibold">
            <span
              className={cn(
                'flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums',
                note.completed
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                  : 'bg-muted text-muted-foreground',
              )}
              aria-hidden
            >
              {index + 1}
            </span>
            <Icon
              className={cn(
                'size-4 shrink-0',
                note.completed ? 'text-emerald-500' : 'text-muted-foreground',
              )}
            />
            <span className="truncate">{meta.label}</span>
          </CardTitle>
          <Button
            variant={note.completed ? 'secondary' : 'ghost'}
            size="sm"
            className={cn(
              'shrink-0',
              note.completed && 'border-emerald-500/40 text-emerald-600 dark:text-emerald-400',
            )}
            aria-pressed={note.completed}
            disabled={updateStep.isPending}
            onClick={() =>
              updateStep.mutate({ step: note.step, patch: { completed: !note.completed } })
            }
          >
            {note.completed ? <CheckCircle2 /> : <Circle />}
            {note.completed ? 'Completed' : 'Mark complete'}
          </Button>
        </CardHeader>
        <CardContent className="space-y-3 p-5 pt-0">
          <p className="text-sm text-muted-foreground">{meta.blurb}</p>
          <ul className="space-y-1">
            {meta.prompts.map((prompt) => (
              <li key={prompt} className="flex items-start gap-2 text-xs text-muted-foreground">
                <span className="mt-1.5 size-1 shrink-0 rounded-full bg-primary/60" aria-hidden />
                {prompt}
              </li>
            ))}
          </ul>
          <div>
            <label
              htmlFor={notesId}
              className="mb-1.5 block font-label text-[11px] font-medium uppercase tracking-[0.02em] text-muted-foreground"
            >
              Notes
            </label>
            <textarea
              id={notesId}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={saveNotes}
              rows={4}
              placeholder={`Capture what you learn in the ${meta.label.toLowerCase()} step…`}
              className="flex w-full rounded border border-input bg-transparent px-3 py-2 text-sm text-foreground transition-[border-color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--ring)_30%,transparent)]"
            />
            <p className="mt-1 text-[11px] text-muted-foreground">
              {updateStep.isPending ? 'Saving…' : 'Saved automatically when you click away.'}
            </p>
          </div>
        </CardContent>
      </Card>
    </li>
  );
}
