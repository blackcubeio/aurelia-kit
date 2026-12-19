# aurelia-kit — Transitions and services

Files: `src/services/transition-service.ts`, `src/services/trap-focus-service.ts`, `src/services/storage-service.ts`,
`src/utils/state-classes.ts`.

## `ITransitionService` (singleton)

`run(element, before, after?)` (`src/services/transition-service.ts:30-89`):

| Step | |
|---|---|
| previous run on the element | ended first: its `before()` now when not run, then its `after()` (`WeakMap` of runs) |
| now | `getComputedStyle(element)` read: the start state of an element appeared in this task |
| next frame | `before(element)` |
| the frame after | `getAnimations().length === 0` → end |
| else | `transitionend` on the element, or `securityTimeout` (2000 ms, public) |
| end | once: timers and frames cleared, listener removed, `after(element)` |

- A `before()` that changes classes on its own frame (an element shown first, then its classes next frame) is waited
  for (the check is one frame later) — tested `test/transitions.spec.ts:145`.
- `transitionend` of ANY property of the element (or bubbling from a child) ends the run.

## `ITrapFocusService` (transient)

`start(opener, target, globalElement, startCallback?, stopCallback?, initialFocusElement?)`, `stop()`
(`src/services/trap-focus-service.ts:61-128`).

| | Behaviour |
|---|---|
| focusable | `[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"]), [accesskey], summary, canvas, audio, video, details, iframe, [contenteditable]` (public `focusableElementsQuerySelector`), minus `disabled`, `aria-hidden="true"`, `tabindex="-1"`, hidden in the target (`hidden` or `display: none`, the target itself not checked) |
| start | first focus: `initialFocusElement` when focusable, else the first; next frame `focus()`; `keydown` on the target, `click` on the document; returns `startCallback()`'s Promise or a resolved one |
| keys | Tab / Shift+Tab: next / previous, looping; ArrowDown / ArrowUp: without looping; Escape: `stop()`; all `preventDefault` |
| current | the active element when focusable in the target, else the last focused; the list read again at each key |
| click | outside `globalElement` → `stop()` |
| stop | listeners removed, `stopCallback()` (value or Promise), next frame `opener.focus()`, state cleaned, resolves / rejects with the callback; not started → rejects `'TrapFocusService: not started'` |

## `IStorageService` (singleton)

`load(key, def = null)`: `JSON.parse(localStorage[key])`, absent → `def`, unreadable → removed, `def`. `save(key,
value)`: `JSON.stringify`. `remove(key)`. (`src/services/storage-service.ts:21-47`)

## `setState`

See `markup.md`.
