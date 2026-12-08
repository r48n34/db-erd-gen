import { useMemo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { Card, Text, Space, Badge, Grid, Box, Group, Tooltip } from '@mantine/core';
import { Table } from '../../interface/inputData';
import TableForm from '../leftBar/components/TableForm';
import useTableStore from '../../store/zustandStore';

type DataTableNodeProps = {
    data: Table
}

function DataTableNode({ data }: DataTableNodeProps) {

    const tableArray = useTableStore((state) => state.tableArray);

    // Every node subscribes to the store, so an unrelated table update re-renders
    // all of them. Memoising the rows keeps their element identity stable, which
    // lets React skip the whole column subtree for a table that did not change.
    const columnRows = useMemo(() => data.columns.map((v, ind) => {

        const nodeDistance = 54 + ind * 24;

        const leftNodeName = `${data.name}_${v.name}_left`
        const rightNodeName = `${data.name}_${v.name}_right`

        return (
            <Box key={`${data.name}_${v.name}_rows`}>
                <Grid >
                    <Grid.Col span={2}>
                        <Text fz={8}>
                            {
                                v.isPrimaryKey
                                    ? "PK"
                                    : !!v.foreignTo
                                        ? "FK"
                                        : ""
                            }
                        </Text>
                    </Grid.Col>

                    <Grid.Col span={6}>
                        <Tooltip label={v.name}>
                            <Text fz={12}>
                                {v.name && v.name.length >= 20 ? v.name.slice(0, 20) + "..." : v.name}
                            </Text>
                        </Tooltip>
                    </Grid.Col>

                    <Grid.Col span={4}>
                        <Tooltip label={v.dataType}>
                            <Text fz={12}>
                                {v.dataType}
                            </Text>
                        </Tooltip>
                    </Grid.Col>
                </Grid>

                {/* Edges always start at the referenced column's right handle and end at
                    the foreign key column's left handle, so each side keeps one fixed type */}
                <Handle
                    type="target"
                    position={Position.Left} id={leftNodeName}
                    style={{ top: nodeDistance, width: "0px", minWidth: "0px" }}
                />
                <Handle
                    type="source"
                    position={Position.Right} id={rightNodeName}
                    style={{ top: nodeDistance, width: "0px", minWidth: "0px" }}
                />
            </Box>
        )
    }), [data.name, data.columns]);

    return (
        <Card
            shadow="sm"
            radius="md"
            style={{ height: `${47 + data.columns.length * 28}px`, padding: "10px", fontSize: "2px", width: "320px" }}
        >
            <div>

                <Card.Section>
                    <Group justify="space-around" mt={12}>
                        <Box>
                        </Box>

                        <Badge
                            size="lg"
                            tt="none"
                            radius={"md"}
                            ml={32}
                        >
                            {data.name}
                        </Badge>

                        <TableForm
                            mode={'edit'}
                            editData={data}
                            allTableData={tableArray}
                            color={"white"}
                        />
                    </Group>
                </Card.Section>

                <Space h="xs" />

                {columnRows}

            </div>
        </Card>
    );
}

export default DataTableNode
