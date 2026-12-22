# aurelia-kit — Overlay and dialogs

Files: `src/attributes/overlay.ts`, `src/abstracts/components/abstract-dialog.ts`, `src/components/blak-dialog.ts`,
`src/components/blak-dialog.html`, `src/attributes/dialog-trigger.ts`, `src/interfaces/dialog.ts`.

## `blak-overlay`

| | Behaviour | Ref |
|---|---|---|
| open | if `hidden`: run → before: `Opening`, `hidden = false`, next frame `setState(show)`; after: `Opened` | `src/attributes/overlay.ts:50-65` |
| close | if not `hidden`: run → before: `Closing`, `setState(hide)`; after: `hidden = true`, `Closed` | `:66-78` |
| click on it | `preventDefault`, `close()`; NOTHING published on `Channels.Overlay` | `:95-99` |
| under a `showModal()` dialog | unreachable: a click outside the dialog frame hits the dialog (tested `test/overlay-dialog.spec.ts:457`) | |

## `AbstractDialog` (the base of `<blak-dialog>`)

| | Behaviour | Ref |
|---|---|---|
| bindable | `id` | `src/abstracts/components/abstract-dialog.ts:18` |
| `title` | set from `data.title` at the opening, cleared once closed | `:46-49`, `:67` |
| open | `closing = false`; run → before: `Overlay` open, `Opening`, `showModal()`, next frame `setState(dialog, show, source: host)`; after: `Opened` | `:74-86` |
| close | `closing = true`; run → before (if still closing): `Closing`, `Overlay` close, `setState(hide)`; after (if still closing): `dialog.close()`, `title = ''`, `clear()`, `Closed` | `:55-72` |
| `Open` | closed or closing → `show(data)`; open → only `title = data.title ?? ''` | `:88-106` |
| `Close` | only when open | |
| `Toggle` | open → close; else → `show(data)` | |
| `cancel` (Escape) | only when `event.target === dialogElement` (an `<input type="file">` cancel bubbles); `preventDefault`; a `[aria-expanded="true"]` inside → its `click()`, else `close()` | `:113-123` |
| click | inside `[data-dialog="close"]` → `close()` | `:125-131` |
| protected | `show(data)`, `close()`, `clear()` | |

## `<blak-dialog>`

| Bindable | Attribute | |
|---|---|---|
| `dialogClass` | `data-dialog-class` | classes of the `<dialog>` |
| `loadError` | `load-error` | danger toast text on a failed GET; `''` → no toast |
| `submitError` | `submit-error` | danger toast text on a failed post; `''` → no toast |

Template: `<dialog ref="dialogElement" class.bind="dialogClass" aria-label.bind="title || null">`; loader slot while
`loading`, else `<au-compose template.bind="contentView">` when `contentView`, else the default `<au-slot>`
(`src/components/blak-dialog.html`).

| Step | Behaviour | Ref |
|---|---|---|
| `show(data)` | `url` non empty → `loadFromUrl(url)`; else `contentView = data.content ?? null`; then `super.show` | `src/components/blak-dialog.ts:45-52` |
| `loadFromUrl` | `loading = true`; `api.url(url).get<IDialogResponse>()` → `applyResponse`; failure → `close()`, error toast; finally `loading = false` | `:103-118` |
| submit | form found, `contentView !== null` (server HTML shown), not `data-dialog="native"` → `preventDefault`; `FormData(form)` + submitter name/value; method `_method` > `method` attribute > `POST`; `api.url(form.action).fromMultipart(fd).request(method)` → `applyResponse`; failure → error toast, dialog stays | `:66-101` |
| `applyResponse` | non empty `content` → `contentView`; then actions | `:120-125` |
| actions | `close` / `refreshAndClose` → `close()`; `toast` → `Toaster` add and then `ajaxify` → `Ajaxify` publish (`publishToastAndAjaxify()`); without `ajaxify`: `redirect` → `location.href`, ELSE `refresh` or `refreshAndClose` → `location.reload()` | `:127-141` |
| `clear()` | `contentView = null`, `loading = false` | `:54-57` |

```typescript
interface IDialogResponse { icon?: string | null; content?: string; action?: DialogResponseAction; toast?: IToast; ajaxify?: IAjaxify; redirect?: string; refresh?: boolean; }
enum DialogResponseAction { Keep = 'keep', Close = 'close', RefreshAndClose = 'refreshAndClose' }
```

`icon` is not read. PHP: `AureliaCommunication::dialogContent($content)`.

## `blak-dialog-trigger`

Bindables `id` (default), `url`. Click → `preventDefault`, publish `Dialog` `{ action: Toggle, id, url }`
(`src/attributes/dialog-trigger.ts:44-53`). PHP: `Bleet::modal($id)->trigger($url)`, `Bleet::drawer($id)->trigger($url)`.

## Pitfalls

- A form of the DEFAULT SLOT is not posted by the element (`contentView === null`): it belongs to the projecting page.
- `form.action` is absolute: an HTTP `baseUrl` breaks the post (see `integration.md`).
- An `Open` with `url` on an already open dialog does NOT load the url: it only renews `title`.
