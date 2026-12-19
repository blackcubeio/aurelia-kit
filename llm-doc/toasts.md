# aurelia-kit — Toasts

Files: `src/attributes/toaster.ts`, `src/attributes/toast.ts`, `src/attributes/toaster-trigger.ts`,
`src/utils/toaster.ts`, `src/abstracts/components/abstract-toaster.ts`.

## `IToast` and its defaults

```typescript
interface IToast { id?: string; icon?: UiToastIcon; level: UiLevel; title?: string; content: string; duration?: number; reload?: boolean | number; }
```

`buildToast()` (`src/utils/toaster.ts:18-30`): missing/`null`/`''` → `id` `toast-<random>`, `level` `info`, `icon`
`information-circle`; `duration` missing/`null` → `0`; `reload` missing/`null`/`0` → `false`.

| `UiLevel` | `UiToastIcon` |
|---|---|
| `info` | `information-circle` |
| `success` | `check-circle` |
| `warning` | `exclamation-triangle` |
| `danger` | `x-circle` |

`UiIcon` has the same values under short and long names (`Info` = `InformationCircle`…).

## `blak-toaster`

| | Behaviour | Ref |
|---|---|---|
| `add` | ignored when the id is shown; clone `template[data-toaster=<level>]` (none → warning, dropped); clone `template[data-toaster=icon-<icon>]` into `[data-toaster=icon]`; `[data-toaster=title]` text, removed without title; `[data-toaster=content]` innerHTML; `[data-toaster=close]` click → close; append; `raisePopover`; `ToasterStatus.added` | `src/attributes/toaster.ts:78-131` |
| show | run → before: `duration > 0` → close timer; reload timer; `setState(toaster, show)` | `:117-129` |
| close | once per toast; clear the close timer; run → before: `setState(hide)`; after: remove, `lowerPopover` when the last, `ToasterStatus.removed`, `reload === true` → reload | `:133-156` |
| `remove` | needs `toast.id` non empty | `:70-75` |
| detaching | clears every timer | `:49-61` |

| `reload` | Reload | Ref |
|---|---|---|
| `false` | never | |
| `true` | at close; timer `reloadSecurity` 5000 ms from the show | `:123-124`, `:151-153` |
| number | timer of that many ms from the show, closed or not | `:125-126` |
| string (`"true"`) | never: compared with `=== true` / `typeof 'number'` | |

`raisePopover`: when the container has `popover`, `hidePopover()` if open, then `showPopover()` — passes over a
`showModal()` dialog (top layer). `lowerPopover`: `hidePopover()` when open (`src/utils/toaster.ts:36-54`).

## `blak-toast`

Bindables `id` (default), `level`, `icon`, `title`, `content`, `duration` (0), `reload` (false). Attached: after
`DOMContentLoaded` when loading, else at once, in `queueTask` → `Toaster` add (`src/attributes/toast.ts:26-54`).

## `blak-toaster-trigger`

Same bindables. Click → `preventDefault`, `Toaster` add (`src/attributes/toaster-trigger.ts:43-58`).

## `AbstractToaster`

Same subscription, defaults, timers and statuses as the attribute; the toasts are a list (`toasts`) rendered by the
template. The rendered root of each toast carries `data-toaster-id="${toast.id}"`, found on the next frame after `add`
(none → warning); close finds it again (none → removed at once). `onClickClose($event, id)` for the button.
`src/abstracts/components/abstract-toaster.ts:62-163`.
