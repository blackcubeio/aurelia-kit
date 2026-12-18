import { afterEach, describe, expect, it } from 'vitest';
import { ITransitionService } from '../src/index';
import { mount, type IMounted } from './kit';

/**
 * THE TRANSITION SERVICE, IN A BROWSER — `ITransitionService.run(element, before, after)`: `before` changes the classes,
 * `after` runs once the transition has ended, on its `transitionend`; the security timeout (2000 ms) only covers a
 * transition that does not run.
 */

let mounted: IMounted | null = null;

afterEach(() => {
    let stopped = Promise.resolve();
    if (mounted !== null) {
        stopped = mounted.stop();
        mounted = null;
    }
    return stopped;
});

/** The time from `run()` to `after()`, for an element that has just appeared, whose classes `before` swaps. */
function runOnNewElement(page: IMounted): Promise<number> {
    const transitionService = page.container.get(ITransitionService);
    const element = page.platform.document.createElement('div');
    element.className = 'fade opacity-0';
    page.host.appendChild(element);
    const started = performance.now();

    return new Promise<number>((done) => {
        transitionService.run(element, (target) => {
            target.classList.remove('opacity-0');
            target.classList.add('opacity-100');
        }, () => {
            done(performance.now() - started);
        });
    });
}

describe('ITransitionService', () => {
    it('a transition asked in the task where its element appears runs: after() comes on transitionend, not on the security timeout', () => {
        return mount('').then((page) => {
            mounted = page;

            return runOnNewElement(page);
        }).then((elapsed) => {
            expect(elapsed).toBeLessThan(1000);
        });
    });
});
