/** Steps of the guided tour, in display order. */
export interface TourStep {
    id: string
    /** CSS selector of the element to highlight */
    target: string
    title: string
    body: string
}

export const tourSteps: TourStep[] = [
    {
        id: "canvas",
        target: '[data-tour="canvas"]',
        title: "Your schema lives here",
        body: "Drag tables to rearrange them, scroll to zoom and drag the background to pan. Foreign keys are drawn as edges.",
    },
    {
        id: "new-table",
        target: '[data-tour="new-table"]',
        title: "Create a table",
        body: "Name the table, list its columns and mark the primary and foreign keys. Everything is editable afterwards.",
    },
    {
        id: "table-list",
        target: '[data-tour="table-list"]',
        title: "Find and edit tables",
        body: "Every table is listed here, with a filter and its columns. Duplicate or delete a table from its panel.",
    },
    {
        id: "generate",
        target: '[data-tour="generate"]',
        title: "Export code",
        body: "One place for SQL, Prisma, Drizzle, Sequelize, Kysely, Zod and more. Nothing is uploaded: the code is generated in this tab.",
    },
    {
        id: "file",
        target: '[data-tour="file"]',
        title: "Save, import, export",
        body: "The File menu holds the saved schemes, the JSON import and export, and the templates.",
    },
    {
        id: "canvas-tools",
        target: '[data-tour="canvas-tools"]',
        title: "Canvas tools",
        body: "Auto-arrange the diagram, take a screenshot of it, or reload the view. Press Ctrl+K any time to search every command.",
    },
];
