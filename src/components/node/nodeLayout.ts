/**
 * Geometry of a table card on the canvas.
 *
 * The card height and the handle offsets are both derived from these constants,
 * so a column row can never drift away from the edge that represents it. The
 * card is the positioned ancestor of the handles and its rows start right below
 * the header, which is why no border offset is needed here.
 */
export const NODE_WIDTH = 320;
export const NODE_HEADER_HEIGHT = 44;
export const NODE_ROW_HEIGHT = 28;
export const NODE_PADDING_BOTTOM = 8;

/** Vertical centre of a column row, measured from the top of the card. */
export const getHandleTop = (rowIndex: number): number =>
    NODE_HEADER_HEIGHT + rowIndex * NODE_ROW_HEIGHT + NODE_ROW_HEIGHT / 2;

/** Total card height for a table with the given number of columns. */
export const getNodeHeight = (columnCount: number): number =>
    NODE_HEADER_HEIGHT + columnCount * NODE_ROW_HEIGHT + NODE_PADDING_BOTTOM;
