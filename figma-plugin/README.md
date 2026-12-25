# UVI — Local Figma Development Plugin

Generate the complete, editable **Universal Visual Intelligence (UVI)** product UI design system, **73 product screens**, **69 Figma variables** (bound across **6,204 nodes**), **44 editable SVG icons**, camera/environment vector scenes, CV overlays, **7 reusable Figma component sets & 13 standalone components** (**48 ComponentNodes**, **282 real `InstanceNode`s**), **17 named Figma `SectionNode`s**, styles (applied across **3,743 text nodes & 291 effect nodes**), and **667 same-page prototype links** across **7 flows (`Journey A`–`Journey G`)** directly inside **Figma Desktop** — with **zero Figma MCP quota consumption** and **Starter-plan safety**.

## Target Visual System (Reference Board 2 — Light-First)

- **Primary Teal:** `#147D73` (hover `#0F655D`, soft `#E7F3F1`)
- **Accent Lime:** `#9CCB48` (accessible dark `#6F9928`, soft `#F0F7E4`)
- **Dark Forest Sidebar:** `#15231F` (`240px` desktop rail)
- **Main Canvas:** `#F4F6F2` · **Card Surfaces:** `#FFFFFF` · **Hairline Borders:** `#DDE3DC`
- **Top Header:** `64px` with persistent `Raw Video Not Saved by Default` privacy pill & `Stop All` button
- **Typography:** `Manrope` (display, headings, metrics) + `Inter` (UI, body, labels, technical data) — auto-falls back to `Inter` if `Manrope` is not installed locally in Figma Desktop
- **Artboards:** `1440×1000` desktop + responsive web viewports (`1024×1000` & `768×1024`)

## Figma Starter Plan & API Guarantees

- **3 pages maximum:**
  1. `00 — Foundations & Design System` (4 named Figma `SectionNode`s)
  2. `01 — Core Studio` (37 screens across 6 named Figma `SectionNode`s)
  3. `02 — Experiences & Operations` (36 screens across 7 named Figma `SectionNode`s)
- **1 variable mode per collection** (`Light` only — never calls `addMode()`).
- **Standard Plugin API only:** `api: "1.0.0"`, `documentAccess: "dynamic-page"`, `networkAccess: { allowedDomains: ["none"] }`. Zero MCP-only helpers (`createAutoLayout`, `node.query`, `node.set`) and zero external network calls.
- **Reuses empty default pages** (e.g., `Page 1`) so your file stays within 3 pages.
- **Idempotent & safe by default:** *"Preserve non-UVI canvas content"* is checked by default; re-running replaces only `[UVI]`-prefixed items and updates variables/styles in place without duplication.

## How to Import into Figma Desktop

1. Open **Figma Desktop** and open your target file (`Universal Visual Intelligence — Product UI`, `https://www.figma.com/design/RRDS3byaGqhmbc998OiQDA`).
2. From the top menu, choose **Plugins → Development → Import plugin from manifest…**.
3. Select:
   ```text
   /Users/ritik/Documents/CamDetect/figma-plugin/manifest.json
   ```
4. Run **Plugins → Development → uvi-figma-plugin**.
5. Leave the defaults checked (including **Preserve non-UVI canvas content**) and click **Generate Full UVI Design**.
6. Switch to **Present (▶)** mode on Page 01 or Page 02 to test all 7 prototype flows (`Journey A`–`Journey G`, 667 same-page links) and sidebar navigation.

## What Gets Generated

### Page 00 — Foundations & Design System
- Brand & logo variations (horizontal light/dark, monochrome, app tiles, compact marks)
- **69 local Figma Variables** (explicit `scopes` + `WEB` CSS code syntax `var(--uvi-...)`) across 4 collections: `UVI/Color` (33), `UVI/Spacing` (14), `UVI/Radius` (8), `UVI/Typography` (14)
- 33 colour paint styles, 14 Manrope + Inter text styles & 4 effect styles
- Spacing, corner radius, elevation & responsive viewport geometry specs
- **44 editable 24×24 SVG icons**
- 4 editorial camera/environment vector scenes + 4 camera hardware illustrations
- Editable CV overlay composite & isolated primitives (person box, anonymous `Person 01` temp track, 21-pt hand landmarks, finger count callout, pose skeleton, object boxes, zone polygon, trajectory trail, confirmed event marker, overlay legend)
- 8 empty-state & experience illustrations
- Native Figma **7 ComponentSets (`combineAsVariants`) + 13 standalone ComponentNodes (48 total ComponentNodes / 20 families)**: Button (12 variants), Status Badge (8), Toggle (3), Tab Item (2), Input (3), Nav Item (3), Toast (4), Metric Card, Module Card, Event Card, Camera Source Card, Dropdown, Chart Card, Data Table, Dialog, Empty State, Error State, Loading Skeleton, Top Header Bar, Sidebar Shell
- Event lifecycle & **all 9 model lifecycle state matrices**

### Page 01 — Core Studio (37 Screens)
- First-run onboarding (5 screens)
- Overview Dashboard
- Live Studio × 7 states (Default, Expanded Stage, Intelligence Side Panel, Event Detail Selected, Paused/Disconnected, Processing Overloaded, Camera Unavailable)
- Cameras × 8 (Setup, Management, Source Details, Test, Permission Dialog, Permission Denied, Multi-Camera Grid & Multi-Camera Focus marked `Phase-gated · P16`)
- Intelligence Modules Catalogue + **6 dedicated module detail screens** (Human, Hands & Gestures, Pose & Posture, Motion, Object, Environment)
- Events & Timeline, Event Details Drawer, Event Evidence Details, AI Companion Workspace & Suggested Prompts, AI Companion Conversation with Evidence References (Observed facts / Evidence references / Uncertainty & limits)
- Responsive web viewports (`1024px` Live Studio & Overview + `768px` Live Studio & Events/AI — no native mobile app)

### Page 02 — Experiences & Operations (36 Screens)
- Experiences × 4 (Gallery, Details, Gesture Game Workspace, Experience Preview)
- Automations × 7 (Overview/List, Create & Trigger, Condition Builder, Action Selection & Cooldowns [safe local actions only], Preview & Test Mode, Execution History & Detail, Rule Error State)
- Analytics & Reports × 7 (Overview, Event Analytics, Activity Timeline, Zone Heatmap, Trajectory Visualisation, Reports, Export Dialog)
- Models & Processing × 5 (Model Catalogue with all 9 lifecycle states & licence verification, Model Details, Model Installation & SHA-256 Verification, Installed Models, Processing Profiles)
- Runtime & Diagnostics × 3 (Runtime Overview, Performance Monitoring, Worker Diagnostics)
- Privacy & Security × 4 (Privacy Centre with `Raw Video Not Saved by Default` & `Stop All Processing`, Data Retention, Data Deletion Confirmation, Security & Local Access)
- Settings & Support × 6 (General, Camera, Processing, Appearance & Accessibility [light-first only], Offline & Error States, Troubleshooting)

## Product Correctness Boundaries Enforced

- Zero facial identity recognition, face matching, cross-camera re-ID, or identity profiles.
- Zero personal account/profile dashboard, `"Welcome Back, Ritik!"`, logout, or upsell cards.
- Zero emotion/mood/intent inference (`"Smiling face detected"`, `"Great energy"`, etc.).
- Zero `"Prank Mode"`, `"Dance Mode"`, dark-mode default toggle, or native mobile app frames.
- Zero fabricated `98%`/`99%`/`100%` accuracy or uptime claims. Illustrative metrics are explicitly labelled `Sample data`.
- Zero green `LIVE` badges on paused, disconnected, overloaded, unavailable, denied, error, or offline screens.

## Build & Verify Locally (Bun)

```bash
cd /Users/ritik/Documents/CamDetect/figma-plugin
/opt/homebrew/bin/bun run build
/opt/homebrew/bin/bun test
```

> Note: This project uses Bun (`/opt/homebrew/bin/bun`) directly for bundling and running the strict mock-Figma test suite (`tests/mock-figma.ts`, `tests/plugin.test.ts`).

## Optional Typecheck Setup

If you want local TypeScript checking against `@figma/plugin-typings`, install dev dependencies with `/opt/homebrew/bin/bun install` and run `/opt/homebrew/bin/bun run typecheck`. Building (`bun run build`) and testing (`bun test`) have zero external runtime dependencies.
