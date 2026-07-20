# Cursor Build Playbook — "ProductOS" (Vite + NestJS + Postgres)

A sequenced set of prompts to feed Claude in Cursor to build your project management SaaS as a **full-stack monorepo**:

```
ProductOS/
├─ client/              # React + Vite + TypeScript (the UI)
├─ server/              # NestJS + TypeScript (the API)
├─ packages/shared/     # types/enums shared by client + server
├─ docker-compose.yml   # local Postgres
└─ pnpm-workspace.yaml
```

Work through the prompts **top to bottom**. Each phase assumes the previous exists.

---

## How to use this file

1. **One prompt = one focused task.** Paste a single numbered prompt, let it finish, review, commit, then continue.
2. **Keep `design.md` + the `.cursor/rules` file in context.** Several prompts reference them with `@design.md`.
3. **Commit between every prompt:** `git add -A && git commit -m "phase X.Y"`. Your undo button.
4. **New Cursor chat per major module** (Phase 3 onward). Long chats degrade.
5. **In a monorepo, tell the agent which workspace to touch.** Every prompt says "work in `/client`" or "work in `/server`". If it edits the wrong side, stop it: *"Only modify files under /server. Revert the rest."*
6. **Run both apps while building:** `pnpm --filter server start:dev` and `pnpm --filter client dev`.

Replace `ProductOS` with your real app name everywhere.

---

## Stack (assumed in every prompt)

| Concern | Choice |
|---|---|
| Monorepo | pnpm workspaces (`client`, `server`, `packages/shared`) |
| Frontend | React + Vite + TypeScript |
| Routing | React Router |
| Styling | Tailwind CSS + shadcn/ui |
| Theme | custom ThemeProvider (class strategy + localStorage) — `next-themes` is Next-only, don't use it |
| Icons | lucide-react |
| Charts | Recharts |
| Drag & drop | dnd-kit |
| Client state | Zustand |
| Server cache / fetching | TanStack Query |
| HTTP client | axios with an auth interceptor |
| Forms + validation (client) | React Hook Form + Zod |
| Rich text (Docs) | Tiptap |
| Backend | NestJS |
| ORM | Prisma (alt: TypeORM) |
| DB | PostgreSQL via Docker Compose (local) → swap `DATABASE_URL` for a server DB |
| DTO validation (server) | class-validator + class-transformer |
| Auth | Passport JWT (access + refresh) + bcrypt |
| API docs | Swagger (`@nestjs/swagger`) |

---

# PHASE 0 — Foundation (monorepo, both apps, database)

### Prompt 0.1 — Scaffold the monorepo

```
You are setting up a full-stack SaaS app called "ProductOS" — a product & project management tool for software teams (Linear + Notion + Jira + Vercel vibe).

Read @design.md fully first; it is the source of truth for all visual decisions.

Create a pnpm-workspaces monorepo:

1. Root: pnpm-workspace.yaml with packages: client, server, packages/*. Root package.json with scripts to run client/server. .gitignore, .editorconfig, root README.

2. /client — React + Vite + TypeScript app:
   - Tailwind CSS configured to match design.md tokens.
   - shadcn/ui initialized (neutral base, CSS variables).
   - React Router set up with a placeholder home route.
   - Install: react-router-dom, lucide-react, recharts, @dnd-kit/core @dnd-kit/sortable, zustand, @tanstack/react-query, react-hook-form zod @hookform/resolvers, axios, date-fns.
   - Folder structure: src/app (router + providers), src/components/ui, src/components, src/features/<module>, src/lib, src/types, src/data (temporary mock data), src/store.

3. /server — NestJS + TypeScript app:
   - Standard Nest structure. Install Prisma (@prisma/client, prisma), @nestjs/config, @nestjs/swagger, class-validator, class-transformer.
   - prisma init (schema + .env with DATABASE_URL). Enable a /docs Swagger endpoint and a /health route.
   - CORS enabled for the client dev origin.

4. /packages/shared — a tiny TS package exporting shared types/enums (start empty, both apps depend on it).

5. /docker-compose.yml — a Postgres 16 service (db name productos, user/pass via env), with a named volume. Document `docker compose up -d` in the README and point server DATABASE_URL at it. Note in the README that to use a remote/server DB you just change DATABASE_URL.

Get both apps running (client dev server + nest start:dev) with no errors. Don't build any feature yet — placeholders only. Confirm both start.
```

### Prompt 0.2 — Project rules (high leverage — paste the .cursor/rules file I gave you, or run this)

```
Create `.cursor/rules/project.mdc` (alwaysApply) capturing our conventions:
- Monorepo layout: UI in /client, API in /server, shared types in /packages/shared. State which workspace owns what.
- "Always follow design.md for visual decisions (color, radius, shadow, spacing, type). Never hardcode colors — use theme tokens."
- Client: functional components, TypeScript, named exports, feature code under src/features/<module>, data access behind hooks in src/features/<module>/api so the mock impl can be swapped for the real API without touching components.
- Theme: every component supports light + dark via tokens; test both.
- Server: one Nest module per resource (controller + service + DTOs), validate all input with class-validator DTOs, document endpoints with Swagger decorators, never leak password hashes, use the Prisma service.
- Shared enums (status/priority/severity) live in /packages/shared and are imported by both sides — never duplicated.
- a11y: semantic HTML, keyboard nav, focus states, aria labels on icon buttons.
- Small composable files; flag before exceeding ~250 lines.
```

### Prompt 0.3 — Theme + design tokens (Vite)

```
Implement theming in /client based on @design.md. Do NOT use next-themes (it's Next-only).

- Map every color, radius, shadow, font, spacing value from design.md into tailwind.config + CSS variables in index.css, with full light AND dark palettes.
- Build a ThemeProvider (React context) that toggles a `dark` class on <html>, reads system preference, and persists choice to localStorage. Expose a useTheme() hook.
- Set the typography scale from design.md.
- Add a /styleguide route rendering buttons, badges, cards, inputs, and the type scale in both themes for visual verification. I'll delete it later.

Show me the styleguide.
```

---

# PHASE 1 — App Shell (client)

### Prompt 1.1 — Layout, sidebar, topbar, routing

```
Work in /client. Build the application shell per @design.md (minimalist, rounded cards, subtle shadows, generous spacing, glassmorphism accents).

- React Router layout route wrapping all app pages. Define routes (placeholder pages, heading only for now):
  / (Dashboard), /products, /projects, /tasks, /roadmaps, /bugs, /documents, /knowledge-base, /customers, /finance, /team, /assistant, /notifications, /settings
- Left sidebar: nav items with lucide icons, active highlight, collapsible icon-only mode, workspace switcher on top, user menu at bottom.
- Top bar: global search placeholder, "⌘K" hint, notifications bell, theme toggle, avatar.
- Responsive: sidebar becomes a drawer on mobile.

Placeholders only — no module content yet.
```

### Prompt 1.2 — Command palette + theme toggle

```
Work in /client. Add a global command palette (Cmd+K / Ctrl+K) using shadcn's command (cmdk), styled per @design.md.
- Opens from anywhere via shortcut. Groups: Navigation (jump to the 14 sections via React Router navigate), Actions (New Project/Task/Bug/Product — stubs), Theme (light/dark).
- Wire the topbar search + ⌘K hint to open it. Ensure theme toggle works and persists.
```

---

# PHASE 2 — Data Layer (mock-first, swappable to the NestJS API)

### Prompt 2.1 — Shared types + mock data + API abstraction

```
Set up the data model so we can build all UI before the API exists.

1. In /packages/shared: define TypeScript interfaces + enums for Product, Project, Task, RoadmapItem, Bug, Document, KnowledgeArticle, Customer, Transaction, TeamMember, Notification, Activity, AiConversation, AiMessage. Export shared enums: ProductStatus ('idea'|'development'|'testing'|'production'|'paused'), Priority ('low'|'medium'|'high'|'urgent'), TaskStatus ('todo'|'in_progress'|'review'|'done'), Severity ('critical'|'high'|'medium'|'low'). Match all fields from the original spec (Product has progress, members, revenue, healthScore, milestones; Task has labels, estimatedHours, etc.). Both client and server will import these.

2. In /client/src/data: realistic seed data — ~6 products, ~15 projects, ~60 tasks, ~20 bugs, customers, team, finance, notifications, roadmap items. Varied and believable.

3. In /client/src/lib: an axios instance (baseURL from VITE_API_URL env) with a request interceptor that attaches a JWT from storage, and a response interceptor for 401 handling (stub for now).

4. Per module, create data hooks in /client/src/features/<module>/api (useProducts, useProduct(id), useTasks, etc.) using TanStack Query. RIGHT NOW they resolve from the mock data with simulated latency. Keep signatures stable so I can later swap the body to call the axios API client without changing components.

Set up the TanStack Query + Theme + Router providers in src/app.
```

---

# PHASE 3 — Feature Modules (client)

> New Cursor chat per prompt. Keep `design.md` + rules in context. Each says "work in /client, only this module." React Router dynamic params use `:id`.

### Prompt 3.1 — Dashboard

```
Work in /client. Build the Dashboard (/) using the mock hooks and @design.md. Only dashboard files.
- KPI cards: Total Products, Active Projects, Tasks In Progress, Completed Tasks, Open Bugs, Monthly Revenue (label, big number, trend, icon).
- Recharts (themed for light+dark): Project Progress, Tasks Completed Over Time, Revenue Analytics.
- Widgets grid: Upcoming Deadlines, Recent Activity (timeline), Latest Bugs (severity dots), AI Recommendations, Priority Tasks.
- Loading skeletons + empty states. Fully responsive.
```

### Prompt 3.2 — Products + workspace

```
Work in /client. Build the Products module. Only products files. Mock data + @design.md.
- /products: grid (cards) ↔ list/table toggle. Card: logo, name, description, status badge (idea/development/testing/production/paused, distinct colors), progress bar %, member avatars, revenue, last updated.
- Click → /products/:id workspace with tabs: Overview, Projects, Tasks, Roadmap, Bugs, Documents, Analytics, Settings.
- Overview: health score (radial), progress bars, recent activity timeline, milestones, team members. Other tabs render filtered data or "coming soon" placeholders to wire later.
```

### Prompt 3.3 — Projects

```
Work in /client. Build the Projects module. Only projects files. Mock data + @design.md.
- /projects: card view ↔ table view. Fields: name, parent product, priority badge, status, due date, completion %, assignee avatars. Table sortable + filter by product/status/priority + search.
- Click → /projects/:id with overview, its tasks, team.
```

### Prompt 3.4 — Tasks (Kanban + List + Calendar, drag & drop)

```
Work in /client. Build the Tasks module — Linear/Jira flagship screen. Only tasks files. Mock data + @design.md. Make it polished.
- View switcher:
  1) Kanban: columns Todo / In Progress / Review / Done with dnd-kit drag-and-drop (reorder + move between columns, optimistic update, smooth animation).
  2) List: grouped by status, dense rows, inline priority/assignee/due.
  3) Calendar: month grid, tasks on due dates.
- Task card: title, priority (colored), labels, assignee avatar, due date, estimated hours, status.
- Click → detail side sheet, all fields editable (local state). "New Task" dialog (RHF + Zod). Filters: product, project, assignee, priority, label.
```

### Prompt 3.5 — Roadmaps

```
Work in /client. Build the Roadmaps module. Only roadmap files. Mock + @design.md.
- Timeline by quarters Q1–Q4. Item: feature name, product, priority badge, progress bar, release date. Premium milestone components (swimlanes per product or quarter columns). Filter by product/priority; click → detail panel.
```

### Prompt 3.6 — Bugs

```
Work in /client. Build Bug Tracking. Only bug files. Mock + @design.md.
- Table ↔ card toggle. Fields: title, severity, product, assigned to (avatar), status, created date.
- Severity colors: critical=red, high=orange, medium=yellow, low=blue (badges / left-border accent). Sort + filter by severity/product/status/assignee + search.
- Click → detail panel (description, status changer, severity, assignee, comments stub). "Report Bug" dialog (RHF + Zod).
```

### Prompt 3.7 — Documents & Knowledge Base

```
Work in /client. Build Documents (/documents) and Knowledge Base (/knowledge-base) — Notion-style, full dark mode. Only these files. @design.md.
- Left: folder tree with create folder/doc.
- Main: Tiptap rich editor (headings, bold/italic, lists, checkboxes, code blocks, quotes, dividers, images) with a clean toolbar / slash menu.
- Top: title, tags, category, search across docs. Attachments UI (refs in mock data).
- Knowledge Base: same editor as categorized articles with a searchable index landing page. Persist edits to local state for now.
```

### Prompt 3.8 — Customers (CRM)

```
Work in /client. Build the CRM module. Only CRM files. Mock + @design.md.
- /customers: cards ↔ table. Fields: name, company, email, phone, active projects, contract value, support plan badge, payment status badge (paid/pending/overdue colors). Search + filter.
- /customers/:id profile: header (name/company/contact/contract value); sections for active projects, payment history, support plan, activity timeline, notes.
```

### Prompt 3.9 — Finance

```
Work in /client. Build the Finance module. Only finance files. Mock + @design.md. Stripe-dashboard premium feel.
- KPI cards: Monthly Revenue, Expenses, Profit, Active Clients (each with trend).
- Recharts (themed): Revenue Trends (area), Expenses Breakdown (donut by category), Product Performance (bar per product). Recent transactions table. Date-range filter.
```

### Prompt 3.10 — Team

```
Work in /client. Build the Team module. Only team files. Mock + @design.md.
- Member cards: avatar, name, role, assigned tasks count, productivity score (ring/bar), online dot. Filter by role/online + search.
- Click → detail (their tasks, products, productivity chart). "Invite Member" dialog (UI only).
```

### Prompt 3.11 — AI Assistant

```
Work in /client. Build the AI Assistant (/assistant) — ChatGPT-style. Only assistant files. @design.md.
- Centered chat: message list (markdown, code blocks with copy), sticky composer (Enter send, Shift+Enter newline). Left rail: conversation history + New chat.
- Empty state with suggestion chips: generate tasks from a product idea, create a roadmap, generate user stories, write documentation, analyze project delays, suggest improvements, generate SQL & API structures.
- MOCK responses for now (fake streaming, templated by suggestion). Put the call behind a single sendMessage() function so I can later point it at the NestJS /assistant endpoint without touching the UI. Smooth typing animation.
```

### Prompt 3.12 — Notifications

```
Work in /client. Build the Notifications center (/notifications). Only notification files. Mock + @design.md.
- Category tabs: All, Tasks, Bugs, Team Activity, Deadlines, AI Suggestions. Each: category icon, title, body, relative time (date-fns), read/unread. Mark read / mark all / clear. Unread count drives the topbar bell. Group by Today / Earlier.
```

### Prompt 3.13 — Settings

```
Work in /client. Build Settings (/settings), tabbed. Only settings files. @design.md, RHF + Zod, toasts on save.
Tabs: Profile (name/email/avatar/bio), Workspace (name/logo), Products (manage statuses/defaults), Notifications (per-category + email/push toggles), Billing (plan card, usage, payment method UI, invoices table — mock), Integrations (connect cards — UI only), Security (password change, 2FA toggle, active sessions). Update local state for now.
```

---

# PHASE 4 — NestJS Backend + Wire-Up

Do this once the frontend feels right. Because client data access lives behind hooks, you swap hook bodies to hit the API and the UI barely changes.

### Prompt 4.1 — Prisma schema, migrations, seed

```
Work in /server. Design the database with Prisma against our /packages/shared types.
- Define models: User, Workspace, Product, Project, Task, RoadmapItem, Bug, Document, KnowledgeArticle, Customer, Transaction, TeamMember, Notification, Activity, AiConversation, AiMessage. Use Prisma enums mirroring the shared enums (ProductStatus, Priority, TaskStatus, Severity). Add relations (Task.projectId → Project, Project.productId → Product, etc.), timestamps, and a workspaceId on tenant-scoped models for multi-tenancy.
- Create a PrismaService (Nest module) and run the initial migration against the docker-compose Postgres.
- Write a seed script that loads data equivalent to the client mock data.
- Give me the exact commands to run (migrate, seed).
```

### Prompt 4.2 — Auth (NestJS JWT) + client wiring

```
Build authentication. /server: an Auth module with register + login + refresh + me endpoints. bcrypt password hashing. Passport JWT strategy issuing short-lived access tokens + refresh tokens. A JwtAuthGuard applied globally (with a @Public() decorator for open routes). Never return password hashes. Document with Swagger.
/client: sign-in and sign-up pages styled per @design.md. Store the access token, attach it via the axios interceptor, refresh on 401, and a route guard that redirects unauthenticated users to /sign-in. Wire the topbar user menu logout.
Give me setup steps + the JWT secret env vars.
```

### Prompt 4.3 — Build one resource end-to-end (Products)

```
Wire the Products module end-to-end.
/server: a Products Nest module — controller (REST: list, get, create, update, delete, all workspace-scoped + guarded), service using PrismaService, DTOs validated with class-validator, Swagger docs. Reuse shared types/enums.
/client: replace the mock bodies in src/features/products/api hooks with real axios calls to these endpoints via TanStack Query (cache invalidation + optimistic updates where sensible). Keep hook signatures identical so components don't change.
Confirm the Products list + workspace work against the real DB.
```

```
(Repeat Prompt 4.3, one module per prompt, for: Projects, Tasks, Roadmaps, Bugs, Documents, KnowledgeBase, Customers, Finance/Transactions, Team, Notifications. Commit between each. For Tasks, include an endpoint to update status/order so the Kanban drag persists.)
```

### Prompt 4.4 — Real AI Assistant (optional)

```
/server: an Assistant Nest module with a POST /assistant/chat endpoint that calls the Anthropic Messages API (key from server env, never exposed to the client) and streams the reply via SSE. Persist AiConversation/AiMessage via Prisma. Per suggestion chip, send a tailored system prompt (e.g. "generate tasks from this product idea" returns a structured task list).
/client: point sendMessage() at this endpoint, consume the SSE stream into the existing typing animation, and load/save conversation history.
```

---

# PHASE 5 — Polish & Ship

### Prompt 5.1 — States
```
Work in /client. Audit every module for missing skeleton loaders, empty states (icon + message + primary action), and error states with retry, all on-brand per @design.md. Add states only; don't refactor working logic.
```

### Prompt 5.2 — Motion
```
Work in /client. Add tasteful motion per @design.md: section fade+slide on mount, card hover lifts, smooth tab/sidebar transitions, animated KPI counters, polished Kanban drag. Respect prefers-reduced-motion.
```

### Prompt 5.3 — Responsive & a11y
```
Work in /client. Full responsive + accessibility pass across all modules: fix layout breaks (sidebar drawer, tables→cards on mobile, chart resizing), keyboard nav, visible focus rings, aria labels, contrast in both themes. Report changes.
```

### Prompt 5.4 — Build, dockerize, deploy
```
Prepare for production.
- /client: production build; a Dockerfile serving the static build via nginx, with VITE_API_URL injected at build/runtime.
- /server: production build; a Dockerfile; run prisma migrate deploy on start.
- A docker-compose.prod.yml wiring client + server + Postgres (or external DATABASE_URL), with all required env vars documented in .env.example.
- Give me step-by-step deploy instructions for a VPS/server (or Render/Railway as an alternative), including how to point DATABASE_URL at a managed/remote Postgres and how to set CORS + the API URL.
```

---

## Quick reference

| Layer | Prompts |
|---|---|
| Monorepo + Vite client + Nest server + Postgres + rules + theme | 0.1 – 0.3 |
| Shell / sidebar / ⌘K | 1.1 – 1.2 |
| Shared types + mock data + API abstraction | 2.1 |
| Dashboard → Settings (13 modules) | 3.1 – 3.13 |
| Prisma schema, Auth, per-resource API + wiring, AI | 4.1 – 4.4 |
| States, motion, responsive/a11y, dockerize & deploy | 5.1 – 5.4 |

**Tip:** if a prompt produces too much at once, split it (e.g. "build only the Kanban view first", or "create only the Products controller + service, no DTOs yet").

**TypeORM instead of Prisma?** Replace Prompt 4.1: ask for TypeORM entities + DataSource config + a Nest TypeOrmModule, migrations, and a seed — everything else is unchanged.
