# aurelia-kit — Ajaxify

Files: `src/components/blak-ajaxify.ts`, `src/attributes/ajaxify-trigger.ts`.

## `<blak-ajaxify>`

Bindables `id`, `url`. Template: the default slot while `ajaxedView` is null, then `<au-compose
template.bind="ajaxedView">`. Subscribes `Channels.Ajaxify` at `attaching`.

| | Behaviour | Ref |
|---|---|---|
| targeting | `isTargeted(data.id, id)`: no id → every zone | `src/components/blak-ajaxify.ts:53` |
| `refresh` | url = event url (non empty) else own `url`; needs `length > 1`; `api.url(url).withInputCodec(AjaxifyCodec.codec).toText().get()` → `ajaxedView = body` | `:66-87` |
| `run` | url = event url else own url else `action` of `findForm()`; method = event `method` (non empty) else `POST`, uppercased; body: `FormData` → `fromMultipart`, other object → `fromJson`, none → `fromMultipart(new FormData(findForm()))` when a form; `.toText().request(method)` → `ajaxedView = body` | `:93-138` |
| `findForm()` | `element.querySelector('form') ?? element.closest('form')` | `:40-42` |
| failure | logged; the content stays | |
| no url | `run`: warning logged | `:134-136` |

`null` from the server JSON counts as no value (url, method). An event without id reaches every zone
(`test/ajaxify.spec.ts:114`).

## `blak-ajaxify-trigger`

| Bindable | Default | |
|---|---|---|
| `url` (default property) | `''` | else `form.action` of `closest('form')` |
| `verb` | `''` | else `form.method` of the closest form, else `POST` |
| `event` | `click` | listened on the element |
| `id` | `''` | adds `[data-ajaxify="<id>"]` of the closest form |
| `mode` | `classic` | `AjaxifyTriggerMode.Classic` / `PublishOnly` (`publishOnly`) |
| `target` | `''` | publishOnly: the `<blak-ajaxify>` id |
| `method` | `POST` | publishOnly: the method of the published `run` |
| `errorTitle`, `errorContent` | `''` | danger toast (5000 ms) on failure; no content → only logged |

The event: `preventDefault`, `stopPropagation` (`src/attributes/ajaxify-trigger.ts:58-70`).

### classic

| Step | Ref |
|---|---|
| FormData: inputs/selects/textareas INSIDE the element (checkbox/radio when checked, value or `on`; named only), the submitter of a `SubmitEvent`, `_csrf` of the closest form, `[data-ajaxify="<id>"]` of the form | `:162-207` |
| `api.url(url).fromMultipart(fd).request<IAjaxifyResponse>(verb)` | `:127-131` |
| answer `element` → `syncElement` in place: attributes copied/removed, input value/checked, children aligned by index | `:235-272` |
| answer `toast` → `Toaster` add; `ajaxify` → `Ajaxify` publish, through `publishToastAndAjaxify()` | `:139` |
| no url → warning | `:156-158` |

```typescript
interface IAjaxifyResponse { element?: string; toast?: IToast; ajaxify?: IAjaxify; }   // not exported
```

### publishOnly

No request: for each `[data-ajaxify="<id>"]` field of the form with `data-ajaxify-target`, copy its value into
`input[name=<target>]` of the element; enable the disabled fields of the element; publish
`Ajaxify { action: run, id: target, url (or undefined), method }` (`:79-111`).

## `publishToastAndAjaxify(ea, response)` (`src/utils/response.ts:18-29`)

`response: IToastAjaxify` (`{ toast?: IToast | null; ajaxify?: IAjaxify | null }`, `:8-11`): a `toast` → `Toaster`
`{ action: add, toast }`; then an `ajaxify` → `Ajaxify` publish; missing or `null` → nothing. Used by
`blak-ajaxify-trigger` (classic answer) and `<blak-dialog>` (actions); exported for the attributes of an application
that call the server themselves (tested `test/response.spec.ts`).
