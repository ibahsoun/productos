import { Check, ChevronRight, Loader2, Rocket } from 'lucide-react';
import type { Project, ProjectStage } from '@productos/shared';
import { PROJECT_STAGES } from '@productos/shared';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { useUpdateProject } from '../api/useProjects';
import { stageLabel } from '../lib/labels';

const STAGE_INDEX: Record<ProjectStage, number> = {
  concept: 0,
  alpha_testing: 1,
  beta_testing: 2,
  gtm: 3,
  released: 4,
};

/** The stage that follows each unreleased stage. */
const NEXT_STAGE: Partial<Record<ProjectStage, ProjectStage>> = {
  concept: 'alpha_testing',
  alpha_testing: 'beta_testing',
  beta_testing: 'gtm',
  gtm: 'released',
};

/**
 * The project lifecycle: Concept → Alpha testing → Beta testing → Go-to-market →
 * Release v1.0.0 → v2.0.0… One click advances (each release bumps the version).
 */
export function StageStepper({ project }: { project: Project }) {
  const updateProject = useUpdateProject();
  const current = STAGE_INDEX[project.stage];

  const advance = () => {
    const next = NEXT_STAGE[project.stage];
    const patch = next
      ? next === 'released'
        ? { stage: next, releaseVersion: 1 }
        : { stage: next }
      : { releaseVersion: project.releaseVersion + 1 };
    updateProject.mutate({ id: project.id, patch });
  };

  const nextLabel =
    project.stage === 'concept'
      ? 'Start alpha testing'
      : project.stage === 'alpha_testing'
        ? 'Start beta testing'
        : project.stage === 'beta_testing'
          ? 'Start go-to-market'
          : project.stage === 'gtm'
            ? 'Release v1.0.0'
            : `Release v${project.releaseVersion + 1}.0.0`;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3">
      <ol className="flex flex-wrap items-center gap-1.5" aria-label="Project lifecycle">
        {PROJECT_STAGES.map((stage, i) => {
          const done = i < current;
          const active = i === current;
          return (
            <li key={stage} className="flex items-center gap-1.5">
              {i > 0 && <ChevronRight className="size-3.5 text-muted-foreground/50" aria-hidden />}
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium',
                  active
                    ? 'bg-primary/10 text-primary ring-1 ring-inset ring-primary/30'
                    : done
                      ? 'text-foreground'
                      : 'text-muted-foreground',
                )}
                aria-current={active ? 'step' : undefined}
              >
                {done ? (
                  <Check className="size-3.5" aria-hidden />
                ) : (
                  <span
                    className={cn(
                      'size-1.5 rounded-full',
                      active ? 'bg-primary' : 'bg-muted-foreground/40',
                    )}
                    aria-hidden
                  />
                )}
                {stage === 'released'
                  ? stageLabel('released', project.releaseVersion)
                  : stageLabel(stage)}
              </span>
            </li>
          );
        })}
      </ol>
      <Button size="sm" variant="secondary" onClick={advance} disabled={updateProject.isPending}>
        {updateProject.isPending ? <Loader2 className="animate-spin" /> : <Rocket />}
        {nextLabel}
      </Button>
    </div>
  );
}
