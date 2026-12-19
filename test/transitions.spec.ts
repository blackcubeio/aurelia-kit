import { afterEach, describe, expect, it } from 'vitest';
import { ITransitionService } from '../src/index';
import { mount, settle, type IMounted } from './kit';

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

/** An element of the page with these classes. */
function elementWith(page: IMounted, classes: string): HTMLElement {
    const element = page.platform.document.createElement('div');
    element.className = classes;
    page.host.appendChild(element);
    return element;
}

/** before() of a show: the classes of the shown state. */
function show(target: HTMLElement): void {
    target.classList.remove('opacity-0');
    target.classList.add('opacity-100');
}

/** before() of a hide: the classes of the hidden state. */
function hide(target: HTMLElement): void {
    target.classList.remove('opacity-100');
    target.classList.add('opacity-0');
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

    it('a show then a hide asked in the same task: the show runs whole (before, after), then the hide ends on its transition', () => {
        return mount('').then((page) => {
            mounted = page;
            const transitionService = page.container.get(ITransitionService);
            const element = elementWith(page, 'fade opacity-0');
            const steps: string[] = [];
            const started = performance.now();

            return new Promise<number>((done) => {
                transitionService.run(element, (target) => {
                    steps.push('show before');
                    show(target);
                }, () => {
                    steps.push('show after');
                });
                transitionService.run(element, (target) => {
                    steps.push('hide before');
                    hide(target);
                }, () => {
                    steps.push('hide after');
                    done(performance.now() - started);
                });
            }).then((elapsed) => {
                expect(steps).toEqual(['show before', 'show after', 'hide before', 'hide after']);
                expect(elapsed).toBeLessThan(1000);
                expect(element.classList.contains('opacity-0')).toBe(true);
            });
        });
    });

    it('a hide asked during the show transition ends the show now: its after() runs before the hide starts', () => {
        return mount('').then((page) => {
            mounted = page;
            const transitionService = page.container.get(ITransitionService);
            const element = elementWith(page, 'slow opacity-0');
            const steps: string[] = [];

            transitionService.run(element, show, () => {
                steps.push('show after');
            });

            return settle(100).then(() => {
                const started = performance.now();
                return new Promise<number>((done) => {
                    transitionService.run(element, hide, () => {
                        steps.push('hide after');
                        done(performance.now() - started);
                    });
                    expect(steps).toEqual(['show after']);
                });
            }).then((elapsed) => {
                expect(steps).toEqual(['show after', 'hide after']);
                expect(elapsed).toBeLessThan(1000);
            });
        });
    });

    it('an element without transition: after() comes on the frame that follows before(), not on the security timeout', () => {
        return mount('').then((page) => {
            mounted = page;
            const transitionService = page.container.get(ITransitionService);
            const element = elementWith(page, 'opacity-0');
            const started = performance.now();

            return new Promise<number>((done) => {
                transitionService.run(element, show, () => {
                    done(performance.now() - started);
                });
            }).then((elapsed) => {
                expect(elapsed).toBeLessThan(200);
            });
        });
    });

    it('a before() that changes the classes on its own frame (a hidden element shown first): after() waits for the end of the transition', () => {
        return mount('').then((page) => {
            mounted = page;
            const transitionService = page.container.get(ITransitionService);
            const element = elementWith(page, 'slow opacity-0');
            element.hidden = true;
            const started = performance.now();

            return new Promise<number>((done) => {
                transitionService.run(element, (target) => {
                    target.hidden = false;
                    page.platform.requestAnimationFrame(() => {
                        show(target);
                    });
                }, () => {
                    done(performance.now() - started);
                });
            }).then((elapsed) => {
                expect(elapsed).toBeGreaterThanOrEqual(500);
                expect(elapsed).toBeLessThan(1000);
            });
        });
    });
});
