# UX Blueprint & Information Architecture — UVI

- **Phase**: P01 Baseline
- **Date**: 2026-12-25
- **Editable Design Asset**: `figma-plugin/` (3 Starter-safe pages, 17 real Figma `SectionNode`s, **73 editable screens**, **667 prototype links**, `7` flows)

## 1. Visual System (Light-First Research Studio)

- **Canvas**: `#F4F6F2` · **Card Surfaces**: `#FFFFFF` · **Hairline Borders**: `#DDE3DC`
- **Primary Teal**: `#147D73` · **Accent Lime**: `#9CCB48` · **Dark Forest Sidebar**: `#15231F` (`240px`)
- **Top Header**: `64px` with persistent `Raw Video Not Saved by Default` pill and immediate `Stop All` control
- **Typography**: `Manrope` (display, headings, metrics) + `Inter` (UI, body, labels, technical data) with `Inter` fallback
- **Accessibility**: Light-first high-contrast surfaces, visible focus rings (`UVI/Shadow/Focus`), keyboard navigation, reduced-motion respect (`0.18s` restrained transitions), tabular numeric alignment where supported.

## 2. Screen-to-Phase Exposure Map (73 Designed Screens)

| Group | Count | Screens | Exposed in First Release? |
|---|---|---|---|
| **Onboarding** | 5 | Welcome, Runtime Check, Privacy Consent, Camera Select, Complete | **Yes** (`P04`) |
| **Overview & Live Studio** | 8 | Overview + Live Studio (Default, Expanded, Panel, Event Detail, Paused, Overloaded, Unavailable) | **Yes** (`P04–P05`) |
| **Cameras & Multi-Camera** | 8 | Setup, Management, Details, Test, Permission Dialog, Denied, Multi-Cam Grid & Focus | Single-cam **Yes** (`P04`); Multi-cam **Gated (`P16`)** |
| **Intelligence Modules** | 7 | Catalogue + 6 dedicated details (Human, Hands, Pose, Motion, Object, Environment) | Core subset (`P06–P08`); others (`P09–P11`) |
| **Events & AI Companion** | 5 | Timeline, Drawer, Evidence, AI Workspace, AI Evidence Conversation | Events (`P12`); AI Companion **Optional (`P13`)** |
| **Responsive Web** | 4 | `1024px` (Live Studio, Overview) + `768px` (Live Studio, Events/AI) | **Yes** (web only, no native mobile app) |
| **Experiences & Automations** | 11 | Experiences (4) + Automations Builder/History/Error (7) | **Phase `P14`** |
| **Analytics & Reports** | 7 | Overview, Events, Timeline, Heatmap, Trajectory, Reports, Export | **Phase `P15`** |
| **Models & Runtime** | 8 | Model Catalogue (9 states), Details, Install/SHA-256, Installed, Profiles, Runtime (3) | **Yes** (`P03`) |
| **Privacy, Security & Settings** | 10 | Privacy Centre, Retention, Deletion Confirm, Security, Settings (4), Offline, Troubleshooting | **Yes** (`P03`, `P17`) |

## 3. Interaction State Principles

- **Never fake live state**: Green `LIVE` badge is prohibited on paused, disconnected, overloaded, unavailable, permission-denied, replay, error, or offline screens.
- **Evidence hierarchy**: Visually distinguish raw frame detections, observations, temporary tracks (`Person 01`), confirmed events, and AI interpretations.
- **Illustrative data**: Label sample metrics clearly as `Sample data`.
