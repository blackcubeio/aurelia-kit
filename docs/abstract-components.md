# Abstract components

In a SPA the application renders its own markup: the kit gives the behavior of a component as an abstract class,
without markup. The element of the application extends it and gives its template — its markup, its classes, its
texts, its icons.

```typescript
import { customElement } from 'aurelia';
import { AbstractDialog } from '@blackcube/aurelia-kit';

@customElement('app-drawer')
export class AppDrawer extends AbstractDialog {}
```

- The abstract classes are not registered; the element that extends them is, by the application.
- The bindables and the lifecycle are inherited: Aurelia reads the bindables along the prototype chain. An element
  that overrides `attached()` or `detaching()` calls `super`.
- The template binds the members of the instance (`${title}`, `toast of toasts`) and gives the refs the names the class
  reads (`ref="dialogElement"`).
- The state classes of the host (`data-<name>-show`, `data-<name>-hide`) and its attributes (`popover`) go on the root
  `<template>` of the template: Aurelia carries them to the host.

| Class | The component |
|---|---|
| `AbstractDialog` | a dialog: a modal, a drawer |
| `AbstractToaster` | the toaster |
| `AbstractDropdown<T>` | a dropdown: searchable, multiple, of typed values |
| `AbstractPager` | the pagination of a list |

## `AbstractDialog`

```html
<template data-dialog-show="translate-x-0" data-dialog-hide="translate-x-full">
    <dialog ref="dialogElement" class="… translate-x-full" aria-label.bind="title || null">
        <header>${title} <button type="button" data-dialog="close">…</button></header>
        <au-slot></au-slot>
    </dialog>
</template>
```

```typescript
resolve(IEventAggregator).publish(Channels.Dialog, <IDialog>{ action: DialogAction.Open, id: 'drawer', title: 'Edit user' });
```

| Member | |
|---|---|
| `id` (bindable) | the id of the dialog on `Channels.Dialog` |
| `title` | the title of the opening, kept until the dialog is closed |
| `dialogElement` | the `<dialog>` of the template (`ref`) |
| `show(data)`, `close()`, `clear()` | protected, to extend: an opening, a closing, what is cleared once closed |

- `Open` (or `Toggle` on a closed dialog) opens it: `showModal()`, the overlay, the show classes of the host set on the
  `<dialog>`. Escape, any `[data-dialog="close"]`, `Close` and `Toggle` close it through the hide transition — a menu
  open inside (`aria-expanded="true"`) is closed first.
- `Open` on a dialog already open only renews its `title`: the page shown in it changed (a creation turned into its
  edition), the dialog stays.
- What the slot holds belongs to the page that projects it, its forms included.
- `DialogStatus.Closed` with its id tells the page the dialog is closed (its route can be left).
- `<blak-dialog>` extends `AbstractDialog`, with the HTML of the server on top of it.

## `AbstractToaster`

The same channel, the same payload and the same state classes as `blak-toaster`; each toast is rendered by the
template of the element. The host is the stack.

```html
<template popover="manual" class="fixed inset-auto top-4 right-0 … flex flex-col gap-4 pointer-events-none">
    <div repeat.for="toast of toasts" data-toaster-id.bind="toast.id"
         class="… translate-x-full opacity-0 transition-all duration-500"
         data-toaster-show="translate-x-0 opacity-100"
         data-toaster-hide="translate-x-full opacity-0">
        ${toast.title} <div innerhtml.bind="toast.content"></div>
        <button type="button" click.trigger="onClickClose($event, toast.id)">…</button>
    </div>
</template>
```

| Member | |
|---|---|
| `toasts` | the toasts shown, with the defaults of `blak-toaster`: `id`, `level`, `icon`, `title`, `content`, `duration`, `reload` |
| `onClickClose(event, id)` | closes the toast (its button) |

- The root of each toast carries `data-toaster-id="${toast.id}"`: once rendered, its show classes are set; its button,
  `ToasterAction.Remove` or the end of its `duration` set its hide classes, and the toast leaves the list once the
  transition has ended.
- With `popover="manual"` on the host, it is shown again on each toast and hidden once the last one is gone.
- `reload` as with `blak-toaster`.

## `AbstractDropdown<T>`

The dropdown driven by its data rather than by a native select: the values are typed — an id, an enum — and bound both
ways.

```html
<template>
    <button ref="button" type="button" aria-expanded.bind="open ? 'true' : 'false'" click.trigger="onClickToggle($event)">
        ${selection.length > 0 ? selection[0].label : placeholder}
    </button>
    <div ref="panel" hidden.bind="open === false" role="listbox">
        <input ref="search" value.bind="query">
        <template repeat.for="group of groups">
            <div if.bind="group.label">${group.label}</div>
            <button repeat.for="row of group.rows" type="button" role="option" aria-selected.bind="row.selected ? 'true' : 'false'"
                    disabled.bind="row.disabled" click.trigger="onClickItem($event, row)">${row.label}</button>
        </template>
        <div if.bind="empty">…</div>
    </div>
</template>
```

```html
<app-select options.bind="schools" value.two-way="model.schoolId" placeholder="Choose"></app-select>
<app-select multiple.bind="true" options.bind="roles" values.two-way="model.roles"></app-select>
```

| Member | |
|---|---|
| `options` | `IDropdownOption[]`: `value`, `label`, `group`, `disabled` |
| `value`, `values` | two-way: the choice, or the choices with `multiple` |
| `multiple`, `disabled`, `placeholder` | bindables |
| `open`, `query`, `empty` | the panel is open; the text searched (the search field binds it); nothing matches |
| `groups`, `selection` | the rows matching the query, by group (`IDropdownRow`: `value`, `label`, `disabled`, `selected`); the rows chosen |
| `button`, `panel`, `search` | the button, the panel and the search field of the template (`ref`); the search field is optional |
| `onClickToggle(event)`, `onClickItem(event, row)`, `onClickRemove(event, row)` | the button, a row, the remove control of a tag |

- A single choice sets `value` and closes the panel; with a `placeholder`, a first row sets it back to `null`. A
  multiple one toggles in `values`, the panel staying open.
- The rows are built once per set of options; a choice changes their state in place, the rendered rows stay. A list
  computed again with the same content (a new array, the same options) is not a new set: the rows stay, and the one
  that has the focus.
- Open, the focus is trapped in the panel: Tab loops, the arrows move, Escape and a click outside close it. It opens on
  the search field, else on its selection, scrolled into view once the panel is in view.
- A remove control inside the button is not a `<button>`: the HTML parser closes a button at the next one.

## `AbstractPager`

The pagination of a list — the `Pager` widget, with buttons instead of links. The pagination is `IPagination` of
`@blackcube/aurelia-api`, given as it is by the page; a page chosen is announced on the host: the page writes it in its
URL and loads its list, whose new pagination comes back.

```html
<template>
    <nav if.bind="pagination.totalPages > 1">
        <button if.bind="page > 1" type="button" click.trigger="onClickPage($event, page - 1)">…</button>
        <button repeat.for="number of numbers" type="button" aria-current.bind="number === page ? 'page' : null"
                click.trigger="onClickPage($event, number)">${number}</button>
        <button if.bind="page < pagination.totalPages" type="button" click.trigger="onClickPage($event, page + 1)">…</button>
    </nav>
</template>
```

```html
<app-pager pagination.bind="pagination" blak-page.trigger="onChangePage($event)"></app-pager>
```

| Member | |
|---|---|
| `pagination` | `IPagination`: `limit`, `currentPage`, `totalPages`, `totalCount` |
| `maxButtonCount` | how many numbers at most: 10 |
| `page`, `numbers`, `begin`, `end` | the page shown, the numbers around it, the range of the items shown |
| `selectedPage` | two-way with a dropdown of the pages (a narrow screen): a choice in it goes to that page |
| `onClickPage(event, number)` | a number, previous, next |
| `refreshed()` | protected, to extend: what the element adds once the pages are computed again |

- The numbers are centred on the current page, pushed back at the end, `maxButtonCount` at most.
- A page chosen — another one, within the bounds — dispatches `PagerEvent.Change` (`blak-page`) on the host, bubbling,
  its `detail` an `IPagerDetail` (`{ page }`).
