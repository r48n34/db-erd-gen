import { createContext, useContext } from 'react';

/**
 * Is the canvas this node lives on editable?
 *
 * The same `DataTableNode` renders on the editor, on the home page hero and in
 * the saved-scheme preview. Only the editor may offer the table actions, because
 * they mutate the schema store, and the node has no prop channel back to the
 * canvas, so the canvas publishes the flag through context instead.
 */
export const CanvasInteractiveContext = createContext<boolean>(true);

export function useCanvasInteractive(): boolean {
    return useContext(CanvasInteractiveContext);
}
