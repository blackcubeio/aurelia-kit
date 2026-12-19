import {bindable, customAttribute, IDisposable, IEventAggregator, ILogger, INode, IPlatform, resolve} from "aurelia";
import {Channels, FormAction} from '../enums/event-aggregator';
import {IForm} from '../interfaces/event-aggregator';
import {isTargeted} from '../utils/targeting';

/**
 * Form whose first field in error takes the focus: FormAction.FirstError on Channels.Form (for its id, or without id)
 * focuses the first [aria-invalid=true] of the element on the next frame — the page only says « refused », the
 * invalid marks of the fields are rendered by then. A form without a field in error does nothing.
 */
@customAttribute({ name: 'blak-first-error', defaultProperty: 'id' })
export class BlakFirstErrorCustomAttribute
{
    private disposable?: IDisposable;
    @bindable id: string = '';
    public constructor(
        private readonly logger: ILogger = resolve(ILogger).scopeTo('blak-first-error'),
        private readonly ea:IEventAggregator = resolve(IEventAggregator),
        private readonly element: HTMLElement = resolve(INode) as HTMLElement,
        private readonly p: IPlatform = resolve(IPlatform),
    ) {
        this.logger.trace('constructor')
    }

    public attached()
    {
        this.logger.trace('attached');
        this.disposable = this.ea.subscribe(Channels.Form, this.onFormEvent);
    }

    public detaching()
    {
        this.logger.trace('detaching');
        this.disposable?.dispose();
    }

    private onFormEvent = (data: IForm) => {
        if (data.action === FormAction.FirstError && isTargeted(data.id, this.id) === true) {
            this.logger.trace('onFormEvent', data);
            this.p.requestAnimationFrame(() => {
                const field = this.element.querySelector<HTMLElement>('[aria-invalid=true]');

                field?.focus();
            });
        } else {
            this.logger.trace('onFormEvent unhandled', data);
        }
    }

}
