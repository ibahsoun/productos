/**
 * Domain entity interfaces shared by the client and the server.
 *
 * Conventions:
 * - IDs are stable strings (e.g. "prod_1", "task_42").
 * - Timestamps are ISO-8601 strings (JSON-friendly, identical on both sides).
 * - Relationships are by id (e.g. task.projectId → project.id) so detail routes
 *   and cross-module links resolve without embedding whole objects.
 */
import type {
  ActivityType,
  BugStatus,
  CollaboratorRole,
  CollaboratorStatus,
  CompensationType,
  CustomerPlan,
  DeploymentPhase,
  DesignThinkingStep,
  EnvironmentKind,
  FeatureEnvironment,
  FeatureSource,
  FeatureStatus,
  FinanceKind,
  MarketingKind,
  MarketingStatus,
  MeetingAudience,
  MeetingTopic,
  MemberStatus,
  NotificationType,
  PaymentStatus,
  Priority,
  ProjectStage,
  ProjectStatus,
  RoadmapStatus,
  Severity,
  TaskStatus,
  TransactionType,
  WaveStatus,
} from './enums';

export interface Project {
  id: string;
  name: string;
  description: string;
  status: ProjectStatus;
  priority: Priority;
  progress: number;
  /** Lifecycle: concept → beta_validation → released (see `releaseVersion`). */
  stage: ProjectStage;
  /** 0 while unreleased; 1, 2, 3… once released (rendered "Release v2"). */
  releaseVersion: number;
  /** Markdown brief (project.md / design.md) — round-trips via import/export. */
  brief?: string;
  leadId: string;
  memberIds: string[];
  startDate: string;
  dueDate: string;
  createdAt: string;
  updatedAt: string;
}

/** A lightweight per-project checklist item (separate from full Tasks). */
export interface ProjectTodo {
  id: string;
  projectId: string;
  title: string;
  done: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

/** A deployed environment for a project: testing link, DEV, UAT, PROD. */
export interface ProjectEnvironment {
  id: string;
  projectId: string;
  kind: EnvironmentKind;
  url: string;
  /** Demo/test account for this environment (optional). */
  username?: string;
  password?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

/** A product feature moving through suggested → validated → in_testing → shipped. */
export interface Feature {
  id: string;
  projectId: string;
  title: string;
  description?: string;
  status: FeatureStatus;
  source: FeatureSource;
  /** Furthest environment the feature is available in. */
  environment: FeatureEnvironment;
  /** True when the feature is AI-powered (has a running model cost). */
  isAi: boolean;
  /** Estimated monthly cost (whole currency units) when `isAi` — bundle-pricing input. */
  aiMonthlyCost?: number;
  /** Optional bundle/plan tag (e.g. "Free", "Pro") for packaging offers. */
  bundle?: string;
  /** Release this feature targets (e.g. "v1.0.0") — keeps versions from overloading. */
  targetVersion?: string;
  order: number;
  createdAt: string;
  updatedAt: string;
}

/** A competitor tracked for research: their pricing and feature list, for comparison. */
export interface Competitor {
  id: string;
  projectId: string;
  name: string;
  website?: string;
  /** Free-form pricing summary, e.g. "Free / Pro $12/mo / Team $49/mo". */
  pricing?: string;
  /** Their notable features, for the comparison matrix. */
  features: string[];
  strengths?: string;
  weaknesses?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * One marketing effort: collaborations (influencers, organizations, content, ads,
 * events) or growth offers (referral programs, early-bird deals like "first 50 users").
 */
export interface MarketingItem {
  id: string;
  projectId: string;
  title: string;
  kind: MarketingKind;
  /** Who it's with (creator handle, org name…). */
  partner?: string;
  status: MarketingStatus;
  /** Planned budget in whole currency units. */
  budget?: number;
  link?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

/** One monthly finance line for a project: an investment, revenue, or expense. */
export interface FinanceEntry {
  id: string;
  projectId: string;
  /** Calendar month, "YYYY-MM" (e.g. "2026-07"). */
  month: string;
  kind: FinanceKind;
  /** e.g. "Angel round", "Subscriptions", "Hosting". */
  category?: string;
  description?: string;
  /** Whole currency units; positive magnitude — `kind` carries the direction. */
  amount: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Notes from a meeting — with marketing, co-founders, or any member. Belongs to a
 * project, or to the whole organization (Shared Space) when `projectId` is absent.
 */
export interface MeetingNote {
  id: string;
  /** Absent for organization-level (Shared Space) general meetings. */
  projectId?: string;
  title: string;
  audience: MeetingAudience;
  /** What it was about: vision, finance, marketing… */
  topic: MeetingTopic;
  /** Free-form attendee names. */
  attendees: string[];
  date: string;
  /** Markdown body. */
  content: string;
  createdAt: string;
  updatedAt: string;
}

/** Someone invited to help build the product, with their compensation terms. */
export interface Collaborator {
  id: string;
  projectId: string;
  name: string;
  email: string;
  role: CollaboratorRole;
  compensation: CompensationType;
  /** Percent equity when compensation = equity. */
  equityPercent?: number;
  /** Monthly amount (whole currency units) when compensation = contract/stipend. */
  stipendAmount?: number;
  notes?: string;
  status: CollaboratorStatus;
  /** Share `/invite/<token>` for the person to accept. */
  inviteToken: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * A rollout wave within the deployment steps (beta testers → pilot → launch).
 * Each beta wave hands testers a small batch (~5) of core features and collects
 * feedback through a public link `/feedback/<feedbackToken>`.
 */
export interface BetaWave {
  id: string;
  projectId: string;
  name: string;
  phase: DeploymentPhase;
  status: WaveStatus;
  /** Features under test in this wave (aim for ≤ 5 per wave). */
  featureIds: string[];
  notes?: string;
  feedbackToken: string;
  order: number;
  createdAt: string;
  updatedAt: string;
}

/** One beta tester's feedback on one feature of a wave. */
export interface FeedbackEntry {
  id: string;
  waveId: string;
  featureId: string;
  testerName?: string;
  /** 1–5. */
  rating?: number;
  comment: string;
  createdAt: string;
}

/** Notes + completion for one design-thinking step of a project. */
export interface DesignThinkingNote {
  id: string;
  projectId: string;
  step: DesignThinkingStep;
  notes: string;
  completed: boolean;
  updatedAt: string;
}

export interface Task {
  id: string;
  /** Human-facing key, e.g. "NB-42". */
  key: string;
  projectId: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: Priority;
  assigneeId?: string;
  reporterId?: string;
  labels: string[];
  estimatedHours?: number;
  loggedHours?: number;
  dueDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RoadmapItem {
  id: string;
  title: string;
  description?: string;
  status: RoadmapStatus;
  /** e.g. "Q3 2024". */
  quarter: string;
  startDate: string;
  endDate: string;
  progress: number;
  createdAt: string;
  updatedAt: string;
}

export interface Bug {
  id: string;
  /** Human-facing key, e.g. "BUG-882". */
  key: string;
  projectId?: string;
  title: string;
  description?: string;
  severity: Severity;
  status: BugStatus;
  priority: Priority;
  reporterId?: string;
  assigneeId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Document {
  id: string;
  title: string;
  excerpt: string;
  content?: string;
  authorId: string;
  projectId?: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface KnowledgeArticle {
  id: string;
  title: string;
  category: string;
  excerpt: string;
  content?: string;
  authorId: string;
  tags: string[];
  views: number;
  createdAt: string;
  updatedAt: string;
}

export interface Customer {
  id: string;
  /** Company / account name. */
  name: string;
  contactName: string;
  email: string;
  plan: CustomerPlan;
  /** Monthly recurring revenue in whole currency units. */
  mrr: number;
  paymentStatus: PaymentStatus;
  since: string;
  createdAt: string;
  updatedAt: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  category: string;
  description: string;
  /** Positive magnitude; `type` carries the direction. */
  amount: number;
  customerId?: string;
  date: string;
  createdAt: string;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: string;
  status: MemberStatus;
  avatarUrl?: string;
  joinedAt: string;
}

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  actorId?: string;
  entityType?: string;
  entityId?: string;
  createdAt: string;
}

export interface Activity {
  id: string;
  type: ActivityType;
  actorId: string;
  /** Rendered summary, e.g. "pushed 12 commits to nexus-core". */
  summary: string;
  entityType?: string;
  entityId?: string;
  createdAt: string;
}

export interface AiConversation {
  id: string;
  title: string;
  lastMessageAt: string;
  messageCount: number;
  createdAt: string;
}

export interface AiMessage {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}
