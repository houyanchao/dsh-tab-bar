import { type DOMAttributes } from 'react';
import type { Translate } from '@deepseek-ai/dsh-client-ui-slots';
import type { SessionTab, TabController } from './controller.ts';
import type { TabKey } from './locales.ts';
interface Props {
    tabs: readonly SessionTab[];
    activeId: string | null;
    controller: Pick<TabController, 'subscribeTaskRequests' | 'markRead'>;
    hint: DOMAttributes<HTMLButtonElement>;
    hideHint(): void;
    restoring: boolean;
    workspaceName(id: string): string;
    t: Translate<TabKey>;
    open: boolean;
    setOpen(value: boolean): void;
    onShow(): void;
    onSelect(id: string): void;
}
export declare function TaskCenter({ tabs, activeId, controller, hint, hideHint, restoring, workspaceName, t, open, setOpen, onShow, onSelect }: Props): import("react").JSX.Element;
export {};
