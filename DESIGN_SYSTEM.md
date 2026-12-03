# CareerPilot Design System

## 1. Brand Personality & Visual Direction

**Brand Name:** CareerPilot  
**Tagline:** Your career. Your roadmap.  
**Visual Metaphor:** *Editorial Cartography & Flight-Deck Instrumentation*

CareerPilot rejects generic dark-purple SaaS gradients and sterile spreadsheets. Students navigating career ambiguity need **warm clarity, grounded authority, and unmistakable forward direction**. Our visual language blends the calm legibility of an editorial workbook (warm alabaster paper, crisp stone hairlines, optical serif display headings) with the precision of a navigation instrument (deep pine-slate navigation rail, terracotta directional beacons, tabular progress readouts, and explicit priority/proficiency badges).

### Core Brand Traits
- **Clear & Structured:** Every screen maps directly to one stage of the connected journey (`Discover → Profile → Resume → Assess → Gaps → Roadmap → Projects → Guide`).
- **Honest & Grounded:** AI-inferred insights are visually distinct from student-reported data; stale downstream outputs display explicit freshness indicators rather than silently presenting outdated advice.
- **Action-Oriented:** High-contrast terracotta beacons mark the primary next step on every view.

---

## 2. Brand Mark & Wordmark

- **Symbol:** A chamfered rounded-square frame housing a geometric compass needle pointing northeast (`45°`) across a subtle trajectory arc. Rendered as an inline accessible SVG (`BrandLogo.tsx`) with zero external image dependencies.
- **Wordmark:** `CareerPilot` set in `Fraunces` (600 weight, tight tracking `-0.02em`), accompanied on landing and navigation headers by the subtle uppercase/tracked descriptor `CAREER INTELLIGENCE`.

---

## 3. Color Palette

All foreground/background pairings target **WCAG 2.1 AA** contrast (`>= 4.5:1` for normal text, `>= 3:1` for large text and interactive UI borders).

### Surfaces
| Token | Hex | Role |
|---|---|---|
| `--bg-canvas` | `#F7F5F0` | Warm alabaster main workspace background |
| `--bg-surface` | `#FFFFFF` | Primary elevated card and form surface |
| `--bg-subtle` | `#EFECE4` | Secondary panels, table headers, recessed containers |
| `--bg-rail` | `#132623` | Deep pine-slate persistent desktop navigation rail |
| `--bg-rail-hover` | `#1C3632` | Navigation item hover state |
| `--bg-rail-active` | `#23433E` | Active navigation item surface |

### Ink & Borders
| Token | Hex | Contrast on `#FFFFFF` | Role |
|---|---|---|---|
| `--ink-primary` | `#152220` | `15.4:1` | Headings, primary copy, active values |
| `--ink-secondary` | `#475754` | `7.4:1` | Supporting descriptions, metadata |
| `--ink-muted` | `#5E6E6B` | `5.1:1` | Captions, timestamps, helper text |
| `--ink-on-rail` | `#F4F2EC` | `13.5:1` (on `#132623`) | Rail primary text |
| `--ink-rail-muted` | `#A9B8B4` | `7.3:1` (on `#132623`) | Rail section headers & secondary labels |
| `--border-subtle` | `#DED9CE` | — | Card dividers, structural hairlines |
| `--border-strong` | `#877F70` | `3.8:1` | Form input borders (meets 3:1 non-text AA) |

### Semantic Accents
| Token | Hex | Tint Surface | Role |
|---|---|---|---|
| `--accent-beacon` | `#C85525` | `#FDEEE7` | Primary CTAs, directional focus, active stage highlight |
| `--accent-beacon-hover` | `#AE4519` | — | Primary CTA hover |
| `--accent-pine` | `#1A6B5C` | `#E6F3F0` | Verified completion, mastery, proficient/advanced states |
| `--accent-amber` | `#9E5A08` | `#FDF3E3` | Medium priority, developing state, stale-data warnings |
| `--accent-rust` | `#B42318` | `#FCECEB` | High priority gaps, destructive actions, validation errors |
| `--accent-slate-info` | `#245566` | `#E8F1F4` | AI-inferred tags, guidance notes, informational callouts |

**Accessibility Rule:** Color is *never* the sole carrier of status or priority. Every priority badge, skill gap level, source distinction (`Self-reported` vs `Gemini-inferred`), and task completion state pairs color with an explicit text label and icon.

---

## 4. Typography

- **Display / Headings:** `'Fraunces', Georgia, serif` — optical editorial serif for page titles (`h1`), major section headers (`h2`), and hero statements.
- **UI & Body:** `'Plus Jakarta Sans', system-ui, -apple-system, sans-serif` — clean, open-aperture humanist sans-serif for controls, body copy, and navigation.
- **Monospace / Telemetry:** `'JetBrains Mono', ui-monospace, monospace` — task IDs (`RM-P1-01`), percentages, timestamps, and effort estimates with `font-variant-numeric: tabular-nums`.

### Type Scale (Fluid & Root-Relative)
- `--text-display`: `clamp(1.85rem, 1.35rem + 2.2vw, 3rem)`, line-height `1.1`, `text-wrap: balance`
- `--text-h1`: `clamp(1.5rem, 1.25rem + 1vw, 2rem)`, line-height `1.2`, `text-wrap: balance`
- `--text-h2`: `1.25rem`, line-height `1.3`
- `--text-h3`: `1.0625rem`, line-height `1.35`
- `--text-body`: `1rem` (16px minimum on inputs to avoid mobile zoom), line-height `1.55`, `max-width: 68ch` for long prose
- `--text-sm`: `0.875rem`, line-height `1.45`
- `--text-xs`: `0.75rem`, line-height `1.4`

---

## 5. Spacing, Radii & Layout Rules

- **Spacing Scale:** `4px` base unit (`0.25rem`, `0.5rem`, `0.75rem`, `1rem`, `1.25rem`, `1.5rem`, `2rem`, `2.5rem`, `3rem`).
- **Radii:**
  - Inputs / Small badges: `8px`
  - Buttons: `10px`
  - Cards / Panels: `14px`
  - Pill indicators: `9999px`
- **Desktop Layout (`>= 960px`):**
  - 2-column CSS Grid: `268px` sticky left navigation rail + `1fr` fluid workspace (`max-width: 1180px` centered content container with `2rem` padding).
- **Mobile Layout (`< 960px`):**
  - Compact top app bar (`56px` min height) with menu trigger opening a native `<dialog>` slide-over drawer.
  - Persistent bottom quick-nav bar (5 primary destinations + Drawer menu) with `>= 48px` touch targets and `env(safe-area-inset-bottom)` support.

---

## 6. Component & Interaction Patterns

- **Buttons:** Minimum `44px` block height (`48px` on coarse pointers), crisp `2px` `:focus-visible` ring (`#C85525` with `2px` offset). Primary, Secondary, Ghost, and Danger variants.
- **Dialogs:** Native `<dialog>` via `showModal()` for destructive confirmations (e.g., regenerating roadmap with completed tasks, replacing profile data from resume) and mobile navigation drawer, with `overscroll-behavior: contain` on modal and backdrop.
- **Forms & Validation:** Visible `<label>` paired via `for`/`id`, inline helper descriptions via `aria-describedby`, validation feedback triggered on `blur`/`submit` and cleared on `input`, `:user-invalid` styling, and accessible error summary focus routing.
- **Toasts & Live Regions:** Polite and assertive `aria-live` toast announcements confirming *only* after backend persistence succeeds.
- **Motion:** Subtle `150ms–220ms` `cubic-bezier(0.2, 0.8, 0.2, 1)` transitions on hover/progress bars, wrapped in `@media (prefers-reduced-motion: reduce)` which sets transitions/animations to near-zero duration.
