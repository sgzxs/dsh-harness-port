# Changelog

All notable changes to `dsh-harness-port`. This package follows semantic versioning.

## Unreleased

### Added

- PPT-style full-viewport showcase at `docs/index.html` (+ `showcase.css`, `deck.css`, `deck.js`), published at https://sgzxs.github.io/dsh-harness-port/ — 12 focused slides in a total–part–total narrative. One mouse-wheel gesture, arrow/Space/Page key, nav dot, internal CTA or touch swipe turns exactly one page with a direction-aware fade/scale/blur transition; each page then reveals its own content in sequence.
- Deck features: midnight-navy / electric-cyan / violet / rose AI-explainer styling, animated counter slide, interactive four-step pipeline, seven focused feature cards across four slides, interactive Start/Pause/Resume/Cancel state-machine demo, real-screenshot carousel, deck progress counter, chapter dots and prev/next controls. Desktop pages use PowerPoint-style shrink-to-fit; tall mobile pages scroll within the active slide and swipe to turn pages.
- Original plugin icon copy for the standalone page under `docs/assets/plugin-icon.svg`, and a rendered preview at `docs/showcase-preview.png`.

### Fixed

- Release notes now accurately say `0.3.0-beta.1` is deprecated and removed from npm dist-tags, while its exact tarball may remain reachable because npm unpublish required an OTP that was unavailable.
- Documented that the original GitHub repository history was moved to a private quarantine and a clean public repository was recreated at the same URL.
- Replaced the original long-scroll showcase with the PPT deck (no normal page scrolling on desktop).

## 0.3.0-beta.2 — 2026-12-17

Privacy replacement for `0.3.0-beta.1`.

### Security

- Cropped every published screenshot to the plugin content area only. The DSH sidebar with local workspace and Session names is no longer included in repository or npm documentation images.
- Replaced the public GitHub repository with a clean history and tag (`v0.3.0-beta.2`); the old history was moved to a private quarantine repository so its screenshots are not public.
- Deprecated `0.3.0-beta.1` on npm and moved both `beta` and `latest` to `0.3.0-beta.2`. npm unpublish was blocked by the available token's 2FA policy, so the old tarball may remain reachable by its exact version URL; do not use it.

### Changed

- Version bumped to `0.3.0-beta.2`; runtime behavior is unchanged from `0.3.0-beta.1`.
- Added a release guard test requiring all public JPEG screenshots to be exactly the cropped plugin-only region (`704×925`) and small enough for documentation.
- README now states the privacy boundary and identifies the withdrawn version.

## 0.3.0-beta.1 — 2026-12-17

First release-candidate package for the v0.3 line. Withdrawn: its full-window screenshots exposed the local DSH sidebar; use `0.3.0-beta.2`.

### Added

- Real task execution through DSH workspaces and Sessions: Start, Pause, Resume/Continue, Cancel, and Restart.
- Responsible Agent display with the bound Session title/short id, workspace, execution state, and last error.
- Workspace + Session target picker in the request form and in each editable plan: a new Session or an existing idle Session in that workspace.
- Persisted `target` and `execution` records with backwards-compatible defaults for v0.2 data.
- Reconciliation of Agent status events plus a bounded periodic fallback; natural turn completion becomes `awaiting_review`.
- `port_manage` actions `targets` and `project_remove`.
- DSH-native Switch, Button, Input/select/textarea styling and native `dsw-icon-*` product glyphs.
- Bilingual plugin display metadata, an original icon, release scripts, TypeScript checking, and scheduler unit tests.
- Recovery reconciliation for a persisted active task when its live Agent is no longer present after a Host reload/restart.

### Changed

- CSS HMR updates the existing plugin style element instead of leaving stale styles behind.
- Existing Sessions are checked for an actual running turn rather than being treated as busy merely because they are live.
- Cancelling a task marks an unfinished plan as blocked.
- Package metadata is publishable: no private flag, public access config, prebuilt Client, prepared/packed checks, and an explicit `publish:beta` script (`npm publish --tag beta`).

### Validation

- Real DSH `0.3.0-rc.3` run: new Session, pause, resume, Agent-driven `port_project_update`, automatic review state, cancel, and existing-Session restart.
- 37 automated checks cover the pure reconciliation state machine, Host HTTP lifecycle integration, detached-task recovery on a fresh Host instance, NotebookEdit behavior, analyzer/playbooks, release metadata/icon/CSS invariants, and the built Client bundle.
- The packed tarball was installed and config-composed in a clean isolated DSH profile. No full Desktop process restart was forced during this work; recovery is covered by fresh-Host-instance tests with persisted storage and no live Agent.

### Known limits

- Beta: Windows and DSH `0.3.0-rc.3` are the primary tested environment; light-theme visuals are token-only, not photographed.
- Full DSH Desktop process restart across versions still needs a maintenance-window check. English display metadata is structurally tested; only the Chinese live Plugin Manager view was photographed.
- Pause is cooperative cancellation of the current Agent turn, not a process/memory snapshot.
- Only `notebook_edit` is an implemented ported tool. Other entries are plans or requests until a real Agent implements and verifies them.
- Withdrawn from npm and replaced by `0.3.0-beta.2` on GitHub/npm after the screenshot privacy issue was reported.

## 0.2.0

- Added the Harness Port Workbench Client tab, persistent registry, managed `notebook_edit`, agent analysis tools, playbooks, plan progress, request tracking, and real enable/disable/remove/restore operations.

## 0.1.0

- Initial NotebookEdit port and feasibility prototype.
