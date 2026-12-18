import {customElement, bindable, IEventAggregator, resolve, ILogger, IDisposable, INode} from 'aurelia';
import {IApiService} from '@blackcube/aurelia-api';
import {IAjaxify} from '../interfaces/event-aggregator';
import {AjaxifyAction, Channels} from '../enums/event-aggregator';
import {AjaxifyCodec} from '@blackcube/aurelia-api';

@customElement('bleet-ajaxify')
export class BleetAjaxify {
    @bindable() id: string = '';
    @bindable() url?: string;

    private ajaxedView: string | null = null;
    private disposable?: IDisposable;

    public constructor(
        private readonly ea: IEventAggregator = resolve(IEventAggregator),
        private readonly logger: ILogger = resolve(ILogger).scopeTo('<bleet-ajaxify>'),
        private readonly apiService: IApiService = resolve(IApiService),
        private readonly element: HTMLElement = resolve(INode) as HTMLElement,
    ) {
        this.logger.trace('constructor');
    }

    public attaching() {
        this.logger.trace('attaching')
        this.disposable = this.ea.subscribe(Channels.Ajaxify, this.onEvent);
    }

    public detaching() {
        this.logger.trace('detaching');
        this.disposable?.dispose();
    }

    public dispose() {
        this.logger.trace('dispose');
        this.disposable?.dispose();
    }

    private findForm(): HTMLFormElement | null {
        return this.element.querySelector('form') ?? this.element.closest('form');
    }

    /**
     * Only the events of its id: an event without id, or with an empty one, reaches no zone. The url and the method may come
     * from the server JSON (AureliaCommunication::ajaxify() sends a null url): null, like undefined and '', is no value.
     */
    private onEvent = (data: IAjaxify): Promise<void> => {
        this.logger.trace('onEvent', data);
        const isTargeted = data.id !== undefined && data.id !== null && data.id !== '' && data.id === this.id;
        let handled: Promise<void> = Promise.resolve();

        if (isTargeted === true) {
            if (data.action === AjaxifyAction.Refresh) {
                handled = this.handleRefresh(data);
            } else if (data.action === AjaxifyAction.Run) {
                handled = this.handleRun(data);
            }
        }
        return handled;
    }

    /**
     * Refresh: GET to fetch fresh content (existing behavior).
     */
    private handleRefresh(data: IAjaxify): Promise<void> {
        const url = data.url !== undefined && data.url !== null && data.url !== '' ? data.url : this.url;
        let refreshed: Promise<void> = Promise.resolve();

        if (url !== undefined && url !== null && url.length > 1) {
            this.logger.debug(`Refresh id=${this.id} from url=${url}`);

            refreshed = this.apiService
                .url(url)
                .withInputCodec(AjaxifyCodec.codec)
                .toText()
                .get<string>()
                .then((response) => {
                    this.logger.debug(`Received for id=${this.id}`);
                    this.ajaxedView = response.body;
                })
                .catch((error: unknown) => {
                    this.logger.error(`Error for id=${this.id}: `, error);
                });
        }
        return refreshed;
    }

    /**
     * Run: collect form data (or use provided body) and send with the specified method.
     * URL fallback: event url -> component url -> closest form action.
     */
    private handleRun(data: IAjaxify): Promise<void> {
        let url = data.url !== undefined && data.url !== null && data.url !== '' ? data.url : this.url;
        let ran: Promise<void> = Promise.resolve();
        if (url === undefined || url === null || url.length <= 1) {
            const form = this.findForm();
            if (form !== null) {
                url = form.action;
            }
        }

        if (url !== undefined && url !== null && url.length > 1) {
            const method = (data.method !== undefined && data.method !== null && data.method !== '' ? data.method : 'POST').toUpperCase();
            this.logger.debug(`Run id=${this.id} method=${method} url=${url}`);

            let builder = this.apiService
                .url(url)
                .withInputCodec(AjaxifyCodec.codec)
                .toText();

            if (data.body !== undefined) {
                if (data.body instanceof FormData) {
                    builder = builder.fromMultipart(data.body);
                } else {
                    builder = builder.fromJson(data.body);
                }
            } else {
                const form = this.findForm();
                if (form !== null) {
                    builder = builder.fromMultipart(new FormData(form));
                }
            }

            ran = builder
                .request<string>(method)
                .then((response) => {
                    this.logger.debug(`Received for id=${this.id}`);
                    this.ajaxedView = response.body;
                })
                .catch((error: unknown) => {
                    this.logger.error(`Error for id=${this.id}: `, error);
                });
        } else {
            this.logger.warn(`No URL found for Run id=${this.id}`);
        }
        return ran;
    }
}
