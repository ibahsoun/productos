import type {
  BetaWave,
  Collaborator,
  DesignThinkingNote,
  Feature,
  Project,
  ProjectEnvironment,
  ProjectTodo,
} from '@prisma/client';

/**
 * Markdown import/export for a project brief (project.md / design.md).
 *
 * Export produces a self-contained summary the user can hand to a coding assistant
 * (Claude Code / Codex). Import parses the same shape back: `# Title`, the first
 * paragraph as description, `## Features` bullets and `## Todos` checkboxes; the whole
 * document is also kept verbatim as `project.brief` so nothing is lost round-tripping.
 */

export interface ParsedProjectMarkdown {
  name: string;
  description: string;
  features: { title: string; description?: string }[];
  todos: { title: string; done: boolean }[];
}

export function parseProjectMarkdown(markdown: string): ParsedProjectMarkdown {
  const lines = markdown.split(/\r?\n/);

  const heading = lines.find((l) => /^#\s+/.test(l));
  const name = (heading ? heading.replace(/^#\s+/, '') : lines[0] ?? 'Imported project')
    .trim()
    .slice(0, 120);

  // First non-empty, non-heading paragraph after the title → description.
  let description = '';
  for (const line of lines) {
    const t = line.trim();
    if (!t || /^#{1,6}\s/.test(t) || /^[-*]\s/.test(t) || /^```/.test(t)) continue;
    description = t.slice(0, 2000);
    break;
  }

  return {
    name: name || 'Imported project',
    description,
    features: bulletsUnder(lines, /feature/i).map(parseFeatureBullet),
    todos: bulletsUnder(lines, /todo|to-do|checklist/i).map(parseTodoBullet),
  };
}

/** Bullets (`- …` / `* …`) inside the section whose `##` heading matches `titleRe`. */
function bulletsUnder(lines: string[], titleRe: RegExp): string[] {
  const out: string[] = [];
  let inSection = false;
  for (const line of lines) {
    const headingMatch = line.match(/^#{2,6}\s+(.*)$/);
    if (headingMatch) {
      inSection = titleRe.test(headingMatch[1]);
      continue;
    }
    if (inSection) {
      const bullet = line.match(/^\s*[-*]\s+(.*)$/);
      if (bullet && bullet[1].trim()) out.push(bullet[1].trim());
    }
  }
  return out;
}

/** `[ ] title` / `[x] title` (checkbox already stripped of the leading `- `). */
function parseTodoBullet(text: string): { title: string; done: boolean } {
  const m = text.match(/^\[( |x|X)\]\s*(.*)$/);
  if (m) return { done: m[1].toLowerCase() === 'x', title: m[2].trim().slice(0, 300) };
  return { done: false, title: text.slice(0, 300) };
}

/** `**Title** — description`, `Title: description`, or a plain title. */
function parseFeatureBullet(text: string): { title: string; description?: string } {
  const bold = text.match(/^\*\*(.+?)\*\*\s*[—:-]?\s*(.*)$/);
  if (bold) return { title: bold[1].trim().slice(0, 200), description: bold[2].trim() || undefined };
  const colon = text.match(/^([^:—]{1,120})[:—]\s+(.*)$/);
  if (colon) return { title: colon[1].trim(), description: colon[2].trim() || undefined };
  return { title: text.slice(0, 200) };
}

// ---------------------------------------------------------------------------

interface ExportInput {
  project: Project;
  todos: ProjectTodo[];
  features: Feature[];
  environments: ProjectEnvironment[];
  collaborators: Collaborator[];
  waves: BetaWave[];
  designNotes: DesignThinkingNote[];
}

const ENV_LABEL: Record<string, string> = {
  testing: 'Testing',
  dev: 'DEV',
  uat: 'UAT',
  prod: 'PROD',
};

export function renderProjectMarkdown(input: ExportInput): string {
  const { project, todos, features, environments, collaborators, waves, designNotes } = input;
  const stageLabel =
    project.stage === 'released'
      ? `Released (v${Math.max(project.releaseVersion, 1)}.0.0)`
      : project.stage === 'alpha_testing'
        ? 'Alpha testing'
        : project.stage === 'beta_testing'
          ? 'Beta testing'
          : project.stage === 'gtm'
            ? 'Go-to-market'
            : 'Concept';

  const sections: string[] = [];

  sections.push(`# ${project.name}`, '', project.description, '');
  sections.push(
    '## Overview',
    '',
    `- **Stage:** ${stageLabel}`,
    `- **Status:** ${project.status}`,
    `- **Priority:** ${project.priority}`,
    `- **Progress:** ${project.progress}%`,
    `- **Timeline:** ${iso(project.startDate)} → ${iso(project.dueDate)}`,
    '',
  );

  if (features.length) {
    sections.push('## Features', '');
    for (const f of features) {
      const flags = [
        f.status,
        f.environment !== 'none' ? `in ${ENV_LABEL[f.environment] ?? f.environment}` : null,
        f.isAi ? `AI${f.aiMonthlyCost != null ? ` ~$${f.aiMonthlyCost}/mo` : ''}` : null,
        f.bundle ? `bundle: ${f.bundle}` : null,
      ]
        .filter(Boolean)
        .join(', ');
      sections.push(`- **${f.title}**${f.description ? ` — ${f.description}` : ''} _(${flags})_`);
    }
    sections.push('');
  }

  if (todos.length) {
    sections.push('## Todos', '');
    for (const t of todos) sections.push(`- [${t.done ? 'x' : ' '}] ${t.title}`);
    sections.push('');
  }

  if (environments.length) {
    sections.push('## Environments', '');
    for (const e of environments) {
      const cred = e.username ? ` (login: ${e.username}${e.password ? ` / ${e.password}` : ''})` : '';
      sections.push(`- **${ENV_LABEL[e.kind] ?? e.kind}:** ${e.url}${cred}${e.notes ? ` — ${e.notes}` : ''}`);
    }
    sections.push('');
  }

  if (designNotes.length) {
    sections.push('## Design thinking', '');
    for (const n of designNotes) {
      sections.push(`### ${capitalize(n.step)}${n.completed ? ' ✓' : ''}`, '', n.notes || '_No notes yet._', '');
    }
  }

  if (waves.length) {
    sections.push('## Deployment & beta waves', '');
    for (const w of waves) {
      sections.push(`- **${w.name}** — phase: ${w.phase}, status: ${w.status}, ${w.featureIds.length} feature(s)`);
    }
    sections.push('');
  }

  if (collaborators.length) {
    sections.push('## Collaborators', '');
    for (const c of collaborators) {
      const comp =
        c.compensation === 'equity'
          ? `equity${c.equityPercent != null ? ` ${c.equityPercent}%` : ''}`
          : c.compensation === 'volunteer'
            ? 'volunteer'
            : `${c.compensation}${c.stipendAmount != null ? ` $${c.stipendAmount}/mo` : ''}`;
      sections.push(`- ${c.name} (${c.role}) — ${comp}, ${c.status}`);
    }
    sections.push('');
  }

  // The original brief (if this project was itself imported) is preserved at the end.
  if (project.brief?.trim()) {
    sections.push('---', '', '## Original brief', '', project.brief.trim(), '');
  }

  return sections.join('\n');
}

function iso(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
