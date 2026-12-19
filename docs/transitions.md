# Transitions and services

The services of the kit are exported for the bridges and the elements of an application: the same transitions, the
same focus, the same storage.

## `ITransitionService`

Runs a transition of an element and says when it has ended.

```typescript
import { resolve } from 'aurelia';
import { ITransitionService, setState } from '@blackcube/aurelia-kit';

const transitions = resolve(ITransitionService);

transitions.run(element, (shown) => {
    shown.hidden = false;
    setState(shown, 'panel', 'show');
}, (shown) => {
    // the transition has ended
});
```

1. The start state is computed at once, from the classes the element has: an element that appeared in this task gets
   its first computed style, so that the classes changed next do transition.
2. On the next frame, `before()` changes the classes.
3. On the frame after, when no transition runs on the element, the run ends; otherwise it ends on `transitionend`, or
   on the security timeout (`securityTimeout`, 2 000 ms).
4. Ending runs `after()`: what follows the transition (`hidden`, removing the element, the status `Closed`).

An element has one run at a time: a run asked on an element that has one ends it first — its `before()` now when it
has not run yet, then its `after()` —, so that `before()` and `after()` of each run come, and in order. A hide asked
during a show ends the show first.

## `ITrapFocusService`

Keeps the focus inside a panel (a dropdown, the profile, the menu). Transient: one instance per component.

```typescript
const trap = resolve(ITrapFocusService);

trap.start(opener, panel, outside, onStart, onStop, initialFocus);   // a Promise: onStart's, when it gives one
trap.stop();                                                         // a Promise: onStop's
```

| Argument | |
|---|---|
| `opener` | gets the focus back when the trap stops |
| `panel` | where the focus is kept |
| `outside` | a click outside it stops the trap |
| `onStart`, `onStop` | called at the start and at the stop; `onStop` hides the panel |
| `initialFocus` | the element focused first, when it is focusable in the panel; else the first focusable one |

- Tab and Shift+Tab move and loop; the arrows move without looping; Escape stops the trap.
- The focusable elements are read again at each key — the panel may have changed: rows filtered, rows rendered again.
  A disabled element, `aria-hidden="true"`, `tabindex="-1"` or hidden in the panel (`hidden`, `display: none`) is
  skipped.
- A key moves from the element that has the focus, a row clicked included; without one, from an end of the panel.
- `stop()` on a trap not started rejects.

## `IStorageService`

JSON values in `localStorage`: the lists of the menu, the settings of an application.

```typescript
const storage = resolve(IStorageService);

storage.save('toggle-list-pages', true);
storage.load('toggle-list-pages', false);   // the value, or the default when there is none
storage.remove('toggle-list-pages');
```

A value that cannot be read is removed and gives the default.

## `setState()`

```typescript
setState(element, name, 'show' | 'hide', source = element);
```

Removes the classes of `data-<name>-<other state>` and adds those of `data-<name>-<state>`, read on `source`, set on
`element`. See [markup.md](markup.md).
