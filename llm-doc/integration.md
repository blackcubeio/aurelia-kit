# aurelia-kit — Integration

## Split

- Package: the behavior of the widgets (attributes, `<blak-dialog>`, `<blak-ajaxify>`), the channels, the abstract
  components, the services. No markup, no CSS, no text.
- Server (`blackcube/bleet`, PHP): the markup, its classes, its texts; the HTML of a dialog and the JSON of its answers
  (`AureliaCommunication`); the fragments of ajaxify.
- Application: registers `BlakConfiguration` (with the options of `@blackcube/aurelia-api`), enhances the page or
  renders its SPA; publishes on the channels; in a SPA, its elements extending the abstract components.

## Installation

```bash
npm install @blackcube/aurelia-kit @blackcube/aurelia-api
```

Peers: `aurelia` `^2.0.0-rc.2`, `@blackcube/aurelia-api` `^1.0.0`.

## Configuration

```typescript
const au = new Aurelia();
au.register(BlakConfiguration.customize((config) => {
    config.transports = Transport.Http;       // options of @blackcube/aurelia-api
}));
au.enhance({ host: document.body, component: {} });
```

| Element | Note |
|---|---|
| `BlakConfiguration.register(container)` | `ApiConfiguration` (customized with the callback when given), then the 21 `DefaultComponents` (`src/index.ts:169-205`) |
| `customize(cb)` | a new configuration object; the kit has no option of its own |
| HTTP `baseUrl` | NONE in Enhance mode: `<blak-dialog>` posts, `<blak-ajaxify>` `run` and `blak-ajaxify-trigger` without url use `form.action`, absolute; a `baseUrl` is prefixed to it and the request fails. A limit, not a bug: no fix in the kit nor in `@blackcube/aurelia-api` |
| CSRF | the `<meta name="csrf">` of `@blackcube/aurelia-api`; `blak-ajaxify-trigger` also copies the `_csrf` field of its form |

## Bridges

| Package | Attribute | Registration |
|---|---|---|
| `@blackcube/aurelia-bridge-quill` | `blak-quilljs` | `QuillConfiguration` |
| `@blackcube/aurelia-bridge-jsoneditor` | `blak-jsoneditor` | `JsonEditorConfiguration` |
| `@blackcube/aurelia-bridge-prismjs` | `blak-prismjs` | `PrismjsConfiguration` |
| `@blackcube/aurelia-bridge-resumablejs` | `blak-upload` | `ResumableConfiguration` (peer of the kit; `Channels.Upload`) |

`au.register(BlakConfiguration, QuillConfiguration, …)`.

## Build

| Script (`package.json`) | Does |
|---|---|
| `npm run build` | `rimraf ./dist`, `vite build` (library mode, Aurelia plugin, `.html` templates paired; `aurelia`, `@aurelia/*`, `@blackcube/aurelia-api` external), `tsc --emitDeclarationOnly` → `dist/index.es.js`, `dist/types/` |
| `prepublishOnly` | `npm run build` |
| `npm test` | Vitest in Chromium (Playwright); needs `php` |

## Tests

- `test/*.spec.ts` in a real Chromium (`vitest.config.mts`, `@vitest/browser-playwright`, `playwright` pinned to
  1.64.0): the markup enhanced by `BlakConfiguration` (`test/kit.ts`), the real `<dialog>`, the real transitions — a
  40 ms `fade`, a 500 ms `slow` —, the real fetch. No mock.
- `test/global-setup.ts` starts `php -S` on a free port with `test/server-php/router.php` (the HTML of a dialog, the
  answers to its forms, the fragments and the answers of ajaxify), provides its origin (`inject('server')`), stops it
  after.
- On 2026-12-19: 151 passed, 8 files.
