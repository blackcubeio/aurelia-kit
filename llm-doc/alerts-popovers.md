# aurelia-kit — Alerts and popovers

Files: `src/attributes/alert.ts`, `src/attributes/popover.ts`, `src/attributes/popover-trigger.ts`.

## `blak-alert`

| | Behaviour | Ref |
|---|---|---|
| close button | `[data-alert=close]`, read at `attaching`; none → the alert stays | `src/attributes/alert.ts:25` |
| click | run → before: `style.height = scrollHeight px`, reflow, `style.height = '0px'`, `setState(alert, hide)`; after: `hidden = true`, next frame `style.height = ''` and `remove()` | `:39-56` |

The alert needs a transition on `height` (or on what its hide classes change) for the collapse to show; without one,
`after()` comes on the next frame.

## `blak-popover`

Bindable `id` (default). Subscribes `Channels.Popover` at `attaching`.

| | Behaviour | Ref |
|---|---|---|
| open | `Opening`, `setState(popover, show)`, `positionAt(rect)` when a `rect`, `Opened` — no transition | `src/attributes/popover.ts:72-86` |
| close | `Closing`, `setState(hide)`, `Closed` | `:91-102` |
| toggle | on `isOpen` | `:55-61` |
| `positionAt` | `visibility: hidden; display: block`, measure; `top = rect.top − height − 10`, `< 4` → `rect.bottom + 10`; `left` centred, clamped to `[4, innerWidth − width − 4]`; `top`/`left` in px; `visibility`/`display` reset | `:104-128` |

Classes only, never `hidden`: `hidden` (`display: none !important` in Tailwind's preflight) defeats the measure.

## `blak-popover-trigger`

Bindables `id` (default), `absolute` (`true`). `mouseenter` → `Popover { open, id, rect: getBoundingClientRect() }`
(no `rect` when `absolute` is false); `mouseleave` → `Popover { close, id }` (`src/attributes/popover-trigger.ts:34-47`).
No keyboard or focus handling.
