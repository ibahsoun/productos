import {
  Database,
  FileText,
  Lightbulb,
  ListChecks,
  Map as MapIcon,
  TrendingDown,
  Users,
  type LucideIcon,
} from 'lucide-react';

/** The empty-state suggestion chips. `prompt` is the message sent on click. */
export interface Suggestion {
  id: string;
  label: string;
  icon: LucideIcon;
  prompt: string;
}

export const SUGGESTIONS: Suggestion[] = [
  {
    id: 'tasks',
    label: 'Generate tasks',
    icon: ListChecks,
    prompt: 'Generate tasks from a product idea: a collaborative analytics dashboard.',
  },
  {
    id: 'roadmap',
    label: 'Create a roadmap',
    icon: MapIcon,
    prompt: 'Create a roadmap for the next four quarters.',
  },
  {
    id: 'stories',
    label: 'User stories',
    icon: Users,
    prompt: 'Generate user stories for the onboarding flow.',
  },
  {
    id: 'docs',
    label: 'Write documentation',
    icon: FileText,
    prompt: 'Write documentation for the authentication module.',
  },
  {
    id: 'delays',
    label: 'Analyze delays',
    icon: TrendingDown,
    prompt: 'Analyze project delays in the current sprint.',
  },
  {
    id: 'improvements',
    label: 'Suggest improvements',
    icon: Lightbulb,
    prompt: 'Suggest improvements to our release process.',
  },
  {
    id: 'sqlapi',
    label: 'SQL & API',
    icon: Database,
    prompt: 'Generate the SQL schema and API structure for a tasks service.',
  },
];

/** A short conversation title derived from the first user message. */
export function titleFor(content: string): string {
  const trimmed = content.trim().replace(/\s+/g, ' ');
  return trimmed.length > 40 ? `${trimmed.slice(0, 40)}…` : trimmed || 'New conversation';
}
