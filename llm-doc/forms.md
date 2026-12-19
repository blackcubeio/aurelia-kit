# aurelia-kit — Forms

Files: `src/attributes/password.ts`, `dropdown.ts`, `focus.ts`, `first-error.ts`.

## `blak-password`

`[data-password=toggle]` click → input `type` password ↔ text; `[data-password=icon-hidden]` hide / show,
`[data-password=icon-visible]` show / hide (`password` state classes) (`src/attributes/password.ts:41-56`). The input is
the first `input` of the element.

## `blak-dropdown`

| Read at `attaching` (`src/attributes/dropdown.ts:42-60`) | Required (throws at `attached`, `:66-85`) |
|---|---|
| `select` (first) | yes |
| `button` (first) | yes |
| `[data-dropdown=value]` in the button | one of value / tags |
| `[data-dropdown=tags]`, `[data-dropdown=placeholder]` in the button | |
| `[data-dropdown=item-template]` | yes |
| `[data-dropdown=group-template]`, `[data-dropdown=tag-template]` (→ tags mode) | |
| `[data-dropdown=items]` (panel), `[data-dropdown=items-container]` | panel yes |
| `[data-dropdown=search]`, `[data-dropdown=empty]`, `template[data-dropdown=count]` | |

| | Behaviour | Ref |
|---|---|---|
| build | `itemsContainer` emptied; per `<option>` / `<optgroup>` with options: item cloned (`button` role `option`, id `blak-option-<value>-<rand>`, `[data-value]`, `item-text` innerHTML), group label cloned; disabled option → `disabled`, `aria-disabled`, `data-dropdown-disabled` classes | `:397-456` |
| rebuild | `MutationObserver` on the select, `childList` + `subtree` | `:89-94` |
| ARIA | button `aria-haspopup="listbox"`, `aria-controls` = panel id (generated when empty); panel `role="listbox"` | `:96-98` |
| selection | per option: item + `item-check` show/hide, `aria-selected`, button `aria-activedescendant` | `:369-395` |
| open | select not disabled; `aria-expanded="true"`; trap start (initial focus: search, else selected item) then `hidden = false`, panel then selected item `scrollIntoView({ block: 'nearest' })` | `:187-217` |
| close | button click, Escape, a click outside: trap stop → its onStop: `aria-expanded="false"`, `hidden = true`, search emptied | `:167-176`, `:218-225` |
| choose | `aria-disabled` item ignored; multiple: toggle the option, `change` (bubbling), classes, display, panel stays; single: select only it, `change`, classes, panel closes | `:232-262` |
| search | lowercased `item-text` includes the trimmed query → visible; `empty` shown when 0 visible and a query; groups without visible item hidden | `:269-309` |
| tag remove | `[data-dropdown=tag-remove]` in `[data-tag-value]`: deselect, `change`, classes, display; does not open the panel | `:143-165`, `:127` |
| display | tags: one clone of `tag-template` per selected non empty option, placeholder hidden when some; no tags: 0 → the option of value `''`, 1 → its innerHTML, more → `count` template text with `{count}`, else the number | `:317-367` |
| page change | `change` on the select → classes and display | `:139-141` |

Every closing sets `aria-expanded="false"`: a `<blak-dialog>` that holds the dropdown reads `[aria-expanded="true"]` on
Escape to close an open menu first (`src/abstracts/components/abstract-dialog.ts:113-123`).

## `blak-focus`

Attached → next frame `element.focus()` (`src/attributes/focus.ts:19-25`).

## `blak-first-error`

Bindable `id` (default). `Form { firstError }` targeted → next frame focus the first `[aria-invalid=true]` of the
element; none → nothing (`src/attributes/first-error.ts:37-48`).

## `Channels.Upload`

`IUpload { action: UploadAction.Reset, id? }`, for the upload bridges; the kit has no subscriber.
