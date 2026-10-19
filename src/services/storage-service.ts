import {DI, ILogger, IPlatform, resolve} from "aurelia";

export interface IStorageService extends StorageService { }
export const IStorageService = /*@__PURE__*/DI.createInterface<IStorageService>('IStorageService', (x) => x.singleton(StorageService));

/**
 * JSON values in localStorage (open sublists of the menu, application settings).
 */
export class StorageService
{
    public constructor(
        private readonly logger: ILogger = resolve(ILogger).scopeTo('StorageService'),
        private readonly p: IPlatform = resolve(IPlatform),
    ) {
        this.logger.trace('constructor')
    }

    /**
     * Value stored under key, or def when there is none; an unreadable value is removed and gives def.
     */
    public load(key: string, def: unknown = null): unknown
    {
        this.logger.trace('load', key);
        let result = def;
        const value = localStorage.getItem(key);
        if (value !== null) {
            try {
                result = JSON.parse(value);
            } catch (error) {
                this.logger.warn('load: unreadable value removed', key, error);
                localStorage.removeItem(key);
            }
        }
        return result;
    }

    public save(key: string, value: unknown): void
    {
        this.logger.trace('save', key, value);
        localStorage.setItem(key, JSON.stringify(value));
    }

    public remove(key: string): void
    {
        this.logger.trace('remove', key);
        localStorage.removeItem(key);
    }
}