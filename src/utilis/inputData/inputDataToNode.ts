import type { Node, Edge } from "@xyflow/react";
import type { Table } from "../../interface/inputData";
import { withDefaultPositions } from "../layout/defaultPositions";

export function inputDataToNodeAndEdges(tables: Table[]) {
    const nodes: Node[] = [];
    const edges: Edge[] = [];

    // References and nodes must agree on the first occurrence of a duplicate.
    const byName = new Map<string, Table>();
    for (const table of tables) {
        if (!byName.has(table.name)) byName.set(table.name, table);
    }

    const columnNames = new Map<string, Set<string>>();
    for (const table of withDefaultPositions([...byName.values()])) {
        const { name, columns, position } = table;
        nodes.push({ id: name, type: "textUpdater", position, data: { name, columns, position } });

        for (const column of columns) {
            const target = column.foreignTo;
            if (!target) continue;

            const source = byName.get(target.name);
            if (!source) continue;

            // Only index columns in tables that are actually referenced.
            let names = columnNames.get(source.name);
            if (!names) {
                names = new Set(source.columns.map((item) => item.name));
                columnNames.set(source.name, names);
            }
            if (!names.has(target.column)) continue;

            const sourceHandle = `${source.name}_${target.column}_right`;
            const targetHandle = `${name}_${column.name}_left`;
            edges.push({
                id: `reactflow__${sourceHandle}_${targetHandle}_gen`,
                source: source.name,
                sourceHandle,
                target: name,
                targetHandle,
            });
        }
    }

    return { nodes, edges };
}
