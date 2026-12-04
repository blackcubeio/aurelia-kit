import {bindable, customAttribute, IEventAggregator, ILogger, IPlatform, queueTask, resolve} from "aurelia";
import {Channels, ToasterAction, UiLevel, UiToastIcon} from '../enums/event-aggregator';
import {IToaster} from '../interfaces/event-aggregator';

/**
 * Publishes a toast on page load (rendered by the PHP Toast widget as a hidden element).
 */
@customAttribute({ name: 'bleet-toast', defaultProperty: 'id' })
export class BleetToastCustomAttribute {

    @bindable id: string = '';
    @bindable() public level: UiLevel = UiLevel.Info;
    @bindable() public icon: UiToastIcon = UiToastIcon.Info;
    @bindable() public title: string = '';
    @bindable() public content: string = '';
    @bindable() public duration: number = 0; // Duration in milliseconds
    @bindable() public reload: boolean | number = false; // true: when the toast closes; a number: after that many milliseconds
    public constructor(
        private readonly logger: ILogger = resolve(ILogger).scopeTo('bleet-toast'),
        private readonly ea: IEventAggregator = resolve(IEventAggregator),
        private readonly p: IPlatform = resolve(IPlatform),
    ) {
        this.logger.trace('constructor')
    }

    public attached()
    {
        this.logger.trace('attached');
        if (this.p.document.readyState === 'loading') {
            this.p.document.addEventListener('DOMContentLoaded', () => {
                this.publish();
            }, { once: true });
        } else {
            this.publish();
        }
    }

    private publish = () => {
        this.logger.trace('publish');
        queueTask(() => {
            this.ea.publish(Channels.Toaster, <IToaster>{
                action: ToasterAction.Add, toast:
                    {
                        id: this.id,
                        duration: this.duration,
                    reload: this.reload,
                        level: this.level,
                        icon: this.icon,
                        title: this.title,
                        content: this.content
                    }
            });
        });
    }
}
