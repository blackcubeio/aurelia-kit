import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { CustomElement } from 'aurelia';
import type { IPagination } from '@blackcube/aurelia-api';
import {
    AbstractPager,
    BadgeAction,
    Channels,
    MenuAction,
    MenuStatus,
    OverlayAction,
    PagerEvent,
    ProfileAction,
    ProfileStatus,
    type IBadge,
    type IMenu,
    type IMenuStatus,
    type IOverlay,
    type IPagerDetail,
    type IProfile,
    type IProfileStatus,
} from '../src/index';
import { mount, record, settle, type IMounted } from './kit';

/**
 * THE NAVIGATION, IN A BROWSER — `bleet-menu`, `bleet-burger`, `bleet-profile`, `bleet-tabs`, `bleet-badge`,
 * `bleet-pager` and an element of a SPA extending `AbstractPager`, on the markup of the contract of the kit: the real
 * focus, the real keyboard, the real localStorage. No mock.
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

/** The statuses published on a channel, in order. */
function statusesOf<T extends { status: string }>(messages: T[]): string[] {
    return messages.map((message) => message.status);
}

/** The element that has the focus. */
function focusedOf(page: IMounted): Element | null {
    return page.platform.document.activeElement;
}

describe('bleet-menu and bleet-burger', () => {
    const MENU = '<div bleet-overlay hidden class="fixed inset-0 fade opacity-0" data-overlay-show="opacity-100" data-overlay-hide="opacity-0" data-test="overlay"></div>'
        + '<button type="button" bleet-burger data-test="burger">Menu</button>'
        + '<aside bleet-menu class="fixed fade opacity-0" data-menu-show="opacity-100" data-menu-hide="opacity-0"'
        + ' data-menu-page-show="menu-open" data-menu-page-hide="menu-closed" aria-hidden="true" data-test="menu">'
        + '<button type="button" data-menu="close" data-test="close">x</button>'
        + '<a href="#home" data-test="link">Home</a>'
        + '<button type="button" data-menu="toggle-button-pages" aria-expanded="false" data-test="toggle-pages">Pages'
        + '<svg data-menu="icon" data-menu-show="rotate-180" data-menu-hide="rotate-0" class="rotate-0" data-test="icon-pages"></svg></button>'
        + '<ul data-menu="toggle-list-pages" hidden data-test="list-pages"><li>Page</li></ul>'
        + '<button type="button" data-menu="toggle-button-users" aria-expanded="false" data-test="toggle-users">Users'
        + '<svg data-menu="icon" data-menu-show="rotate-180" data-menu-hide="rotate-0" class="rotate-0" data-test="icon-users"></svg></button>'
        + '<ul data-menu="toggle-list-users" hidden data-test="list-users"><li>User</li></ul>'
        + '</aside>';

    /** The keys of the sublists in localStorage, emptied before each test. */
    beforeEach(() => {
        localStorage.removeItem('toggle-list-pages');
        localStorage.removeItem('toggle-list-users');
    });

    /** The classes the menu gave to the body: removed before the page stops (the afterEach of a describe runs first). */
    afterEach(() => {
        mounted?.platform.document.body.classList.remove('menu-open', 'menu-closed');
    });

    /** Opens the menu by the burger and waits for Opened. */
    function openByBurger(page: IMounted, statuses: IMenuStatus[]): Promise<void> {
        return userEvent.click(page.query('[data-test=burger]')).then(() => {
            return vi.waitFor(() => {
                expect(statusesOf(statuses)).toContain(MenuStatus.Opened);
            });
        });
    }

    it('the burger publishes MenuAction.Open: the menu shows, the overlay opens, the page follows, the focus goes to its close button', () => {
        return mount(MENU).then((page) => {
            mounted = page;
            const statuses = record<IMenuStatus>(page.ea, Channels.MenuStatus);
            const menus = record<IMenu>(page.ea, Channels.Menu);
            const overlays = record<IOverlay>(page.ea, Channels.Overlay);
            const menu = page.query('[data-test=menu]');

            return openByBurger(page, statuses).then(() => {
                expect(menus).toEqual([{ action: MenuAction.Open }]);
                expect(statusesOf(statuses)).toEqual([MenuStatus.Opening, MenuStatus.Opened]);
                expect(overlays).toEqual([{ action: OverlayAction.Open }]);
                expect(menu.classList.contains('opacity-100')).toBe(true);
                expect(menu.getAttribute('aria-hidden')).toBe('false');
                expect(page.platform.document.body.classList.contains('menu-open')).toBe(true);
                return vi.waitFor(() => {
                    expect(focusedOf(page)).toBe(page.query('[data-test=close]'));
                    expect(page.query('[data-test=overlay]').hidden).toBe(false);
                });
            });
        });
    });

    it('its close button closes it: hide classes, the overlay closes, the page follows, the focus goes back to the burger', () => {
        return mount(MENU).then((page) => {
            mounted = page;
            const statuses = record<IMenuStatus>(page.ea, Channels.MenuStatus);
            const overlays = record<IOverlay>(page.ea, Channels.Overlay);
            const menu = page.query('[data-test=menu]');

            return openByBurger(page, statuses).then(() => {
                return userEvent.click(page.query('[data-test=close]'));
            }).then(() => {
                return vi.waitFor(() => {
                    expect(statusesOf(statuses)).toEqual([MenuStatus.Opening, MenuStatus.Opened, MenuStatus.Closing, MenuStatus.Closed]);
                });
            }).then(() => {
                expect(menu.classList.contains('opacity-0')).toBe(true);
                expect(menu.getAttribute('aria-hidden')).toBe('true');
                expect(overlays.map((message) => message.action)).toEqual([OverlayAction.Open, OverlayAction.Close]);
                expect(page.platform.document.body.classList.contains('menu-closed')).toBe(true);
                expect(page.platform.document.body.classList.contains('menu-open')).toBe(false);
                expect(focusedOf(page)).toBe(page.query('[data-test=burger]'));
            });
        });
    });

    it('Escape closes it', () => {
        return mount(MENU).then((page) => {
            mounted = page;
            const statuses = record<IMenuStatus>(page.ea, Channels.MenuStatus);

            return openByBurger(page, statuses).then(() => {
                return vi.waitFor(() => {
                    expect(focusedOf(page)).toBe(page.query('[data-test=close]'));
                });
            }).then(() => {
                return userEvent.keyboard('{Escape}');
            }).then(() => {
                return vi.waitFor(() => {
                    expect(statusesOf(statuses)).toContain(MenuStatus.Closed);
                });
            });
        });
    });

    it('the overlay closing closes it; the menu does not close the overlay again', () => {
        return mount(MENU).then((page) => {
            mounted = page;
            const statuses = record<IMenuStatus>(page.ea, Channels.MenuStatus);
            const overlays = record<IOverlay>(page.ea, Channels.Overlay);

            return openByBurger(page, statuses).then(() => {
                page.query('[data-test=overlay]').click();
                return vi.waitFor(() => {
                    expect(statusesOf(statuses)).toContain(MenuStatus.Closed);
                });
            }).then(() => {
                expect(overlays.map((message) => message.action)).toEqual([OverlayAction.Open, OverlayAction.Close]);
                expect(page.query('[data-test=overlay]').hidden).toBe(true);
            });
        });
    });

    it('a click on a link of the open menu closes it', () => {
        return mount(MENU).then((page) => {
            mounted = page;
            const statuses = record<IMenuStatus>(page.ea, Channels.MenuStatus);
            const link = page.query('[data-test=link]');
            link.addEventListener('click', (event: Event) => {
                event.preventDefault();
            });

            return openByBurger(page, statuses).then(() => {
                return userEvent.click(link);
            }).then(() => {
                return vi.waitFor(() => {
                    expect(statusesOf(statuses)).toContain(MenuStatus.Closed);
                });
            });
        });
    });

    it('MenuAction.Toggle opens it, then closes it', () => {
        return mount(MENU).then((page) => {
            mounted = page;
            const statuses = record<IMenuStatus>(page.ea, Channels.MenuStatus);

            page.ea.publish(Channels.Menu, <IMenu>{ action: MenuAction.Toggle });

            return vi.waitFor(() => {
                expect(statusesOf(statuses)).toContain(MenuStatus.Opened);
            }).then(() => {
                page.ea.publish(Channels.Menu, <IMenu>{ action: MenuAction.Toggle });
                return vi.waitFor(() => {
                    expect(statusesOf(statuses)).toContain(MenuStatus.Closed);
                });
            }).then(() => {
                expect(page.query('[data-test=menu]').getAttribute('aria-hidden')).toBe('true');
            });
        });
    });

    it('a toggle button shows its list, its icon and aria-expanded follow, the state is stored; opening another list closes it', () => {
        return mount(MENU).then((page) => {
            mounted = page;

            return userEvent.click(page.query('[data-test=toggle-pages]')).then(() => {
                expect(page.query('[data-test=list-pages]').hidden).toBe(false);
                expect(page.query('[data-test=toggle-pages]').getAttribute('aria-expanded')).toBe('true');
                expect(page.query('[data-test=icon-pages]').classList.contains('rotate-180')).toBe(true);
                expect(localStorage.getItem('toggle-list-pages')).toBe('true');
                return userEvent.click(page.query('[data-test=toggle-users]'));
            }).then(() => {
                expect(page.query('[data-test=list-users]').hidden).toBe(false);
                expect(page.query('[data-test=list-pages]').hidden).toBe(true);
                expect(page.query('[data-test=toggle-pages]').getAttribute('aria-expanded')).toBe('false');
                expect(page.query('[data-test=icon-pages]').classList.contains('rotate-0')).toBe(true);
                expect(localStorage.getItem('toggle-list-pages')).toBe('false');
                return userEvent.click(page.query('[data-test=toggle-users]'));
            }).then(() => {
                expect(page.query('[data-test=list-users]').hidden).toBe(true);
            });
        });
    });

    it('the stored state of a list is restored when the menu is attached', () => {
        localStorage.setItem('toggle-list-users', 'true');

        return mount(MENU).then((page) => {
            mounted = page;

            expect(page.query('[data-test=list-users]').hidden).toBe(false);
            expect(page.query('[data-test=toggle-users]').getAttribute('aria-expanded')).toBe('true');
            expect(page.query('[data-test=list-pages]').hidden).toBe(true);
        });
    });

    it('a toggle button added after the menu is attached is linked on its first click', () => {
        return mount(MENU).then((page) => {
            mounted = page;
            const menu = page.query('[data-test=menu]');
            menu.insertAdjacentHTML('beforeend', '<button type="button" data-menu="toggle-button-late" aria-expanded="false" data-test="toggle-late">Late'
                + '<svg data-menu="icon" data-menu-show="rotate-180" data-menu-hide="rotate-0"></svg></button>'
                + '<ul data-menu="toggle-list-late" hidden data-test="list-late"><li>Late</li></ul>');

            return userEvent.click(page.query('[data-test=toggle-late]')).then(() => {
                expect(page.query('[data-test=list-late]').hidden).toBe(false);
                expect(page.query('[data-test=toggle-late]').getAttribute('aria-expanded')).toBe('true');
                localStorage.removeItem('toggle-list-late');
            });
        });
    });
});

describe('bleet-profile', () => {
    const PROFILE = '<div bleet-profile="me" data-test="profile">'
        + '<button type="button" data-profile="toggle" aria-haspopup="menu" aria-expanded="false" data-test="toggle">Me</button>'
        + '<div data-profile="panel" hidden class="fade opacity-0" data-profile-show="opacity-100" data-profile-hide="opacity-0" data-test="panel">'
        + '<a href="#account" data-test="account">Account</a>'
        + '<button type="button" data-test="logout">Logout</button>'
        + '</div></div>'
        + '<button type="button" data-test="outside">Outside</button>';

    /** Opens the profile by its toggle and waits for Opened. */
    function openProfile(page: IMounted, statuses: IProfileStatus[]): Promise<void> {
        return userEvent.click(page.query('[data-test=toggle]')).then(() => {
            return vi.waitFor(() => {
                expect(statusesOf(statuses)).toContain(ProfileStatus.Opened);
                expect(focusedOf(page)).toBe(page.query('[data-test=account]'));
            });
        });
    }

    it('its toggle opens the panel: aria-expanded, hidden removed, show classes, the focus on its first item; the statuses carry the id', () => {
        return mount(PROFILE).then((page) => {
            mounted = page;
            const statuses = record<IProfileStatus>(page.ea, Channels.ProfileStatus);
            const profiles = record<IProfile>(page.ea, Channels.Profile);
            const panel = page.query('[data-test=panel]');

            return openProfile(page, statuses).then(() => {
                expect(page.query('[data-test=toggle]').getAttribute('aria-expanded')).toBe('true');
                expect(panel.hidden).toBe(false);
                expect(panel.classList.contains('opacity-100')).toBe(true);
                expect(statuses).toEqual([
                    { status: ProfileStatus.Opening, id: 'me' },
                    { status: ProfileStatus.Opened, id: 'me' },
                ]);
                expect(profiles).toEqual([{ action: ProfileAction.Open, id: 'me' }]);
            });
        });
    });

    it('a second click closes it: hide classes, then hidden; the focus goes back to its toggle', () => {
        return mount(PROFILE).then((page) => {
            mounted = page;
            const statuses = record<IProfileStatus>(page.ea, Channels.ProfileStatus);
            const panel = page.query('[data-test=panel]');

            return openProfile(page, statuses).then(() => {
                return userEvent.click(page.query('[data-test=toggle]'));
            }).then(() => {
                return vi.waitFor(() => {
                    expect(statusesOf(statuses)).toEqual([ProfileStatus.Opening, ProfileStatus.Opened, ProfileStatus.Closing, ProfileStatus.Closed]);
                });
            }).then(() => {
                expect(panel.hidden).toBe(true);
                expect(panel.classList.contains('opacity-0')).toBe(true);
                expect(page.query('[data-test=toggle]').getAttribute('aria-expanded')).toBe('false');
                expect(focusedOf(page)).toBe(page.query('[data-test=toggle]'));
            });
        });
    });

    it('Escape closes it', () => {
        return mount(PROFILE).then((page) => {
            mounted = page;
            const statuses = record<IProfileStatus>(page.ea, Channels.ProfileStatus);

            return openProfile(page, statuses).then(() => {
                return userEvent.keyboard('{Escape}');
            }).then(() => {
                return vi.waitFor(() => {
                    expect(statusesOf(statuses)).toContain(ProfileStatus.Closed);
                });
            });
        });
    });

    it('a click outside closes it', () => {
        return mount(PROFILE).then((page) => {
            mounted = page;
            const statuses = record<IProfileStatus>(page.ea, Channels.ProfileStatus);

            return openProfile(page, statuses).then(() => {
                return userEvent.click(page.query('[data-test=outside]'));
            }).then(() => {
                return vi.waitFor(() => {
                    expect(statusesOf(statuses)).toContain(ProfileStatus.Closed);
                });
            });
        });
    });

    it('Tab moves the focus inside the panel and loops; the arrows move it without looping', () => {
        return mount(PROFILE).then((page) => {
            mounted = page;
            const statuses = record<IProfileStatus>(page.ea, Channels.ProfileStatus);
            const account = page.query('[data-test=account]');
            const logout = page.query('[data-test=logout]');

            return openProfile(page, statuses).then(() => {
                return userEvent.keyboard('{Tab}');
            }).then(() => {
                return vi.waitFor(() => {
                    expect(focusedOf(page)).toBe(logout);
                });
            }).then(() => {
                return userEvent.keyboard('{Tab}');
            }).then(() => {
                return vi.waitFor(() => {
                    expect(focusedOf(page)).toBe(account);
                });
            }).then(() => {
                return userEvent.keyboard('{ArrowUp}');
            }).then(() => {
                return settle(100);
            }).then(() => {
                expect(focusedOf(page)).toBe(account);
                return userEvent.keyboard('{ArrowDown}');
            }).then(() => {
                return vi.waitFor(() => {
                    expect(focusedOf(page)).toBe(logout);
                });
            });
        });
    });

    it('ProfileAction.Close closes it, without id or with its id; another id leaves it open', () => {
        return mount(PROFILE).then((page) => {
            mounted = page;
            const statuses = record<IProfileStatus>(page.ea, Channels.ProfileStatus);

            return openProfile(page, statuses).then(() => {
                page.ea.publish(Channels.Profile, <IProfile>{ action: ProfileAction.Close, id: 'other' });
                return settle();
            }).then(() => {
                expect(statusesOf(statuses)).not.toContain(ProfileStatus.Closing);
                page.ea.publish(Channels.Profile, <IProfile>{ action: ProfileAction.Close });
                return vi.waitFor(() => {
                    expect(statusesOf(statuses)).toContain(ProfileStatus.Closed);
                });
            }).then(() => {
                return openProfile(page, statuses);
            }).then(() => {
                page.ea.publish(Channels.Profile, <IProfile>{ action: ProfileAction.Close, id: 'me' });
                return vi.waitFor(() => {
                    expect(statusesOf(statuses).filter((status) => status === ProfileStatus.Closed).length).toBe(2);
                });
            });
        });
    });
});

describe('bleet-tabs', () => {
    const TABS = '<div bleet-tabs>'
        + '<select data-tabs="select" data-test="select"><option value="0" selected>Profile</option><option value="1">Settings</option></select>'
        + '<nav>'
        + '<button type="button" role="tab" data-tabs="tab-0" aria-selected="true" class="tab active" data-test="tab-0">Profile</button>'
        + '<button type="button" role="tab" data-tabs="tab-1" aria-selected="false" class="tab inactive" data-test="tab-1">Settings</button>'
        + '</nav>'
        + '<div role="tabpanel" data-tabs="panel-0" aria-hidden="false" data-test="panel-0">Profile panel</div>'
        + '<div role="tabpanel" data-tabs="panel-1" aria-hidden="true" hidden data-test="panel-1">Settings panel</div>'
        + '</div>';

    it('a click on a tab gives it the active classes and aria-selected, shows its panel, hides the others, sets the select', () => {
        return mount(TABS).then((page) => {
            mounted = page;

            return userEvent.click(page.query('[data-test=tab-1]')).then(() => {
                expect(page.query('[data-test=tab-1]').className).toBe('tab active');
                expect(page.query('[data-test=tab-1]').getAttribute('aria-selected')).toBe('true');
                expect(page.query('[data-test=tab-0]').className).toBe('tab inactive');
                expect(page.query('[data-test=tab-0]').getAttribute('aria-selected')).toBe('false');
                expect(page.query('[data-test=panel-1]').hidden).toBe(false);
                expect(page.query('[data-test=panel-1]').getAttribute('aria-hidden')).toBe('false');
                expect(page.query('[data-test=panel-0]').hidden).toBe(true);
                expect(page.query('[data-test=panel-0]').getAttribute('aria-hidden')).toBe('true');
                expect(page.query<HTMLSelectElement>('[data-test=select]').value).toBe('1');
            });
        });
    });

    it('changing the select clicks the matching tab', () => {
        return mount(TABS).then((page) => {
            mounted = page;

            return userEvent.selectOptions(page.query('[data-test=select]'), '1').then(() => {
                expect(page.query('[data-test=tab-1]').getAttribute('aria-selected')).toBe('true');
                expect(page.query('[data-test=panel-1]').hidden).toBe(false);
                expect(page.query('[data-test=panel-0]').hidden).toBe(true);
            });
        });
    });
});

describe('bleet-badge', () => {
    it('a click on [data-badge=remove] publishes BadgeAction.Remove with its id, then removes the badge', () => {
        const markup = '<span bleet-badge="tag-1" data-test="badge">PHP<button type="button" data-badge="remove" data-test="remove">x</button></span>';

        return mount(markup).then((page) => {
            mounted = page;
            const badges = record<IBadge>(page.ea, Channels.Badge);
            const badge = page.query('[data-test=badge]');

            return userEvent.click(page.query('[data-test=remove]')).then(() => {
                expect(badges).toEqual([{ action: BadgeAction.Remove, id: 'tag-1' }]);
                expect(badge.isConnected).toBe(false);
            });
        });
    });
});

describe('bleet-pager', () => {
    it('changing [data-pager=select] clicks the link of the chosen page', () => {
        const markup = '<nav bleet-pager>'
            + '<a href="#page-1" data-pager="page-1" data-test="page-1">1</a>'
            + '<a href="#page-2" data-pager="page-2" data-test="page-2">2</a>'
            + '<select data-pager="select" data-test="select"><option value="1" selected>1</option><option value="2">2</option></select>'
            + '</nav>';

        return mount(markup).then((page) => {
            mounted = page;
            const clicked: string[] = [];
            page.host.querySelectorAll('a').forEach((link) => {
                link.addEventListener('click', (event: Event) => {
                    event.preventDefault();
                    clicked.push(link.getAttribute('data-pager') ?? '');
                });
            });

            return userEvent.selectOptions(page.query('[data-test=select]'), '2').then(() => {
                expect(clicked).toEqual(['page-2']);
            });
        });
    });
});

describe('AbstractPager (SPA)', () => {
    const AppPager = CustomElement.define({
        name: 'app-pager',
        template: '<template><nav if.bind="pagination.totalPages > 1">'
            + '<button if.bind="page > 1" type="button" click.trigger="onClickPage($event, page - 1)" data-test="previous">Previous</button>'
            + '<button repeat.for="number of numbers" type="button" aria-current.bind="number === page ? \'page\' : null"'
            + ' click.trigger="onClickPage($event, number)" data-number.bind="number" data-test="number">${number}</button>'
            + '<button if.bind="page < pagination.totalPages" type="button" click.trigger="onClickPage($event, page + 1)" data-test="next">Next</button>'
            + '<select value.bind="selectedPage" data-test="select"><option repeat.for="number of numbers" model.bind="number">${number}</option></select>'
            + '<span data-test="range">${begin}-${end}</span>'
            + '</nav></template>',
    }, class AppPager extends AbstractPager {});

    /** The page of a SPA: its pagination, the pages chosen. */
    interface IListPage {
        pagination: IPagination;
        chosen: number[];
        onChangePage(event: CustomEvent<IPagerDetail>): void;
    }

    function listPage(pagination: IPagination): IListPage {
        const chosen: number[] = [];
        return {
            pagination,
            chosen,
            onChangePage(event: CustomEvent<IPagerDetail>): void {
                chosen.push(event.detail.page);
            },
        };
    }

    const MARKUP = '<app-pager pagination.bind="pagination" bleet-page.trigger="onChangePage($event)"></app-pager>';

    /** The numbers rendered. */
    function numbersOf(page: IMounted): string[] {
        return Array.from(page.host.querySelectorAll('[data-test=number]')).map((button) => button.textContent ?? '');
    }

    it('renders the numbers of the pages, the current one marked, the range of the items shown', () => {
        const list = listPage({ limit: 10, currentPage: 2, totalPages: 3, totalCount: 25 });

        return mount(MARKUP, [AppPager], list).then((page) => {
            mounted = page;

            expect(numbersOf(page)).toEqual(['1', '2', '3']);
            expect(page.query('[aria-current=page]').textContent).toBe('2');
            expect(page.query('[data-test=range]').textContent).toBe('11-20');
            expect(page.host.querySelector('[data-test=previous]')).not.toBe(null);
            expect(page.host.querySelector('[data-test=next]')).not.toBe(null);
        });
    });

    it('the window of numbers is centred on the current page, pushed back at the end, of maxButtonCount numbers', () => {
        const list = listPage({ limit: 10, currentPage: 15, totalPages: 30, totalCount: 300 });

        return mount(MARKUP, [AppPager], list).then((page) => {
            mounted = page;

            expect(numbersOf(page)).toEqual(['10', '11', '12', '13', '14', '15', '16', '17', '18', '19']);
            list.pagination = { limit: 10, currentPage: 28, totalPages: 30, totalCount: 300 };
            return settle(50).then(() => {
                expect(numbersOf(page)).toEqual(['21', '22', '23', '24', '25', '26', '27', '28', '29', '30']);
                expect(page.query('[aria-current=page]').textContent).toBe('28');
            });
        });
    });

    it('a number clicked announces bleet-page with the page in its detail; the current page announces nothing', () => {
        const list = listPage({ limit: 10, currentPage: 1, totalPages: 3, totalCount: 25 });

        return mount(MARKUP, [AppPager], list).then((page) => {
            mounted = page;

            return userEvent.click(page.query('[data-number="1"]')).then(() => {
                expect(list.chosen).toEqual([]);
                return userEvent.click(page.query('[data-number="3"]'));
            }).then(() => {
                expect(list.chosen).toEqual([3]);
                expect(page.query('[aria-current=page]').textContent).toBe('3');
                expect(page.query('[data-test=range]').textContent).toBe('21-25');
            });
        });
    });

    it('previous and next announce the page before and after', () => {
        const list = listPage({ limit: 10, currentPage: 2, totalPages: 3, totalCount: 25 });

        return mount(MARKUP, [AppPager], list).then((page) => {
            mounted = page;

            return userEvent.click(page.query('[data-test=next]')).then(() => {
                return userEvent.click(page.query('[data-test=previous]'));
            }).then(() => {
                expect(list.chosen).toEqual([3, 2]);
            });
        });
    });

    it('a page chosen in the dropdown of the pages is announced', () => {
        const list = listPage({ limit: 10, currentPage: 1, totalPages: 3, totalCount: 25 });

        return mount(MARKUP, [AppPager], list).then((page) => {
            mounted = page;

            return userEvent.selectOptions(page.query('[data-test=select]'), '2').then(() => {
                expect(list.chosen).toEqual([2]);
            });
        });
    });

    it('a single page renders nothing', () => {
        const list = listPage({ limit: 10, currentPage: 1, totalPages: 1, totalCount: 4 });

        return mount(MARKUP, [AppPager], list).then((page) => {
            mounted = page;

            expect(page.host.querySelector('nav')).toBe(null);
        });
    });
});
