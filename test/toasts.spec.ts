import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { CustomElement } from 'aurelia';
import {
    AbstractToaster,
    Channels,
    ToasterAction,
    UiLevel,
    UiToastIcon,
    type IToaster,
} from '../src/index';
import { mount, record, settle, type IMounted } from './kit';

/**
 * THE TOASTS, IN A BROWSER — `bleet-toaster`, `bleet-toast`, `bleet-toaster-trigger` and an element of a SPA extending
 * `AbstractToaster`, on the markup of the contract of the kit. The reload of the page (`reload`) is not played here: it
 * would leave the page of the tests. No mock.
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

/** The card of a level, as the contract writes it: icon, title, content and close slots, its state classes. */
function cardTemplate(level: string): string {
    return '<template data-toaster="' + level + '">'
        + '<div class="fade opacity-0" data-toaster-show="opacity-100" data-toaster-hide="opacity-0" data-test="card" data-level="' + level + '">'
        + '<div data-toaster="icon" data-test="icon"></div>'
        + '<p data-toaster="title" data-test="title"></p>'
        + '<div data-toaster="content" data-test="content"></div>'
        + '<button type="button" data-toaster="close" data-test="close">x</button>'
        + '</div></template>';
}

const TOASTER = '<div bleet-toaster popover="manual" data-test="toaster">'
    + cardTemplate(UiLevel.Success)
    + cardTemplate(UiLevel.Info)
    + '<template data-toaster="icon-' + UiToastIcon.Success + '"><svg data-test="icon-success"></svg></template>'
    + '<template data-toaster="icon-' + UiToastIcon.Info + '"><svg data-test="icon-info"></svg></template>'
    + '</div>';

/** The cards shown by the toaster. */
function cardsOf(page: IMounted): HTMLElement[] {
    return Array.from(page.host.querySelectorAll<HTMLElement>('[data-test=toaster] > [data-test=card]'));
}

/** Publishes a toast. */
function addToast(page: IMounted, toast: object): void {
    page.ea.publish(Channels.Toaster, <IToaster>{ action: ToasterAction.Add, toast });
}

describe('bleet-toaster', () => {
    it('Add clones the card of the level, puts the icon, the title and the HTML content, shows the container and the card', () => {
        return mount(TOASTER).then((page) => {
            mounted = page;
            const toaster = page.query('[data-test=toaster]');

            addToast(page, { level: UiLevel.Success, icon: UiToastIcon.Success, title: 'Saved', content: 'The <b>page</b> has been saved.' });

            return vi.waitFor(() => {
                expect(cardsOf(page).length).toBe(1);
                expect(cardsOf(page)[0].classList.contains('opacity-100')).toBe(true);
            }).then(() => {
                const card = cardsOf(page)[0];
                expect(card.getAttribute('data-level')).toBe('success');
                expect(card.querySelector('[data-test=icon-success]')).not.toBe(null);
                expect(card.querySelector('[data-test=title]')?.textContent).toBe('Saved');
                expect(card.querySelector('[data-test=content]')?.innerHTML).toBe('The <b>page</b> has been saved.');
                expect(card.classList.contains('opacity-0')).toBe(false);
                expect(toaster.matches(':popover-open')).toBe(true);
            });
        });
    });

    it('a toast without title loses its title slot; without icon, the info icon; without level, the info card', () => {
        return mount(TOASTER).then((page) => {
            mounted = page;

            addToast(page, { content: 'Plain' });

            return vi.waitFor(() => {
                expect(cardsOf(page).length).toBe(1);
            }).then(() => {
                const card = cardsOf(page)[0];
                expect(card.getAttribute('data-level')).toBe('info');
                expect(card.querySelector('[data-test=title]')).toBe(null);
                expect(card.querySelector('[data-test=icon-info]')).not.toBe(null);
            });
        });
    });

    it('with a duration, the toast closes itself: hide classes, then removed; the container is hidden once empty', () => {
        return mount(TOASTER).then((page) => {
            mounted = page;
            const toaster = page.query('[data-test=toaster]');

            addToast(page, { level: UiLevel.Success, content: 'Short', duration: 150 });

            return vi.waitFor(() => {
                expect(cardsOf(page).length).toBe(1);
            }).then(() => {
                return vi.waitFor(() => {
                    expect(cardsOf(page).length).toBe(0);
                });
            }).then(() => {
                expect(toaster.matches(':popover-open')).toBe(false);
            });
        });
    });

    it('without duration, the toast stays', () => {
        return mount(TOASTER).then((page) => {
            mounted = page;

            addToast(page, { level: UiLevel.Success, content: 'Stays' });

            return settle(400).then(() => {
                expect(cardsOf(page).length).toBe(1);
            });
        });
    });

    it('a click on its close button closes it', () => {
        return mount(TOASTER).then((page) => {
            mounted = page;

            addToast(page, { level: UiLevel.Success, content: 'Close me' });

            return vi.waitFor(() => {
                expect(cardsOf(page).length).toBe(1);
            }).then(() => {
                return userEvent.click(cardsOf(page)[0].querySelector<HTMLElement>('[data-test=close]') as HTMLElement);
            }).then(() => {
                return vi.waitFor(() => {
                    expect(cardsOf(page).length).toBe(0);
                });
            });
        });
    });

    it('Remove closes the toast of its id; the other ones stay', () => {
        return mount(TOASTER).then((page) => {
            mounted = page;

            addToast(page, { id: 'first', level: UiLevel.Success, content: 'First' });
            addToast(page, { id: 'second', level: UiLevel.Info, content: 'Second' });

            return vi.waitFor(() => {
                expect(cardsOf(page).length).toBe(2);
                expect(cardsOf(page).every((card) => card.classList.contains('opacity-100'))).toBe(true);
            }).then(() => {
                page.ea.publish(Channels.Toaster, <IToaster>{ action: ToasterAction.Remove, toast: { id: 'first', level: UiLevel.Info, content: '' } });
                return vi.waitFor(() => {
                    expect(cardsOf(page).length).toBe(1);
                });
            }).then(() => {
                expect(cardsOf(page)[0].querySelector('[data-test=content]')?.textContent).toBe('Second');
            });
        });
    });

    it('a toast whose id is already shown is ignored; a level without card is ignored', () => {
        return mount(TOASTER).then((page) => {
            mounted = page;

            addToast(page, { id: 'once', level: UiLevel.Success, content: 'Once' });
            addToast(page, { id: 'once', level: UiLevel.Success, content: 'Twice' });
            addToast(page, { level: UiLevel.Danger, content: 'No card' });

            return settle().then(() => {
                expect(cardsOf(page).length).toBe(1);
                expect(cardsOf(page)[0].querySelector('[data-test=content]')?.textContent).toBe('Once');
            });
        });
    });
});

describe('bleet-toast', () => {
    it('publishes its toast once the page is loaded: the toaster shows it, and closes it after its duration', () => {
        const markup = TOASTER + '<div hidden bleet-toast="level: success; icon: check-circle; title: Loaded; content: Done; duration: 300"></div>';

        return mount(markup).then((page) => {
            mounted = page;

            return vi.waitFor(() => {
                expect(cardsOf(page).length).toBe(1);
            }).then(() => {
                const card = cardsOf(page)[0];
                expect(card.getAttribute('data-level')).toBe('success');
                expect(card.querySelector('[data-test=icon-success]')).not.toBe(null);
                expect(card.querySelector('[data-test=title]')?.textContent).toBe('Loaded');
                expect(card.querySelector('[data-test=content]')?.textContent).toBe('Done');
                return vi.waitFor(() => {
                    expect(cardsOf(page).length).toBe(0);
                });
            });
        });
    });
});

describe('bleet-toaster-trigger', () => {
    it('a click publishes its toast, with the defaults of the attribute', () => {
        const markup = '<button type="button" bleet-toaster-trigger="level: success; title: Saved; content: Saved!" data-test="trigger">Save</button>';

        return mount(markup).then((page) => {
            mounted = page;
            const toasts = record<IToaster>(page.ea, Channels.Toaster);

            return userEvent.click(page.query('[data-test=trigger]')).then(() => {
                expect(toasts).toEqual([{
                    action: ToasterAction.Add,
                    toast: { id: '', duration: 0, reload: false, level: UiLevel.Success, icon: UiToastIcon.Info, title: 'Saved', content: 'Saved!' },
                }]);
            });
        });
    });

    it('each click publishes a new toast: the toaster shows them all', () => {
        const markup = TOASTER + '<button type="button" bleet-toaster-trigger="level: info; content: Again" data-test="trigger">Again</button>';

        return mount(markup).then((page) => {
            mounted = page;
            const trigger = page.query('[data-test=trigger]');

            return userEvent.click(trigger).then(() => {
                return userEvent.click(trigger);
            }).then(() => {
                return vi.waitFor(() => {
                    expect(cardsOf(page).length).toBe(2);
                });
            });
        });
    });
});

describe('AbstractToaster (SPA)', () => {
    const AppToaster = CustomElement.define({
        name: 'app-toaster',
        template: '<template popover="manual" data-test="spa-toaster">'
            + '<div repeat.for="toast of toasts" data-toaster-id.bind="toast.id" class="fade opacity-0"'
            + ' data-toaster-show="opacity-100" data-toaster-hide="opacity-0" data-test="spa-toast">'
            + '<span data-test="spa-title">${toast.title}</span>'
            + '<span data-test="spa-level">${toast.level}</span>'
            + '<div innerhtml.bind="toast.content" data-test="spa-content"></div>'
            + '<button type="button" click.trigger="onClickClose($event, toast.id)" data-test="spa-close">x</button>'
            + '</div></template>',
    }, class AppToaster extends AbstractToaster {});

    /** The toasts rendered by the element. */
    function spaToastsOf(page: IMounted): HTMLElement[] {
        return Array.from(page.host.querySelectorAll<HTMLElement>('[data-test=spa-toast]'));
    }

    it('Add renders the toast by the template of the element, swaps its classes, shows the host', () => {
        return mount('<app-toaster></app-toaster>', [AppToaster]).then((page) => {
            mounted = page;

            addToast(page, { level: UiLevel.Success, title: 'Saved', content: 'The <b>page</b>' });

            return vi.waitFor(() => {
                expect(spaToastsOf(page).length).toBe(1);
                expect(spaToastsOf(page)[0].classList.contains('opacity-100')).toBe(true);
            }).then(() => {
                const toast = spaToastsOf(page)[0];
                expect(toast.getAttribute('data-toaster-id')).toMatch(/^toast-/);
                expect(toast.querySelector('[data-test=spa-title]')?.textContent).toBe('Saved');
                expect(toast.querySelector('[data-test=spa-content]')?.innerHTML).toBe('The <b>page</b>');
                expect(page.query('app-toaster').matches(':popover-open')).toBe(true);
            });
        });
    });

    it('the defaults of the attribute: the Info level when none is given', () => {
        return mount('<app-toaster></app-toaster>', [AppToaster]).then((page) => {
            mounted = page;

            addToast(page, { content: 'Plain' });

            return vi.waitFor(() => {
                expect(spaToastsOf(page).length).toBe(1);
            }).then(() => {
                expect(spaToastsOf(page)[0].querySelector('[data-test=spa-level]')?.textContent).toBe('info');
            });
        });
    });

    it('onClickClose closes the toast: it leaves the list once its transition ends; the host is hidden once empty', () => {
        return mount('<app-toaster></app-toaster>', [AppToaster]).then((page) => {
            mounted = page;

            addToast(page, { level: UiLevel.Success, content: 'Close me' });

            return vi.waitFor(() => {
                expect(spaToastsOf(page).length).toBe(1);
                expect(spaToastsOf(page)[0].classList.contains('opacity-100')).toBe(true);
            }).then(() => {
                return userEvent.click(page.query('[data-test=spa-close]'));
            }).then(() => {
                return vi.waitFor(() => {
                    expect(spaToastsOf(page).length).toBe(0);
                });
            }).then(() => {
                expect(page.query('app-toaster').matches(':popover-open')).toBe(false);
            });
        });
    });

    it('a duration closes the toast; Remove closes the toast of its id', () => {
        return mount('<app-toaster></app-toaster>', [AppToaster]).then((page) => {
            mounted = page;

            addToast(page, { id: 'kept', level: UiLevel.Info, content: 'Kept' });
            addToast(page, { id: 'short', level: UiLevel.Info, content: 'Short', duration: 150 });

            return vi.waitFor(() => {
                expect(spaToastsOf(page).length).toBe(2);
            }).then(() => {
                return vi.waitFor(() => {
                    expect(spaToastsOf(page).length).toBe(1);
                });
            }).then(() => {
                expect(spaToastsOf(page)[0].getAttribute('data-toaster-id')).toBe('kept');
                page.ea.publish(Channels.Toaster, <IToaster>{ action: ToasterAction.Remove, toast: { id: 'kept', level: UiLevel.Info, content: '' } });
                return vi.waitFor(() => {
                    expect(spaToastsOf(page).length).toBe(0);
                });
            });
        });
    });
});
