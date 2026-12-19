/**
 * State classes written in the PHP markup: data-<name>-show="classes" and data-<name>-hide="classes".
 * Setting a state removes the classes of the other state and adds the classes of this one.
 * The classes are read on `source` (the element itself by default) and applied to `element`.
 */
export type StateName = 'show' | 'hide';

export function setState(element: Element, name: string, state: StateName, source: Element = element): void
{
    const other: StateName = state === 'show' ? 'hide' : 'show';
    element.classList.remove(...readClasses(source, name, other));
    element.classList.add(...readClasses(source, name, state));
}

function readClasses(element: Element, name: string, state: StateName): string[]
{
    const classes: string[] = [];
    (element.getAttribute(`data-${name}-${state}`) ?? '').split(' ').forEach((token) => {
        if (token !== '') {
            classes.push(token);
        }
    });
    return classes;
}
