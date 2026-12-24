import type { Translate } from '@deepseek-ai/dsh-client-ui-slots';
import type { SessionTab, TabController } from './controller.ts';
import type { TabKey } from './locales.ts';
interface Props {
    tabs: readonly SessionTab[];
    activeId: string | null;
    subscribeTaskRequests: TabController['subscribeTaskRequests'];
    restoring: boolean;
    workspaceName(id: string): string;
    t: Translate<TabKey>;
    open: boolean;
    setOpen(value: boolean): void;
    onShow(): void;
    onSelect(id: string): void;
}
export declare function TaskCenter({ tabs, activeId, subscribeTaskRequests, restoring, workspaceName, t, open, setOpen, onShow, onSelect }: Props): import("react").JSX.Element;
export {};
