# Ajaxify

## `<blak-ajaxify>`

A zone of the page whose content is fetched again. Its template shows what the server rendered until a content is
fetched, then that content:

```html
<au-slot if.bind="!ajaxedView"></au-slot>
<au-compose if.bind="ajaxedView" template.bind="ajaxedView"></au-compose>
```

Rendered by `Bleet::ajaxify($id)->url($url)->open()` … `Bleet::ajaxify()->close()`:

```html
<blak-ajaxify id="contents-list" url="/contents/list">
    … the content rendered by the server …
</blak-ajaxify>
```

It listens to `Channels.Ajaxify`:

| Action | Request | URL |
|---|---|---|
| `AjaxifyAction.Refresh` | GET | the `url` of the event, else its own |
| `AjaxifyAction.Run` | `method` of the event (`POST` by default), the `body` of the event — `FormData` as multipart, an object as JSON —, else the form the zone holds or is inside, as multipart | the `url` of the event, else its own, else the `action` of that form |

```typescript
resolve(IEventAggregator).publish(Channels.Ajaxify, <IAjaxify>{ action: AjaxifyAction.Refresh, id: 'contents-list' });
```

- The answer is text: it replaces the content of the zone, its `blak-*` attributes working.
- Both requests carry `X-Requested-For: Ajaxify` (`AjaxifyCodec` of `@blackcube/aurelia-api`): the server answers with
  the fragment only.
- An event without id reaches every zone; with an id, the zone that has it.
- A `url`, a `method` given `null` by the server (`AureliaCommunication::ajaxify()`) is no value, as missing or empty.
- A request that fails is logged; the zone keeps its content.

## `blak-ajaxify-trigger`

An element that posts its fields and applies the answer, without leaving the page: a row of a list, a switch, a
button. Rendered by `Bleet::ajaxify()->url($url)->trigger()` as attributes of another element.

```html
<tr blak-ajaxify-trigger="url: /contents/42/toggle; id: row-42; error-title: Error; error-content: Not saved.">
    <td><input type="checkbox" name="active" value="1" checked></td>
</tr>
```

| Option | Default | |
|---|---|---|
| `url` | the `action` of the closest form | where the request goes |
| `verb` | the `method` of the closest form, else `POST` | the method |
| `event` | `click` | the DOM event that sends it |
| `id` | | adds the fields of the closest form marked `data-ajaxify="<id>"` |
| `mode` | `classic` | `classic` or `publishOnly` |
| `target`, `method` | `''`, `POST` | `publishOnly`: the zone that runs the request, its method |
| `error-title`, `error-content` | | the texts of the danger toast when the request fails; without content, the error is only logged |

### `classic`

The event sends, as multipart, the fields the element holds (a checkbox or a radio when checked, `on` without value),
the submit button clicked, the `_csrf` field of the form, and the fields of the form marked `data-ajaxify="<id>"`. The
answer is read as JSON:

```typescript
interface IAjaxifyResponse {
    element?: string;    // the new HTML of the element: its attributes, its fields, its children aligned on it
    toast?: IToast;      // published on Channels.Toaster
    ajaxify?: IAjaxify;  // published on Channels.Ajaxify: a zone refreshed
}
```

`element` updates the element in place: its attributes are those of the new HTML, the value or the checked state of a
field follows, its children are aligned one by one. The state changes only on the answer of the server.

### `publishOnly`

The element sends nothing itself: it enables its disabled fields, copies into its hidden field named by
`data-ajaxify-target` the value of each field of the form marked `data-ajaxify="<id>"`, and publishes
`AjaxifyAction.Run` for the zone `target`, with its `url` and `method`. The zone posts the form.

```html
<div blak-ajaxify-trigger="mode: publishOnly; id: row; target: contents-list; method: PATCH">…</div>
```

## The answer of the server in an application attribute

An attribute of the application that calls the server itself (a drag and drop, an upload) applies the toast and the
ajaxify of the answer as `blak-ajaxify-trigger` and `<blak-dialog>` do:

```typescript
import { publishToastAndAjaxify, type IToastAjaxify } from '@blackcube/aurelia-kit';

this.apiService
    .url(this.url)
    .request<IToastAjaxify>('POST')
    .then((response) => {
        publishToastAndAjaxify(this.ea, response.body);
    });
```

The toast is published on `Channels.Toaster` (`ToasterAction.Add`), then the ajaxify on `Channels.Ajaxify`; what the
answer does not carry, or carries as `null`, is not published.
