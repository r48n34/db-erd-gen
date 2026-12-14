import { NODE_WIDTH } from "../../components/node/nodeLayout";
import type { Table, TablePosition } from "../../interface/inputData";

const STEP = NODE_WIDTH + 80;

/** Place unpositioned tables to the right, leaving space for their edges. */
export function withDefaultPositions(tables: Table[]): (Table & { position: TablePosition })[] {
    let x = 200;
    for (const { position } of tables) {
        if (position) x = Math.max(x, position.x + STEP);
    }

    return tables.map((table) => {
        if (table.position) return table as Table & { position: TablePosition };
        const position = { x, y: 500 };
        x += STEP;
        return { ...table, position };
    });
}
