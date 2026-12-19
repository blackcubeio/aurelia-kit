# aurelia-kit — Abstract components

Files: `src/abstracts/components/`. Not registered by `BlakConfiguration`: the application registers its element that
extends one.

## Rules

- `@customElement('app-x') export class AppX extends AbstractX {}` + a template; bindables inherited along the prototype.
- Override `attached()` / `detaching()` → call `super` (subscriptions, listeners).
- State classes and `popover` of the host: on the root `<template>` of the template (Aurelia carries them to the host).
- Refs read by the class: `dialogElement` (dialog), `button`, `panel`, `search` (dropdown).

## `AbstractDialog`

See `overlay-dialog.md`. Members: `@bindable id`; `title` (public); `dialogElement` (protected, `ref`); protected
`show(data)`, `close()`, `clear()`. State classes read on the host (`setState(dialog, …, source: host)`).

## `AbstractToaster`

See `toasts.md`. Members: `toasts: IToastWithDefaults[]` (a new array on each change); `onClickClose(event, id)`. The
root of each toast: `data-toaster-id.bind="toast.id"` + `data-toaster-show` / `-hide`.

## `AbstractDropdown<T = string>`

| Member | Kind | |
|---|---|---|
| `options: IDropdownOption<T>[]` | bindable | `{ value, label, group?, disabled? }` |
| `value: T \| null`, `values: T[]` | bindable two-way | single / multiple |
| `multiple`, `disabled`, `placeholder` | bindable | |
| `open`, `groups: IDropdownGroup<T>[]`, `selection: IDropdownRow<T>[]`, `empty` | public | |
| `query` | `@observable` | the search field binds it |
| `button`, `panel`, `search` | protected refs | `search` optional (`null`) |
| `onClickToggle(e)`, `onClickItem(e, row)`, `onClickRemove(e, row)` | handlers | |

| | Behaviour | Ref |
|---|---|---|
| build | at `bound`; placeholder row (`value: null`) in single choice with a `placeholder`; rows per option; `built` copy kept | `src/abstracts/components/abstract-dropdown.ts:85-87`, `:198-213` |
| `optionsChanged` | rebuild ONLY when the content differs (length; value, label, group, disabled at each rank) | `:103-107`, `:219-227` |
| `placeholderChanged` | rebuild | `:109-111` |
| select | rows' `selected` set IN PLACE; `selection` = selected rows in option order | `:232-244` |
| filter | lowercased trimmed `query` in the lowercased label; groups in order of first appearance; placeholder row first without query; `empty` = query and no group | `:249-271` |
| toggle | open → trap stop; closed and not disabled → open: trap start (search, else `[aria-selected="true"]`), next frame panel then selected `scrollIntoView({ block: 'nearest' })` | `:128-137`, `:178-188` |
| item | disabled → nothing; multiple → toggle in `values` (new array); single → `value = row.value`, trap stop | `:142-158` |
| remove | `values` without it; `stopPropagation` (the button does not toggle) | `:163-169` |
| trap stop | `open = false`, `query = ''` | `:190-193` |
| detaching | open → trap stop | `:90-96` |

A remove control inside the button must not be a `<button>` (the HTML parser closes a button at the next one).

## `AbstractPager`

| Member | Kind | |
|---|---|---|
| `pagination: IPagination` | bindable | `{ limit, currentPage, totalPages, totalCount }`, default `{ 0, 1, 1, 0 }` |
| `maxButtonCount` | bindable | 10 |
| `page`, `numbers`, `begin`, `end` | public | |
| `selectedPage` | `@observable` | a dropdown of the pages binds it |
| `onClickPage(e, number)` | handler | |
| `refreshed()` | protected hook | after each computation |

| | Behaviour | Ref |
|---|---|---|
| compute | at `bound` and `paginationChanged`: `page = currentPage`; window `first = max(1, page − floor(max/2))`, `last = first + max − 1`, pushed back to `totalPages`; `begin = (page−1)×limit+1` (0 when no item), `end = min(page×limit, totalCount)`; `selectedPage = page` | `src/abstracts/components/abstract-pager.ts:47-56`, `:88-106` |
| go | another page within `[1, totalPages]` → `page`, compute, `dispatchEvent(new CustomEvent('blak-page', { bubbles: true, detail: { page } }))` | `:77-83` |
| `PagerEvent.Change` | `'blak-page'`; listened as `blak-page.trigger="…"` | `:7-10` |
