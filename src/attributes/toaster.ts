import {customAttribute, IDisposable, IEventAggregator, ILogger, INode, IPlatform, resolve} from "aurelia";
import {Channels, ToasterAction, UiColor, UiToastIcon} from '../enums/event-aggregator';
import {IToast, IToaster} from '../interfaces/event-aggregator';
import {ITransitionService} from '../services/transition-service';
import {setState} from '../utils/state-classes';

interface IToastEntry {
    element: HTMLElement;
    closing: boolean;
    closeTimeout?: number;
}

/**
 * Toast container: clones the toast template of the requested color
 * (template[data-toaster=color]) and the icon template of the requested icon
 * (template[data-toaster=icon-name]), both rendered by the PHP Toaster widget.
 * When the container is a manual popover (popover="manual"), it is shown again on each toast so that it passes over
 * a dialog opened by showModal() (top layer), and hidden once the last toast is gone.
 */
@customAttribute('bleet-toaster')
export class BleetToasterCustomAttribute {

    private disposable?: IDisposable;
    private toasts: Map<string, IToastEntry> = new Map<string, IToastEntry>();

    public constructor(
        private readonly logger: ILogger = resolve(ILogger).scopeTo('bleet-toaster'),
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
        });
    }

    private onToasterEvent = (data: IToaster) => {
        this.logger.trace('onToasterEvent', data);
        if (data.action === ToasterAction.Add && data.toast) {
            const toast: IToast = {
                id: data.toast.id || `toast-${Math.random().toString(36).substring(2, 15)}`,
                color: data.toast.color || UiColor.Info,
                icon: data.toast.icon || UiToastIcon.Info,
                duration: data.toast.duration || 0,
                title: data.toast.title,
                content: data.toast.content,
            };
            if (!this.toasts.has(toast.id)) {
                this.add(toast);
            }
        } else if (data.action === ToasterAction.Remove && data.toast?.id) {
            this.close(data.toast.id);
        }
    }

    private add(toast: IToast)
    {
        const template = this.element.querySelector(`template[data-toaster="${toast.color}"]`) as HTMLTemplateElement | null;
        if (template === null) {
            this.logger.warn(`No toast template for color ${toast.color}`);
        } else {
            const fragment = template.content.cloneNode(true) as DocumentFragment;
            const toastElement = fragment.firstElementChild as HTMLElement;

            const iconTemplate = this.element.querySelector(`template[data-toaster="icon-${toast.icon}"]`) as HTMLTemplateElement | null;
            const iconSlot = toastElement.querySelector('[data-toaster="icon"]');
            if (iconTemplate !== null && iconSlot !== null) {
                iconSlot.appendChild(iconTemplate.content.cloneNode(true));
            }

            const titleElement = toastElement.querySelector('[data-toaster="title"]');
            if (toast.title) {
                titleElement?.replaceChildren(toast.title);
            } else {
                titleElement?.remove();
            }

            const contentElement = toastElement.querySelector('[data-toaster="content"]');
            if (contentElement !== null) {
                contentElement.innerHTML = toast.content || '';
            }

            toastElement.querySelector('[data-toaster="close"]')?.addEventListener('click', (event: Event) => {
                event.preventDefault();
                this.close(toast.id);
            });

            const entry: IToastEntry = { element: toastElement, closing: false };
            this.toasts.set(toast.id, entry);
            this.element.appendChild(toastElement);
            this.raise();
            this.logger.debug(`Toast added with ID: ${toast.id}`);

            this.transitionService.run(toastElement, (element: HTMLElement) => {
                if (toast.duration > 0) {
                    entry.closeTimeout = this.p.setTimeout(() => {
                        this.close(toast.id);
                    }, toast.duration);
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
                    this.lower();
                }
                this.logger.debug(`Toast removed with ID: ${id}`);
            });
        }
    }

    /**
     * Popover container: shown again when it already was, so that it passes over what opened since.
     */
    private raise(): void
    {
        if (this.element.hasAttribute('popover') === true) {
            if (this.element.matches(':popover-open') === true) {
                this.element.hidePopover();
            }
            this.element.showPopover();
        }
    }

    private lower(): void
    {
        if (this.element.hasAttribute('popover') === true && this.element.matches(':popover-open') === true) {
            this.element.hidePopover();
        }
    }
}
