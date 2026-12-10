import { Table, TablePosition } from "../../interface/inputData";

/**
 * Does the node payload in a new build describe the same content as the one
 * currently mounted?
 *
 * The canvas rebuilds every node on each store update, and React Flow keeps
 * per-node UI state (measured size, selection, drag offset) on the node wrapper.
 * Replacing the wrapper is required, but replacing the `data` field re-renders
 * the whole table card. Keeping the previous data object when the content is
 * unchanged lets the memoised rows inside DataTableNode bail out.
 *
 * The previous implementation compared JSON.stringify of both payloads, which
 * serialised every column of every table on every update just to answer a yes/no
 * question. Column objects are replaced rather than mutated in place, so
 * identity comparison is enough and is O(columns) with no allocation.
 */
export function isSameNodeData(previous: unknown, next: unknown): boolean {
    // Identical reference: nothing to compare.
    if (previous === next) {
        return true;
    }

    const a = previous as Partial<Table> | undefined;
    const b = next as Partial<Table> | undefined;

    if (!a || !b) {
        return false;
    }

    if (a.name !== b.name) {
        return false;
    }

    const aColumns = a.columns;
    const bColumns = b.columns;

    if (aColumns !== bColumns) {
        if (!aColumns || !bColumns || aColumns.length !== bColumns.length) {
            return false;
        }

        for (let i = 0; i < aColumns.length; i++) {
            if (aColumns[i] !== bColumns[i]) {
                return false;
            }
        }
    }

    return isSamePosition(a.position, b.position);
}

function isSamePosition(a: TablePosition | undefined, b: TablePosition | undefined): boolean {
    if (a === b) {
        return true;
    }

    if (!a || !b) {
        return false;
    }

    return a.x === b.x && a.y === b.y;
}
