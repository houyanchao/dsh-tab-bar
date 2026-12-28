import type { PropsLocale } from '@deepseek-ai/dsh-client-ui-slots';
import type { TabController } from './controller.ts';
import type { NavigationTabs } from './navigationTabs.tsx';
interface Props extends PropsLocale<'dsh-tab-bar'> {
    controller: TabController;
    navigation: NavigationTabs;
}
export declare function EmptyPanel({ t, controller, navigation }: Props): import("react").JSX.Element;
export {};
