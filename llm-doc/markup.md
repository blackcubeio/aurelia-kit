# aurelia-kit — Markup

Files: `src/utils/state-classes.ts`, each attribute of `src/attributes/`.

## Conventions

| Markup | Meaning | Example |
|---|---|---|
| `<template data-<name>="key">` | cloned by the attribute | `template[data-toaster=success]`, `template[data-dropdown=item-template]` |
| `data-<name>="key"` | a place filled or listened to | `[data-toaster=content]`, `[data-dialog=close]`, `[data-menu=toggle-list-ID]` |
| `data-<name>-show` / `data-<name>-hide` | class lists of the two states | `data-alert-hide="opacity-0"` |
| `hidden` | out of the layout; set and removed by the kit, never a class | overlay, profile panel, dropdown panel, menu lists, tab panels |

## `setState(element, name, state, source = element)`

| | Behaviour | Ref |
|---|---|---|
| order | remove the classes of the other state, then add those of `state` | `src/utils/state-classes.ts:8-13` |
| read | `source.getAttribute('data-<name>-<state>')`, split on spaces, empty tokens dropped; absent → none | `:15-24` |
| source ≠ element | `<blak-dialog>`: read on the host, set on the `<dialog>`; `blak-menu`: `menu-page` read on the menu, set on `<body>` | `src/abstracts/components/abstract-dialog.ts:61`, `src/attributes/menu.ts:97` |

## Show / hide sequence (with `hidden`)

| Step | Show | Hide |
|---|---|---|
| `ITransitionService.run` before() | publish `Opening`; `hidden = false`; next frame `setState(show)` | publish `Closing`; `setState(hide)` |
| after() (transitionend / no transition / 2000 ms) | publish `Opened` | `hidden = true`; publish `Closed` |

Ref: `src/attributes/overlay.ts:50-78`, `src/attributes/profile.ts:73-114`.

## Names per component

| Component | `<name>` of the state classes | Places / templates |
|---|---|---|
| `blak-overlay` | `overlay` | — |
| `<blak-dialog>` | `dialog` (on the host) | `[data-dialog=close]`, `form[data-dialog=native]`, `au-slot="loader"` |
| `blak-toaster` | `toaster` (on each toast) | `template[data-toaster=<level>]`, `template[data-toaster=icon-<icon>]`, `icon`, `title`, `content`, `close` |
| `blak-alert` | `alert` | `[data-alert=close]` |
| `blak-popover` | `popover` | — |
| `blak-menu` | `menu` (menu, `svg[data-menu=icon]`), `menu-page` (body) | `close`, `toggle-button-ID`, `toggle-list-ID`, `icon` |
| `blak-profile` | `profile` (panel) | `toggle`, `panel` |
| `blak-tabs` | — (classes copied from the buttons) | `select`, `tab-N`, `panel-N` |
| `blak-badge` | — | `remove` |
| `blak-pager` | — | `select`, `page-N` |
| `blak-password` | `password` (icons) | `toggle`, `icon-hidden`, `icon-visible` |
| `blak-dropdown` | `dropdown` (items, checks), `data-dropdown-disabled` | see `forms.md` |

## Options

- Multi-binding syntax of Aurelia: `blak-toaster-trigger="level: success; content: Done; duration: 3000"`.
- Plain value = `defaultProperty`: `id` for `blak-overlay`, `blak-dialog-trigger`, `blak-badge`, `blak-first-error`, `blak-popover`, `blak-popover-trigger`, `blak-menu`, `blak-profile`, `blak-toast`, `blak-toaster-trigger`; `url` for `blak-ajaxify-trigger`.
- Kebab-case in the markup, camelCase in the class: `error-content` → `errorContent`.
- Typed options (`reload`, `absolute`) → `.bind`; as text, `"true"` is a string (`reload: true` written as text reloads nothing: `src/attributes/toaster.ts:123-126`, `:151`).
