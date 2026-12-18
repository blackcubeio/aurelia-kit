import {DI, IEventAggregator, ILogger, INode, IPlatform, resolve} from "aurelia";

export interface ITransitionService extends TransitionService { }
export const ITransitionService = /*@__PURE__*/DI.createInterface<ITransitionService>('ITransitionService', (x) => x.singleton(TransitionService));

export type TransitionCallback = (e: HTMLElement|HTMLDialogElement) => void
export class TransitionService
{
    public securityTimeout: number = 2000;
    /** The run of each element until it ends: ending it is the function kept here. */
    private readonly runs: WeakMap<HTMLElement, () => void> = new WeakMap<HTMLElement, () => void>();

    public constructor(
        private readonly logger: ILogger = resolve(ILogger).scopeTo('TransitionService'),
        private readonly p: IPlatform = resolve(IPlatform),
    ) {
        this.logger.trace('constructor')
    }

    /**
     * Runs a transition of the element:
     * 1. the start state is computed now, from the classes the element has;
     * 2. on the next frame, before() changes the classes;
     * 3. on the frame after, when no transition runs on the element, the run ends; otherwise it ends on transitionend,
     *    or on the security timeout;
     * 4. ending runs after(), where the component does what follows the transition.
     * An element has one run at a time: a run asked on an element that has one ends it first (its before() now when
     * it has not run yet, then its after()), so that before() and after() of each run come, and in order.
     */
    public run(element: HTMLElement, before: TransitionCallback, after?: TransitionCallback) {
        const previousRun = this.runs.get(element);
        if (previousRun !== undefined) {
            previousRun();
        }
        if (before !== undefined && before !== null) {
            let securityTimeout: number | undefined = undefined;
            let beforeFrame: number | undefined = undefined;
            let checkFrame: number | undefined = undefined;
            let beforeDone: boolean = false;
            let ended: boolean = false;
            const runBefore = () => {
                beforeFrame = undefined;
                beforeDone = true;
                this.logger.trace('before()');
                before(element);
            };
            const end = () => {
                if (ended === false) {
                    ended = true;
                    if (securityTimeout !== undefined) {
                        this.p.clearTimeout(securityTimeout);
                    }
                    if (checkFrame !== undefined) {
                        this.p.cancelAnimationFrame(checkFrame);
                    }
                    if (beforeDone === false) {
                        if (beforeFrame !== undefined) {
                            this.p.cancelAnimationFrame(beforeFrame);
                        }
                        runBefore();
                    }
                    element.removeEventListener('transitionend', end);
                    if (this.runs.get(element) === end) {
                        this.runs.delete(element);
                    }
                    if (after !== undefined && after !== null) {
                        this.logger.trace('after()');
                        after(element);
                    }
                }
            };
            this.runs.set(element, end);
            securityTimeout = this.p.setTimeout(end, this.securityTimeout);
            element.addEventListener('transitionend', end);
            // The start state is computed now: an element that appeared in this task has no computed style yet, and
            // classes changed before its first one do not transition (after() would wait for the security timeout).
            this.p.window.getComputedStyle(element).getPropertyValue('transition-property');
            beforeFrame = this.p.requestAnimationFrame(() => {
                runBefore();
                // One frame later: before() may change the classes on its own frame (an element shown first).
                checkFrame = this.p.requestAnimationFrame(() => {
                    checkFrame = undefined;
                    if (element.getAnimations().length === 0) {
                        end();
                    }
                });
            });
        }
    }
}