import Aurelia, { IEventAggregator, IPlatform, type IAppRoot, type IContainer, type IRegistry } from 'aurelia';
import { BlakConfiguration } from '../src/index';

/**
 * The bench of the kit: a page of markup enhanced by Aurelia with `BlakConfiguration`, as an application does, and
 * what the tests read on it — the elements, the messages of the channels.
 *
 * The transitions are real: the stylesheet below gives a 40 ms transition to the `fade` class (500 ms to `slow`, for
 * what happens during a transition), so that the kit ends each transition on its `transitionend`. The security timeout of `ITransitionService` is 2000 ms, beyond the 1000 ms
 * a `vi.waitFor` waits: a transition that would not end by itself fails the test instead of passing late.
 */
const STYLESHEET = [
    '.fixed { position: fixed; }',
    '.inset-0 { inset: 0; }',
    '.fade { transition: opacity 40ms linear; }',
    '.slow { transition: opacity 500ms linear; }',
    '.opacity-0 { opacity: 0; }',
    '.opacity-100 { opacity: 1; }',
    '.hidden { display: none; }',
    '.block { display: block; }',
].join('\n');

/** A page mounted: its host, its container, its channels, its platform; `stop()` deactivates it and removes it. */
export interface IMounted {
    host: HTMLElement;
    container: IContainer;
    ea: IEventAggregator;
    platform: IPlatform;
    query<T extends Element = HTMLElement>(selector: string): T;
    stop(): Promise<void>;
}

/**
 * The markup enhanced as an application enhances the page rendered by its server: a fresh Aurelia, `BlakConfiguration`
 * and the registrations of the test (the elements of a SPA), on a host appended to the body; `component` is what the
 * markup binds to (the page of a SPA: its pagination, its handlers); `configuration` is `BlakConfiguration`, or the one
 * an application customizes (the options of `@blackcube/aurelia-api`).
 */
export function mount(markup: string, registrations: unknown[] = [], component: object = {}, configuration: IRegistry = BlakConfiguration): Promise<IMounted> {
    const au = new Aurelia();
    au.register(configuration, ...registrations);
    const platform = au.container.get(IPlatform);
    const page = platform.document;

    if (page.getElementById('kit-transitions') === null) {
        const style = page.createElement('style');
        style.id = 'kit-transitions';
        style.textContent = STYLESHEET;
        page.head.appendChild(style);
    }

    const host = page.createElement('div');
    host.innerHTML = markup;
    page.body.appendChild(host);

    return Promise.resolve(au.enhance({ host, component })).then((root: IAppRoot) => {
        return {
            host,
            container: au.container,
            ea: au.container.get(IEventAggregator),
            platform,
            query<T extends Element = HTMLElement>(selector: string): T {
                const found = host.querySelector<T>(selector);
                if (found === null) {
                    throw new Error(`Nothing matches ${selector}`);
                }
                return found;
            },
            stop(): Promise<void> {
                return Promise.resolve(root.deactivate()).then(() => {
                    host.remove();
                });
            },
        };
    });
}

/** The messages published on a channel from now on, in order. */
export function record<T>(ea: IEventAggregator, channel: string): T[] {
    const messages: T[] = [];
    ea.subscribe(channel, (message: T) => {
        messages.push(message);
    });
    return messages;
}

/** A delay, to tell that nothing happened: longer than the transitions of the stylesheet. */
export function settle(milliseconds: number = 200): Promise<void> {
    return new Promise<void>((resolve) => {
        setTimeout(resolve, milliseconds);
    });
}
