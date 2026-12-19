import { bindable, IDisposable, IEventAggregator, INode, IPlatform, resolve } from 'aurelia';
import { Channels, DialogAction, DialogStatus, OverlayAction } from '../../enums/event-aggregator';
import { IDialog, IDialogStatus, IOverlay } from '../../interfaces/event-aggregator';
import { ITransitionService } from '../../services/transition-service';
import { setState } from '../../utils/state-classes';
import { isTargeted } from '../../utils/targeting';

/**
 * The fundamentals of a dialog (modal, drawer…), without markup: the element that extends it gives its template — a
 * <dialog ref="dialogElement"> — and its state classes on its host (data-dialog-show, data-dialog-hide; on the root
 * <template> of its template, which Aurelia carries to the host). Opened and closed on Channels.Dialog by its id, it
 * runs the transitions, shows the overlay and says its status on Channels.DialogStatus. Every closing goes through
 * close() — Escape and any [data-dialog="close"] included —, so that the hide transition runs; an Open received while
 * the dialog is closing cancels the closing. The title of the opening is kept for the template; an Open received while
 * the dialog is open only renews it (the page shown in the dialog changed).
 */
export abstract class AbstractDialog {
    @bindable id: string = '';

    public title: string = '';

    protected dialogElement!: HTMLDialogElement;
    private disposable?: IDisposable;
    private closing: boolean = false;

    public constructor(
        protected readonly element: HTMLElement = resolve(INode) as HTMLElement,
        protected readonly ea: IEventAggregator = resolve(IEventAggregator),
        protected readonly p: IPlatform = resolve(IPlatform),
        private readonly transitionService: ITransitionService = resolve(ITransitionService),
    ) {}

    public attached(): void {
        this.disposable = this.ea.subscribe(Channels.Dialog, this.onDialogEvent);
        this.dialogElement.addEventListener('cancel', this.onCancelEvent);
        this.dialogElement.addEventListener('click', this.onDialogClick);
    }

    public detaching(): void {
        this.dialogElement.removeEventListener('cancel', this.onCancelEvent);
        this.dialogElement.removeEventListener('click', this.onDialogClick);
        this.disposable?.dispose();
    }

    /** Opening: the title of the opening kept for the template. */
    protected show(data: IDialog): void {
        this.title = data.title ?? '';
        this.open();
    }

    /** What the dialog clears once closed, beyond its title. */
    protected clear(): void {
    }

    protected close(): void {
        this.closing = true;
        this.transitionService.run(this.dialogElement, (element) => {
            if (this.closing === true) {
                this.ea.publish(Channels.DialogStatus, <IDialogStatus>{ status: DialogStatus.Closing, id: this.id });
                this.ea.publish(Channels.Overlay, <IOverlay>{ action: OverlayAction.Close });
                setState(element, 'dialog', 'hide', this.element);
            }
        }, (element) => {
            if (this.closing === true) {
                this.closing = false;
                (element as HTMLDialogElement).close();
                this.title = '';
                this.clear();
                this.ea.publish(Channels.DialogStatus, <IDialogStatus>{ status: DialogStatus.Closed, id: this.id });
            }
        });
    }

    private open(): void {
        this.closing = false;
        this.transitionService.run(this.dialogElement, (element) => {
            this.ea.publish(Channels.Overlay, <IOverlay>{ action: OverlayAction.Open });
            this.ea.publish(Channels.DialogStatus, <IDialogStatus>{ status: DialogStatus.Opening, id: this.id });
            (element as HTMLDialogElement).showModal();
            this.p.requestAnimationFrame(() => {
                setState(element, 'dialog', 'show', this.element);
            });
        }, () => {
            this.ea.publish(Channels.DialogStatus, <IDialogStatus>{ status: DialogStatus.Opened, id: this.id });
        });
    }

    private onDialogEvent = (data: IDialog): void => {
        if (isTargeted(data.id, this.id) === true) {
            const isOpen = this.dialogElement.open === true && this.closing === false;
            if (data.action === DialogAction.Open && isOpen === false) {
                this.show(data);
            } else if (data.action === DialogAction.Open) {
                // already open: the page shown in it changed (a creation turned into its edition), its title with it
                this.title = data.title ?? '';
            } else if (data.action === DialogAction.Close && isOpen === true) {
                this.close();
            } else if (data.action === DialogAction.Toggle) {
                if (isOpen === true) {
                    this.close();
                } else {
                    this.show(data);
                }
            }
        }
    }

    /**
     * Escape: the browser would close the dialog at once, the hide transition runs instead. A cancel bubbling from
     * an <input type="file"> (file chooser dismissed) is not for the dialog. A menu open inside (blak-dropdown,
     * blak-profile: aria-expanded) is closed first, by its own button: the dialog stays, and what was typed in it.
     */
    private onCancelEvent = (event: Event): void => {
        if (event.target === this.dialogElement) {
            const menu = this.dialogElement.querySelector<HTMLElement>('[aria-expanded="true"]');
            event.preventDefault();
            if (menu === null) {
                this.close();
            } else {
                menu.click();
            }
        }
    }

    private onDialogClick = (event: MouseEvent): void => {
        const target = event.target as HTMLElement;
        if (target.closest('[data-dialog="close"]') !== null) {
            event.preventDefault();
            this.close();
        }
    }
}
