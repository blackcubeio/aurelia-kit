import { customElement, IDisposable, IEventAggregator, ILogger, INode, IPlatform, resolve } from 'aurelia';
import { Channels, ToasterAction } from '../enums/event-aggregator';
import { IToaster } from '../interfaces/event-aggregator';
import { ITransitionService } from '../services/transition-service';
import { setState } from '../utils/state-classes';
import { buildToast, IToastWithDefaults, lowerPopover, raisePopover } from '../utils/toaster';

/**
 * A toast as its markup reads it on $host: the published toast with its defaults, and its close handler.
 */
export interface IToastView extends IToastWithDefaults {
    close: (event: Event) => void;
}

interface IToastEntry {
    closing: boolean;
    closeTimeout?: number;
}

/**
 * Toaster of a SPA: the toasts published on Channels.Toaster, as the bleet-toaster attribute, each rendered by the
 * markup the application projects into the element — its default slot, once per toast, the toast exposed as $host.
 * The element holds no markup of its own: the root of the projected toast carries data-toaster-id="${$host.id}" and its
 * data-toaster-show / data-toaster-hide classes, swapped as the attribute swaps them. The element is the stack: with
 * popover="manual" it is shown again on each toast, so that it passes over a dialog opened by showModal() (top layer),
 * and hidden once the last toast is gone.
 */
@customElement('bleet-toaster')
export class BleetToaster {
    public toasts: IToastView[] = [];

    private entries: Map<string, IToastEntry> = new Map<string, IToastEntry>();
    private disposable?: IDisposable;

    public constructor(
        private readonly logger: ILogger = resolve(ILogger).scopeTo('<bleet-toaster>'),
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
        });
    }

    private onToasterEvent = (data: IToaster): void => {
        if (data.action === ToasterAction.Add && data.toast) {
            const toast = buildToast(data.toast);
            if (this.entries.has(toast.id) === false) {
                this.add(toast);
            }
        } else if (data.action === ToasterAction.Remove && data.toast?.id) {
            this.close(data.toast.id);
        }
    }

    /**
     * The toast joins the list; once rendered, its root slides in by its show classes and, with a duration, closes
     * itself after it.
     */
    private add(toast: IToastWithDefaults): void {
        const entry: IToastEntry = { closing: false };
        const view: IToastView = {
            ...toast,
            close: (event: Event) => {
                event.preventDefault();
                this.close(toast.id);
            },
        };

        this.entries.set(toast.id, entry);
        this.toasts = [...this.toasts, view];
        raisePopover(this.element);

        this.p.requestAnimationFrame(() => {
            const element = this.findToastElement(toast.id);
            if (element === null) {
                this.logger.warn(`No projected toast carries data-toaster-id="${toast.id}"`);
            } else {
                this.transitionService.run(element, (shown) => {
                    if (toast.duration > 0) {
                        entry.closeTimeout = this.p.setTimeout(() => {
                            this.close(toast.id);
                        }, toast.duration);
                    }
                    setState(shown, 'toaster', 'show');
                });
            }
        });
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

    private remove(id: string): void {
        this.entries.delete(id);
        this.toasts = this.toasts.filter((toast) => toast.id !== id);
        if (this.entries.size === 0) {
            lowerPopover(this.element);
        }
    }

    private findToastElement(id: string): HTMLElement | null {
        return this.element.querySelector<HTMLElement>(`[data-toaster-id="${id}"]`);
    }
}
