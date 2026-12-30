# Home page: alerts that matter, and the rate of the hour

Status: approved on 2026-12-30. Size: a small change (four independent parts).

## Why

The Home page is read from across the room. It should say what needs a hand today and stay quiet otherwise.
The page is already full: nothing here adds a permanent tile.

- **Goals**: a weather warning that works; equipment faults on the wall; the current rate period; bins the evening before.
- **Non-goals**: new controls on the Home page, notifications, daily cost, tides, history.
- **Failure would be**: an alert bar that is always lit, so nobody reads it.

## Approaches for the equipment alerts

1. **A generic list in `paddock.yaml`** (chosen: the one put forward in the proposal). One mechanism for any
   entity; a new alert needs no build. Costs a dozen or so lines of settings.
2. One template sensor in Home Assistant that sums up the faults. Little code here, but the wording and rules
   move to another repository, and only one message fits.
3. Dedicated fields (`boiler`, `stove`…). Short settings, but every new device needs code.

## Design

### 1. Weather warning (fix)

`buildAlerts` only knows `Jaune / Orange / Rouge`; Météo-France now reports `yellow / orange / red`, while the
risk attributes are still in French (`Vert`, `Jaune`…). Both the state and the attributes go through one
function giving `yellow | orange | red | null`, in either language, whatever the case. The risks listed are
those at the level of the state. The alert carries the level; its word comes from `i18n`.

### 2. `home.alerts.watch` (optional list)

| Field | Meaning |
|---|---|
| `name` | Title of the alert |
| `entity` | Any entity |
| `icon`, `detail` | Optional. Without `detail`: the value and unit when `below` / `above` is used, or the state when `notState` is used |
| `state` | Alert when the state is this one. Default when no condition is given: `'on'` |
| `notState` | Alert when the state is anything else |
| `below`, `above` | Alert when the number is strictly under / over |
| `afterMinutes` | Only once the state has lasted this long (for `state` and `notState`) |

- When several conditions are given, one that is met is enough.
- `unknown`, `unavailable` or a missing entity: no alert. A restart of Home Assistant must not light the bar.
- `'on'` and `'off'` must be quoted in YAML; the documentation says so.
- Order: after the weather warning and the rate, before offline devices and batteries.

### 3. Rate period in the electricity item

Two optional settings in `energy.rate`: `offPeak` (binary_sensor, on during off-peak hours) and `offPeakChange`
(timestamp sensor of the next change). The electricity item of `home.status` keeps its value (`767 VA`); its
label becomes "Peak red → 22:00" (short enough for the tile). During peak hours of a colour whose `alert` is `day` or `both`, its tone
becomes `notice`.
- Change time missing or past: the label drops the time. Period unknown: the label is as today.

### 4. Reminder the evening before

Optional `calendars[].remindFrom`: hour (0-23). From that hour until midnight, each all-day event of this
calendar starting tomorrow gives an alert: "Tomorrow: <event>", with the calendar's name as detail. It uses
the events the agenda already loads.

## Where it goes

- `packages/core`: `schema.ts`, `validate.ts`, `domain/alerts.ts`, `domain/rate.ts`, `domain/agenda.ts`, with tests.
- `apps/tablet`: `AlertsWidget`, `StatusWidget` (both also used by the phone layout), `i18n/fr.ts` and `en.ts`.
- Example settings, `docs/en` and `docs/fr`. No change to the integration, so no restart of Home Assistant.

## Tests

- Warning: English and French states, French attributes with an English state, green gives nothing.
- Watch: each condition, the delay, unavailable, no condition.
- Rate: peak, off-peak, change time missing or past, unknown colour.
- Reminder: before and after the hour, event today, tomorrow and in two days, timed event, change of month.
- Then the checklist of the `paddock-develop` skill.

## Left to the builder

Icons, exact wording and names of internal functions. `offPeakChange` has only been seen during peak hours:
check its value once during off-peak hours.
