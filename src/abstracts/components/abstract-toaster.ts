import { IDisposable, IEventAggregator, ILogger, INode, IPlatform, resolve } from 'aurelia';
import { Channels, ToasterAction, ToasterStatus } from '../../enums/event-aggregator';
import { IToaster, IToasterStatus } from '../../interfaces/event-aggregator';
import { ITransitionService } from '../../services/transition-service';
import { setState } from '../../utils/state-classes';
import { buildToast, IToastWithDefaults, lowerPopover, raisePopover } from '../../utils/toaster';

interface IToastEntry {
    closing: boolean;
    reload: boolean | number;
    closeTimeout?: number;
    reloadTimeout?: number;
}

/**
 * The fundamentals of a toaster, without markup: the toasts published on Channels.Toaster, as the blak-toaster
 * attribute receives them, kept in toasts — the element that extends it renders them by its template. The root of each
 * rendered toast carries data-toaster-id="${toast.id}" and its data-toaster-show / data-toaster-hide classes, swapped
 * as the attribute swaps them; its close button calls onClickClose($event, toast.id). The host is the stack: with
 * popover="manual" (on the root <template> of the template, which Aurelia carries to the host) it is shown again on
 * each toast, so that it passes over a dialog opened by showModal() (top layer), and hidden once the last toast is
 * gone.
 * A toast can reload the page (reload), as with the attribute: true reloads it once the toast is closed, or after
 * reloadSecurity when the toast is still there; a number reloads it after that many milliseconds. Closing a toast
 * (duration) and reloading the page (reload) are two separate things.
 */
export abstract class AbstractToaster {
    public toasts: IToastWithDefaults[] = [];

    private readonly reloadSecurity: number = 5000; // Milliseconds before the page reloads when the toast is not closed

    private entries: Map<string, IToastEntry> = new Map<string, IToastEntry>();
    private disposable?: IDisposable;

    public constructor(
        private readonly logger: ILogger = resolve(ILogger).scopeTo('toaster'),
        private readonly element: HTMLElement = resolve(INode) as HTMLElement,
        private readonly ea: IEventAggregator = resolve(IEventAggregator),
        private readonly p: IPlatform = resolve(IPlatform),
        private readonly transitionService: ITransitionService = resolve(ITransitionService),
    ) {}

    public attached(): void {
        this.disposable = this.ea.subscribe(Channels.Toaster, this.onToasterEvent);
    }

    public detaching(): void {
        this.disposable?.dispose();
        this.entries.forEach((entry) => {
            if (entry.closeTimeout !== undefined) {
                this.p.clearTimeout(entry.closeTimeout);
            }
            if (entry.reloadTimeout !== undefined) {
                this.p.clearTimeout(entry.reloadTimeout);
            }
        });
    }

    /**
     * The close button of a toast: click.trigger="onClickClose($event, toast.id)".
     */
    public onClickClose(event: Event, id: string): void {
        event.preventDefault();
        this.close(id);
    }

    /**
     * The toast slides out by its hide classes, then leaves the list.
     */
    private close(id: string): void {
        const entry = this.entries.get(id);
        if (entry !== undefined && entry.closing === false) {
            const element = this.findToastElement(id);
            entry.closing = true;
            if (entry.closeTimeout !== undefined) {
                this.p.clearTimeout(entry.closeTimeout);
            }
            if (element === null) {
                this.remove(id);
            } else {
                this.transitionService.run(element, (hidden) => {
                    setState(hidden, 'toaster', 'hide');
                }, () => {
                    this.remove(id);
                });
            }
        }
    }

    private onToasterEvent = (data: IToaster): void => {
        if (data.action === ToasterAction.Add && data.toast !== undefined && data.toast !== null) {
            const toast = buildToast(data.toast);
            if (this.entries.has(toast.id) === false) {
                this.add(toast);
            }
        } else if (data.action === ToasterAction.Remove && data.toast !== undefined && data.toast !== null) {
            const removedId = data.toast.id;
            if (removedId !== undefined && removedId !== null && removedId !== '') {
                this.close(removedId);
            }
        }
    }

    /**
     * The toast joins the list; once rendered, its root slides in by its show classes and, with a duration, closes
     * itself after it.
     */
    private add(toast: IToastWithDefaults): void {
        const entry: IToastEntry = { closing: false, reload: toast.reload };

        this.entries.set(toast.id, entry);
        this.toasts = [...this.toasts, toast];
        raisePopover(this.element);
        this.ea.publish(Channels.ToasterStatus, <IToasterStatus>{ status: ToasterStatus.Added, id: toast.id });

        this.p.requestAnimationFrame(() => {
            const element = this.findToastElement(toast.id);
            if (element === null) {
                this.logger.warn(`No rendered toast carries data-toaster-id="${toast.id}"`);
            } else {
                this.transitionService.run(element, (shown) => {
                    if (toast.duration > 0) {
                        entry.closeTimeout = this.p.setTimeout(() => {
                            this.close(toast.id);
                        }, toast.duration);
                    }
                    if (toast.reload === true) {
                        entry.reloadTimeout = this.p.setTimeout(this.reload, this.reloadSecurity);
                    } else if (typeof toast.reload === 'number') {
                        entry.reloadTimeout = this.p.setTimeout(this.reload, toast.reload);
                    }
                    setState(shown, 'toaster', 'show');
                });
            }
        });
    }

    /**
     * The toast leaves the list; a toast with reload true reloads the page once it is gone.
     */
    private remove(id: string): void {
        const entry = this.entries.get(id);
        this.entries.delete(id);
        this.toasts = this.toasts.filter((toast) => {
            return toast.id !== id;
        });
        if (this.entries.size === 0) {
            lowerPopover(this.element);
        }
        this.ea.publish(Channels.ToasterStatus, <IToasterStatus>{ status: ToasterStatus.Removed, id: id });
        if (entry !== undefined && entry.reload === true) {
            this.reload();
        }
    }

    private reload = (): void => {
        this.logger.trace('reload');
        this.p.window.location.reload();
    }

    private findToastElement(id: string): HTMLElement | null {
        return this.element.querySelector<HTMLElement>(`[data-toaster-id="${id}"]`);
    }
}
