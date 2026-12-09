import { useCallback, useEffect, useMemo } from 'react';
import {
    ReactFlow,
    Controls,
    Background,
    useNodesState,
    useEdgesState,
    Panel,
    Node,
    Edge,
} from '@xyflow/react';
import DataTableNode from './node/DataTableNode';
import { Box, Divider, Group, Paper, Text } from '@mantine/core';

import { inputDataToNodeAndEdges } from '../utilis/inputData/inputDataToNode';
import { isSameNodeData } from '../utilis/inputData/nodeDataUtils';
import { Table, TablePosition } from '../interface/inputData';

import useTableStore from '../store/zustandStore';
import DownloadButton from './leftBar/components/DownloadButton';
import ReloadButton from './leftBar/components/ReloadButton';

interface ERTableProps {
    tableArray: Table[]
    updateTablePositions?: (tableName: string, position: TablePosition) => void 
}

function ERTableComp({ tableArray, updateTablePositions }: ERTableProps){

    const update = useTableStore((state) => state.update);

    const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
    const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);

    useEffect(() => {
        const testData = inputDataToNodeAndEdges(tableArray);

        // Merge into the existing nodes so xyflow state (measured size, selection,
        // dragging) and the node data identity survive a store update.
        setNodes(prevNodes => {
            const prevById = new Map(prevNodes.map(node => [node.id, node]));

            return testData.nodes.map(nextNode => {
                const prevNode = prevById.get(nextNode.id);

                if (!prevNode) {
                    return nextNode;
                }

                // Keeping the previous data object lets the memoised rows inside
                // DataTableNode bail out of re-rendering untouched tables.
                const keepPrevData = isSameNodeData(prevNode.data, nextNode.data);

                return {
                    ...prevNode,
                    ...nextNode,
                    data: keepPrevData ? prevNode.data : nextNode.data,
                };
            });
        });
        setEdges(testData.edges);

    }, [tableArray, update, setNodes, setEdges]);

    const onNodeDragStop = useCallback(
        (_: MouseEvent | TouchEvent, node: Node) => {
            const tableName = (node.data as { name?: string } | undefined)?.name ?? '';
            !!updateTablePositions && updateTablePositions(tableName, node.position);
        },[updateTablePositions]
    );

    const nodeTypes = useMemo(() => ({ textUpdater: DataTableNode }), []);

    return (
        <Box style={{ height: '100%', width: "100%" }}>
        <ReactFlow 
            nodes={nodes}
            edges={edges}
            
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeDragStop={onNodeDragStop}

            nodeTypes={nodeTypes}
        >
            <Background />
            <Controls />
            {/* <MiniMap  pannable zoomable/> */}

            <Panel position="top-right">
                <Paper withBorder shadow="xs" radius="md" p={4} mt={8}>
                    <Group gap={4} wrap="nowrap">
                        <Text size="xs" c="dimmed" px={6} style={{ whiteSpace: "nowrap" }}>
                            Table count: {nodes.length}
                        </Text>

                        <Divider orientation="vertical" />

                        {!!updateTablePositions && <DownloadButton />}
                        <ReloadButton />
                    </Group>
                </Paper>
            </Panel>
        </ReactFlow>
        </Box>
    )
}
    
export default ERTableComp
