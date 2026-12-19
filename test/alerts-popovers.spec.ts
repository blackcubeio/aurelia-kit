import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import {
    Channels,
    PopoverAction,
    PopoverStatus,
    type IPopover,
    type IPopoverStatus,
} from '../src/index';
import { mount, record, settle, type IMounted } from './kit';

/**
 * THE ALERTS AND THE POPOVERS, IN A BROWSER — `blak-alert`, `blak-popover` and `blak-popover-trigger`, on the markup
 * of the contract of the kit. No mock.
 */

/** The page of the test: stopped after it. */
let mounted: IMounted | null = null;

afterEach(() => {
    let stopped = Promise.resolve();
    if (mounted !== null) {
        stopped = mounted.stop();
        mounted = null;
    }
    return stopped;
});

describe('blak-alert', () => {
    const ALERT = '<div blak-alert class="fade opacity-100" data-alert-show="opacity-100" data-alert-hide="opacity-0" data-test="alert">'
        + '<p>Saved.</p><button type="button" data-alert="close" data-test="close">x</button></div>';

    /**
     * The collapse is read on the frame of before(): the click is dispatched at once, so that the frame asked here
     * comes right after the one the kit asked in the click — the height is 0 there, whatever the load of the machine.
     * Polled, it was missed: it lasts from before() to the frame after transitionend, about as long as the interval of
     * vi.waitFor.
     */
    it('a click on [data-alert=close] collapses it to a height of 0 with its hide classes, then removes it', () => {
        return mount(ALERT).then((page) => {
            mounted = page;
            const alert = page.query('[data-test=alert]');

            page.query('[data-test=close]').click();
            return new Promise<void>((done) => {
                page.platform.requestAnimationFrame(() => {
                    done();
                });
            }).then(() => {
                expect(alert.style.height).toBe('0px');
                expect(alert.classList.contains('opacity-0')).toBe(true);
            }).then(() => {
                return vi.waitFor(() => {
                    expect(alert.isConnected).toBe(false);
                });
            });
        });
    });

    it('an alert without close button stays', () => {
        return mount('<div blak-alert data-test="alert"><p>Info</p></div>').then((page) => {
            mounted = page;

            return settle().then(() => {
                expect(page.query('[data-test=alert]').isConnected).toBe(true);
            });
        });
    });
});

describe('blak-popover', () => {
    const POPOVER = '<div blak-popover="tip" class="fixed hidden" data-popover-show="block" data-popover-hide="hidden" data-test="popover">'
        + 'Edit this item</div>';

    /** Opens the popover `tip` at a rectangle and reads where it is. */
    function openAt(page: IMounted, rect: DOMRect): DOMRect {
        page.ea.publish(Channels.Popover, <IPopover>{ action: PopoverAction.Open, id: 'tip', rect });
        return page.query('[data-test=popover]').getBoundingClientRect();
    }

    it('Open shows it by its classes, 10px above the rectangle and centered on it; Opening and Opened carry the id', () => {
        return mount(POPOVER).then((page) => {
            mounted = page;
            const statuses = record<IPopoverStatus>(page.ea, Channels.PopoverStatus);
            const popover = page.query('[data-test=popover]');
            const rect = new DOMRect(150, 300, 100, 40);

            const placed = openAt(page, rect);

            expect(popover.classList.contains('block')).toBe(true);
            expect(popover.classList.contains('hidden')).toBe(false);
            expect(placed.top).toBeCloseTo(rect.top - placed.height - 10, 0);
            expect(placed.left + placed.width / 2).toBeCloseTo(rect.left + rect.width / 2, 0);
            expect(statuses).toEqual([{ status: PopoverStatus.Opening, id: 'tip' }, { status: PopoverStatus.Opened, id: 'tip' }]);
        });
    });

    it('without room above the rectangle, it goes 10px below it', () => {
        return mount(POPOVER).then((page) => {
            mounted = page;
            const rect = new DOMRect(150, 5, 100, 40);

            const placed = openAt(page, rect);

            expect(placed.top).toBeCloseTo(rect.bottom + 10, 0);
        });
    });

    it('it is kept 4px inside the viewport, on the left and on the right', () => {
        return mount(POPOVER).then((page) => {
            mounted = page;
            const innerWidth = page.platform.window.innerWidth;

            const onTheLeft = openAt(page, new DOMRect(0, 300, 10, 40));
            expect(onTheLeft.left).toBeCloseTo(4, 0);

            const onTheRight = openAt(page, new DOMRect(innerWidth - 10, 300, 10, 40));
            expect(onTheRight.right).toBeCloseTo(innerWidth - 4, 0);
        });
    });

    it('Open without rectangle keeps its position', () => {
        return mount(POPOVER).then((page) => {
            mounted = page;
            const popover = page.query('[data-test=popover]');

            openAt(page, new DOMRect(150, 300, 100, 40));
            const before = { top: popover.style.top, left: popover.style.left };
            page.ea.publish(Channels.Popover, <IPopover>{ action: PopoverAction.Close, id: 'tip' });
            page.ea.publish(Channels.Popover, <IPopover>{ action: PopoverAction.Open, id: 'tip' });

            expect({ top: popover.style.top, left: popover.style.left }).toEqual(before);
            expect(popover.classList.contains('block')).toBe(true);
        });
    });

    it('Close hides it by its classes; Toggle opens and closes; the statuses carry the id', () => {
        return mount(POPOVER).then((page) => {
            mounted = page;
            const statuses = record<IPopoverStatus>(page.ea, Channels.PopoverStatus);
            const popover = page.query('[data-test=popover]');

            page.ea.publish(Channels.Popover, <IPopover>{ action: PopoverAction.Toggle, id: 'tip' });
            expect(popover.classList.contains('block')).toBe(true);
            page.ea.publish(Channels.Popover, <IPopover>{ action: PopoverAction.Toggle, id: 'tip' });
            expect(popover.classList.contains('hidden')).toBe(true);
            page.ea.publish(Channels.Popover, <IPopover>{ action: PopoverAction.Open, id: 'tip' });
            page.ea.publish(Channels.Popover, <IPopover>{ action: PopoverAction.Close, id: 'tip' });

            expect(popover.classList.contains('hidden')).toBe(true);
            expect(popover.classList.contains('block')).toBe(false);
            expect(statuses).toEqual([
                { status: PopoverStatus.Opening, id: 'tip' },
                { status: PopoverStatus.Opened, id: 'tip' },
                { status: PopoverStatus.Closing, id: 'tip' },
                { status: PopoverStatus.Closed, id: 'tip' },
                { status: PopoverStatus.Opening, id: 'tip' },
                { status: PopoverStatus.Opened, id: 'tip' },
                { status: PopoverStatus.Closing, id: 'tip' },
                { status: PopoverStatus.Closed, id: 'tip' },
            ]);
        });
    });

    it('a popover ignores the events of another id', () => {
        return mount(POPOVER).then((page) => {
            mounted = page;
            const statuses = record<IPopoverStatus>(page.ea, Channels.PopoverStatus);

            page.ea.publish(Channels.Popover, <IPopover>{ action: PopoverAction.Open, id: 'other' });

            expect(page.query('[data-test=popover]').classList.contains('hidden')).toBe(true);
            expect(statuses).toEqual([]);
        });
    });
});

describe('blak-popover-trigger', () => {
    const TRIGGER = '<div blak-popover="tip" class="fixed hidden" data-popover-show="block" data-popover-hide="hidden" data-test="popover">Edit</div>'
        + '<a href="#edit" blak-popover-trigger="tip" style="position: absolute; top: 300px; left: 150px; width: 100px; height: 40px" data-test="trigger">Edit</a>';

    it('mouseenter publishes Open with the rectangle of the element, mouseleave publishes Close: the popover follows', () => {
        return mount(TRIGGER).then((page) => {
            mounted = page;
            const popovers = record<IPopover>(page.ea, Channels.Popover);
            const trigger = page.query('[data-test=trigger]');
            const popover = page.query('[data-test=popover]');

            return userEvent.hover(trigger).then(() => {
                const rect = trigger.getBoundingClientRect();
                expect(popovers.length).toBe(1);
                expect(popovers[0].action).toBe(PopoverAction.Open);
                expect(popovers[0].id).toBe('tip');
                expect(popovers[0].rect?.toJSON()).toEqual(rect.toJSON());
                expect(popover.classList.contains('block')).toBe(true);
                expect(popover.getBoundingClientRect().bottom).toBeCloseTo(rect.top - 10, 0);
                return userEvent.unhover(trigger);
            }).then(() => {
                expect(popovers.map((message) => message.action)).toEqual([PopoverAction.Open, PopoverAction.Close]);
                expect(popover.classList.contains('hidden')).toBe(true);
            });
        });
    });

    it('absolute: false sends no rectangle', () => {
        const markup = '<a href="#edit" blak-popover-trigger="id: tip; absolute.bind: false" data-test="trigger">Edit</a>';

        return mount(markup).then((page) => {
            mounted = page;
            const popovers = record<IPopover>(page.ea, Channels.Popover);

            return userEvent.hover(page.query('[data-test=trigger]')).then(() => {
                expect(popovers).toEqual([{ action: PopoverAction.Open, id: 'tip', rect: undefined }]);
            });
        });
    });
});
