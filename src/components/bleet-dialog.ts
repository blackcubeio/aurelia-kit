import { bindable, customElement, IDisposable, IEventAggregator, ILogger, INode, IPlatform, resolve } from 'aurelia';
import { Channels, DialogAction, ModalAction, ModalStatus, OverlayAction, ToasterAction, UiColor } from '../enums/event-aggregator';
import { IModal, IModalStatus, IOverlay, IToast, IToaster } from '../interfaces/event-aggregator';
import { IDialogResponse } from '../interfaces/dialog';
import { ITransitionService } from '../services/transition-service';
import { IApiService } from '@blackcube/aurelia-api';
import { setState } from '../utils/state-classes';

/**
 * Dialog (modal, drawer…) rendered by the PHP Modal and Drawer widgets. It holds no markup: the dialog classes come
 * from data-dialog-class, the loader from the "loader" slot, and everything else from the server HTML it loads, from
 * the HTML given with the opening (content), or — opened with neither (a SPA) — from its default slot, whose frame
 * reads the title and the color of the opening on $host. Every closing goes through close() (Escape included), so
 * that the hide transition runs; an Open received while the dialog is closing cancels the closing.
 */
@customElement('bleet-dialog')
export class BleetDialog {
    @bindable id: string = '';
    @bindable({ attribute: 'data-dialog-class' }) dialogClass: string = '';
    @bindable loadError: string = '';
    @bindable submitError: string = '';

    public title: string = '';
    public color: string = '';

    private dialogElement!: HTMLDialogElement;
    private disposable?: IDisposable;
    private loading: boolean = false;
    private closing: boolean = false;
    private contentView: string | null = null;

    public constructor(
        private readonly logger: ILogger = resolve(ILogger).scopeTo('<bleet-dialog>'),
        private readonly element: HTMLElement = resolve(INode) as HTMLElement,
        private readonly ea: IEventAggregator = resolve(IEventAggregator),
        private readonly p: IPlatform = resolve(IPlatform),
        private readonly transitionService: ITransitionService = resolve(ITransitionService),
        private readonly apiService: IApiService = resolve(IApiService),
    ) {}

    public attached(): void {
        this.disposable = this.ea.subscribe(Channels.Modal, this.onModalEvent);
        this.dialogElement.addEventListener('cancel', this.onCancelEvent);
    }

    public detaching(): void {
        this.dialogElement.removeEventListener('cancel', this.onCancelEvent);
        this.unbindDialogEvents();
        this.disposable?.dispose();
    }

    private bindDialogEvents(): void {
        this.dialogElement.addEventListener('submit', this.onFormSubmit);
        this.dialogElement.addEventListener('click', this.onDialogClick);
    }

    private unbindDialogEvents(): void {
        this.dialogElement.removeEventListener('submit', this.onFormSubmit);
        this.dialogElement.removeEventListener('click', this.onDialogClick);
    }

    private onModalEvent = (data: IModal): void => {
        if (this.id && this.id !== '' && data.id === this.id) {
            const isOpen = this.dialogElement.open === true && this.closing === false;
            if (data.action === ModalAction.Open && isOpen === false) {
                this.show(data);
            } else if (data.action === ModalAction.Close && isOpen === true) {
                this.close();
            } else if (data.action === ModalAction.Toggle) {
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
     * an <input type="file"> (file chooser dismissed) is not for the dialog. A menu open inside (bleet-dropdown,
     * bleet-profile: aria-expanded) is closed first, by its own button: the dialog stays, and what was typed in it.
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
        if (target.closest('[data-dialog="close"]')) {
            event.preventDefault();
            this.close();
        }
    }

    /**
     * A form of the server HTML is posted by the element, unless it is marked data-dialog="native" (download, plain
     * post). A form of the default slot belongs to the page that projects it.
     */
    private onFormSubmit = (event: SubmitEvent): void => {
        const form = (event.target as HTMLElement).closest('form');
        if (form && this.contentView !== null && form.getAttribute('data-dialog') !== 'native') {
            event.preventDefault();

            const formData = new FormData(form);

            if (event.submitter instanceof HTMLButtonElement && event.submitter.name) {
                formData.append(event.submitter.name, event.submitter.value || '');
            }

            const method = (formData.get('_method') as string) || form.getAttribute('method') || 'POST';

            this.apiService
                .url(form.action)
                .fromMultipart(formData)
                .request<IDialogResponse>(method)
                .then((response) => {
                    this.applyResponse(response.body);
                })
                .catch((error) => {
                    this.logger.error('form submit failed', error);
                    this.publishError(this.submitError);
                });
        }
    }

    /**
     * Opening: with a url, the server HTML is loaded; else, the content given with the opening is shown as the
     * server HTML would be; else, the default slot. The title and the color of the opening are kept for the frame of
     * the slot ($host).
     */
    private show(data: IModal): void {
        this.title = data.title ?? '';
        this.color = data.color ?? '';
        if (data.url) {
            this.loadFromUrl(data.url);
        } else {
            this.contentView = data.content ?? null;
            this.open();
        }
    }

    private loadFromUrl(url: string): void {
        this.loading = true;
        this.open();

        this.apiService.url(url).get<IDialogResponse>()
            .then((response) => {
                this.applyResponse(response.body);
            })
            .catch((error) => {
                this.logger.error('loadFromUrl failed', error);
                this.close();
                this.publishError(this.loadError);
            })
            .finally(() => {
                this.loading = false;
            });
    }

    private applyResponse(response: IDialogResponse): void {
        if (response.content) {
            this.contentView = response.content;
        }
        this.executeActions(response);
    }

    private executeActions(response: IDialogResponse): void {
        const refresh = response.refresh === true || response.action === DialogAction.RefreshAndClose;
        if (response.action === DialogAction.Close || response.action === DialogAction.RefreshAndClose) {
            this.close();
        }

        if (response.toast) {
            this.ea.publish(Channels.Toaster, <IToaster>{
                action: ToasterAction.Add,
                toast: response.toast
            });
        }
        if (response.ajaxify) {
            this.ea.publish(Channels.Ajaxify, response.ajaxify);
        } else if (response.redirect) {
            this.p.window.location.href = response.redirect;
        } else if (refresh === true) {
            this.p.window.location.reload();
        }
    }

    /**
     * Danger toast with the text given by the PHP widget (load-error / submit-error); none without text.
     */
    private publishError(content: string): void {
        if (content !== '') {
            this.ea.publish(Channels.Toaster, <IToaster>{
                action: ToasterAction.Add,
                toast: { color: UiColor.Danger, content } as IToast
            });
        }
    }

    private open(): void {
        this.closing = false;
        this.bindDialogEvents();
        this.transitionService.run(this.dialogElement, (element) => {
            this.ea.publish(Channels.Overlay, <IOverlay>{ action: OverlayAction.Open });
            this.ea.publish(Channels.ModalStatus, <IModalStatus>{ status: ModalStatus.Opening, id: this.id });
            (element as HTMLDialogElement).showModal();
            this.p.requestAnimationFrame(() => {
                setState(element, 'dialog', 'show', this.element);
            });
        }, () => {
            this.ea.publish(Channels.ModalStatus, <IModalStatus>{ status: ModalStatus.Opened, id: this.id });
        });
    }

    private close(): void {
        this.closing = true;
        this.transitionService.run(this.dialogElement, (element) => {
            if (this.closing === true) {
                this.ea.publish(Channels.ModalStatus, <IModalStatus>{ status: ModalStatus.Closing, id: this.id });
                this.ea.publish(Channels.Overlay, <IOverlay>{ action: OverlayAction.Close });
                setState(element, 'dialog', 'hide', this.element);
            }
        }, (element) => {
            if (this.closing === true) {
                this.closing = false;
                (element as HTMLDialogElement).close();
                this.unbindDialogEvents();
                this.contentView = null;
                this.loading = false;
                this.title = '';
                this.color = '';
                this.ea.publish(Channels.ModalStatus, <IModalStatus>{ status: ModalStatus.Closed, id: this.id });
            }
        });
    }
}
