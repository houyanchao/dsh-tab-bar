import { type Dispatch, type HTMLAttributes, type MouseEvent, type SetStateAction } from 'react';
import type { Translate } from '@deepseek-ai/dsh-client-ui-slots';
import { type SessionTab, type TabController } from './controller.ts';
import type { TabKey } from './locales.ts';
type TriggerProps = Pick<HTMLAttributes<HTMLButtonElement>, 'onContextMenu' | 'onKeyDown' | 'tabIndex'>;
export interface WorkspaceContextMenu {
    getTriggerProps(target: () => {
        kind: 'workspace';
        value: {
            workspaceId: string;
            path: string;
            displayTitle: string;
        };
    }, handlers: TriggerProps): TriggerProps;
}
interface WorkspaceGroupProps {
    workspaceId: string;
    name: string;
    path?: string;
    contextMenu?: WorkspaceContextMenu;
    isContextMenuOpen: () => boolean;
    openTabs: readonly SessionTab[];
    collapsed: boolean;
    activeId: string | null;
    creating: boolean;
    controller: TabController;
    t: Translate<TabKey>;
    previewOpen: boolean;
    setPreviewOpen: Dispatch<SetStateAction<string | null>>;
    onHover: () => void;
    onToggle: (event: MouseEvent<HTMLButtonElement>) => void;
    onCloseGroup: (workspaceId: string) => void;
    onOpen: (id: string) => void;
    onCreate: (workspaceId: string) => Promise<void>;
}
export declare function WorkspaceGroup({ workspaceId, name, path, contextMenu, isContextMenuOpen, openTabs, collapsed, activeId, creating, controller, t, previewOpen, setPreviewOpen, onHover, onToggle, onCloseGroup, onOpen, onCreate }: WorkspaceGroupProps): import("react").JSX.Element;
export {};
