import { Node, Edge } from "@xyflow/react";
import { Table } from "../../interface/inputData";

export function inputDataToNodeAndEdges(tablesArr: Table[]){

    const initNodes: Node[] = [];
    const initialEdges: Edge[] = [];

    const tableColumnMap = new Map<string, Set<string>>(
        tablesArr.map(v => [v.name, new Set(v.columns.map(c => c.name))])
    );

    // New tables are placed after the right-most table that already has a position
    let initTableDistance: number = 200;
    for(const table of tablesArr){
        if(table.position){
            initTableDistance = Math.max(initTableDistance, table.position.x + 250);
        }
    }

    // A table name is the node id, so a duplicate would collide as a React key
    // and make the second table unreachable. The generators keep the first one,
    // so the canvas does the same.
    const seenTableNames = new Set<string>();

    for(let table of tablesArr){

        const name = table.name;

        if(seenTableNames.has(name)){
            continue;
        }
        seenTableNames.add(name);

        // Create Edge checking
        for(let k of table.columns){
            if(!!k.foreignTo){

                const sourceHandle = `${k.foreignTo!.name}_${k.foreignTo!.column}_right`
                const targetHandle = `${name}_${k.name}_left`

                // Skip references that point at a table or column that is not part of this scheme
                const sourceColumns = tableColumnMap.get(k.foreignTo!.name);
                if(!sourceColumns || !sourceColumns.has(k.foreignTo!.column)){
                    continue;
                }

                initialEdges.push({
                    "id": `reactflow__${sourceHandle}_${targetHandle}_gen`,
                    "source": k.foreignTo!.name,
                    "sourceHandle": sourceHandle,
                    "target": name,
                    "targetHandle": targetHandle,
                })
            }
        }

        const tableInfo = {
            name: name,
            columns: table.columns,
            position: table.position || { x: initTableDistance, y: 500 }
        } 

        initNodes.push({ 
            id: name, 
            type: 'textUpdater',
            position: table.position || { x: initTableDistance, y: 500 },
            data: tableInfo
        })

        if(!table.position){
            initTableDistance += 250;
        }
    } 

    return {
        nodes: initNodes,
        edges: initialEdges
    }

}
