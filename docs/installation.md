# Installation

## npm

```bash
npm install @blackcube/aurelia-kit @blackcube/aurelia-api
```

Peer dependencies: `aurelia` `^2.0.0-rc.2`, `@blackcube/aurelia-api` `^2.0.0`.

The package is ESM only (`dist/index.es.js`, built by Vite in library mode); `aurelia`, `@aurelia/*` and
`@blackcube/aurelia-api` are left out of the bundle, the application brings them.

## Register the configuration

Once, at the start of the application, then enhance the page the server rendered:

```typescript
import Aurelia from 'aurelia';
import { BlakConfiguration } from '@blackcube/aurelia-kit';

const au = new Aurelia();
au.register(BlakConfiguration);
au.enhance({ host: document.body, component: {} });
```

`BlakConfiguration` registers `ApiConfiguration` of `@blackcube/aurelia-api`, then every attribute and element of the
kit. The abstract components are not registered: the elements of the application that extend them are, by the
application.

## Options

`BlakConfiguration.customize(callback)` gives the callback to `ApiConfiguration.customize()`: the options are those of
`@blackcube/aurelia-api` — transports, CSRF, codecs, pagination.

```typescript
import { BlakConfiguration } from '@blackcube/aurelia-kit';
import { Transport } from '@blackcube/aurelia-api';

au.register(
    BlakConfiguration.customize((config) => {
        config.transports = Transport.Http;
        config.csrf = { enabled: true, metaName: 'csrf', headerName: 'X-CSRF-Token' };
    })
);
```

The kit adds no option of its own.

## The bridges

The widgets that need a third-party library come as bridges, registered next to `BlakConfiguration`:

| Bridge | Attribute | Library |
|---|---|---|
| `@blackcube/aurelia-bridge-quill` | `blak-quilljs` | Quill |
| `@blackcube/aurelia-bridge-jsoneditor` | `blak-jsoneditor` | JSONEditor |
| `@blackcube/aurelia-bridge-prismjs` | `blak-prismjs` | Prism |
| `@blackcube/aurelia-bridge-resumablejs` | `blak-upload` | Resumable.js |

```typescript
au.register(BlakConfiguration, QuillConfiguration, ResumableConfiguration);
```

## In Enhance mode, no `baseUrl` on HTTP

`<blak-dialog>` (a form posted), `<blak-ajaxify>` (`Run` without url) and `blak-ajaxify-trigger` (without url) send
their request to the `action` of the form — an absolute URL, as the browser gives it. A `baseUrl` on the HTTP transport
is prefixed to it, and the request does not reach the server.

A page rendered by the server and enhanced keeps the HTTP transport without `baseUrl`: the URLs of its markup are the
server's already.
