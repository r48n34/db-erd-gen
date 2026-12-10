import ReadOnlyCanvas from "./ReadOnlyCanvas";
import { exampleSchema } from "./homeContent";
import { useHomeLayout } from "../../hooks/useHomeLayout";
import type { Table } from "../../interface/inputData";

const ROW_THREE: Array<{ x: number; y: number }> = [
    { x: 40, y: 24 },
    { x: 480, y: 24 },
    { x: 920, y: 24 },
];

const ROW_TWO: Array<{ x: number; y: number }> = [
    { x: 40, y: 24 },
    { x: 480, y: 24 },
];

const STACK_TWO: Array<{ x: number; y: number }> = [
    { x: 0, y: 0 },
    { x: 0, y: 180 },
];

function placed(positions: Array<{ x: number; y: number }>): Table[] {
    return exampleSchema.slice(0, positions.length).map((table, i) => ({ ...table, position: positions[i] }));
}

/**
 * The canvas as the editor shows it: the real table nodes joined by the real
 * foreign key edges, scaled to the frame so nothing is cut.
 */
export default function EditorPicture() {
    const layout = useHomeLayout();

    const tables =
        layout === "desktop"
            ? placed(ROW_THREE)
            : layout === "phone"
              ? placed(STACK_TWO)
              : placed(ROW_TWO);

    return (
        <div className="frame hp-editor" data-layout={layout}>
            <ReadOnlyCanvas key={layout} className="ui ui-canvas hp-editor__canvas" tables={tables} fit />
        </div>
    );
}
