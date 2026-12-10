import { Table, TablePosition } from "../../interface/inputData";
import { NODE_WIDTH, getNodeHeight } from "../../components/node/nodeLayout";

/**
 * Left-to-right auto layout for the ER canvas.
 *
 * A table is pushed one column to the right of everything it references, so
 * foreign keys always point right (the direction the edges are drawn in) and the
 * dependency order is readable at a glance. The layout is a pure function of the
 * schema: the same tables always produce the same positions, which keeps the
 * result stable enough to be a single undoable step.
 */

const CANVAS_PADDING = 80;
const COLUMN_GAP = 160;
const ROW_GAP = 80;

function dependencyMap(tables: Table[]): Map<string, string[]> {
    const names = new Set(tables.map(table => table.name));
    const dependencies = new Map<string, string[]>();

    for (const table of tables) {
        const targets = new Set<string>();

        for (const column of table.columns) {
            const target = column.foreignTo?.name;

            // Self references and references to tables that are not part of the
            // scheme carry no layout information.
            if (!target || target === table.name || !names.has(target)) {
                continue;
            }

            targets.add(target);
        }

        dependencies.set(table.name, [...targets]);
    }

    return dependencies;
}

/**
 * Layer = 1 + the deepest layer of anything the table references.
 *
 * A `visiting` set breaks cycles and self loops: the edge that would close the
 * cycle contributes 0 instead of recursing forever.
 */
function computeLayers(tables: Table[]): Map<string, number> {
    const dependencies = dependencyMap(tables);
    const layers = new Map<string, number>();
    const visiting = new Set<string>();

    const visit = (name: string): number => {
        const cached = layers.get(name);

        if (cached !== undefined) {
            return cached;
        }

        if (visiting.has(name)) {
            return 0;
        }

        visiting.add(name);

        let layer = 0;

        for (const dependency of dependencies.get(name) ?? []) {
            layer = Math.max(layer, visit(dependency) + 1);
        }

        visiting.delete(name);
        layers.set(name, layer);

        return layer;
    };

    for (const table of tables) {
        visit(table.name);
    }

    return layers;
}

/** Positions for every table in `tables`, keyed by table name. */
export function computeAutoLayout(tables: Table[]): Record<string, TablePosition> {
    if (tables.length === 0) {
        return {};
    }

    const layers = computeLayers(tables);
    const byLayer = new Map<number, Table[]>();

    for (const table of tables) {
        const layer = layers.get(table.name) ?? 0;
        const bucket = byLayer.get(layer) ?? [];

        bucket.push(table);
        byLayer.set(layer, bucket);
    }

    const positions: Record<string, TablePosition> = {};
    const orderedLayers = [...byLayer.keys()].sort((a, b) => a - b);

    for (const layer of orderedLayers) {
        // Sorting by name inside a column keeps the diagram identical between two
        // runs, so auto-arrange does not shuffle tables that share a layer.
        const bucket = [...(byLayer.get(layer) ?? [])].sort((a, b) => a.name.localeCompare(b.name));

        let y = CANVAS_PADDING;

        for (const table of bucket) {
            positions[table.name] = {
                x: CANVAS_PADDING + layer * (NODE_WIDTH + COLUMN_GAP),
                y,
            };

            y += getNodeHeight(table.columns.length) + ROW_GAP;
        }
    }

    return positions;
}
