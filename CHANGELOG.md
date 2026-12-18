# Changelog

All notable changes to `dsh-harness-port`. This package follows semantic versioning.

## 0.3.0-beta.3 — 2026-12-18

Documentation and presentation release.

### Added

- A 12-slide, full-viewport PPT-style showcase at [sgzxs.github.io/dsh-harness-port](https://sgzxs.github.io/dsh-harness-port/):
  - one wheel gesture turns exactly one page; trackpad inertia is contained;
  - previous/next support via wheel, arrow keys, Space, PageUp/PageDown, Home/End, touch swipes, progress dots and buttons;
  - direction-aware slide transitions with staggered in-page reveals;
  - animated counters, particle cover, interactive pipeline, feature cards, interactive task state machine, real validation notes and closing CTA;
  - desktop shrink-to-fit for shorter screens and per-slide scrolling on mobile.
- Added a generated validation-trace panel to the showcase proof slide.

### Changed

- Rewrote public documentation to keep it product-focused and concise.
- Updated plugin metadata version to `0.3.0-beta.3`.
- Added release checks for showcase assets, reduced-motion support and keyboard/scroll navigation wiring.

## 0.3.0-beta.2 — 2026-12-17

Public metadata and packaging release.

### Added

- DSH Plugin Manager display metadata (`locale/zh.json`, `locale/en.json`) and an original icon.
- `repository`, `homepage`, `bugs` metadata, publish scripts and package checks.

### Changed

- Refined plugin card/documentation presentation.
- Made the npm tarball self-contained with the built Client bundle and runtime helpers.

## 0.3.0-beta.1 — 2026-12-17

First Beta of the v0.3 line.

### Added

- Real task execution through DSH workspaces and Sessions: Start, Pause, Resume/Continue, Cancel, Restart and Review.
- Workspace + Session target selection: new Session or an existing idle Session in that workspace.
- Responsible Agent display with bound Session, workspace, execution state and last error.
- Persistent target/execution records with backwards-compatible defaults for v0.2 data.
- Reconciliation using Agent status events, periodic checks and recovery for persisted in-flight tasks without a live Agent.
- DSH-native Switch, Button, Input/select/textarea styling and native product icons.
- TypeScript checking, build scripts and scheduler tests.

## 0.2.0

- Added the Harness Port Workbench Client tab, persistent registry, managed `notebook_edit`, agent analysis tools, playbooks, plan progress, request tracking, and real enable/disable/remove/restore operations.

## 0.1.0

- Initial NotebookEdit port and feasibility prototype.
