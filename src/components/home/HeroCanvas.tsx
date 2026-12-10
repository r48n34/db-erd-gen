import ReadOnlyCanvas from "./ReadOnlyCanvas";
import { exampleSchema } from "./homeContent";
import { useHomeLayout } from "../../hooks/useHomeLayout";
import type { Table } from "../../interface/inputData";

const WIDE: Array<{ x: number; y: number }> = [
    { x: 0, y: 0 },
    { x: 440, y: 0 },
    { x: 440, y: 280 },
];

const STACK: Array<{ x: number; y: number }> = [
    { x: 0, y: 0 },
    { x: 0, y: 180 },
    { x: 0, y: 360 },
];

// A phone shows the first two tables whole; the window is too short for a third.
const PAIR: Array<{ x: number; y: number }> = [
    { x: 0, y: 0 },
    { x: 0, y: 170 },
];

function placed(positions: Array<{ x: number; y: number }>, count = positions.length): Table[] {
    return exampleSchema.slice(0, count).map((table, i) => ({ ...table, position: positions[i] }));
}

/**
 * The canvas inside the hero window: the first two tables sit whole in the part
 * of the frame that is not faded, the third one continues under the fade.
 */
export default function HeroCanvas() {
    const layout = useHomeLayout();

    if (layout === "desktop" || layout === "laptop") {
        return <ReadOnlyCanvas key="wide" className="hp-win__canvas" tables={placed(WIDE)} viewport={{ x: 24, y: 12, zoom: 1 }} />;
    }

    if (layout === "tablet") {
        return <ReadOnlyCanvas key="stack" className="hp-win__canvas" tables={placed(STACK)} viewport={{ x: 16, y: 12, zoom: 1 }} />;
    }

    return <ReadOnlyCanvas key="phone" className="hp-win__canvas" tables={placed(PAIR)} viewport={{ x: 14, y: 6, zoom: 0.8 }} />;
}
