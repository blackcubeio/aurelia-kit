import {DI, IEventAggregator, ILogger, INode, IPlatform, resolve} from "aurelia";

export interface ITransitionService extends TransitionService { }
export const ITransitionService = /*@__PURE__*/DI.createInterface<ITransitionService>('ITransitionService', (x) => x.singleton(TransitionService));

export type TransitionCallback = (e: HTMLElement|HTMLDialogElement) => void
export class TransitionService
{
    public securityTimeout: number = 2000;
    public constructor(
        private readonly logger: ILogger = resolve(ILogger).scopeTo('TransitionService'),
        private readonly p: IPlatform = resolve(IPlatform),
    ) {
        this.logger.trace('constructor')
    }

    public run(element: HTMLElement, before: TransitionCallback, after?: TransitionCallback) {
        let securityTimeout: number | undefined = undefined;
        const endTransition = (evt: TransitionEvent) => {
            if (securityTimeout !== undefined) {
                this.p.clearTimeout(securityTimeout);
                securityTimeout = undefined;
            }
            element.removeEventListener('transitionend', endTransition);
            if (after !== undefined && after !== null) {
                this.logger.trace('after()');
                after(element);
            }
        }
        if (before !== undefined && before !== null) {
            securityTimeout = this.p.setTimeout(endTransition, this.securityTimeout);
            element.addEventListener('transitionend', endTransition);
            // The start state is computed now: an element that appeared in this task has no computed style yet, and
            // classes changed before its first one do not transition (after() would wait for the security timeout).
            this.p.window.getComputedStyle(element).getPropertyValue('transition-property');
            this.p.requestAnimationFrame(() => {
                this.logger.trace('before()');
                before(element);
            });
        }
    }
}