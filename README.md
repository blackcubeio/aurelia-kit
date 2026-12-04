# @blackcube/aurelia-kit

Aurelia 2 custom attributes and services that bring the Bleet PHP widgets (`blackcube/bleet`) to life.

The kit holds behavior only: no HTML template, no CSS. Every element it works on is rendered by the PHP
widgets, styled with Tailwind classes written in the PHP markup. The HTTP layer comes from
`@blackcube/aurelia-api`.

## Installation

```bash
npm install @blackcube/aurelia-kit @blackcube/aurelia-api
```

Peer dependencies: `aurelia` `^2.0.0-rc.2`, `@blackcube/aurelia-api` `^1.0.0-rc1`.

The package is ESM only (`dist/index.es.js`, built by Vite in library mode); the application bundler resolves it.

The widgets that need a third-party library come as bridges, registered next to `BleetConfiguration`:

| Bridge | Attribute | Library | Server side |
|---|---|---|---|
| `@blackcube/aurelia-bridge-quill` | `bleet-quilljs` | Quill | — |
| `@blackcube/aurelia-bridge-resumablejs` | `bleet-upload` | Resumable.js | `blackcube/resumable` |

```typescript
au.register(BleetConfiguration, QuillConfiguration, ResumableConfiguration);
```

`setState(element, name, 'show' | 'hide')` (state classes, see below) is exported for the bridges.

## Configuration

Register `BleetConfiguration` once, then enhance the page rendered by PHP:

```typescript
import Aurelia from 'aurelia';
import { BleetConfiguration } from '@blackcube/aurelia-kit';

const au = new Aurelia();
au.register(BleetConfiguration);
au.enhance({ host: document.body, component: {} });
```

`BleetConfiguration.customize(callback)` takes the `@blackcube/aurelia-api` configuration callback
(transports, base URL, CSRF) and registers every attribute below.

## Markup contract

The PHP widgets render the markup; the attributes only read it. Three conventions, all scoped by the
attribute name (`toaster` for `bleet-toaster`):

| Markup | Meaning |
|---|---|
| `<template data-toaster="name">` | a piece of markup the attribute clones (a toast card, an icon) |
| `data-toaster="name"` on an element | a slot the attribute fills or listens to (title, content, close button) |
| `data-toaster-show="classes"` / `data-toaster-hide="classes"` | the Tailwind classes of the shown and hidden states; the attribute removes one set and adds the other |

An element that has the `-show` / `-hide` pair starts with its hidden classes in `class`.
An element that must leave the layout when hidden also carries the HTML `hidden` attribute
(Tailwind's preflight turns it into `display: none`); the attribute toggles it, never a class.

Attribute options use the Aurelia multi-binding syntax, as written by the PHP widgets:
`bleet-toaster-trigger="level: success; title: Saved; content: Done; duration: 3000"`.

## Abstract components

For a SPA, where the application renders its own markup, the kit gives the behavior of a component as an abstract
class, without markup: the application's element extends it and gives its template — its markup, its classes, its
texts, its icons. The abstract classes are not registered; the element that extends them is, by the application.

```typescript
import { customElement } from 'aurelia';
import { AbstractDialog } from '@blackcube/aurelia-kit';

@customElement('app-drawer')
export class AppDrawer extends AbstractDialog {}
```

- The bindables and the lifecycle of the abstract class are inherited: Aurelia reads the bindables along the prototype
  chain. An element that overrides `attached()` or `detaching()` calls `super`.
- The template binds the members of the instance directly (`${title}`, `toast of toasts`) and gives the refs the names
  the class reads (`ref="dialogElement"`).
- The state classes of the host (`data-<name>-show`, `data-<name>-hide`) and its attributes (`popover`) go on the root
  `<template>` of the template: Aurelia carries them to the host.

| Class | Component |
|---|---|
| `AbstractDialog` | a dialog: modal, drawer — see [Dialogs](#dialogs) |
| `AbstractDropdown` | a dropdown: searchable, multiple — see [`AbstractDropdown`](#abstractdropdown-spa) |
| `AbstractPager` | the pagination of a list — see [`AbstractPager`](#abstractpager-spa) |
| `AbstractToaster` | the toaster — see [Toasts](#toasts) |

## Overlay

### `bleet-overlay`

The backdrop behind modals and drawers. One per page, rendered by `Bleet::overlay()`:

```html
<div bleet-overlay hidden
     class="fixed inset-0 bg-black/70 z-40 lg:z-60 opacity-0 transition-opacity duration-300"
     data-overlay-show="opacity-100"
     data-overlay-hide="opacity-0"></div>
```

Behavior:

- Listens on `Channels.Overlay` for `OverlayAction.Open`, `Close` and `Toggle`.
- Open: removes `hidden`, then applies the show classes on the next frame. Close: applies the hide classes, then
  sets `hidden` back once the transition ends.
- Publishes `OverlayStatus.Opening`, `Opened`, `Closing`, `Closed` on `Channels.OverlayStatus`.
- A click on the backdrop closes it and publishes `OverlayAction.Close` on `Channels.Overlay`, so the open
  modal or drawer closes too.

```typescript
resolve(IEventAggregator).publish(Channels.Overlay, <IOverlay>{ action: OverlayAction.Open });
```

## Dialogs

### `<bleet-dialog>`

One custom element for every dialog — a modal and a drawer only differ by their classes and by the HTML the server
sends. Its template holds no markup of its own:

```html
<dialog ref="dialogElement" class.bind="dialogClass">
    <au-slot name="loader" if.bind="loading"><progress></progress></au-slot>
    <template else>
        <au-compose if.bind="contentView" template.bind="contentView"></au-compose>
        <au-slot else></au-slot>
    </template>
</dialog>
```

Rendered by `Bleet::modal($id)->render()` or `Bleet::drawer($id)->render()`, one per id, usually in the layout:

```html
<bleet-dialog id="editUser"
              data-dialog-class="fixed inset-0 z-50 … transition duration-300 opacity-0"
              data-dialog-show="opacity-100"
              data-dialog-hide="opacity-0"
              load-error="…"
              submit-error="…">
    <div au-slot="loader">…</div>   <!-- frame + spinner shown while the content loads -->
</bleet-dialog>
```

| Host attribute | Meaning |
|---|---|
| `id` | the dialog id, matched against `IModal.id` |
| `data-dialog-class` | classes of the `<dialog>`, including its hidden state classes |
| `data-dialog-show` / `data-dialog-hide` | classes swapped on the `<dialog>` when it opens / closes (the drawer uses `translate-x-0` / `translate-x-full`) |
| `load-error` / `submit-error` | texts of the danger toast when the GET / a form post fails, given by the application (`->loadError('…')`, `->submitError('…')`); without text, the error is only logged |
| `au-slot="loader"` child | the loader; without it, a bare `<progress>` is shown |

Opening — publish on `Channels.Modal`, or put `bleet-modal-trigger` on a button (`Bleet::modal($id)->trigger($url)`,
`Bleet::drawer($id)->trigger($url)`):

```typescript
resolve(IEventAggregator).publish(Channels.Modal, <IModal>{ action: ModalAction.Open, id: 'editUser', url: '/user/42/edit' });
```

Behavior:

- `Open` (or `Toggle` when closed) with a `url`: shows the loader, opens the dialog (`showModal()`, overlay open,
  show classes), GETs the `url` and expects an `IDialogResponse`.
- `content` is the whole HTML of the dialog (frame, header, body, footer), rendered by the server; it becomes the
  view of the `au-compose`, so the `bleet-*` attributes it holds work. A response without `content` keeps the
  current view.
- `Open` (or `Toggle` when closed) with a `content` and no `url`: that HTML is shown as the server's would be, without
  request (the same view, its `bleet-*` attributes, its forms posted by the element) — a page that already holds the
  HTML (a confirmation, a `<template>` of the page).
- A `<form>` submitted inside the dialog is posted by the element (multipart, method from `_method` or the form,
  POST by default, with the clicked submit button `name` / `value`); its `IDialogResponse` is applied the same way.
- A `<form>` marked `data-dialog="native"` is not intercepted: the browser submits it (download, plain post).
- A click on an element inside `[data-dialog="close"]`, the Escape key, or a click on the overlay closes the dialog
  with the hide transition; closing empties the view. A `cancel` coming from an `<input type="file">` (file chooser
  dismissed) does not close it. An `Open` received while the dialog is closing cancels the closing.
- Escape while a menu of the dialog is open (`[aria-expanded="true"]`: `bleet-dropdown`, `bleet-profile`) closes
  that menu, not the dialog.
- Statuses `Opening`, `Opened`, `Closing`, `Closed` (with the `id`) on `Channels.ModalStatus`.

```typescript
interface IDialogResponse {
    content?: string;         // the whole HTML of the dialog
    icon?: string | null;     // not used by the element: the server HTML carries its own icon
    action?: DialogAction;    // Close closes the dialog, RefreshAndClose closes it and reloads the page
    toast?: IToast;           // published on Channels.Toaster
    ajaxify?: IAjaxify;       // published on Channels.Ajaxify
    redirect?: string;        // used when there is no ajaxify
    refresh?: boolean;        // reloads the page when there is neither ajaxify nor redirect
}
```

PHP side, `AureliaCommunication::dialogContent($content)` builds the `content` part of it: the look of the dialog is
in its HTML.

**In a SPA**, the frame is the application's: its element extends `AbstractDialog` (see
[Abstract components](#abstract-components)), its template holds the `<dialog ref="dialogElement">`, and the dialog is
opened without `url`:

```typescript
@customElement('app-drawer')
export class AppDrawer extends AbstractDialog {}
```

```html
<template data-dialog-show="translate-x-0" data-dialog-hide="translate-x-full">
    <dialog ref="dialogElement" class="… translate-x-full" aria-label.bind="title || null">
        <header …>${title} <button type="button" data-dialog="close">…</button></header>
        <au-slot></au-slot>
    </dialog>
</template>
```

```typescript
resolve(IEventAggregator).publish(Channels.Modal, <IModal>{ action: ModalAction.Open, id: 'drawer', title: 'Edit user' });
```

| `AbstractDialog` | Meaning |
|---|---|
| `id` (bindable) | the id of the dialog on `Channels.Modal` |
| `title` | the one of the opening, kept until the dialog is closed |
| `dialogElement` | the `<dialog>` of the template (`ref`) |
| `show(data)`, `close()`, `clear()` | protected, to extend: an opening, a closing, what to clear once closed |

- `Open` (or `Toggle` when closed) opens the dialog; Escape, any `[data-dialog="close"]`, `Close` and `Toggle` close it
  through the hide transition — a menu open inside (`aria-expanded`) is closed first.
- `Open` on a dialog already open only renews its `title`: the page shown in it changed (a creation turned into its
  edition), the dialog stays.
- What the slot holds belongs to the page that projects it, its forms included.
- `ModalStatus.Closed` with the `id` tells the page the dialog is closed (its route can be left).
- `<bleet-dialog>` itself extends `AbstractDialog`, with the server HTML on top of it.

## Ajaxify

### `<bleet-ajaxify>`

A custom element with no markup of its own: its template is `<au-slot if.bind="!ajaxedView">` (the content rendered
by PHP) and `<au-compose if.bind="ajaxedView" template.bind="ajaxedView">` (the content fetched later). Rendered by
`Bleet::ajaxify($id)->url($url)->open()` … `Bleet::ajaxify()->close()`:

```html
<bleet-ajaxify id="contents-list" url="/contents/list">
    … content rendered by PHP …
</bleet-ajaxify>
```

It listens on `Channels.Ajaxify` for its `id`:

- `AjaxifyAction.Refresh`: GETs `url` (the event one, else its own) and replaces its content with the response.
- `AjaxifyAction.Run`: sends `body` (FormData as multipart, anything else as JSON), or the form it contains or is
  inside, with `method` (POST by default) to `url` (the event one, else its own, else the form action), and replaces
  its content with the response.

Both requests carry `X-Requested-For: Ajaxify`, so the server can answer with the fragment only.

### `bleet-ajaxify-trigger`

Posts the inputs it contains (and the `data-ajaxify="{id}"` inputs of its form) to `url` (else the form action) on
`event` (`click` by default), then applies `{element, toast, ajaxify}` from the response. Rendered by
`Bleet::ajaxify()->url($url)->trigger()` as attributes of another element. When the request fails, a danger toast is
published with the texts given by the application, `Bleet::ajaxify()->errorTitle('…')->errorContent('…')`
(options `error-title`, `error-content`); without content, the error is only logged.

```typescript
interface IAjaxify {
    action: AjaxifyAction;   // Refresh = 'refresh', Run = 'run'
    id?: string;             // the zone that answers; a zone ignores the events of other ids
    url?: string;
    method?: string;
    body?: unknown;          // FormData is sent as multipart, anything else as JSON
}
```

## Toasts

### `bleet-toaster`

The toast container. One per page, rendered by `Bleet::toaster()->render()`. It listens on `Channels.Toaster`.

Markup it expects:

```html
<div bleet-toaster popover="manual"
     class="fixed inset-auto top-4 right-0 z-70 m-0 p-0 pr-4 border-0 bg-transparent overflow-visible flex flex-col gap-4 pointer-events-none">

    <!-- one template per UiLevel: info, success, warning, danger -->
    <template data-toaster="success">
        <div class="… translate-x-full opacity-0 transition-all duration-500"
             data-toaster-show="translate-x-0 opacity-100"
             data-toaster-hide="translate-x-full opacity-0">
            …
            <div data-toaster="icon"></div>           <!-- receives the icon template -->
            <p data-toaster="title"></p>             <!-- text; removed when the toast has no title -->
            <div data-toaster="content"></div>       <!-- HTML -->
            <button data-toaster="close">…</button>  <!-- click closes the toast; its screen reader text
                                                          comes from Bleet::toaster()->closeLabel('…') -->
            …
        </div>
    </template>

    <!-- one template per UiToastIcon: information-circle, check-circle, exclamation-triangle, x-circle -->
    <template data-toaster="icon-check-circle"><svg>…</svg></template>
</div>
```

The container is a manual popover (`popover="manual"`): it is shown again on each toast, so that the toasts pass over
a dialog opened by `showModal()` (top layer), and hidden once the last toast is gone. Its classes undo the user agent
box of a popover (`inset`, `margin`, `padding`, `border`, `background`, `overflow`).

Behavior:

- `ToasterAction.Add`: clones `template[data-toaster=<level>]`, puts the icon of
  `template[data-toaster=icon-<icon>]` in the `icon` slot, fills `title` and `content`, appends the card to the
  container, then swaps its hide classes for its show classes. With `duration` > 0 the toast closes itself after
  `duration` ms; `0` keeps it until it is closed.
- `reload` reloads the page, whatever `duration` says (closing a toast and reloading the page are two separate
  things): `false` (default) never reloads; `true` reloads once the toast is closed (click on `close`, end of
  `duration`, `ToasterAction.Remove`), and after 5000 ms when the toast is still there; a number reloads after
  that many milliseconds, the toast closed or not.
- `ToasterAction.Remove` (or a click on `close`): swaps the show classes for the hide classes, waits for the end
  of the transition, removes the card.
- A toast whose `id` is already displayed is ignored. A level without template is logged and ignored.

Publishing a toast from TypeScript:

```typescript
import { resolve, IEventAggregator } from 'aurelia';
import { Channels, IToaster, ToasterAction, UiLevel, UiToastIcon } from '@blackcube/aurelia-kit';

resolve(IEventAggregator).publish(Channels.Toaster, <IToaster>{
    action: ToasterAction.Add,
    toast: {
        level: UiLevel.Success,
        icon: UiToastIcon.Success,
        title: 'Saved',
        content: 'The page has been saved.',
        duration: 5000,
    },
});
```

```typescript
interface IToaster {
    action: ToasterAction;   // Add = 'add', Remove = 'remove'
    toast?: IToast;
}

interface IToast {
    id?: string;             // generated when absent
    level: UiLevel;          // default Info
    icon?: UiToastIcon;      // default Info
    title?: string;
    content: string;         // HTML
    duration?: number;       // ms, 0 = no auto close
    reload?: boolean | number; // false = no reload (default), true = when the toast closes (5000 ms at most), a number = after that many ms
}
```

### `bleet-toast`

Publishes one toast when the page loads (after `DOMContentLoaded`). Rendered by `Bleet::toast()->…->render()`
as a hidden element:

```html
<div hidden bleet-toast="level: success; icon: check-circle; title: Saved; content: Done; duration: 3000"></div>
```

Options: `id`, `level`, `icon`, `title`, `content`, `duration`, `reload` (same meaning as `IToast`).

`reload` is a boolean or a number, so it is bound, not written as a string:

```html
<div hidden bleet-toast="level: success; content: Done; duration: 3000; reload.bind: true"></div>
<div hidden bleet-toast="level: success; content: Done; reload.bind: 2000"></div>
```

### `bleet-toaster-trigger`

Publishes one toast on click. Rendered by `Bleet::toast()->…->trigger()` as attributes of another element:

```html
<button bleet-toaster-trigger="level: success; content: Saved!">Save</button>
```

Options: `id`, `level`, `icon`, `title`, `content`, `duration`, `reload`.

### `AbstractToaster` (SPA)

The toaster of a SPA, where the application renders the markup: the same channel, the same payload and the same state
classes as the `bleet-toaster` attribute, each toast rendered by the template of the application's element, which
extends `AbstractToaster` (see [Abstract components](#abstract-components)). The host is the stack.

```typescript
@customElement('app-toaster')
export class AppToaster extends AbstractToaster {}
```

```html
<template popover="manual" class="fixed inset-auto top-4 right-0 … flex flex-col gap-4 pointer-events-none">
    <div repeat.for="toast of toasts" data-toaster-id.bind="toast.id"
         class="… translate-x-full opacity-0 transition-all duration-500"
         data-toaster-show="translate-x-0 opacity-100"
         data-toaster-hide="translate-x-full opacity-0">
        … ${toast.title} … <div innerhtml.bind="toast.content"></div> …
        <button type="button" click.trigger="onClickClose($event, toast.id)">…</button>
    </div>
</template>
```

| `AbstractToaster` | Meaning |
|---|---|
| `toasts` | the toasts shown: `id`, `level`, `icon`, `title`, `content`, `duration`, with the defaults of the attribute |
| `onClickClose(event, id)` | closes the toast (its button) |

Behavior:

- The root of each rendered toast carries `data-toaster-id="${toast.id}"`: once rendered, its hide classes are
  swapped for its show classes; its button, `ToasterAction.Remove` or the end of its `duration` swap them back, then the
  toast leaves the list once the transition ends.
- With `popover="manual"` on the host, it is shown again on each toast and hidden once the last one is gone, as the
  attribute's container.
- The texts, the icons and the classes are the application's: its i18n, its icon component, its theme.

## Alerts

### `bleet-alert`

A dismissible alert, rendered by `Bleet::alert()->content('…')->dismissible()->render()`:

```html
<div bleet-alert class="border-l-4 p-4 transition-all duration-300 opacity-100 …"
     data-alert-show="opacity-100"
     data-alert-hide="opacity-0">
    …
    <button type="button" data-alert="close">…</button>
</div>
```

Behavior: a click on `[data-alert=close]` sets the alert height to its content height, then to `0` with the hide
classes; once the transition ends, the alert gets `hidden` and is removed.

## Popovers

### `bleet-popover`

A floating label placed next to its trigger. The attribute value is its id; the element is `fixed`:

```html
<div bleet-popover="list-popover-edit"
     class="fixed z-50 hidden … pointer-events-none whitespace-nowrap"
     data-popover-show="block"
     data-popover-hide="hidden">Edit</div>
```

The popover is shown and hidden by its classes, not by the `hidden` attribute: to be placed it is measured with
`style.display = 'block'`, which the `hidden` attribute (`display: none !important`) would defeat.

Behavior:

- Listens on `Channels.Popover` for its `id`: `PopoverAction.Open`, `Close`, `Toggle`.
- Open applies the show classes; with a `rect`, places the popover 10px above it, centered (below it when there is
  no room above), kept 4px inside the viewport. Close applies the hide classes.
- Publishes `PopoverStatus.Opened` / `Closed` with the `id` on `Channels.PopoverStatus`.

```typescript
interface IPopover {
    action: PopoverAction;   // Open = 'open', Close = 'close', Toggle = 'toggle'
    id?: string;             // the popover that answers
    rect?: DOMRect;          // where to place it; without it the popover keeps its position
}
```

### `bleet-popover-trigger`

```html
<a href="…" bleet-popover-trigger="list-popover-edit">…</a>
```

`mouseenter` publishes `PopoverAction.Open` with the bounding rectangle of the element, `mouseleave` publishes
`PopoverAction.Close`. Options: `id`, `absolute` (default `true`; `false` sends no rectangle):
`bleet-popover-trigger="id: list-popover-edit; absolute.bind: false"`.

## Navigation

### `bleet-menu`

The side menu, rendered by `Bleet::sidebar()->…->render()`:

```html
<aside bleet-menu class="fixed inset-y-0 left-0 … transform -translate-x-full lg:translate-x-0 transition-transform …"
       data-menu-show="translate-x-0"
       data-menu-hide="-translate-x-full">
    <button type="button" data-menu="close">…</button>
    …
    <li>
        <button data-menu="toggle-button-pages" aria-expanded="false">
            Pages
            <svg data-menu="icon" data-menu-show="rotate-180">…</svg>
        </button>
        <ul data-menu="toggle-list-pages" hidden>…</ul>
    </li>
</aside>
```

Behavior:

- Listens on `Channels.Menu`: `MenuAction.Open` applies the show classes and opens the overlay, `MenuAction.Close`
  applies the hide classes and closes the overlay, `MenuAction.Toggle` does one or the other. `aria-hidden` follows.
- A click on `[data-menu=close]` closes the menu; the menu closes too when the overlay closes, on `Escape` and on a
  click on a link of the menu (the link is followed).
- Open, the focus is trapped in the menu (`ITrapFocusService`), on `[data-menu=close]` first; once closed, it goes back
  to what opened the menu (the burger).
- The page follows: `<body>` takes the classes of the menu's `data-menu-page-show` while it is open and of its
  `data-menu-page-hide` once closed — `data-menu-page-show="overflow-hidden"` keeps the page from scrolling under it.
  Without these attributes, the page is left as is.
- Publishes `MenuStatus.Opening`, `Opened`, `Closing`, `Closed` on `Channels.MenuStatus`.
- `[data-menu=toggle-button-ID]` shows or hides `[data-menu=toggle-list-ID]` (`hidden` attribute), sets the
  data-menu-show / data-menu-hide classes of its `svg[data-menu=icon]` and its `aria-expanded`. Accordion: opening a
  list closes the other ones. The open state of each list is kept in `localStorage` under `toggle-list-ID`; a button
  added after the menu is attached is linked on its first click.

### `bleet-burger`

The button that opens the menu, rendered by the Header widget (`Bleet::burger()`):

```html
<button type="button" bleet-burger>…</button>
```

A click publishes `MenuAction.Open` on `Channels.Menu`.

### `bleet-profile`

The user menu, rendered by `Bleet::profile()->…->render()`. The attribute value is its optional id:

```html
<div bleet-profile class="relative">
    <button type="button" data-profile="toggle" aria-haspopup="menu" aria-expanded="false">…</button>
    <div data-profile="panel" hidden
         class="absolute … transition transform opacity-0 scale-95 pointer-events-none"
         data-profile-show="opacity-100 scale-100"
         data-profile-hide="opacity-0 scale-95 pointer-events-none">
        <a href="…">…</a>
    </div>
</div>
```

Behavior:

- A click on `[data-profile=toggle]` opens the panel: `aria-expanded`, `hidden` removed, show classes on the next
  frame, focus trapped in the panel (first link or button focused; Tab and the arrow keys move inside it). A second
  click, Escape or a click outside closes it: hide classes, then `hidden` once the transition ends.
- `ProfileAction.Close` on `Channels.Profile` closes it (every profile without `id`, this one with its `id`).
- Publishes `ProfileStatus.Opening`, `Opened`, `Closing`, `Closed` with the `id` on `Channels.ProfileStatus`.

### `bleet-tabs`

Tabs, rendered by `Tab::widget()->begin()` … `TabPanel::begin('Label', active: true)` … `Tab::end()`:

```html
<div bleet-tabs>
    <select data-tabs="select" aria-label="…">
        <option value="0" selected>Profile</option>
        <option value="1">Settings</option>
    </select>
    <nav aria-label="…">
        <button type="button" role="tab" data-tabs="tab-0" aria-selected="true" class="… active classes">Profile</button>
        <button type="button" role="tab" data-tabs="tab-1" aria-selected="false" class="… inactive classes">Settings</button>
    </nav>
    <div role="tabpanel" data-tabs="panel-0" aria-hidden="false">…</div>
    <div role="tabpanel" data-tabs="panel-1" aria-hidden="true" hidden>…</div>
</div>
```

Behavior:

- The classes of the active and inactive buttons are read once from the markup (the first
  `[aria-selected=true]` and `[aria-selected=false]` buttons).
- A click on `[data-tabs=tab-N]` gives it the active classes and `aria-selected="true"` (the others the inactive
  ones), shows `[data-tabs=panel-N]` (`hidden` removed, `aria-hidden="false"`), hides the other panels, and sets the
  select to `N`.
- Changing the select clicks the matching button.

### `AbstractPager` (SPA)

The pagination of a list in a SPA — bleet's `Pager` widget with buttons instead of links: the application's element
extends `AbstractPager` (see [Abstract components](#abstract-components)) and renders the window of numbers around the
current page. The pagination is `@blackcube/aurelia-api`'s (`IPagination`), given as it is by the page; a page chosen is
announced on the host (`PagerEvent.Change`, `bleet-page`, its `detail` an `IPagerDetail`): the page writes it in its URL
and reloads its list, whose new pagination comes back.

```typescript
@customElement('app-pager')
export class AppPager extends AbstractPager {}
```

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
<app-pager pagination.bind="pagination" bleet-page.trigger="onChangePage($event)"></app-pager>
```

| `AbstractPager` | Meaning |
|---|---|
| `pagination` | `IPagination`: `limit`, `currentPage`, `totalPages`, `totalCount` |
| `maxButtonCount` | how many numbers at most (10) |
| `page`, `numbers`, `begin`, `end` | the page shown, the window of numbers around it, the range of the items shown |
| `selectedPage` | two-way with a dropdown of the pages (a narrow screen): a choice in it goes to that page |
| `onClickPage(event, number)` | a number, previous, next |
| `refreshed()` | protected, to extend: what the element adds once the pages are computed again |

## Forms

### `bleet-password`

A password field with a show/hide button, rendered by `Bleet::input($model, 'password')->password()->showable()`:

```html
<div bleet-password class="relative …">
    <input type="password" …>
    <button type="button" data-password="toggle">
        <span data-password="icon-hidden" data-password-show data-password-hide="hidden">…</span>
        <span data-password="icon-visible" data-password-show data-password-hide="hidden" class="hidden">…</span>
    </button>
</div>
```

A click on `[data-password=toggle]` switches the input between `password` and `text`, and sets the show / hide
classes of the two icons (`icon-visible` shown while the password is visible).

### `bleet-dropdown`

Every select of Bleet, rendered by `Bleet::select($model, 'country')->optionsData([…])`; `->searchable()`,
`->multiple()` and `->withTags()` add the search, the multiple choice and the tags. The native `<select>` stays
the value holder (it is what the form posts):

```html
<div bleet-dropdown class="relative">
    <select name="…" class="sr-only" aria-hidden="true" tabindex="-1">…</select>
    <button type="button" aria-haspopup="listbox" aria-expanded="false">
        <span data-dropdown="value"></span>
        …
    </button>
    <div data-dropdown="items" role="listbox" tabindex="-1" hidden>
        <div data-dropdown="items-container"></div>
        <template data-dropdown="item-template">
            <button type="button" data-value
                    data-dropdown-show="… selected classes"
                    data-dropdown-hide="… unselected classes">
                <span data-dropdown="item-text"></span>
                <span data-dropdown="item-check" data-dropdown-show="…" data-dropdown-hide="hidden …">…</span>
            </button>
        </template>
        <template data-dropdown="group-template">
            <div data-dropdown="group" role="presentation"><span data-dropdown="group-label"></span></div>
        </template>
    </div>
</div>
```

| Markup | Meaning |
|---|---|
| `[data-dropdown=value]` in the button | the selected option (no tags) |
| `[data-dropdown=tags]` in the button | the tags of the selected options (`->withTags()`), with `[data-dropdown=placeholder]` shown while nothing is selected (`hidden` attribute) |
| `<template data-dropdown="tag-template">` | one tag: an element with `data-tag-value`, its `[data-dropdown=tag-text]` and a `[data-dropdown=tag-remove]` button |
| `[data-dropdown=search]` | the search input (`->searchable()`) |
| `[data-dropdown=items-container]` | where the items are appended |
| `[data-dropdown=empty]` | the "no result" text, `hidden` until a search matches nothing |
| `data-dropdown-disabled="classes"` on the item template | the classes of an item whose option is disabled |
| `<template data-dropdown="count">` | the button text when several options are selected without tags, `{count}` being their number (`->selectedCountText('{count} selected')`); without it, the number alone |

Behavior:

- The items are cloned from `item-template` for each option, and from `group-template` for each non empty
  `<optgroup>`; they are rebuilt when the options of the native select change, inside an `<optgroup>` too.
- A value set on the native select by the page is shown as soon as a `change` event is dispatched on it.
- The selected items and their `item-check` get their data-dropdown-show classes, the others their
  data-dropdown-hide classes.
- The button opens the panel (`hidden` removed, focus trapped; Escape or a click outside closes it).
- A choice dispatches a bubbling `change` on the native select. Multiple: a click toggles the option and the panel
  stays open; single: a click selects the option and closes it.
- A disabled `<option>` gives a disabled item (`aria-disabled`, data-dropdown-disabled classes) that cannot be
  chosen.
- The search filters the items on their text (`hidden` attribute), hides the groups left without visible item,
  shows `[data-dropdown=empty]` when nothing matches; closing the panel clears it.
- On open, the focus goes to the search input (or the selected item); the panel comes into view (at the bottom of a
  dialog it opens under the edge of the screen), then the selected item is scrolled into view.
- Without tags, the button shows the placeholder option (value `''`) when nothing is selected, the option when one
  is selected, the `count` template text beyond.
- The panel does not open while the native select is disabled.

### `AbstractDropdown` (SPA)

The dropdown of a SPA, driven by its data rather than by a native select: the application's element extends
`AbstractDropdown` (see [Abstract components](#abstract-components)) and renders its rows; the values are typed — an
id, an enum — and bound both ways.

```typescript
@customElement('app-select')
export class AppSelect<T> extends AbstractDropdown<T> {}
```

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

| `AbstractDropdown` | Meaning |
|---|---|
| `options` | `IDropdownOption[]`: `value`, `label`, `group`, `disabled` |
| `value`, `values` | two-way: the choice, or the choices with `multiple` |
| `multiple`, `disabled`, `placeholder` | bindables |
| `open`, `query`, `empty` | the panel is open; the text searched (the search field binds it); nothing matches |
| `groups`, `selection` | the rows matching the query by group (`IDropdownRow`: `value`, `label`, `disabled`, `selected`); the rows chosen |
| `button`, `panel`, `search` | the button, the panel and the optional search field of the template (`ref`) |
| `onClickToggle(event)`, `onClickItem(event, row)`, `onClickRemove(event, row)` | the button, a row, the remove control of a tag |

- A single choice sets `value` and closes the panel; with a `placeholder`, a first row sets it back to `null`. A
  multiple one toggles in `values`, the panel staying open.
- The rows are built once per set of options; a choice changes their state in place, the rendered rows stay. A list
  computed again with the same content (a new array, the same options) is not a new set: the rows stay too, and so
  does the one that has the focus.
- Open, the focus is trapped in the panel (`ITrapFocusService`): Tab loops, the arrows move, Escape and a click outside
  close it. It opens on the search field, else on its selection, scrolled into view once the panel itself is in view.
- A remove control inside the button is not a `<button>`: the HTML parser closes a button at the next one.

### `bleet-focus`

An element that takes the focus as it appears — a field or a message shown later (a condition of the page, a fragment
loaded by ajaxify):

```html
<input bleet-focus …>
```

When attached, the element is focused on the next frame; the browser brings it into view.

### `bleet-first-error`

A form whose first field in error takes the focus when the page says « refused » (a SPA validating its form before
posting it):

```html
<form bleet-first-error="account" submit.trigger="onSubmit($event)" novalidate>
    <input aria-invalid.bind="…" …>
</form>
```

`Channels.Form` carries `IForm` (`{ action: FormAction.FirstError, id?: string }`): the form whose `id` is given,
every form without id, focuses its first `[aria-invalid=true]` on the next frame — once the invalid marks of the fields
are rendered. A form without a field in error does nothing.

```typescript
resolve(IEventAggregator).publish(Channels.Form, <IForm>{ action: FormAction.FirstError, id: 'account' });
```

## Upload channel

`Channels.Upload` carries `IUpload` (`{ action: UploadAction.Reset, id?: string }`) for the upload bridges
(`@blackcube/aurelia-bridge-resumablejs`): `Reset` empties the upload whose `id` is given, every upload without id.

```typescript
resolve(IEventAggregator).publish(Channels.Upload, <IUpload>{ action: UploadAction.Reset, id: 'document-file' });
```

## Exports

Attributes: `BleetToasterCustomAttribute`, `BleetToastCustomAttribute`, `BleetToasterTriggerCustomAttribute`,
and the attributes of the other widgets. Abstract components: `AbstractDialog`, `AbstractDropdown`, `AbstractPager` (its `PagerEvent`, `IPagerDetail`),
`AbstractToaster`. Enums: `Channels`, `ToasterAction`, `ToasterStatus`, `UiLevel`,
`UiToastIcon`, `UiIcon`, and the actions and statuses of the other channels. Interfaces: `IToaster`, `IToast`,
and the payloads of the other channels. Services: `IStorageService`, `ITransitionService`, `ITrapFocusService`.

## License

BSD-3-Clause, see [LICENSE.md](LICENSE.md).
