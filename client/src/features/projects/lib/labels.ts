import type { Priority, ProjectStage, ProjectStatus } from '@productos/shared';

/** Sort weights (ascending = low → urgent / planning → completed). */
export const PRIORITY_ORDER: Record<Priority, number> = {
  low: 0,
  medium: 1,
  high: 2,
  urgent: 3,
};

export const PROJECT_STATUS_ORDER: Record<ProjectStatus, number> = {
  planning: 0,
  active: 1,
  on_hold: 2,
  completed: 3,
};

/** "in_progress" → "In progress". */
export function humanize(value: string): string {
  const spaced = value.replace(/_/g, ' ');
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/** Lifecycle label; pass `releaseVersion` to render "Release v2.0.0" for released projects. */
export function stageLabel(stage: ProjectStage, releaseVersion?: number): string {
  if (stage === 'concept') return 'Concept';
  if (stage === 'alpha_testing') return 'Alpha testing';
  if (stage === 'beta_testing') return 'Beta testing';
  if (stage === 'gtm') return 'Go-to-market';
  return releaseVersion && releaseVersion > 0 ? `Release v${releaseVersion}.0.0` : 'Released';
}
