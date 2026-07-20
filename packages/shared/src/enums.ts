/**
 * Domain enums — the single source of truth for these string values.
 *
 * These EXACTLY match the badge variant names and CSS token names used in the client
 * (src/components/ui/badge.tsx, the styleguide DomainColors section, index.css). The
 * Prisma schema must mirror these same strings. Never introduce a spelling variant
 * (e.g. always 'in_progress', never 'in-progress').
 *
 * Each type is derived from its `as const` value list so the values and the type can
 * never drift apart.
 */

export const PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;
export type Priority = (typeof PRIORITIES)[number];

export const TASK_STATUSES = ['todo', 'in_progress', 'review', 'done'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const SEVERITIES = ['critical', 'high', 'medium', 'low'] as const;
export type Severity = (typeof SEVERITIES)[number];

export const PAYMENT_STATUSES = ['paid', 'pending', 'overdue'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

/* ---- Secondary enums (still single-sourced here) ---- */

export const PROJECT_STATUSES = [
  'planning',
  'active',
  'on_hold',
  'completed',
] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const BUG_STATUSES = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type BugStatus = (typeof BUG_STATUSES)[number];

export const ROADMAP_STATUSES = ['planned', 'in_progress', 'shipped'] as const;
export type RoadmapStatus = (typeof ROADMAP_STATUSES)[number];

export const TRANSACTION_TYPES = ['income', 'expense'] as const;
export type TransactionType = (typeof TRANSACTION_TYPES)[number];

export const NOTIFICATION_TYPES = [
  'mention',
  'assignment',
  'comment',
  'bug',
  'deadline',
  'system',
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const ACTIVITY_TYPES = [
  'commit',
  'task',
  'bug',
  'member',
  'comment',
  'release',
] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];

export const MEMBER_STATUSES = ['online', 'away', 'offline'] as const;
export type MemberStatus = (typeof MEMBER_STATUSES)[number];

/* ---- Product-development lifecycle enums ---- */

/**
 * The project lifecycle: Concept → Alpha testing → Beta testing → Go-to-market →
 * Released. A released project also carries a `releaseVersion` (1, 2, 3…) rendered
 * as "Release v1.0.0", "Release v2.0.0", …
 */
export const PROJECT_STAGES = [
  'concept',
  'alpha_testing',
  'beta_testing',
  'gtm',
  'released',
] as const;
export type ProjectStage = (typeof PROJECT_STAGES)[number];

/** Feature pipeline: suggested → validated → in_testing → shipped. */
export const FEATURE_STATUSES = ['suggested', 'validated', 'in_testing', 'shipped'] as const;
export type FeatureStatus = (typeof FEATURE_STATUSES)[number];

/** Where a feature idea came from. */
export const FEATURE_SOURCES = ['manual', 'chatbot', 'ai', 'beta_feedback'] as const;
export type FeatureSource = (typeof FEATURE_SOURCES)[number];

/** The furthest environment a feature has been promoted to. */
export const FEATURE_ENVIRONMENTS = ['none', 'dev', 'uat', 'prod'] as const;
export type FeatureEnvironment = (typeof FEATURE_ENVIRONMENTS)[number];

/** Deployable environments a project exposes (each with URL + optional credentials). */
export const ENVIRONMENT_KINDS = ['testing', 'dev', 'uat', 'prod'] as const;
export type EnvironmentKind = (typeof ENVIRONMENT_KINDS)[number];

export const COLLABORATOR_ROLES = ['dev', 'pm', 'qa', 'marketing', 'beta_tester'] as const;
export type CollaboratorRole = (typeof COLLABORATOR_ROLES)[number];

export const COMPENSATION_TYPES = ['equity', 'contract', 'stipend', 'volunteer'] as const;
export type CompensationType = (typeof COMPENSATION_TYPES)[number];

export const COLLABORATOR_STATUSES = ['invited', 'active', 'declined'] as const;
export type CollaboratorStatus = (typeof COLLABORATOR_STATUSES)[number];

/** Deployment rollout phases: alpha testers → beta testers → pilot release → launch. */
export const DEPLOYMENT_PHASES = ['alpha', 'beta', 'pilot', 'launch'] as const;
export type DeploymentPhase = (typeof DEPLOYMENT_PHASES)[number];

/* ---- Marketing & growth ---- */

/** What kind of marketing effort an item is. */
export const MARKETING_KINDS = [
  'influencer',
  'organization',
  'content',
  'ads',
  'event',
  'referral',
  'early_bird',
  'other',
] as const;
export type MarketingKind = (typeof MARKETING_KINDS)[number];

export const MARKETING_STATUSES = ['idea', 'contacted', 'agreed', 'live', 'done'] as const;
export type MarketingStatus = (typeof MARKETING_STATUSES)[number];

/** Monthly finance entry types: money in from investors, earned revenue, or spend. */
export const FINANCE_KINDS = ['investment', 'revenue', 'expense'] as const;
export type FinanceKind = (typeof FINANCE_KINDS)[number];

/** What an organization-level (or project) meeting was about. */
export const MEETING_TOPICS = [
  'vision',
  'finance',
  'marketing',
  'product',
  'operations',
  'other',
] as const;
export type MeetingTopic = (typeof MEETING_TOPICS)[number];

/** Who a meeting was with. */
export const MEETING_AUDIENCES = [
  'cofounders',
  'marketing',
  'dev_team',
  'investors',
  'customers',
  'other',
] as const;
export type MeetingAudience = (typeof MEETING_AUDIENCES)[number];

export const WAVE_STATUSES = ['planned', 'active', 'completed'] as const;
export type WaveStatus = (typeof WAVE_STATUSES)[number];

/** The five design-thinking steps for finding/validating a product idea. */
export const DESIGN_THINKING_STEPS = [
  'empathize',
  'define',
  'ideate',
  'prototype',
  'test',
] as const;
export type DesignThinkingStep = (typeof DESIGN_THINKING_STEPS)[number];

export const CUSTOMER_PLANS = ['free', 'pro', 'business', 'enterprise'] as const;
export type CustomerPlan = (typeof CUSTOMER_PLANS)[number];
