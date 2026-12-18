import { bindable, customElement, ILogger, resolve } from 'aurelia';
import { Channels, DialogResponseAction, ToasterAction, UiLevel } from '../enums/event-aggregator';
import { IDialog, IToast, IToaster } from '../interfaces/event-aggregator';
import { IDialogResponse } from '../interfaces/dialog';
import { IApiService } from '@blackcube/aurelia-api';
import { AbstractDialog } from '../abstracts/components';

/**
 * Dialog (modal, drawer…) rendered by the PHP Modal and Drawer widgets: the fundamentals of AbstractDialog, and the
 * server HTML. It holds no markup: the dialog classes come from data-dialog-class, the loader from the "loader" slot, and
 * everything else from the server HTML it loads, from the HTML given with the opening (content), or — opened with
 * neither — from its default slot, whose frame reads the title of the opening on $host.
 */
@customElement('blak-dialog')
export class BlakDialog extends AbstractDialog {
    @bindable({ attribute: 'data-dialog-class' }) dialogClass: string = '';
    @bindable loadError: string = '';
    @bindable submitError: string = '';

    private loading: boolean = false;
    private contentView: string | null = null;

    public constructor(
        private readonly logger: ILogger = resolve(ILogger).scopeTo('<blak-dialog>'),
        private readonly apiService: IApiService = resolve(IApiService),
    ) {
        super();
    }

    public override attached(): void {
        super.attached();
        this.dialogElement.addEventListener('submit', this.onFormSubmit);
    }

    public override detaching(): void {
        this.dialogElement.removeEventListener('submit', this.onFormSubmit);
        super.detaching();
    }

    /**
     * Opening: with a url, the server HTML is loaded; else, the content given with the opening is shown as the
     * server HTML would be; else, the default slot.
     */
    protected override show(data: IDialog): void {
        if (data.url !== undefined && data.url !== null && data.url !== '') {
            this.loadFromUrl(data.url);
        } else {
            this.contentView = data.content ?? null;
        }
        super.show(data);
    }

    protected override clear(): void {
        this.contentView = null;
        this.loading = false;
    }

    /**
     * A form of the server HTML is posted by the element, unless it is marked data-dialog="native" (download, plain
     * post). A form of the default slot belongs to the page that projects it.
     */
    /**
     * The method is the _method field, else the method attribute of the form, else POST.
     */
    private onFormSubmit = (event: SubmitEvent): Promise<void> => {
        const form = (event.target as HTMLElement).closest('form');
        let submitted: Promise<void> = Promise.resolve();

        if (form !== null && this.contentView !== null && form.getAttribute('data-dialog') !== 'native') {
            event.preventDefault();

            const formData = new FormData(form);

            if (event.submitter instanceof HTMLButtonElement && event.submitter.name !== '') {
                formData.append(event.submitter.name, event.submitter.value);
            }

            const methodField = formData.get('_method');
            const methodAttribute = form.getAttribute('method');
            let method = 'POST';
            if (typeof methodField === 'string' && methodField !== '') {
                method = methodField;
            } else if (methodAttribute !== null && methodAttribute !== '') {
                method = methodAttribute;
            }

            submitted = this.apiService
                .url(form.action)
                .fromMultipart(formData)
                .request<IDialogResponse>(method)
                .then((response) => {
                    this.applyResponse(response.body);
                })
                .catch((error: unknown) => {
                    this.logger.error('form submit failed', error);
                    this.publishError(this.submitError);
                });
        }
        return submitted;
    }

    private loadFromUrl(url: string): Promise<void> {
        this.loading = true;

        return this.apiService.url(url).get<IDialogResponse>()
            .then((response) => {
                this.applyResponse(response.body);
            })
            .catch((error: unknown) => {
                this.logger.error('loadFromUrl failed', error);
                this.close();
                this.publishError(this.loadError);
            })
            .finally(() => {
                this.loading = false;
            });
    }

    private applyResponse(response: IDialogResponse): void {
        if (response.content !== undefined && response.content !== null && response.content !== '') {
            this.contentView = response.content;
        }
        this.executeActions(response);
    }

    private executeActions(response: IDialogResponse): void {
        const refresh = response.refresh === true || response.action === DialogResponseAction.RefreshAndClose;
        if (response.action === DialogResponseAction.Close || response.action === DialogResponseAction.RefreshAndClose) {
            this.close();
        }

        if (response.toast !== undefined && response.toast !== null) {
            this.ea.publish(Channels.Toaster, <IToaster>{
                action: ToasterAction.Add,
                toast: response.toast
            });
        }
        if (response.ajaxify !== undefined && response.ajaxify !== null) {
            this.ea.publish(Channels.Ajaxify, response.ajaxify);
        } else if (response.redirect !== undefined && response.redirect !== null && response.redirect !== '') {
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
                toast: { level: UiLevel.Danger, content } as IToast
            });
        }
    }
}
