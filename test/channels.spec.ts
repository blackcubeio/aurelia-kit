import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { CustomElement } from 'aurelia';
import {
    AbstractToaster,
    BadgeAction,
    BadgeStatus,
    Channels,
    ToasterAction,
    ToasterStatus,
    UiLevel,
    type IBadge,
    type IBadgeStatus,
    type IToaster,
    type IToasterStatus,
} from '../src';
import { mount, record, settle, type IMounted } from './kit';

/**
 * THE RULE OF THE CHANNELS, IN A BROWSER — the same for every component of the kit:
 * - Channels.X carries what the others ask, { action, id? }: the component listens to it and never publishes on it;
 * - Channels.XStatus carries what the component announces, { status, id? }: only the component publishes on it;
 * - without id (missing, null or empty) every component of the channel answers; with an id, the one that has it;
 * - a component that opens handles Open, Close and Toggle, and announces Opening, Opened, Closing and Closed.
 * No mock.
 */

let mounted: IMounted | null = null;

afterEach(() => {
    let stopped: Promise<void> = Promise.resolve();
    if (mounted !== null) {
        stopped = mounted.stop();
        mounted = null;
    }
    return stopped;
});

/** A message of a command channel, whatever the component: its action and its id, given or not. */
interface ICommand {
    action: string;
    id?: string | null;
}

/** A message of a status channel, whatever the component. */
interface IStatus {
    status: string;
    id?: string;
}

/** A component that opens: its channels and its markup for an id. */
interface IOpenable {
    name: string;
    channel: string;
    statusChannel: string;
    markup: (id: string) => string;
}

const OPENABLES: IOpenable[] = [
    {
        name: 'blak-overlay',
        channel: Channels.Overlay,
        statusChannel: Channels.OverlayStatus,
        markup: (id: string): string => '<div blak-overlay="' + id + '" hidden class="fixed inset-0 fade opacity-0"'
            + ' data-overlay-show="opacity-100" data-overlay-hide="opacity-0" data-test="openable"></div>',
    },
    {
        name: 'blak-menu',
        channel: Channels.Menu,
        statusChannel: Channels.MenuStatus,
        markup: (id: string): string => '<aside blak-menu="' + id + '" class="fixed fade opacity-0"'
            + ' data-menu-show="opacity-100" data-menu-hide="opacity-0" aria-hidden="true">'
            + '<button type="button" data-menu="close">x</button><a href="#home">Home</a></aside>',
    },
    {
        name: 'blak-profile',
        channel: Channels.Profile,
        statusChannel: Channels.ProfileStatus,
        markup: (id: string): string => '<div blak-profile="' + id + '">'
            + '<button type="button" data-profile="toggle" aria-haspopup="menu" aria-expanded="false">Me</button>'
            + '<div data-profile="panel" hidden class="fade opacity-0" data-profile-show="opacity-100" data-profile-hide="opacity-0">'
            + '<a href="#account">Account</a></div></div>',
    },
    {
        name: 'blak-popover',
        channel: Channels.Popover,
        statusChannel: Channels.PopoverStatus,
        markup: (id: string): string => '<div blak-popover="' + id + '" class="fixed hidden" data-popover-show="block"'
            + ' data-popover-hide="hidden">Tip</div>',
    },
    {
        name: 'blak-dialog',
        channel: Channels.Dialog,
        statusChannel: Channels.DialogStatus,
        markup: (id: string): string => '<blak-dialog id="' + id + '" data-dialog-class="fade opacity-0"'
            + ' data-dialog-show="opacity-100" data-dialog-hide="opacity-0"><p>Slot</p></blak-dialog>',
    },
];

/**
 * The markup mounted, then shown for a moment before anything is asked, as a page is: a transition started in the frame
 * that follows the mount may not run (measured: Opened after the 2000 ms of the security timeout, not reproduced each
 * time), which no user meets.
 */
function shown(markup: string, registrations: unknown[] = []): Promise<IMounted> {
    return mount(markup, registrations).then((page) => {
        return settle(50).then(() => page);
    });
}

/** The statuses announced, in order. */
function statusesOf(messages: IStatus[]): string[] {
    return messages.map((message) => message.status);
}

/** Waits until the statuses announced are those given, in order. */
function announced(messages: IStatus[], expected: string[]): Promise<void> {
    return vi.waitFor(() => {
        expect(statusesOf(messages)).toEqual(expected);
    });
}

describe.each(OPENABLES)('$name', (openable: IOpenable) => {
    it('Open, Close and Toggle with its id: Opening, Opened, Closing, Closed, each with its id', () => {
        return shown(openable.markup('one')).then((page) => {
            mounted = page;
            const statuses = record<IStatus>(page.ea, openable.statusChannel);

            page.ea.publish(openable.channel, <ICommand>{ action: 'open', id: 'one' });
            return announced(statuses, ['opening', 'opened']).then(() => {
                page.ea.publish(openable.channel, <ICommand>{ action: 'close', id: 'one' });
                return announced(statuses, ['opening', 'opened', 'closing', 'closed']);
            }).then(() => {
                page.ea.publish(openable.channel, <ICommand>{ action: 'toggle', id: 'one' });
                return announced(statuses, ['opening', 'opened', 'closing', 'closed', 'opening', 'opened']);
            }).then(() => {
                page.ea.publish(openable.channel, <ICommand>{ action: 'toggle', id: 'one' });
                return announced(statuses, ['opening', 'opened', 'closing', 'closed', 'opening', 'opened', 'closing', 'closed']);
            }).then(() => {
                expect(statuses.every((message) => message.id === 'one')).toBe(true);
            });
        });
    });

    it('without id, with a null or an empty id it answers; another id leaves it as it is', () => {
        return shown(openable.markup('one')).then((page) => {
            mounted = page;
            const statuses = record<IStatus>(page.ea, openable.statusChannel);

            page.ea.publish(openable.channel, <ICommand>{ action: 'open' });
            return announced(statuses, ['opening', 'opened']).then(() => {
                page.ea.publish(openable.channel, <ICommand>{ action: 'close', id: null });
                return announced(statuses, ['opening', 'opened', 'closing', 'closed']);
            }).then(() => {
                page.ea.publish(openable.channel, <ICommand>{ action: 'open', id: '' });
                return announced(statuses, ['opening', 'opened', 'closing', 'closed', 'opening', 'opened']);
            }).then(() => {
                page.ea.publish(openable.channel, <ICommand>{ action: 'close', id: 'other' });
                return settle(300);
            }).then(() => {
                expect(statusesOf(statuses)).toEqual(['opening', 'opened', 'closing', 'closed', 'opening', 'opened']);
            });
        });
    });

    it('it publishes nothing on its own command channel', () => {
        return shown(openable.markup('one')).then((page) => {
            mounted = page;
            const statuses = record<IStatus>(page.ea, openable.statusChannel);
            const commands = record<ICommand>(page.ea, openable.channel);

            page.ea.publish(openable.channel, <ICommand>{ action: 'open', id: 'one' });
            return announced(statuses, ['opening', 'opened']).then(() => {
                page.ea.publish(openable.channel, <ICommand>{ action: 'close', id: 'one' });
                return announced(statuses, ['opening', 'opened', 'closing', 'closed']);
            }).then(() => {
                expect(commands).toEqual([{ action: 'open', id: 'one' }, { action: 'close', id: 'one' }]);
            });
        });
    });
});

describe('blak-overlay clicked', () => {
    it('a click closes it without publishing on Channels.Overlay; its statuses say it', () => {
        return shown(OPENABLES[0].markup('')).then((page) => {
            mounted = page;
            const statuses = record<IStatus>(page.ea, Channels.OverlayStatus);
            const commands = record<ICommand>(page.ea, Channels.Overlay);
            const overlay = page.query('[data-test=openable]');

            page.ea.publish(Channels.Overlay, <ICommand>{ action: 'open' });
            return announced(statuses, ['opening', 'opened']).then(() => {
                return userEvent.click(overlay);
            }).then(() => {
                return announced(statuses, ['opening', 'opened', 'closing', 'closed']);
            }).then(() => {
                expect(overlay.hidden).toBe(true);
                expect(commands).toEqual([{ action: 'open' }]);
            });
        });
    });
});

/** A card of the toaster attribute, with a transition. */
const CARD = '<template data-toaster="' + UiLevel.Info + '"><div class="fade opacity-0" data-toaster-show="opacity-100"'
    + ' data-toaster-hide="opacity-0"><p data-toaster="title"></p><div data-toaster="content"></div>'
    + '<button type="button" data-toaster="close">x</button></div></template>';

const AppToaster = CustomElement.define({
    name: 'app-channel-toaster',
    template: '<template popover="manual">'
        + '<div repeat.for="toast of toasts" data-toaster-id.bind="toast.id" class="fade opacity-0"'
        + ' data-toaster-show="opacity-100" data-toaster-hide="opacity-0">${toast.content}</div></template>',
}, class AppChannelToaster extends AbstractToaster {});

/** The two toasters: the attribute and an element of a SPA. */
const TOASTERS = [
    { name: 'blak-toaster', markup: '<div blak-toaster popover="manual">' + CARD + '</div>', registrations: [] as unknown[] },
    { name: 'AbstractToaster', markup: '<app-channel-toaster></app-channel-toaster>', registrations: [AppToaster] as unknown[] },
];

describe.each(TOASTERS)('$name', (toaster) => {
    it('Add announces Added with the id of the toast; once shown, Remove announces Removed when it is gone; nothing on Channels.Toaster', () => {
        return shown(toaster.markup, toaster.registrations).then((page) => {
            mounted = page;
            const statuses = record<IToasterStatus>(page.ea, Channels.ToasterStatus);
            const commands = record<IToaster>(page.ea, Channels.Toaster);
            const added = <IToaster>{ action: ToasterAction.Add, toast: { id: 't1', level: UiLevel.Info, content: 'Saved' } };
            const removed = <IToaster>{ action: ToasterAction.Remove, toast: { id: 't1', level: UiLevel.Info, content: '' } };

            page.ea.publish(Channels.Toaster, added);
            return vi.waitFor(() => {
                expect(statuses).toEqual([{ status: ToasterStatus.Added, id: 't1' }]);
            }).then(() => {
                return settle(200);
            }).then(() => {
                page.ea.publish(Channels.Toaster, removed);
                return vi.waitFor(() => {
                    expect(statuses).toEqual([{ status: ToasterStatus.Added, id: 't1' }, { status: ToasterStatus.Removed, id: 't1' }]);
                });
            }).then(() => {
                expect(commands).toEqual([added, removed]);
            });
        });
    });
});

describe('blak-badge', () => {
    /** A badge for an id. */
    function badge(id: string): string {
        return '<span blak-badge="' + id + '" data-test="badge-' + id + '">' + id
            + '<button type="button" data-badge="remove" data-test="remove-' + id + '">x</button></span>';
    }

    it('BadgeAction.Remove with its id removes it and announces Removed with its id; another id leaves it', () => {
        return shown(badge('b1') + badge('b2')).then((page) => {
            mounted = page;
            const statuses = record<IBadgeStatus>(page.ea, Channels.BadgeStatus);

            page.ea.publish(Channels.Badge, <IBadge>{ action: BadgeAction.Remove, id: 'b1' });
            return vi.waitFor(() => {
                expect(page.host.querySelector('[data-test=badge-b1]')).toBe(null);
            }).then(() => {
                expect(page.host.querySelector('[data-test=badge-b2]')).not.toBe(null);
                expect(statuses).toEqual([{ status: BadgeStatus.Removed, id: 'b1' }]);
            });
        });
    });

    it('BadgeAction.Remove without id removes every badge', () => {
        return shown(badge('b1') + badge('b2')).then((page) => {
            mounted = page;
            const statuses = record<IBadgeStatus>(page.ea, Channels.BadgeStatus);

            page.ea.publish(Channels.Badge, <IBadge>{ action: BadgeAction.Remove });
            return vi.waitFor(() => {
                expect(page.host.querySelectorAll('[data-test^=badge-]').length).toBe(0);
            }).then(() => {
                expect(statuses.map((message) => message.id)).toEqual(['b1', 'b2']);
            });
        });
    });

    it('a click on [data-badge=remove] removes it and announces Removed; nothing on Channels.Badge', () => {
        return shown(badge('b1')).then((page) => {
            mounted = page;
            const statuses = record<IBadgeStatus>(page.ea, Channels.BadgeStatus);
            const commands = record<IBadge>(page.ea, Channels.Badge);

            return userEvent.click(page.query('[data-test=remove-b1]')).then(() => {
                return vi.waitFor(() => {
                    expect(page.host.querySelector('[data-test=badge-b1]')).toBe(null);
                });
            }).then(() => {
                expect(statuses).toEqual([{ status: BadgeStatus.Removed, id: 'b1' }]);
                expect(commands).toEqual([]);
            });
        });
    });
});
