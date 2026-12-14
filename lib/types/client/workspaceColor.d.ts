export declare const workspaceColor: (index: number) => string;
export declare const workspaceInk: (index: number) => string;
export declare const workspaceLine: (index: number) => string;
/** Keep colors only for groups still open in this window. */
export declare function workspaceSlots(previous: ReadonlyMap<string, number>, open: Iterable<string>): ReadonlyMap<string, number>;
/** Match the strip order even before a pending workspace has a real session. */
export declare function workspaceOrderWithPending(open: Iterable<string>, pending: Iterable<string>, registry: Iterable<string>): string[];
