# Home alerts Implementation Plan

**Goal:** a weather warning that works, equipment alerts, the current rate period and an evening reminder on the Home page.
**Architecture:** four pure functions in `packages/core/src/domain`, wired in `AlertsWidget` and `StatusWidget`.
**Tech stack:** TypeScript, React, Zustand, Vitest. **Spec:** `docs/superpowers/specs/2026-12-30-home-alerts-design.md`
**Execution:** in the session, test first; commits only once asked for.

## Global constraints
Every setting is optional; neutral names in tracked files; texts in French and English; no change to the integration.

## Review focus
- Unavailable or missing entity: no alert, no invented period.
- Change time in the past: "until" is not shown.
- The night the clocks change: tomorrow is still tomorrow.
- Empty warning attributes: the alert shows without a risk.
- Long label in the electricity item: readable on the tablet and on the phone.

## Tasks
- [x] **1. Warning** (`alerts.ts`, `alerts.test.ts`): `warningLevel(value: unknown): 'yellow' | 'orange' | 'red' | null`; the alert becomes `{ kind: 'vigilance', level, risks }` with that level, translated by `alert.vigilance.<level>`.
- [x] **2. Watch** (`watch.ts`, `watch.test.ts`, schema, validation): `watchAlerts(list, entities, now): WatchAlert[]`, `WatchAlert = { kind: 'watch'; name; icon?; detail?; value?; unit?; state? }`; passed to `buildAlerts` as `watch`.
- [x] **3. Rate period** (`rate.ts`, `rate.test.ts`, schema, validation): `ratePeriod(entities, cfg, now): { offPeak; colour; until: number | null; costly } | null`.
- [x] **4. Reminder** (`agenda.ts`, `agenda.test.ts`, schema, validation): `eveReminders(events, now): { title; calendar }[]`; passed to `buildAlerts` as `reminders`.
- [x] **5. Wiring**: widgets, `fr.ts`, `en.ts`, example settings, both languages of the documentation.
- [x] **6. Checks**: `pnpm check:private && pnpm typecheck && pnpm test && pnpm build && pnpm config:check --example`, then the page on screen.
