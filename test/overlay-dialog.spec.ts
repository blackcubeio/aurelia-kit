import { afterEach, describe, expect, inject, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { CustomElement } from 'aurelia';
import {
    AbstractDialog,
    AjaxifyAction,
    Channels,
    DialogAction,
    DialogStatus,
    OverlayAction,
    OverlayStatus,
    ToasterAction,
    UiLevel,
    type IAjaxify,
    type IDialog,
    type IDialogStatus,
    type IOverlay,
    type IOverlayStatus,
    type IToaster,
} from '../src/index';
import { mount, record, settle, type IMounted } from './kit';

/**
 * THE OVERLAY AND THE DIALOGS, IN A BROWSER — `blak-overlay`, `<blak-dialog>`, `blak-dialog-trigger` and an element of
 * a SPA extending `AbstractDialog`, on the markup of the contract of the kit, the dialog talking to the PHP server of
 * the tests (`test/server-php`). No mock.
 */

const SERVER = inject('server');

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

const OVERLAY = '<div blak-overlay hidden class="fixed inset-0 fade opacity-0" data-overlay-show="opacity-100" data-overlay-hide="opacity-0" data-test="overlay"></div>';

const DIALOG = OVERLAY
    + '<blak-dialog id="edit" data-dialog-class="fade opacity-0" data-dialog-show="opacity-100" data-dialog-hide="opacity-0"'
    + ' load-error="The dialog could not be loaded." submit-error="The form could not be sent.">'
    + '<div au-slot="loader" data-test="loader">Loading</div>'
    + '<div data-test="slot"><form action="' + SERVER + '/dialogs/echoes" method="post" data-test="slot-form">'
    + '<button type="submit" data-test="slot-submit">Send</button></form></div>'
    + '</blak-dialog>';

/** The statuses published on a channel, in order. */
function statusesOf<T extends { status: string }>(messages: T[]): string[] {
    return messages.map((message) => message.status);
}

/** Opens the dialog `edit` and waits for its status Opened. */
function openDialog(page: IMounted, modal: IDialog, statuses: IDialogStatus[]): Promise<void> {
    page.ea.publish(Channels.Dialog, modal);
    return vi.waitFor(() => {
        expect(statusesOf(statuses)).toContain(DialogStatus.Opened);
    });
}

/** The HTML of a form posted by the dialog to a route of the server, given with the opening (no url). */
function formTo(route: string, fields: string = ''): string {
    return '<form method="post" action="' + SERVER + route + '" data-test="given-form">' + fields
        + '<button type="submit" name="save" value="now" data-test="given-submit">Save</button></form>';
}

/** What the echo route of the server received, read in the view of the dialog. */
function echoOf(page: IMounted): Record<string, unknown> {
    return JSON.parse(page.query('[data-test=echo]').textContent ?? '{}') as Record<string, unknown>;
}

describe('blak-overlay', () => {
    it('opens on OverlayAction.Open: hidden removed, then the show classes; Opening then Opened', () => {
        return mount(OVERLAY).then((page) => {
            mounted = page;
            const overlay = page.query('[data-test=overlay]');
            const statuses = record<IOverlayStatus>(page.ea, Channels.OverlayStatus);

            page.ea.publish(Channels.Overlay, <IOverlay>{ action: OverlayAction.Open });

            return vi.waitFor(() => {
                expect(statusesOf(statuses)).toEqual([OverlayStatus.Opening, OverlayStatus.Opened]);
            }).then(() => {
                expect(overlay.hidden).toBe(false);
                expect(overlay.classList.contains('opacity-100')).toBe(true);
                expect(overlay.classList.contains('opacity-0')).toBe(false);
            });
        });
    });

    it('closes on OverlayAction.Close: the hide classes, then hidden; Closing then Closed', () => {
        return mount(OVERLAY).then((page) => {
            mounted = page;
            const overlay = page.query('[data-test=overlay]');
            const statuses = record<IOverlayStatus>(page.ea, Channels.OverlayStatus);

            page.ea.publish(Channels.Overlay, <IOverlay>{ action: OverlayAction.Open });

            return vi.waitFor(() => {
                expect(statusesOf(statuses)).toContain(OverlayStatus.Opened);
            }).then(() => {
                page.ea.publish(Channels.Overlay, <IOverlay>{ action: OverlayAction.Close });
                return vi.waitFor(() => {
                    expect(statusesOf(statuses)).toEqual([OverlayStatus.Opening, OverlayStatus.Opened, OverlayStatus.Closing, OverlayStatus.Closed]);
                });
            }).then(() => {
                expect(overlay.hidden).toBe(true);
                expect(overlay.classList.contains('opacity-0')).toBe(true);
                expect(overlay.classList.contains('opacity-100')).toBe(false);
            });
        });
    });

    it('toggles on OverlayAction.Toggle: opens when hidden, closes when shown', () => {
        return mount(OVERLAY).then((page) => {
            mounted = page;
            const overlay = page.query('[data-test=overlay]');
            const statuses = record<IOverlayStatus>(page.ea, Channels.OverlayStatus);

            page.ea.publish(Channels.Overlay, <IOverlay>{ action: OverlayAction.Toggle });

            return vi.waitFor(() => {
                expect(statusesOf(statuses)).toContain(OverlayStatus.Opened);
            }).then(() => {
                expect(overlay.hidden).toBe(false);
                page.ea.publish(Channels.Overlay, <IOverlay>{ action: OverlayAction.Toggle });
                return vi.waitFor(() => {
                    expect(statusesOf(statuses)).toContain(OverlayStatus.Closed);
                });
            }).then(() => {
                expect(overlay.hidden).toBe(true);
            });
        });
    });

    it('closes on a click, without publishing on Channels.Overlay; its last status is Closed', () => {
        return mount(OVERLAY).then((page) => {
            mounted = page;
            const overlay = page.query('[data-test=overlay]');
            const statuses = record<IOverlayStatus>(page.ea, Channels.OverlayStatus);
            const actions = record<IOverlay>(page.ea, Channels.Overlay);

            page.ea.publish(Channels.Overlay, <IOverlay>{ action: OverlayAction.Open });

            return vi.waitFor(() => {
                expect(statusesOf(statuses)).toContain(OverlayStatus.Opened);
            }).then(() => {
                return userEvent.click(overlay);
            }).then(() => {
                return vi.waitFor(() => {
                    expect(statusesOf(statuses).at(-1)).toBe(OverlayStatus.Closed);
                });
            }).then(() => {
                expect(overlay.hidden).toBe(true);
                expect(actions.map((message) => message.action)).toEqual([OverlayAction.Open]);
            });
        });
    });
});

describe('<blak-dialog>', () => {
    it('Open with a url: the loader while the GET runs, then the HTML of the server; the dialog, the overlay, the statuses', () => {
        return mount(DIALOG).then((page) => {
            mounted = page;
            const statuses = record<IDialogStatus>(page.ea, Channels.DialogStatus);
            const dialog = page.query<HTMLDialogElement>('dialog');

            page.ea.publish(Channels.Dialog, <IDialog>{ action: DialogAction.Open, id: 'edit', url: SERVER + '/dialogs/edit?title=Hello&delay=300' });

            return vi.waitFor(() => {
                expect(page.host.querySelector('[data-test=loader]')).not.toBe(null);
            }).then(() => {
                expect(page.host.querySelector('[data-test=frame]')).toBe(null);
                return vi.waitFor(() => {
                    expect(page.host.querySelector('[data-test=frame]')).not.toBe(null);
                    expect(statusesOf(statuses)).toContain(DialogStatus.Opened);
                });
            }).then(() => {
                expect(page.host.querySelector('[data-test=loader]')).toBe(null);
                expect(page.query('[data-test=title]').textContent).toBe('Hello');
                expect(dialog.open).toBe(true);
                expect(dialog.classList.contains('opacity-100')).toBe(true);
                expect(dialog.classList.contains('opacity-0')).toBe(false);
                expect(page.query('[data-test=overlay]').hidden).toBe(false);
                expect(statuses).toEqual([
                    { status: DialogStatus.Opening, id: 'edit' },
                    { status: DialogStatus.Opened, id: 'edit' },
                ]);
            });
        });
    });

    it('the blak-* attributes of the HTML of the server work: blak-password shows the password', () => {
        return mount(DIALOG).then((page) => {
            mounted = page;
            const statuses = record<IDialogStatus>(page.ea, Channels.DialogStatus);

            return openDialog(page, <IDialog>{ action: DialogAction.Open, id: 'edit', url: SERVER + '/dialogs/edit' }, statuses).then(() => {
                return vi.waitFor(() => {
                    expect(page.host.querySelector('[data-test=toggle]')).not.toBe(null);
                });
            }).then(() => {
                return userEvent.click(page.query('[data-test=toggle]'));
            }).then(() => {
                expect(page.query<HTMLInputElement>('[data-test=secret]').type).toBe('text');
                expect(page.query('[data-password=icon-visible]').classList.contains('hidden')).toBe(false);
                expect(page.query('[data-password=icon-hidden]').classList.contains('hidden')).toBe(true);
            });
        });
    });

    it('Open with a content and no url: that HTML is shown, without request', () => {
        return mount(DIALOG).then((page) => {
            mounted = page;
            const statuses = record<IDialogStatus>(page.ea, Channels.DialogStatus);
            const requestsBefore = performance.getEntriesByType('resource').length;

            return openDialog(page, <IDialog>{ action: DialogAction.Open, id: 'edit', content: '<p data-test="given">Confirm?</p>' }, statuses).then(() => {
                expect(page.query('[data-test=given]').textContent).toBe('Confirm?');
                expect(page.host.querySelector('[data-test=slot]')).toBe(null);
                expect(performance.getEntriesByType('resource').length).toBe(requestsBefore);
            });
        });
    });

    it('a form of the HTML of the server is posted by the element: multipart, POST, the submit button clicked; the answer becomes the view', () => {
        return mount(DIALOG).then((page) => {
            mounted = page;
            const statuses = record<IDialogStatus>(page.ea, Channels.DialogStatus);

            return openDialog(page, <IDialog>{ action: DialogAction.Open, id: 'edit', url: SERVER + '/dialogs/edit' }, statuses).then(() => {
                return vi.waitFor(() => {
                    expect(page.host.querySelector('[data-test=submit]')).not.toBe(null);
                });
            }).then(() => {
                return userEvent.click(page.query('[data-test=submit]'));
            }).then(() => {
                return vi.waitFor(() => {
                    expect(page.host.querySelector('[data-test=echo]')).not.toBe(null);
                });
            }).then(() => {
                expect(echoOf(page)).toEqual({
                    method: 'POST',
                    fields: { title: 'Draft', secret: 's3cret', save: 'draft' },
                    contentType: 'multipart/form-data',
                    requestedWith: 'XMLHttpRequest',
                    requestedFor: null,
                });
                expect(page.query<HTMLDialogElement>('dialog').open).toBe(true);
            });
        });
    });

    it('the method of a posted form comes from its _method field', () => {
        return mount(DIALOG).then((page) => {
            mounted = page;
            const statuses = record<IDialogStatus>(page.ea, Channels.DialogStatus);
            const content = formTo('/dialogs/echoes', '<input type="hidden" name="_method" value="PATCH">');

            return openDialog(page, <IDialog>{ action: DialogAction.Open, id: 'edit', content }, statuses).then(() => {
                return userEvent.click(page.query('[data-test=given-submit]'));
            }).then(() => {
                return vi.waitFor(() => {
                    expect(page.host.querySelector('[data-test=echo]')).not.toBe(null);
                });
            }).then(() => {
                expect(echoOf(page).method).toBe('PATCH');
                expect(echoOf(page).contentType).toBe('multipart/form-data');
            });
        });
    });

    it('an answer with action Close closes the dialog; its toast is published on Channels.Toaster', () => {
        return mount(DIALOG).then((page) => {
            mounted = page;
            const statuses = record<IDialogStatus>(page.ea, Channels.DialogStatus);
            const toasts = record<IToaster>(page.ea, Channels.Toaster);

            return openDialog(page, <IDialog>{ action: DialogAction.Open, id: 'edit', content: formTo('/dialogs/closes') }, statuses).then(() => {
                return userEvent.click(page.query('[data-test=given-submit]'));
            }).then(() => {
                return vi.waitFor(() => {
                    expect(statusesOf(statuses)).toContain(DialogStatus.Closed);
                });
            }).then(() => {
                expect(page.query<HTMLDialogElement>('dialog').open).toBe(false);
                expect(toasts).toEqual([
                    { action: ToasterAction.Add, toast: { level: 'success', title: 'Saved', content: 'The item has been saved.' } },
                ]);
            });
        });
    });

    it('an answer without content keeps the view; its toast is published', () => {
        return mount(DIALOG).then((page) => {
            mounted = page;
            const statuses = record<IDialogStatus>(page.ea, Channels.DialogStatus);
            const toasts = record<IToaster>(page.ea, Channels.Toaster);

            return openDialog(page, <IDialog>{ action: DialogAction.Open, id: 'edit', content: formTo('/dialogs/toasts') }, statuses).then(() => {
                return userEvent.click(page.query('[data-test=given-submit]'));
            }).then(() => {
                return vi.waitFor(() => {
                    expect(toasts.length).toBe(1);
                });
            }).then(() => {
                expect(toasts[0]).toEqual({ action: ToasterAction.Add, toast: { level: 'info', content: 'Nothing changed.' } });
                expect(page.host.querySelector('[data-test=given-form]')).not.toBe(null);
                expect(page.query<HTMLDialogElement>('dialog').open).toBe(true);
            });
        });
    });

    it('an answer with ajaxify publishes it on Channels.Ajaxify', () => {
        return mount(DIALOG).then((page) => {
            mounted = page;
            const statuses = record<IDialogStatus>(page.ea, Channels.DialogStatus);
            const ajaxifies = record<IAjaxify>(page.ea, Channels.Ajaxify);

            return openDialog(page, <IDialog>{ action: DialogAction.Open, id: 'edit', content: formTo('/dialogs/ajaxifies') }, statuses).then(() => {
                return userEvent.click(page.query('[data-test=given-submit]'));
            }).then(() => {
                return vi.waitFor(() => {
                    expect(ajaxifies).toEqual([{ id: 'list', url: null, action: AjaxifyAction.Refresh }]);
                });
            });
        });
    });

    it('a form marked data-dialog="native" is left to the browser', () => {
        return mount(DIALOG).then((page) => {
            mounted = page;
            const statuses = record<IDialogStatus>(page.ea, Channels.DialogStatus);
            const content = '<form method="post" action="' + SERVER + '/dialogs/echoes" data-dialog="native">'
                + '<button type="submit" data-test="native-submit">Download</button></form>';
            const prevented: boolean[] = [];
            const onSubmit = (event: Event): void => {
                prevented.push(event.defaultPrevented);
                event.preventDefault();
            };
            page.platform.document.addEventListener('submit', onSubmit);

            return openDialog(page, <IDialog>{ action: DialogAction.Open, id: 'edit', content }, statuses).then(() => {
                return userEvent.click(page.query('[data-test=native-submit]'));
            }).then(() => {
                expect(prevented).toEqual([false]);
            }).finally(() => {
                page.platform.document.removeEventListener('submit', onSubmit);
            });
        });
    });

    it('a click inside [data-dialog=close] closes it through the hide transition; the view is emptied, the overlay closes', () => {
        return mount(DIALOG).then((page) => {
            mounted = page;
            const statuses = record<IDialogStatus>(page.ea, Channels.DialogStatus);
            const dialog = page.query<HTMLDialogElement>('dialog');

            return openDialog(page, <IDialog>{ action: DialogAction.Open, id: 'edit', url: SERVER + '/dialogs/edit' }, statuses).then(() => {
                return vi.waitFor(() => {
                    expect(page.host.querySelector('[data-test=close-icon]')).not.toBe(null);
                });
            }).then(() => {
                return userEvent.click(page.query('[data-test=close-icon]'));
            }).then(() => {
                return vi.waitFor(() => {
                    expect(statusesOf(statuses)).toEqual([DialogStatus.Opening, DialogStatus.Opened, DialogStatus.Closing, DialogStatus.Closed]);
                });
            }).then(() => {
                expect(dialog.open).toBe(false);
                expect(dialog.classList.contains('opacity-0')).toBe(true);
                expect(page.host.querySelector('[data-test=frame]')).toBe(null);
                return vi.waitFor(() => {
                    expect(page.query('[data-test=overlay]').hidden).toBe(true);
                });
            });
        });
    });

    it('Escape closes it through the hide transition', () => {
        return mount(DIALOG).then((page) => {
            mounted = page;
            const statuses = record<IDialogStatus>(page.ea, Channels.DialogStatus);

            return openDialog(page, <IDialog>{ action: DialogAction.Open, id: 'edit', content: '<input type="text" data-test="field">' }, statuses).then(() => {
                return userEvent.keyboard('{Escape}');
            }).then(() => {
                return vi.waitFor(() => {
                    expect(statusesOf(statuses)).toEqual([DialogStatus.Opening, DialogStatus.Opened, DialogStatus.Closing, DialogStatus.Closed]);
                });
            }).then(() => {
                expect(page.query<HTMLDialogElement>('dialog').open).toBe(false);
            });
        });
    });

    it('Escape while a menu of the dialog is open closes the menu, not the dialog', () => {
        return mount(DIALOG).then((page) => {
            mounted = page;
            const statuses = record<IDialogStatus>(page.ea, Channels.DialogStatus);
            const content = '<button type="button" aria-expanded="true" data-test="menu">Menu</button>';

            return openDialog(page, <IDialog>{ action: DialogAction.Open, id: 'edit', content }, statuses).then(() => {
                const menu = page.query('[data-test=menu]');
                menu.addEventListener('click', () => {
                    menu.setAttribute('aria-expanded', 'false');
                });
                return userEvent.keyboard('{Escape}');
            }).then(() => {
                return settle();
            }).then(() => {
                expect(page.query('[data-test=menu]').getAttribute('aria-expanded')).toBe('false');
                expect(page.query<HTMLDialogElement>('dialog').open).toBe(true);
                expect(statusesOf(statuses)).not.toContain(DialogStatus.Closing);
            });
        });
    });

    it('a cancel coming from an input type=file (file chooser dismissed) does not close it', () => {
        return mount(DIALOG).then((page) => {
            mounted = page;
            const statuses = record<IDialogStatus>(page.ea, Channels.DialogStatus);

            return openDialog(page, <IDialog>{ action: DialogAction.Open, id: 'edit', content: '<input type="file" data-test="file">' }, statuses).then(() => {
                page.query('[data-test=file]').dispatchEvent(new Event('cancel', { bubbles: true, cancelable: true }));
                return settle();
            }).then(() => {
                expect(page.query<HTMLDialogElement>('dialog').open).toBe(true);
                expect(statusesOf(statuses)).not.toContain(DialogStatus.Closing);
            });
        });
    });

    it('an Open received while the dialog is closing cancels the closing', () => {
        return mount(DIALOG).then((page) => {
            mounted = page;
            const statuses = record<IDialogStatus>(page.ea, Channels.DialogStatus);
            const content = '<button type="button" data-dialog="close" data-test="given-close">x</button>';

            return openDialog(page, <IDialog>{ action: DialogAction.Open, id: 'edit', content }, statuses).then(() => {
                page.query('[data-test=given-close]').click();
                page.ea.publish(Channels.Dialog, <IDialog>{ action: DialogAction.Open, id: 'edit', content: '<p data-test="again">Again</p>' });
                return settle(400);
            }).then(() => {
                expect(page.query<HTMLDialogElement>('dialog').open).toBe(true);
                expect(statusesOf(statuses)).not.toContain(DialogStatus.Closed);
                expect(page.query('[data-test=again]').textContent).toBe('Again');
            });
        });
    });

    it('a real click outside its frame closes nothing: the dialog, opened by showModal(), covers the overlay', () => {
        return mount(DIALOG).then((page) => {
            mounted = page;
            const statuses = record<IDialogStatus>(page.ea, Channels.DialogStatus);
            const overlay = page.query('[data-test=overlay]');
            const dialog = page.query<HTMLDialogElement>('dialog');

            return openDialog(page, <IDialog>{ action: DialogAction.Open, id: 'edit', content: '<p>Opened</p>' }, statuses).then(() => {
                expect(page.platform.document.elementFromPoint(3, 3)).toBe(dialog);
                return userEvent.click(dialog, { position: { x: 3, y: 3 } });
            }).then(() => {
                return settle(300);
            }).then(() => {
                expect(dialog.open).toBe(true);
                expect(overlay.hidden).toBe(false);
                expect(statusesOf(statuses)).toEqual([DialogStatus.Opening, DialogStatus.Opened]);
            });
        });
    });

    it('a GET that fails once the dialog is open closes it and publishes the load-error toast', () => {
        return mount(DIALOG).then((page) => {
            mounted = page;
            const statuses = record<IDialogStatus>(page.ea, Channels.DialogStatus);
            const toasts = record<IToaster>(page.ea, Channels.Toaster);

            page.ea.publish(Channels.Dialog, <IDialog>{ action: DialogAction.Open, id: 'edit', url: SERVER + '/dialogs/failures?delay=200' });

            return vi.waitFor(() => {
                expect(statusesOf(statuses)).toEqual([DialogStatus.Opening, DialogStatus.Opened, DialogStatus.Closing, DialogStatus.Closed]);
            }).then(() => {
                expect(page.query<HTMLDialogElement>('dialog').open).toBe(false);
                expect(toasts).toEqual([
                    { action: ToasterAction.Add, toast: { level: UiLevel.Danger, content: 'The dialog could not be loaded.' } },
                ]);
            });
        });
    });

    it('a GET that fails while the dialog is still opening closes it and publishes the load-error toast', () => {
        const markup = '<blak-dialog id="slow" data-dialog-class="slow opacity-0" data-dialog-show="opacity-100" data-dialog-hide="opacity-0"'
            + ' load-error="The dialog could not be loaded."></blak-dialog>';

        return mount(markup).then((page) => {
            mounted = page;
            const statuses = record<IDialogStatus>(page.ea, Channels.DialogStatus);
            const toasts = record<IToaster>(page.ea, Channels.Toaster);

            page.ea.publish(Channels.Dialog, <IDialog>{ action: DialogAction.Open, id: 'slow', url: SERVER + '/dialogs/failures' });

            return vi.waitFor(() => {
                expect(statusesOf(statuses)).toContain(DialogStatus.Closed);
            }, { timeout: 3000 }).then(() => {
                expect(page.query<HTMLDialogElement>('dialog').open).toBe(false);
                expect(toasts).toEqual([
                    { action: ToasterAction.Add, toast: { level: UiLevel.Danger, content: 'The dialog could not be loaded.' } },
                ]);
            });
        });
    });

    it('without load-error, a GET that fails closes the dialog without toast', () => {
        const markup = OVERLAY + '<blak-dialog id="bare" data-dialog-class="fade opacity-0" data-dialog-show="opacity-100" data-dialog-hide="opacity-0"></blak-dialog>';

        return mount(markup).then((page) => {
            mounted = page;
            const statuses = record<IDialogStatus>(page.ea, Channels.DialogStatus);
            const toasts = record<IToaster>(page.ea, Channels.Toaster);

            page.ea.publish(Channels.Dialog, <IDialog>{ action: DialogAction.Open, id: 'bare', url: SERVER + '/dialogs/failures' });

            return vi.waitFor(() => {
                expect(statusesOf(statuses)).toContain(DialogStatus.Closed);
            }).then(() => {
                expect(toasts).toEqual([]);
            });
        });
    });

    it('a post that fails publishes the submit-error toast; the dialog stays', () => {
        return mount(DIALOG).then((page) => {
            mounted = page;
            const statuses = record<IDialogStatus>(page.ea, Channels.DialogStatus);
            const toasts = record<IToaster>(page.ea, Channels.Toaster);

            return openDialog(page, <IDialog>{ action: DialogAction.Open, id: 'edit', content: formTo('/dialogs/failures') }, statuses).then(() => {
                return userEvent.click(page.query('[data-test=given-submit]'));
            }).then(() => {
                return vi.waitFor(() => {
                    expect(toasts).toEqual([
                        { action: ToasterAction.Add, toast: { level: UiLevel.Danger, content: 'The form could not be sent.' } },
                    ]);
                });
            }).then(() => {
                expect(page.query<HTMLDialogElement>('dialog').open).toBe(true);
            });
        });
    });

    it('opened with neither url nor content, it shows its default slot; a form of the slot belongs to the page', () => {
        return mount(DIALOG).then((page) => {
            mounted = page;
            const statuses = record<IDialogStatus>(page.ea, Channels.DialogStatus);
            const prevented: boolean[] = [];
            const onSubmit = (event: Event): void => {
                prevented.push(event.defaultPrevented);
                event.preventDefault();
            };
            page.platform.document.addEventListener('submit', onSubmit);

            return openDialog(page, <IDialog>{ action: DialogAction.Open, id: 'edit' }, statuses).then(() => {
                expect(page.host.querySelector('[data-test=slot]')).not.toBe(null);
                return userEvent.click(page.query('[data-test=slot-submit]'));
            }).then(() => {
                expect(prevented).toEqual([false]);
            }).finally(() => {
                page.platform.document.removeEventListener('submit', onSubmit);
            });
        });
    });
});

describe('blak-dialog-trigger', () => {
    it('a click publishes DialogAction.Toggle with its id and url: the dialog opens, a second click closes it', () => {
        const markup = DIALOG + '<button type="button" blak-dialog-trigger="id: edit; url: ' + SERVER + '/dialogs/edit" data-test="trigger">Edit</button>';

        return mount(markup).then((page) => {
            mounted = page;
            const statuses = record<IDialogStatus>(page.ea, Channels.DialogStatus);
            const modals = record<IDialog>(page.ea, Channels.Dialog);
            const trigger = page.query('[data-test=trigger]');

            trigger.click();

            return vi.waitFor(() => {
                expect(statusesOf(statuses)).toContain(DialogStatus.Opened);
                expect(page.host.querySelector('[data-test=frame]')).not.toBe(null);
            }).then(() => {
                expect(modals).toEqual([{ action: DialogAction.Toggle, id: 'edit', url: SERVER + '/dialogs/edit' }]);
                trigger.click();
                return vi.waitFor(() => {
                    expect(statusesOf(statuses)).toContain(DialogStatus.Closed);
                });
            });
        });
    });
});

describe('AbstractDialog (SPA)', () => {
    const AppDrawer = CustomElement.define({
        name: 'app-drawer',
        template: '<template data-dialog-show="opacity-100" data-dialog-hide="opacity-0">'
            + '<dialog ref="dialogElement" class="fade opacity-0" aria-label.bind="title || null">'
            + '<header><span data-test="drawer-title">${title}</span>'
            + '<button type="button" data-dialog="close" data-test="drawer-close">x</button></header>'
            + '<au-slot></au-slot>'
            + '</dialog></template>',
    }, class AppDrawer extends AbstractDialog {});

    const DRAWER = OVERLAY + '<app-drawer id="drawer"><p data-test="drawer-page">The page</p></app-drawer>';

    it('Open shows it with the title of the opening, the slot of the page; the state classes of the root template reach the host', () => {
        return mount(DRAWER, [AppDrawer]).then((page) => {
            mounted = page;
            const statuses = record<IDialogStatus>(page.ea, Channels.DialogStatus);
            const dialog = page.query<HTMLDialogElement>('dialog');

            return openDialog(page, <IDialog>{ action: DialogAction.Open, id: 'drawer', title: 'Edit user' }, statuses).then(() => {
                expect(dialog.open).toBe(true);
                expect(dialog.classList.contains('opacity-100')).toBe(true);
                expect(dialog.getAttribute('aria-label')).toBe('Edit user');
                expect(page.query('[data-test=drawer-title]').textContent).toBe('Edit user');
                expect(page.query('[data-test=drawer-page]').textContent).toBe('The page');
                expect(page.query('app-drawer').getAttribute('data-dialog-show')).toBe('opacity-100');
                expect(statuses).toEqual([
                    { status: DialogStatus.Opening, id: 'drawer' },
                    { status: DialogStatus.Opened, id: 'drawer' },
                ]);
            });
        });
    });

    it('Open on a dialog already open only renews its title', () => {
        return mount(DRAWER, [AppDrawer]).then((page) => {
            mounted = page;
            const statuses = record<IDialogStatus>(page.ea, Channels.DialogStatus);

            return openDialog(page, <IDialog>{ action: DialogAction.Open, id: 'drawer', title: 'New user' }, statuses).then(() => {
                page.ea.publish(Channels.Dialog, <IDialog>{ action: DialogAction.Open, id: 'drawer', title: 'Edit user' });
                return settle();
            }).then(() => {
                expect(page.query('[data-test=drawer-title]').textContent).toBe('Edit user');
                expect(statuses).toEqual([
                    { status: DialogStatus.Opening, id: 'drawer' },
                    { status: DialogStatus.Opened, id: 'drawer' },
                ]);
            });
        });
    });

    it('Close and [data-dialog=close] close it; the title is cleared, Closed carries the id', () => {
        return mount(DRAWER, [AppDrawer]).then((page) => {
            mounted = page;
            const statuses = record<IDialogStatus>(page.ea, Channels.DialogStatus);

            return openDialog(page, <IDialog>{ action: DialogAction.Open, id: 'drawer', title: 'Edit user' }, statuses).then(() => {
                page.ea.publish(Channels.Dialog, <IDialog>{ action: DialogAction.Close, id: 'drawer' });
                return vi.waitFor(() => {
                    expect(statuses).toContainEqual({ status: DialogStatus.Closed, id: 'drawer' });
                });
            }).then(() => {
                expect(page.query<HTMLDialogElement>('dialog').open).toBe(false);
                expect(page.query('[data-test=drawer-title]').textContent).toBe('');
                return openDialog(page, <IDialog>{ action: DialogAction.Open, id: 'drawer', title: 'Again' }, statuses);
            }).then(() => {
                return vi.waitFor(() => {
                    expect(statusesOf(statuses).filter((status) => status === DialogStatus.Opened).length).toBe(2);
                });
            }).then(() => {
                return userEvent.click(page.query('[data-test=drawer-close]'));
            }).then(() => {
                return vi.waitFor(() => {
                    expect(statusesOf(statuses).filter((status) => status === DialogStatus.Closed).length).toBe(2);
                });
            });
        });
    });

    it('a dialog ignores the openings of another id', () => {
        return mount(DRAWER, [AppDrawer]).then((page) => {
            mounted = page;
            const statuses = record<IDialogStatus>(page.ea, Channels.DialogStatus);

            page.ea.publish(Channels.Dialog, <IDialog>{ action: DialogAction.Open, id: 'other', title: 'Other' });

            return settle().then(() => {
                expect(page.query<HTMLDialogElement>('dialog').open).toBe(false);
                expect(statuses).toEqual([]);
            });
        });
    });
});
