import {customAttribute, ILogger, INode, IPlatform, resolve} from "aurelia";
import {ITransitionService} from '../services/transition-service';
import {setState} from '../utils/state-classes';

/**
 * Dismissible alert rendered by the PHP Alert widget: [data-alert=close] collapses it
 * (data-alert-hide classes, height to 0) then removes it.
 */
@customAttribute('bleet-alert')
export class BleetAlertCustomAttribute {

    private closeButton?: HTMLButtonElement;
    public constructor(
        private readonly logger: ILogger = resolve(ILogger).scopeTo('bleet-alert'),
        private readonly element: HTMLElement = resolve(INode) as HTMLElement,
        private readonly p: IPlatform = resolve(IPlatform),
        private readonly transitionService: ITransitionService = resolve(ITransitionService),
    ) {
        this.logger.trace('constructor')
    }

    public attaching()
    {
        this.logger.trace('attaching');
        this.closeButton = this.element.querySelector('[data-alert=close]') as HTMLButtonElement;
    }

    public attached()
    {
        this.logger.trace('attached');
        this.closeButton?.addEventListener('click', this.onClose);
    }

    public detaching()
    {
        this.logger.trace('detaching');
        this.closeButton?.removeEventListener('click', this.onClose);
    }
    private onClose = (event: Event) => {
        this.logger.trace('onClose', event);
        event.preventDefault();
        this.transitionService.run(this.element, (element: HTMLElement) => {
            const currentHeight = element.scrollHeight;
            element.style.height = currentHeight + 'px';
            element.offsetHeight;
            element.style.height = '0px';
            setState(element, 'alert', 'hide');
        }, (element: HTMLElement) => {

            element.hidden = true;
            this.p.requestAnimationFrame(() => {
                element.style.height = '';
                element.remove();
            });
        });
    }
}