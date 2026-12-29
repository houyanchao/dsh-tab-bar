export type ForkSession = (id: string, ...args: unknown[]) => Promise<string> | void;
/**
 * Recent hosts omit parentId on ordinary forks and expose no fork event.
 * Observe the successful result, leaving navigation (including no navigation)
 * to the caller. onCreated alone can still be followed by a failed fork.
 */
export declare function observeForks(workspace: {
    forkSession?: ForkSession;
}, report: (child: string, source: string) => void): () => void;
