import { useCallback, useEffect, useMemo, useRef } from 'react';
import {
    ReactFlow,
    ReactFlowProvider,
    Controls,
    Background,
    MiniMap,
    useNodesState,
    useEdgesState,
    useReactFlow,
    Panel,
    Node,
    Edge,
} from '@xyflow/react';
import DataTableNode from './node/DataTableNode';
import { Box, Button, Divider, Group, Paper, Text, Tooltip } from '@mantine/core';
import { IconLayoutGrid } from '@tabler/icons-react';

import { inputDataToNodeAndEdges } from '../utilis/inputData/inputDataToNode';
import { isSameNodeData } from '../utilis/inputData/nodeDataUtils';
import { computeAutoLayout } from '../utilis/layout/autoLayout';
import { Table, TablePosition } from '../interface/inputData';

import useTableStore from '../store/zustandStore';
import useSettingStoreStore from '../store/settingStore';
import useUiStore from '../store/uiStore';
import DownloadButton from './leftBar/components/DownloadButton';
import ReloadButton from './leftBar/components/ReloadButton';
import CanvasEmptyState from './canvas/CanvasEmptyState';
import TableForm from './leftBar/components/TableForm';
import NodeActionsMenu from './node/NodeActionsMenu';
import { notifySuccess } from '../utilis/notificationUtilis';

function EditableTableNode({ data }: { data: Table }) {
    return (
        <DataTableNode data={data}>
            <Group gap={2} wrap="nowrap">
                <TableForm mode="edit" editData={data} variant="subtle" color="gray" size="sm" />
                <NodeActionsMenu tableName={data.name} />
            </Group>
        </DataTableNode>
    );
}

const editorNodes = { textUpdater: EditableTableNode };
const previewNodes = { textUpdater: DataTableNode };

interface ERTableProps {
    tableArray: Table[]
    updateTablePositions?: (tableName: string, position: TablePosition) => void
    /**
     * An embedded canvas (home page hero, saved-scheme modal). It can still be
     * panned and its tables dragged around, but it offers none of the editor
     * surfaces: no empty state, no layout tools, no table actions. Those all
     * write to the schema store, which an embedded preview does not own.
     */
    readOnly?: boolean
}

function ERTableCanvas({ tableArray, updateTablePositions, readOnly = false }: ERTableProps) {

    // Missing readOnly means the editor, which is the only canvas that may
    // mutate the schema.
    const editable = !readOnly;

    const update = useTableStore((state) => editable ? state.update : 0);
    const applyTablePositions = useTableStore((state) => state.applyTablePositions);

    const showMiniMap = useSettingStoreStore((state) => state.settings.showMiniMap);
    const snapToGrid = useSettingStoreStore((state) => state.settings.snapToGrid);
    const autoFitOnLoad = useSettingStoreStore((state) => state.settings.autoFitOnLoad);

    const focusRequest = useUiStore((state) => state.focusRequest);
    const clearFocusRequest = useUiStore((state) => state.clearFocusRequest);

    const graph = useMemo(() => inputDataToNodeAndEdges(tableArray), [tableArray, update]);
    const appliedGraph = useRef(graph);
    const [nodes, setNodes, onNodesChange] = useNodesState<Node>(graph.nodes);
    const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(graph.edges);

    const { fitView } = useReactFlow();

    // Tracks how many tables the canvas has rendered, so fit-view can tell the
    // "schema appeared" case (template, import, example) from a normal edit.
    const previousTableCount = useRef<number>(tableArray.length);

    useEffect(() => {
        if (appliedGraph.current === graph) return;
        appliedGraph.current = graph;

        // Merge into the existing nodes so xyflow state (measured size, selection,
        // dragging) and the node data identity survive a store update.
        setNodes(prevNodes => {
            const prevById = new Map(prevNodes.map(node => [node.id, node]));

            return graph.nodes.map(nextNode => {
                const prevNode = prevById.get(nextNode.id);

                if (!prevNode) {
                    return nextNode;
                }

                // Keeping the previous data object lets the memoised rows inside
                // DataTableNode bail out of re-rendering untouched tables.
                const keepPrevData = isSameNodeData(prevNode.data, nextNode.data);
                if (keepPrevData && prevNode.position.x === nextNode.position.x && prevNode.position.y === nextNode.position.y) {
                    return prevNode;
                }

                return {
                    ...prevNode,
                    ...nextNode,
                    data: keepPrevData ? prevNode.data : nextNode.data,
                };
            });
        });
        setEdges(graph.edges);

    }, [graph, setNodes, setEdges]);

    // Fit once the first schema shows up (rehydrated storage, template, import,
    // example) so the diagram is never opened half off-screen.
    useEffect(() => {
        if (!editable || !autoFitOnLoad) {
            previousTableCount.current = tableArray.length;
            return;
        }

        const cameFromEmpty = previousTableCount.current === 0 && tableArray.length > 0;
        previousTableCount.current = tableArray.length;

        if (!cameFromEmpty) {
            return;
        }

        // The nodes are measured in the same commit, so the fit has to wait a frame
        const frame = requestAnimationFrame(() => {
            fitView({ padding: 0.2, duration: 300 });
        });

        return () => cancelAnimationFrame(frame);
    }, [tableArray.length, editable, autoFitOnLoad, fitView]);

    // A palette (or table list) focus request flies to that table. `seq` makes a
    // repeated request for the same table re-trigger the animation.
    useEffect(() => {
        if (!editable || !focusRequest) {
            return;
        }

        const frame = requestAnimationFrame(() => {
            fitView({
                nodes: [{ id: focusRequest.tableName }],
                padding: 3,
                duration: 500,
                maxZoom: 1.2,
            });
            clearFocusRequest();
        });

        return () => cancelAnimationFrame(frame);
    }, [focusRequest, editable, fitView, clearFocusRequest]);

    const onNodeDragStop = useCallback(
        (_: MouseEvent | TouchEvent, node: Node) => {
            const tableName = (node.data as { name?: string } | undefined)?.name ?? '';
            if (editable) updateTablePositions?.(tableName, node.position);
        }, [editable, updateTablePositions]
    );

    const autoArrange = useCallback(() => {
        const positions = computeAutoLayout(useTableStore.getState().tableArray);

        applyTablePositions(positions);

        notifySuccess('Layout updated', {
            actionLabel: 'Undo',
            onAction: () => useTableStore.getState().undo(),
        });

        requestAnimationFrame(() => fitView({ padding: 0.2, duration: 300 }));
    }, [applyTablePositions, fitView]);

    return (
        <Box style={{ height: '100%', width: "100%", position: 'relative' }} data-tour="canvas">
            <ReactFlow
                nodes={nodes}
                edges={edges}

                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onNodeDragStop={onNodeDragStop}

                nodeTypes={editable ? editorNodes : previewNodes}

                nodesDraggable
                nodesConnectable={false}
                deleteKeyCode={null}
                elementsSelectable
                snapToGrid={snapToGrid}
                snapGrid={[16, 16]}
                fitView={autoFitOnLoad && tableArray.length > 0}
                fitViewOptions={{ padding: 0.2 }}
            >
                <Background />
                <Controls showInteractive={false} />

                {editable && showMiniMap && (
                    <MiniMap pannable zoomable nodeStrokeWidth={3} />
                )}

                {editable && (
                    <Panel position="top-right" data-tour="canvas-tools">
                        <Paper withBorder shadow="xs" radius="md" p={4} mt={8}>
                            <Group gap={4} wrap="nowrap">
                                <Text size="xs" c="dimmed" px={6} style={{ whiteSpace: "nowrap" }}>
                                    Table count: {nodes.length}
                                </Text>

                                <Divider orientation="vertical" />

                                <Tooltip label="Auto-arrange tables">
                                    <Button
                                        size="compact-sm"
                                        variant="subtle"
                                        color="gray"
                                        px={6}
                                        onClick={autoArrange}
                                        disabled={tableArray.length === 0}
                                        leftSection={<IconLayoutGrid size={16} />}
                                        aria-label="Auto-arrange tables"
                                    >
                                        Layout
                                    </Button>
                                </Tooltip>

                                {!!updateTablePositions && <DownloadButton />}
                                <ReloadButton />
                            </Group>
                        </Paper>
                    </Panel>
                )}
            </ReactFlow>

            {editable && tableArray.length === 0 && <CanvasEmptyState />}
        </Box>
    )
}

function ERTableComp(props: ERTableProps) {
    // The provider is mounted here so the component keeps working on its own
    // (tests, the saved-scheme preview) without a ReactFlowProvider above it.
    return (
        <ReactFlowProvider>
            <ERTableCanvas {...props} />
        </ReactFlowProvider>
    );
}

export default ERTableComp
