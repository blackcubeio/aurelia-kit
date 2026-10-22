import {customAttribute, ILogger, INode, IPlatform, resolve} from "aurelia";

/**
 * An element that takes the focus as it appears (shown later by a condition of the page, or loaded with a fragment):
 * focused on the next frame, the browser brings it into view.
 */
@customAttribute('bleet-focus')
export class BleetFocusCustomAttribute
{

    public constructor(
        private readonly logger: ILogger = resolve(ILogger).scopeTo('bleet-focus'),
        private readonly element: HTMLElement = resolve(INode) as HTMLElement,
        private readonly p: IPlatform = resolve(IPlatform),
    ) {
        this.logger.trace('constructor')
    }

    public attached()
    {
        this.logger.trace('attached');
        this.p.requestAnimationFrame(() => {
            this.element.focus();
        });
    }

}
