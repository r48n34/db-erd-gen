/**
 * The single list behind the keyboard cheat sheet, the command palette hints and
 * the README table. A `mod` key renders as Ctrl on Windows / Linux and ⌘ on macOS.
 */
export interface ShortcutSpec {
    id: string
    keys: string[]
    description: string
    group: "Editing" | "View" | "Help"
}

export const shortcuts: ShortcutSpec[] = [
    { id: "palette", keys: ["mod", "K"], description: "Open the command palette", group: "Editing" },
    { id: "new-table", keys: ["mod", "T"], description: "Create a table", group: "Editing" },
    { id: "save-scheme", keys: ["mod", "S"], description: "Save the current scheme", group: "Editing" },
    { id: "undo", keys: ["mod", "Z"], description: "Undo the last schema change", group: "Editing" },
    { id: "redo", keys: ["mod", "Shift", "Z"], description: "Redo the undone change", group: "Editing" },
    { id: "redo-alt", keys: ["mod", "Y"], description: "Redo the undone change (Windows)", group: "Editing" },
    { id: "theme", keys: ["mod", "J"], description: "Toggle light / dark theme", group: "View" },
    { id: "shortcuts", keys: ["Shift", "/"], description: "Show this shortcut list", group: "Help" },
    { id: "close", keys: ["Esc"], description: "Close the open dialog or palette", group: "Help" },
];

/** `mod` stands for the platform's own modifier key. */
export const MOD_KEY_LABEL = "Ctrl";
export const MOD_KEY_LABEL_MAC = "Cmd";
