import {bindable, customAttribute, IEventAggregator, ILogger, INode, IPlatform, resolve} from "aurelia";
import {AjaxifyAction, AjaxifyTriggerMode, Channels, ToasterAction, UiLevel} from '../enums/event-aggregator';
import {IAjaxify, IAjaxifyResponse, IToast, IToaster} from '../interfaces/event-aggregator';
import {IApiService} from '@blackcube/aurelia-api';

/**
 * Generic AJAX trigger attribute for elements.
 * Placed on the element that triggers the AJAX call.
 * Looks up parent form with closest() to get URL/verb if not specified.
 * Sends only the inputs contained within this.element.
 * Pessimistic UI: state changes only on server response.
 *
 * Bindables:
 *   - url (primary): URL to call. Falls back to closest form.action.
 *   - verb: HTTP method. Falls back to closest form.method or 'POST'.
 *   - event: DOM event to listen for (default: 'click')
 *   - id: If set, also collects inputs with data-ajaxify="{id}" from closest form
 *   - mode: AjaxifyTriggerMode.Classic (default) or AjaxifyTriggerMode.PublishOnly
 *   - target: bleet-ajaxify id to publish the event to (publishOnly mode)
 *   - method: HTTP method for the ajaxify event (publishOnly mode, default: 'POST')
 *   - errorTitle / errorContent: texts of the danger toast when the request fails, given by the application
 *     (Bleet::ajaxify()->errorTitle()->errorContent()); without content, the error is only logged
 */
@customAttribute({ name: 'bleet-ajaxify-trigger', defaultProperty: 'url' })
export class BleetAjaxifyTriggerCustomAttribute {

    @bindable url: string = '';
    @bindable() verb: string = '';
    @bindable() event: string = 'click';
    @bindable() id: string = '';
    @bindable() mode: string = AjaxifyTriggerMode.Classic;
    @bindable() target: string = '';
    @bindable() method: string = 'POST';
    @bindable() errorTitle: string = '';
    @bindable() errorContent: string = '';

    public constructor(
        private readonly logger: ILogger = resolve(ILogger).scopeTo('bleet-ajaxify-trigger'),
        private readonly element: HTMLElement = resolve(INode) as HTMLElement,
        private readonly ea: IEventAggregator = resolve(IEventAggregator),
        private readonly apiService: IApiService = resolve(IApiService),
        private readonly p: IPlatform = resolve(IPlatform),
    ) {
        this.logger.trace('constructor');
    }

    public attached(): void {
        this.logger.trace('attached', { url: this.url, verb: this.verb, event: this.event, mode: this.mode });
        this.element.addEventListener(this.event, this.onTrigger);
    }

    public detaching(): void {
        this.logger.trace('detaching');
        this.element.removeEventListener(this.event, this.onTrigger);
    }

    private onTrigger = (event: Event): Promise<void> => {
        event.preventDefault();
        event.stopPropagation();
        this.logger.trace('onTrigger', event);
        let triggered: Promise<void> = Promise.resolve();

        if (this.mode === AjaxifyTriggerMode.PublishOnly) {
            this.onTriggerPublishOnly();
        } else {
            triggered = this.onTriggerClassic(event);
        }
        return triggered;
    };

    /**
     * PublishOnly mode: enable disabled child inputs, publish ajaxify event.
     * No server call — bleet-ajaxify will collect the form and handle the request.
     *
     * Linked elements (data-ajaxify="{id}") can specify data-ajaxify-target
     * to copy their value into a matching hidden input inside this.element.
     */
    private onTriggerPublishOnly(): void {
        this.logger.debug('onTriggerPublishOnly', { target: this.target, method: this.method });

        if (this.id !== undefined && this.id !== null && this.id !== '') {
            const form = this.element.closest('form');
            if (form !== null) {
                const linkedElements = form.querySelectorAll(`[data-ajaxify="${this.id}"]`);
                for (const linked of Array.from(linkedElements)) {
                    if (linked instanceof HTMLSelectElement || linked instanceof HTMLInputElement || linked instanceof HTMLTextAreaElement) {
                        const targetName = linked.dataset.ajaxifyTarget;
                        if (targetName !== undefined && targetName !== '') {
                            const hidden = this.element.querySelector(`input[name="${targetName}"]`) as HTMLInputElement | null;
                            if (hidden !== null) {
                                hidden.value = linked.value;
                            }
                        }
                    }
                }
            }
        }

        const disabledInputs = this.element.querySelectorAll('input:disabled, select:disabled, textarea:disabled');
        for (const input of Array.from(disabledInputs)) {
            (input as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement).disabled = false;
        }

        this.ea.publish(Channels.Ajaxify, <IAjaxify>{
            action: AjaxifyAction.Run,
            id: this.target,
            url: this.url !== undefined && this.url !== null && this.url !== '' ? this.url : undefined,
            method: this.method,
        });
    }

    /**
     * Classic mode: POST to server, process response (existing behavior).
     */
    private onTriggerClassic(event: Event): Promise<void> {
        const form = this.element.closest('form');
        const url = this.resolveUrl(form);
        const verb = this.resolveVerb(form);
        let sent: Promise<void> = Promise.resolve();

        if (url !== '') {
            this.logger.debug('onTriggerClassic', { url, verb });

            const formData = this.buildFormData(event);

            sent = this.apiService
                .url(url)
                .fromMultipart(formData)
                .request<IAjaxifyResponse>(verb)
                .then((response) => {
                    this.logger.debug('response', response.body);
                    const answer = response.body;

                    if (answer.element !== undefined && answer.element !== null && answer.element !== '') {
                        this.updateElement(answer.element);
                    }

                    if (answer.toast !== undefined && answer.toast !== null) {
                        this.ea.publish(Channels.Toaster, <IToaster>{
                            action: ToasterAction.Add,
                            toast: answer.toast
                        });
                    }

                    if (answer.ajaxify !== undefined && answer.ajaxify !== null) {
                        this.ea.publish(Channels.Ajaxify, answer.ajaxify);
                    }
                })
                .catch((error: unknown) => {
                    this.logger.error('AJAX request failed', error);

                    if (this.errorContent !== undefined && this.errorContent !== null && this.errorContent !== '') {
                        this.ea.publish(Channels.Toaster, <IToaster>{
                            action: ToasterAction.Add,
                            toast: {
                                level: UiLevel.Danger,
                                title: this.errorTitle,
                                content: this.errorContent,
                                duration: 5000,
                            } as IToast
                        });
                    }
                });
        } else {
            this.logger.warn('No URL found for ajaxify-trigger');
        }
        return sent;
    }

    private buildFormData(event: Event): FormData {
        const formData = new FormData();

        const inputs = this.element.querySelectorAll('input, select, textarea');
        this.appendInputsToFormData(formData, inputs);

        if (event instanceof SubmitEvent && event.submitter !== null) {
            const submitter = event.submitter as HTMLButtonElement | HTMLInputElement;
            if (submitter.name !== '') {
                formData.append(submitter.name, submitter.value);
            }
        }

        const form = this.element.closest('form');
        if (form !== null) {
            const csrfInput = form.querySelector('input[name="_csrf"]') as HTMLInputElement | null;
            if (csrfInput !== null) {
                formData.append('_csrf', csrfInput.value);
            }

            if (this.id !== undefined && this.id !== null && this.id !== '') {
                const ajaxifyInputs = form.querySelectorAll(`[data-ajaxify="${this.id}"]`);
                this.appendInputsToFormData(formData, ajaxifyInputs);
            }
        }

        return formData;
    }

    private appendInputsToFormData(formData: FormData, inputs: NodeListOf<Element>): void {
        for (const input of Array.from(inputs)) {
            if (input instanceof HTMLInputElement) {
                if (input.type === 'checkbox' || input.type === 'radio') {
                    if (input.checked === true && input.name !== '') {
                        formData.append(input.name, input.value !== '' ? input.value : 'on');
                    }
                } else if (input.name !== '') {
                    formData.append(input.name, input.value);
                }
            } else if (input instanceof HTMLSelectElement && input.name !== '') {
                formData.append(input.name, input.value);
            } else if (input instanceof HTMLTextAreaElement && input.name !== '') {
                formData.append(input.name, input.value);
            }
        }
    }

    /**
     * The url of the attribute, else the action of the form, else none ('').
     */
    private resolveUrl(form: HTMLFormElement | null): string {
        let url = '';
        if (this.url !== undefined && this.url !== null && this.url !== '') {
            url = this.url;
        } else if (form !== null) {
            url = form.action;
        }
        return url;
    }

    /**
     * The verb of the attribute, else the method of the form, else POST.
     */
    private resolveVerb(form: HTMLFormElement | null): string {
        let verb = 'POST';
        if (this.verb !== undefined && this.verb !== null && this.verb !== '') {
            verb = this.verb;
        } else if (form !== null && form.method !== '') {
            verb = form.method;
        }
        return verb;
    }

    private updateElement(html: string): void {
        const template = this.p.document.createElement('template');
        template.innerHTML = html.trim();
        const newElement = template.content.firstElementChild;

        if (newElement !== null) {
            this.syncElement(this.element, newElement);
        }
    }

    private syncElement(current: Element, incoming: Element): void {
        for (const attr of Array.from(incoming.attributes)) {
            current.setAttribute(attr.name, attr.value);
        }

        for (const attr of Array.from(current.attributes)) {
            if (incoming.hasAttribute(attr.name) === false) {
                current.removeAttribute(attr.name);
            }
        }

        if (current instanceof HTMLInputElement && incoming instanceof HTMLInputElement) {
            if (current.type === 'checkbox' || current.type === 'radio') {
                current.checked = incoming.checked;
            } else {
                current.value = incoming.value;
            }
        }

        const currentChildren = Array.from(current.children);
        const incomingChildren = Array.from(incoming.children);

        for (let i = 0; i < incomingChildren.length; i++) {
            if (i < currentChildren.length) {
                this.syncElement(currentChildren[i], incomingChildren[i]);
            }
        }
    }
}
