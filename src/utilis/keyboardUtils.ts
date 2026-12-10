/**
 * Does the focused element consume plain text input? A global Ctrl+Z must let
 * the browser restore the field being typed into instead of undoing the schema
 * behind the user's back.
 */
export function isEditableTarget(target: EventTarget | null | undefined): boolean {
    if (!target) {
        return false;
    }

    const element = target as HTMLElement;

    if (typeof element.tagName !== "string") {
        return false;
    }

    const tag = element.tagName.toLowerCase();

    if (tag === "input" || tag === "textarea" || tag === "select") {
        return true;
    }

    // jsdom (and some older engines) do not implement `isContentEditable`, so the
    // attribute is checked as well.
    return element.isContentEditable === true
        || element.getAttribute?.('contenteditable') === 'true'
        || element.getAttribute?.('contenteditable') === '';
}

/**
 * Mantine portals modal and drawer bodies into `document.body`, so a global
 * shortcut has to ask the document whether one is open: undoing while the table
 * form is open would mutate the row the form is editing.
 */
export function isModalOpen(root: ParentNode | null = typeof document === "undefined" ? null : document): boolean {
    if (!root || typeof root.querySelector !== "function") {
        return false;
    }

    return root.querySelector(".mantine-Modal-content, .mantine-Drawer-content") !== null;
}

/** Undo and redo are only safe outside a text field and outside a dialog. */
export function canUseGlobalHistory(): boolean {
    if (typeof document === "undefined") {
        return false;
    }

    return !isModalOpen(document) && !isEditableTarget(document.activeElement);
}
