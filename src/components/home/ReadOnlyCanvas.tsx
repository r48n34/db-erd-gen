import { useEffect, useMemo } from "react";
import { ReactFlow, ReactFlowProvider, useEdgesState, useNodesState, useReactFlow } from "@xyflow/react";
import DataTableNode from "../node/DataTableNode";
import { CanvasInteractiveContext } from "../canvas/CanvasInteractiveContext";
import { inputDataToNodeAndEdges } from "../../utilis/inputData/inputDataToNode";
import type { Table } from "../../interface/inputData";

const nodeTypes = { textUpdater: DataTableNode };

export interface ReadOnlyCanvasProps {
    /** The schema to draw; each table carries its own position. */
    tables: Table[];
    /** Fixed viewport (true product scale). Ignored when `fit` is set. */
    viewport?: { x: number; y: number; zoom: number };
    /** Scale the whole graph into the box instead of using a fixed viewport. */
    fit?: boolean;
    className?: string;
}

function Canvas({ tables, viewport, fit }: ReadOnlyCanvasProps) {
    const initial = useMemo(() => inputDataToNodeAndEdges(tables), [tables]);
    const [nodes, , onNodesChange] = useNodesState(initial.nodes);
    const [edges, , onEdgesChange] = useEdgesState(initial.edges);
    const { fitView } = useReactFlow();

    useEffect(() => {
        if (!fit) return;
        const frame = window.requestAnimationFrame(() => fitView({ padding: 0.05, duration: 0 }));
        return () => window.cancelAnimationFrame(frame);
    }, [fit, fitView, tables]);

    return (
        <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            nodeTypes={nodeTypes}
            defaultViewport={viewport ?? { x: 0, y: 0, zoom: 1 }}
            fitView={false}
            nodesDraggable
            nodesConnectable={false}
            nodesFocusable={false}
            edgesFocusable={false}
            elementsSelectable={false}
            zoomOnScroll={false}
            zoomOnPinch={false}
            zoomOnDoubleClick={false}
            panOnDrag={false}
            panOnScroll={false}
            preventScrolling={false}
        />
    );
}

/**
 * The app's own canvas, read-only: the real table nodes and the real edges,
 * with the editor's chrome (controls, minimap, store writes) left out.
 *
 * The dot grid is drawn by the page's CSS rather than by React Flow's <Background>,
 * so the picture is one drawn mock with no empty layer of its own.
 */
export default function ReadOnlyCanvas(props: ReadOnlyCanvasProps) {
    return (
        <CanvasInteractiveContext.Provider value={false}>
            <ReactFlowProvider>
                <div className={props.className ?? ""} aria-hidden="true">
                    <Canvas {...props} />
                </div>
            </ReactFlowProvider>
        </CanvasInteractiveContext.Provider>
    );
}
