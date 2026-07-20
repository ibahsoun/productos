# DESIGN.md — ProductOS Design System

> Canonical design system for the build. Based on the **Kinetic Forge** Stitch system
> (dark-first, electric-indigo, glassmorphic), reconciled for shadcn/ui and extended with
> the light scheme + domain colors the app needs.
>
> **Rules for the agent:**
> - These tokens are the source of truth. Where any prose description elsewhere conflicts with the hex values here, **the hex values win.**
> - Never hardcode a color in a component. Use the CSS variables / Tailwind tokens defined below.
> - Every component supports light **and** dark mode.
> - Derived/added values (light scheme, domain colors, chart palette) are marked. Tune them in `/styleguide`.

---

## 1. Theme CSS variables (paste into `client/src/index.css`)

Dark is the default brand experience; light is provided for parity. shadcn/ui reads these names directly.

```css
:root {
  /* ---- Light scheme (DERIVED from the indigo brand — Stitch shipped only dark) ---- */
  --background: #ffffff;
  --foreground: #0b1220;
  --card: #ffffff;
  --card-foreground: #0b1220;
  --popover: #ffffff;
  --popover-foreground: #0b1220;
  --primary: #494bd6;          /* saturated indigo for solid actions */
  --primary-foreground: #ffffff;
  --secondary: #eceef6;
  --secondary-foreground: #2f2ebe;
  --muted: #f4f5f7;
  --muted-foreground: #5b6472;
  --accent: #f0f1f6;           /* hover surface */
  --accent-foreground: #0b1220;
  --destructive: #ba1a1a;
  --destructive-foreground: #ffffff;
  --warning: #b45309;          /* amber/tertiary */
  --success: #047857;          /* green */
  --border: #e4e7ec;
  --input: #e4e7ec;
  --ring: #494bd6;

  /* glass + AI glow */
  --glass-bg: rgba(255,255,255,0.7);
  --glass-border: rgba(11,18,32,0.08);
  --ai-glow: rgba(73,75,214,0.12);

  --radius: 0.5rem;            /* shadcn base radius */
}

.dark {
  /* ---- Kinetic Forge dark scheme (canonical Stitch tokens) ---- */
  --background: #051424;       /* surface / background */
  --foreground: #d4e4fa;       /* on-surface */
  --card: #0d1c2d;             /* surface-container-low */
  --card-foreground: #d4e4fa;
  --popover: #122131;          /* surface-container (glass applied in component) */
  --popover-foreground: #d4e4fa;
  --primary: #c0c1ff;          /* M3 dark primary (light-lavender fill, dark text) */
  --primary-foreground: #1000a9;
  --secondary: #3f465c;        /* secondary-container */
  --secondary-foreground: #adb4ce;
  --muted: #122131;            /* surface-container */
  --muted-foreground: #908fa0; /* outline */
  --accent: #1c2b3c;           /* surface-container-high (hover surface) */
  --accent-foreground: #d4e4fa;
  --destructive: #93000a;      /* error-container */
  --destructive-foreground: #ffdad6;
  --warning: #ffb783;          /* tertiary */
  --success: #5be0a0;          /* DERIVED green */
  --border: #273647;           /* surface-container-highest */
  --input: #273647;
  --ring: #c0c1ff;

  --glass-bg: rgba(18,33,49,0.7);
  --glass-border: rgba(212,228,250,0.10);
  --ai-glow: rgba(192,193,255,0.13);
}
```

> **Alt dark base:** the Kinetic Forge prose suggested a darker slate (`#020617` bg / `#0F172A` surfaces / `#1E293B` borders). If you prefer that look, swap `--background`, `--card`/`--popover`, and `--border` accordingly — everything else stays.
>
> **Primary button note:** the dark `--primary` here is the M3 tonal style (light-lavender fill, deep-indigo text). The Stitch prose alternatively described a *solid indigo fill + white text* — if you want that, set dark `--primary: #5b5bf0; --primary-foreground: #ffffff;`. Verify contrast in `/styleguide`.

Tailwind: map these variables in `tailwind.config` (e.g. `background: 'hsl(var(--background))'` style or direct `var()` refs per your shadcn init). shadcn's `init` wires most of this; just point it at these variable names.

---

## 2. Domain / semantic colors (ADDED — not in the Stitch files)

Each is a **background + text** pair tuned for legibility (low-saturation bg, high-saturation text), per the Stitch chip guidance.

### Product status
| Status | Dark bg / text | Light bg / text |
|---|---|---|
| idea | `rgba(144,143,160,.16)` / `#c7c4d7` | `#eef1f6` / `#5b6472` |
| development | `rgba(128,131,255,.18)` / `#c0c1ff` | `#e7e7ff` / `#494bd6` |
| testing | `rgba(255,183,131,.18)` / `#ffb783` | `#fdeede` / `#a54c08` |
| production | `rgba(91,224,160,.18)` / `#5be0a0` | `#e6f7ef` / `#047857` |
| paused | `rgba(144,143,160,.12)` / `#908fa0` | `#f4f5f7` / `#69707e` |

### Task status (ADDED — §2 originally defined none; mirrors the Product-status hues)
| Status | Dark bg / text | Light bg / text |
|---|---|---|
| todo | `rgba(144,143,160,.16)` / `#c7c4d7` | `#eef1f6` / `#5b6472` |
| in_progress | `rgba(128,131,255,.18)` / `#c0c1ff` | `#e7e7ff` / `#494bd6` |
| review | `rgba(255,183,131,.18)` / `#ffb783` | `#fdeede` / `#a54c08` |
| done | `rgba(91,224,160,.18)` / `#5be0a0` | `#e6f7ef` / `#047857` |

> Tokens: `--task-todo-*`, `--task-inprogress-*`, `--task-review-*`, `--task-done-*` (bg + fg) in `index.css`. Rendered by `TaskStatusBadge` in the shared `status-badge` component — same precedent as Project status (3.3).

### Roadmap status (ADDED — §2 originally defined none; mirrors the Product-status hues)
| Status | Dark bg / text | Light bg / text |
|---|---|---|
| planned | `rgba(144,143,160,.16)` / `#c7c4d7` | `#eef1f6` / `#5b6472` |
| in_progress | `rgba(128,131,255,.18)` / `#c0c1ff` | `#e7e7ff` / `#494bd6` |
| shipped | `rgba(91,224,160,.18)` / `#5be0a0` | `#e6f7ef` / `#047857` |

> Tokens: `--roadmap-planned-*`, `--roadmap-inprogress-*`, `--roadmap-shipped-*` (bg + fg) in `index.css`. Rendered by `RoadmapStatusBadge` in the shared `status-badge` component — same precedent as Project/Task status.

> **A11y (5.3):** the **light** text values below were darkened so badge text clears WCAG AA
> (≥4.5:1) on the low-saturation §2 pill backgrounds — the originals (e.g. severity medium
> `#ca8a04` → 2.5:1, high `#ea580c` → 2.9:1) failed. Dark values were already AA and are unchanged.
> Status-pill fg tweaks (light): testing/review/on_hold `#b45309`→`#a54c08`, paused `#6b7280`→`#69707e`.

### Priority
| Priority | Dark text | Light text |
|---|---|---|
| low | `#8fb8ff` | `#225cdb` |
| medium | `#ffd27a` | `#a54c08` |
| high | `#ff9d5c` | `#b43c0b` |
| urgent | `#ffb4ab` | `#c02121` |

### Severity (FIXED hue mapping; light text darkened for AA — 5.3)
| Severity | Color | Dark text | Light text |
|---|---|---|---|
| critical | red | `#ffb4ab` | `#c02121` |
| high | orange | `#ffb783` | `#af4209` |
| medium | yellow | `#ffd27a` | `#895e03` |
| low | blue | `#8fb8ff` | `#225cdb` |

### Payment status (CRM)
| Status | Dark text | Light text |
|---|---|---|
| paid | `#5be0a0` | `#047454` |
| pending | `#ffd27a` | `#a54c08` |
| overdue | `#ffb4ab` | `#c02121` |

### Chart palette (Recharts — ADDED)
Ordered, harmonious in both modes:
`#8083ff` (indigo) · `#c0c1ff` (lavender) · `#5be0a0` (teal-green) · `#ffb783` (amber) · `#7fb0ff` (blue) · `#b07cff` (violet) · `#ff9ecb` (rose)

---

## 3. Typography

Fonts: **Inter** (display + body), **Geist** (labels), **JetBrains Mono** (code/metadata). Load all three.

| Style | Font | Size / line | Weight | Tracking | Notes |
|---|---|---|---|---|---|
| display-lg | Inter | 48 / 56 | 700 | -0.02em | → 24px on mobile |
| headline-lg | Inter | 32 / 40 | 600 | -0.02em | → 24px on mobile |
| headline-md | Inter | 24 / 32 | 600 | -0.01em | |
| body-lg | Inter | 16 / 24 | 400 | | |
| body-md | Inter | 14 / 20 | 400 | | default body |
| label-md | Geist | 12 / 16 | 500 | 0.02em | **UPPERCASE** for status/secondary labels |
| mono-sm | JetBrains Mono | 12 / 18 | 400 | | IDs, shortcuts, tabular data |

Tight tracking on large display type for the "locked-in" OS look.

---

## 4. Shape / radius

| Token | Value | Used for |
|---|---|---|
| sm | 0.25rem (4px) | checkboxes, tiny controls |
| DEFAULT | 0.5rem (8px) | **buttons, inputs, form fields** |
| md | 0.75rem (12px) | nested cards |
| lg | 1rem (16px) | **cards, widgets, content panels** |
| xl | 1.5rem (24px) | modals, large surfaces |
| full | 9999px | **status pills, avatars** |

Buttons/inputs = 8px. Cards/panels = 16px. Status chips = pill. Circles only for avatars/status dots.

---

## 5. Spacing & layout

- 4px baseline grid. Scale: 4 / 8 / 16 / 24 / 48 (xs/sm/md/lg/xl). Gutter 16px, page margin 24px.
- **Sidebar:** fixed 240px (icon-only collapsed ~64px). **Top bar:** ~56px.
- 12-column fluid content grid.
- Breakpoints: mobile `< 640px` (4-col, 16px margins) · tablet `640–1024px` (8-col, 24px) · desktop `> 1024px` (12-col, 32px).
- Density: tight 8–12px inside related groups; 48px+ between major sections. Min 16px clearance from viewport edges on mobile.

---

## 6. Elevation, glass & AI glow

- **Cards:** no shadow at rest — define with a 1px `--border`. Add a soft shadow only on hover to signal interactivity.
- **Dark mode elevation = lighter surface, not shadow.** Step up the surface-container scale; shadows are mostly avoided in dark.
- **Overlays** (modal, dropdown, command palette): backdrop blur 12–20px over `--glass-bg` (~70% opacity) + `--glass-border`. Soft long shadow `0 20px 40px rgba(0,0,0,0.4)` in dark.
- **AI surfaces** (Assistant, AI Recommendations): radial `--ai-glow` at 10–15% opacity behind the element + a top-center inner glow to read as "powered on."

---

## 7. Component conventions

- **Buttons** — Primary: filled per `--primary`/`--primary-foreground`, 8px radius, +10% brightness on hover. Secondary: ghost + 1px border. Tertiary: ghost, no border.
- **Inputs** — `--input` 1px border; focus → `--ring` border with a 2px outer glow (~30% opacity). Labels in `label-md` (Geist, 12px, uppercase) 8px above the field.
- **Chips / status** — pill, low-sat bg + high-sat text from §2. Severity colors are fixed.
- **Command palette** — glassmorphic, centered, `mono-sm` for shortcuts. Flagship component.
- **Cards** — 1px border, 16px radius, hover shadow. In light mode, a header tint (`--muted`) is allowed for separation.
- **Sidebar nav** — active state = 2px vertical indigo bar on the left + subtle bg tint.
- **Lists / tables** — clean rows, 1px dividers, horizontal padding aligned to the 24px gutter.

---

### What was changed vs the original Stitch files
1. Chose **Kinetic Forge** as canonical (best matches the AI-OS brief); Lumina Mono set aside.
2. Resolved the prose↔YAML conflicts in favor of the YAML hex tokens (noted the prose alternates).
3. **Remapped Material-Design-3 token names → shadcn/ui variable names** so components theme correctly.
4. **Derived a light scheme** (Stitch shipped only dark) so the app's required light mode works.
5. **Added** product-status, priority, severity, payment-status, and chart-palette colors (absent from both files).
