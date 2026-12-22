import { IContainer, IRegistry } from 'aurelia';
import { ApiConfiguration, type ConfigInterface } from '@blackcube/aurelia-api';
import { IStorageService } from './services/storage-service';
import { ITransitionService } from './services/transition-service';
import { ITrapFocusService } from './services/trap-focus-service';
import { setState, type StateName } from './utils/state-classes';
import { publishToastAndAjaxify, type IToastAjaxify } from './utils/response';

import {
    BlakAlertCustomAttribute,
    BlakBadgeCustomAttribute,
    BlakBurgerCustomAttribute,
    BlakDropdownCustomAttribute,
    BlakMenuCustomAttribute,
    BlakDialogTriggerCustomAttribute,
    BlakPagerCustomAttribute,
    BlakPasswordCustomAttribute,
    BlakProfileCustomAttribute,
    BlakTabsCustomAttribute,
    BlakToasterTriggerCustomAttribute,
    BlakAjaxifyTriggerCustomAttribute,
    BlakPopoverCustomAttribute,
    BlakPopoverTriggerCustomAttribute,
    BlakToasterCustomAttribute,
    BlakToastCustomAttribute,
    BlakOverlayCustomAttribute,
    BlakFocusCustomAttribute,
    BlakFirstErrorCustomAttribute
} from './attributes';

import {
    BlakAjaxify,
    BlakDialog
} from './components';
import { AbstractDialog, AbstractDropdown, AbstractPager, AbstractToaster, PagerEvent } from './abstracts/components';
import type { IDropdownGroup, IDropdownOption, IDropdownRow, IPagerDetail } from './abstracts/components';

import {
    Channels,
    OverlayAction,
    OverlayStatus,
    ProfileAction,
    ProfileStatus,
    DialogAction,
    DialogStatus,
    ToasterAction,
    ToasterStatus,
    MenuAction,
    MenuStatus,
    BadgeAction,
    BadgeStatus,
    UiLevel,
    UiToastIcon,
    UiIcon,
    DialogResponseAction,
    AjaxifyAction,
    AjaxifyTriggerMode,
    PopoverAction,
    PopoverStatus,
    UploadAction,
    FormAction
} from './enums/event-aggregator';

import type { IDialogResponse } from './interfaces/dialog';

import type {
    IOverlay,
    IOverlayStatus,
    IDialog,
    IDialogStatus,
    IToaster,
    IToasterStatus,
    IToast,
    IMenu,
    IMenuStatus,
    IBadge,
    IBadgeStatus,
    IProfile,
    IProfileStatus,
    IAjaxify,
    IPopover,
    IPopoverStatus,
    IUpload,
    IForm
} from './interfaces/event-aggregator';

export {
    BlakAlertCustomAttribute,
    BlakBadgeCustomAttribute,
    BlakBurgerCustomAttribute,
    BlakDropdownCustomAttribute,
    BlakMenuCustomAttribute,
    BlakDialogTriggerCustomAttribute,
    BlakPagerCustomAttribute,
    BlakPasswordCustomAttribute,
    BlakProfileCustomAttribute,
    BlakTabsCustomAttribute,
    BlakToasterTriggerCustomAttribute,
    BlakAjaxifyTriggerCustomAttribute,
    BlakPopoverCustomAttribute,
    BlakPopoverTriggerCustomAttribute,
    BlakToasterCustomAttribute,
    BlakToastCustomAttribute,
    BlakOverlayCustomAttribute,
    BlakFocusCustomAttribute,
    BlakFirstErrorCustomAttribute,
    BlakAjaxify,
    BlakDialog,
    AbstractDialog,
    AbstractDropdown,
    AbstractPager,
    AbstractToaster,
    PagerEvent,
    Channels,
    OverlayAction,
    OverlayStatus,
    ProfileAction,
    ProfileStatus,
    DialogAction,
    DialogStatus,
    ToasterAction,
    AjaxifyAction,
    AjaxifyTriggerMode,
    PopoverAction,
    PopoverStatus,
    UploadAction,
    FormAction,
    ToasterStatus,
    MenuAction,
    MenuStatus,
    BadgeAction,
    BadgeStatus,
    UiLevel,
    UiToastIcon,
    UiIcon,
    DialogResponseAction,
    IStorageService,
    ITransitionService,
    ITrapFocusService,
    setState,
    publishToastAndAjaxify
};

/** The interfaces and the types: named apart, as a bundler transpiling file by file cannot tell them from the values. */
export type {
    IOverlay,
    IOverlayStatus,
    IDialog,
    IDialogStatus,
    IToaster,
    IToasterStatus,
    IToast,
    IMenu,
    IMenuStatus,
    IBadge,
    IBadgeStatus,
    IProfile,
    IProfileStatus,
    IDialogResponse,
    IAjaxify,
    IPopover,
    IPopoverStatus,
    IUpload,
    IForm,
    IDropdownGroup,
    IDropdownOption,
    IDropdownRow,
    IPagerDetail,
    StateName,
    IToastAjaxify
};
const DefaultComponents: IRegistry[] = [
    BlakAlertCustomAttribute as unknown as IRegistry,
    BlakBurgerCustomAttribute as unknown as IRegistry,
    BlakDropdownCustomAttribute as unknown as IRegistry,
    BlakMenuCustomAttribute as unknown as IRegistry,
    BlakDialogTriggerCustomAttribute as unknown as IRegistry,
    BlakPagerCustomAttribute as unknown as IRegistry,
    BlakProfileCustomAttribute as unknown as IRegistry,
    BlakPasswordCustomAttribute as unknown as IRegistry,
    BlakBadgeCustomAttribute as unknown as IRegistry,
    BlakTabsCustomAttribute as unknown as IRegistry,
    BlakToasterTriggerCustomAttribute as unknown as IRegistry,
    BlakAjaxifyTriggerCustomAttribute as unknown as IRegistry,
    BlakPopoverCustomAttribute as unknown as IRegistry,
    BlakPopoverTriggerCustomAttribute as unknown as IRegistry,
    BlakToasterCustomAttribute as unknown as IRegistry,
    BlakToastCustomAttribute as unknown as IRegistry,
    BlakOverlayCustomAttribute as unknown as IRegistry,
    BlakFocusCustomAttribute as unknown as IRegistry,
    BlakFirstErrorCustomAttribute as unknown as IRegistry,
    BlakAjaxify as unknown as IRegistry,
    BlakDialog as unknown as IRegistry
];

function createBlakConfiguration(optionsCallback?: (options: ConfigInterface) => void) {
    return {
        register(container: IContainer) {
            const apiConfiguration = optionsCallback !== undefined && optionsCallback !== null ? ApiConfiguration.customize(optionsCallback) : ApiConfiguration;
            apiConfiguration.register(container);

            return container.register(...DefaultComponents);
        },
        customize(callback: (options: ConfigInterface) => void) {
            return createBlakConfiguration(callback);
        }
    };
}

export const BlakConfiguration = createBlakConfiguration();
