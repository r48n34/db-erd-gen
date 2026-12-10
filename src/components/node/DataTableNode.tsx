import { useMemo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { Box, Group, Paper, Text, Tooltip } from '@mantine/core';
import { Table } from '../../interface/inputData';
import TableForm from '../leftBar/components/TableForm';
import NodeActionsMenu from './NodeActionsMenu';
import { useCanvasInteractive } from '../canvas/CanvasInteractiveContext';
import useTableStore from '../../store/zustandStore';
import classes from '../../styles/DataTableNode.module.css';
import { getHandleTop, getNodeHeight, NODE_HEADER_HEIGHT, NODE_ROW_HEIGHT, NODE_WIDTH } from './nodeLayout';

type DataTableNodeProps = {
    data: Table
}

function DataTableNode({ data }: DataTableNodeProps) {

    const tableArray = useTableStore((state) => state.tableArray);
    // Read-only canvases (home page, saved-scheme preview) hide the table actions
    const editable = useCanvasInteractive();

    // Every node subscribes to the store, so an unrelated table update re-renders
    // all of them. Memoising the rows keeps their element identity stable, which
    // lets React skip the whole column subtree for a table that did not change.
    const columnRows = useMemo(() => data.columns.map((v, ind) => {

        const leftNodeName = `${data.name}_${v.name}_left`
        const rightNodeName = `${data.name}_${v.name}_right`

        const flags = [v.notNull ? "NN" : "", v.unique ? "UQ" : ""].filter(Boolean).join(" ");

        return (
            <Box key={`${data.name}_${v.name}_rows`} className={classes.row} style={{ height: NODE_ROW_HEIGHT }}>
                <Box className={classes.keyMarker}>
                    {
                        v.isPrimaryKey
                            ? <Text span className={classes.pk}>PK</Text>
                            : !!v.foreignTo
                                ? <Text span className={classes.fk}>FK</Text>
                                : null
                    }
                </Box>

                <Tooltip label={v.name}>
                    <Text className={classes.columnName} truncate>
                        {v.name && v.name.length >= 20 ? v.name.slice(0, 20) + "..." : v.name}
                    </Text>
                </Tooltip>

                {flags && (
                    <Text className={classes.flags}>
                        {flags}
                    </Text>
                )}

                <Tooltip label={v.dataType}>
                    <Text className={classes.dataType} truncate>
                        {v.dataType}
                    </Text>
                </Tooltip>

                {/* Edges always start at the referenced column's right handle and end at
                    the foreign key column's left handle, so each side keeps one fixed type.
                    The card is the positioned ancestor, so `top` is measured from the card top. */}
                <Handle
                    type="target"
                    position={Position.Left} id={leftNodeName}
                    style={{ top: getHandleTop(ind), width: "0px", minWidth: "0px" }}
                />
                <Handle
                    type="source"
                    position={Position.Right} id={rightNodeName}
                    style={{ top: getHandleTop(ind), width: "0px", minWidth: "0px" }}
                />
            </Box>
        )
    }), [data.name, data.columns]);

    return (
        <Paper
            className={`db-node-card ${classes.card}`}
            style={{ width: NODE_WIDTH, height: getNodeHeight(data.columns.length) }}
        >
            <Group
                className={classes.header}
                justify="space-between"
                wrap="nowrap"
                px="sm"
                style={{ height: NODE_HEADER_HEIGHT }}
            >
                <Tooltip label={data.name}>
                    <Text className={classes.tableName} fw={600} size="sm" truncate>
                        {data.name}
                    </Text>
                </Tooltip>

                <Group gap={2} wrap="nowrap">
                    <TableForm
                        mode={'edit'}
                        editData={data}
                        allTableData={tableArray}
                        variant="subtle"
                        color="gray"
                        size="sm"
                    />

                    {editable && <NodeActionsMenu tableName={data.name} />}
                </Group>
            </Group>

            <Box>
                {columnRows}
            </Box>
        </Paper>
    );
}

export default DataTableNode
