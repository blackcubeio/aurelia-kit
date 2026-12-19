# Overlay and dialogs

## `blak-overlay`

The backdrop behind the menu and the dialogs. One per page, rendered by `Bleet::overlay()`:

```html
<div blak-overlay hidden
     class="fixed inset-0 bg-black/70 z-40 opacity-0 transition-opacity duration-300"
     data-overlay-show="opacity-100"
     data-overlay-hide="opacity-0"></div>
```

- `OverlayAction.Open`, `Close` and `Toggle` on `Channels.Overlay`. Open: `hidden` removed, the show classes on the
  next frame. Close: the hide classes, then `hidden` once the transition has ended.
- `OverlayStatus.Opening`, `Opened`, `Closing`, `Closed` on `Channels.OverlayStatus`, with its id.
- A click on it closes it — it publishes nothing on `Channels.Overlay`: its statuses say it. The menu follows
  `OverlayStatus.Closing` and closes.
- A dialog opened by `showModal()` covers the overlay: a click outside the frame of the dialog reaches the dialog, not
  the overlay, and closes nothing.

## `<blak-dialog>`

One custom element for every dialog: a modal and a drawer only differ by their classes and by the HTML the server
sends. Its template holds no markup of its own:

```html
<dialog ref="dialogElement" class.bind="dialogClass" aria-label.bind="title || null">
    <au-slot name="loader" if.bind="loading"><progress></progress></au-slot>
    <template else>
        <au-compose if.bind="contentView" template.bind="contentView"></au-compose>
        <au-slot else></au-slot>
    </template>
</dialog>
```

Rendered by `Bleet::modal($id)->render()` or `Bleet::drawer($id)->render()`, one per id, usually in the layout:

```html
<blak-dialog id="editUser"
             data-dialog-class="fixed inset-0 z-50 … transition duration-300 opacity-0"
             data-dialog-show="opacity-100"
             data-dialog-hide="opacity-0"
             load-error="The page could not be loaded."
             submit-error="The form could not be sent.">
    <div au-slot="loader">…</div>
</blak-dialog>
```

| Host attribute | Meaning |
|---|---|
| `id` | the id of the dialog on `Channels.Dialog` |
| `data-dialog-class` | the classes of the `<dialog>`, its hidden state included |
| `data-dialog-show` / `data-dialog-hide` | the classes swapped on the `<dialog>` (a drawer: `translate-x-0` / `translate-x-full`) |
| `load-error` / `submit-error` | the text of the danger toast when the GET / a form posted fails; without text, the error is only logged |
| `au-slot="loader"` child | the loader shown while the HTML loads; without it, a bare `<progress>` |

### Opening

```typescript
resolve(IEventAggregator).publish(Channels.Dialog, <IDialog>{ action: DialogAction.Open, id: 'editUser', url: '/users/42/edit' });
```

| The opening carries | The dialog shows |
|---|---|
| a `url` | the loader, then the `content` of the answer of a GET to the url |
| a `content`, no `url` | that HTML, as the server's would be, without request |
| neither | its default slot, the `title` of the opening on `$host.title` |

The dialog opens with `showModal()`, the overlay opens (`OverlayAction.Open`), the show classes are set on the next
frame. `DialogStatus.Opening`, then `Opened` once the transition has ended.

The HTML becomes the view of the `au-compose`: the `blak-*` attributes it holds work, a `blak-password`, a
`blak-dropdown` as much as in the page.

### `blak-dialog-trigger`

```html
<button type="button" blak-dialog-trigger="id: editUser; url: /users/42/edit">Edit</button>
```

A click publishes `DialogAction.Toggle` with its `id` and `url` on `Channels.Dialog`: a first click opens the dialog, a
second closes it. Rendered by `Bleet::modal($id)->trigger($url)` and `Bleet::drawer($id)->trigger($url)`.

### Forms

A `<form>` of the HTML of the server is posted by the element:

- multipart (`FormData`), with the `name` and `value` of the submit button clicked;
- to the `action` of the form;
- with the method of its `_method` field, else its `method` attribute, else `POST`.

The answer is applied as the answer of the opening. A form marked `data-dialog="native"` is left to the browser (a
download, a plain post); a form of the default slot belongs to the page that projects it.

### The answer of the server

```typescript
interface IDialogResponse {
    content?: string;                 // the whole HTML of the dialog: frame, header, body, footer
    action?: DialogResponseAction;    // Keep, Close, RefreshAndClose
    toast?: IToast;                   // published on Channels.Toaster
    ajaxify?: IAjaxify;               // published on Channels.Ajaxify
    redirect?: string;                // followed when there is no ajaxify
    refresh?: boolean;                // reloads the page when there is neither ajaxify nor redirect
    icon?: string | null;             // not read by the element: the HTML carries its icon
}
```

| | Effect |
|---|---|
| `content` | becomes the view; an answer without `content` keeps the current view |
| `action: 'close'` | closes the dialog |
| `action: 'refreshAndClose'` | closes it and reloads the page (as `refresh: true`) |
| `action: 'keep'`, none | the dialog stays |
| `toast` | published on `Channels.Toaster` |
| `ajaxify`, else `redirect`, else `refresh` | the first one given: a zone refreshed, a page followed, the page reloaded |

On the PHP side, `AureliaCommunication::dialogContent($content)` builds the `content`.

A GET that fails closes the dialog and publishes the `load-error` toast; a post that fails publishes the `submit-error`
toast, the dialog stays.

### Closing

- A click inside an element `[data-dialog="close"]`, Escape, `DialogAction.Close`, `DialogAction.Toggle` on an open
  dialog: the hide classes, the overlay closed, `DialogStatus.Closing`; once the transition has ended, `close()` of
  the `<dialog>`, the view emptied, `DialogStatus.Closed`.
- Escape while a menu of the dialog is open (`[aria-expanded="true"]`: a `blak-dropdown`, a `blak-profile`) closes that
  menu, not the dialog.
- A `cancel` coming from an `<input type="file">` (the file chooser dismissed) does not close it.
- An `Open` received while the dialog is closing cancels the closing.
- An `Open` received while the dialog is open only renews its `title`.

## In a SPA

The frame is the application's: its element extends `AbstractDialog`, its template holds the
`<dialog ref="dialogElement">`. See [abstract-components.md](abstract-components.md).
