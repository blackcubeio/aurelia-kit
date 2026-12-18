import {customAttribute, IDisposable, IEventAggregator, ILogger, INode, IPlatform, resolve} from "aurelia";
import {Channels, ToasterAction, ToasterStatus} from '../enums/event-aggregator';
import {IToaster, IToasterStatus} from '../interfaces/event-aggregator';
import {ITransitionService} from '../services/transition-service';
import {setState} from '../utils/state-classes';
import {buildToast, IToastWithDefaults, lowerPopover, raisePopover} from '../utils/toaster';

interface IToastEntry {
    element: HTMLElement;
    closing: boolean;
    reload: boolean | number;
    closeTimeout?: number;
    reloadTimeout?: number;
}

/**
 * Toast container: clones the toast template of the requested level
 * (template[data-toaster=level]) and the icon template of the requested icon
 * (template[data-toaster=icon-name]), both rendered by the PHP Toaster widget.
 * When the container is a manual popover (popover="manual"), it is shown again on each toast so that it passes over
 * a dialog opened by showModal() (top layer), and hidden once the last toast is gone.
 * A toast can reload the page (reload): true reloads it once the toast is closed, or after reloadSecurity when the
 * toast is still there; a number reloads it after that many milliseconds. Closing a toast (duration) and reloading
 * the page (reload) are two separate things.
 */
@customAttribute('blak-toaster')
export class BlakToasterCustomAttribute {

    private disposable?: IDisposable;
    private toasts: Map<string, IToastEntry> = new Map<string, IToastEntry>();
    private readonly reloadSecurity: number = 5000; // Milliseconds before the page reloads when the toast is not closed

    public constructor(
        private readonly logger: ILogger = resolve(ILogger).scopeTo('blak-toaster'),
        private readonly element: HTMLElement = resolve(INode) as HTMLElement,
        private readonly ea: IEventAggregator = resolve(IEventAggregator),
        private readonly p: IPlatform = resolve(IPlatform),
        private readonly transitionService: ITransitionService = resolve(ITransitionService),
    ) {
        this.logger.trace('constructor')
    }

    public attaching()
    {
        this.logger.trace('attaching');
        this.disposable = this.ea.subscribe(Channels.Toaster, this.onToasterEvent);
    }

    public detaching()
    {
        this.logger.trace('detaching');
        this.disposable?.dispose();
        this.toasts.forEach((entry) => {
            if (entry.closeTimeout !== undefined) {
                this.p.clearTimeout(entry.closeTimeout);
            }
            if (entry.reloadTimeout !== undefined) {
                this.p.clearTimeout(entry.reloadTimeout);
            }
        });
    }

    private onToasterEvent = (data: IToaster) => {
        this.logger.trace('onToasterEvent', data);
        if (data.action === ToasterAction.Add && data.toast !== undefined && data.toast !== null) {
            const toast = buildToast(data.toast);
            if (this.toasts.has(toast.id) === false) {
                this.add(toast);
            }
        } else if (data.action === ToasterAction.Remove && data.toast !== undefined && data.toast !== null) {
            const removedId = data.toast.id;
            if (removedId !== undefined && removedId !== null && removedId !== '') {
                this.close(removedId);
            }
        }
    }

    private add(toast: IToastWithDefaults)
    {
        const template = this.element.querySelector(`template[data-toaster="${toast.level}"]`) as HTMLTemplateElement | null;
        if (template === null) {
            this.logger.warn(`No toast template for level ${toast.level}`);
        } else {
            const fragment = template.content.cloneNode(true) as DocumentFragment;
            const toastElement = fragment.firstElementChild as HTMLElement;

            const iconTemplate = this.element.querySelector(`template[data-toaster="icon-${toast.icon}"]`) as HTMLTemplateElement | null;
            const iconSlot = toastElement.querySelector('[data-toaster="icon"]');
            if (iconTemplate !== null && iconSlot !== null) {
                iconSlot.appendChild(iconTemplate.content.cloneNode(true));
            }

            const titleElement = toastElement.querySelector('[data-toaster="title"]');
            if (toast.title !== undefined && toast.title !== null && toast.title !== '') {
                titleElement?.replaceChildren(toast.title);
            } else {
                titleElement?.remove();
            }

            const contentElement = toastElement.querySelector('[data-toaster="content"]');
            if (contentElement !== null) {
                contentElement.innerHTML = toast.content !== undefined && toast.content !== null ? toast.content : '';
            }

            toastElement.querySelector('[data-toaster="close"]')?.addEventListener('click', (event: Event) => {
                event.preventDefault();
                this.close(toast.id);
            });

            const entry: IToastEntry = { element: toastElement, closing: false, reload: toast.reload };
            this.toasts.set(toast.id, entry);
            this.element.appendChild(toastElement);
            raisePopover(this.element);
            this.logger.debug(`Toast added with ID: ${toast.id}`);
            this.ea.publish(Channels.ToasterStatus, <IToasterStatus>{status: ToasterStatus.Added, id: toast.id});

            this.transitionService.run(toastElement, (element: HTMLElement) => {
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
                setState(element, 'toaster', 'show');
            });
        }
    }

    private close(id: string)
    {
        const entry = this.toasts.get(id);
        if (entry !== undefined && entry.closing === false) {
            entry.closing = true;
            if (entry.closeTimeout !== undefined) {
                this.p.clearTimeout(entry.closeTimeout);
            }
            this.transitionService.run(entry.element, (element: HTMLElement) => {
                setState(element, 'toaster', 'hide');
            }, (element: HTMLElement) => {
                element.remove();
                this.toasts.delete(id);
                if (this.toasts.size === 0) {
                    lowerPopover(this.element);
                }
                this.logger.debug(`Toast removed with ID: ${id}`);
                this.ea.publish(Channels.ToasterStatus, <IToasterStatus>{status: ToasterStatus.Removed, id: id});
                if (entry.reload === true) {
                    this.reload();
                }
            });
        }
    }

    private reload = (): void => {
        this.logger.trace('reload');
        this.p.window.location.reload();
    }
}
