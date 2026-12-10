/** Insert a pending first tab in the same workspace order used for real tabs. */
export declare function workspaceSlotsDuringCreation(slots: ReadonlyMap<string, number>, workspaceIds: Iterable<string>, creatingWorkspace: string | null): ReadonlyMap<string, number>;
/** A group's fill color; past the last one, the palette starts over. */
export declare function workspaceColor(index: number): string;
/** The color of a group's line and of the outline of its selected tab. */
export declare function workspaceLine(index: number): string;
/** The text color for a label filled with `workspaceColor(index)`. */
export declare function workspaceInk(index: number): string;
