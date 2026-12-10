import type { Table } from "../../interface/inputData";

/**
 * Copy and sample data for the home page. Every value here comes from the app
 * itself: the schema is the bundled example, the palette rows are the real
 * command palette entries and the generator rows are built from the registry.
 */

/** The bundled example schema, extended with one more table so the pictures have three nodes. */
export const exampleSchema: Table[] = [
    {
        name: "users",
        columns: [
            { name: "id", dataType: "serial", isPrimaryKey: true, notNull: true },
            { name: "username", dataType: "varchar", isPrimaryKey: false, notNull: true, unique: true },
            { name: "password", dataType: "varchar", isPrimaryKey: false, notNull: true },
        ],
    },
    {
        name: "blog_content",
        columns: [
            { name: "id", dataType: "serial", isPrimaryKey: true, notNull: true },
            { name: "users_id", dataType: "integer", isPrimaryKey: false, notNull: true, foreignTo: { name: "users", column: "id" } },
            { name: "content", dataType: "text", isPrimaryKey: false, notNull: false, unique: true },
        ],
    },
    {
        name: "comments",
        columns: [
            { name: "id", dataType: "serial", isPrimaryKey: true, notNull: true },
            { name: "post_id", dataType: "integer", isPrimaryKey: false, notNull: true, foreignTo: { name: "blog_content", column: "id" } },
            { name: "author", dataType: "varchar", isPrimaryKey: false, notNull: true },
            { name: "body", dataType: "text", isPrimaryKey: false, notNull: false },
        ],
    },
];

/** A fixed clock so the file names on the page do not change between renders. */
export const SAMPLE_TIMESTAMP = 1767225600000;

export interface PaletteRow {
    label: string;
    keys?: string;
    group: "Actions" | "Tables" | "Generate";
}

/** The real command palette entries (src/components/command/CommandPalette.tsx). */
export const paletteRows: PaletteRow[] = [
    { label: "New table", keys: "Ctrl T", group: "Actions" },
    { label: "Browse templates", group: "Actions" },
    { label: "Load example schema", group: "Actions" },
    { label: "Save current scheme", keys: "Ctrl S", group: "Actions" },
    { label: "Undo", keys: "Ctrl Z", group: "Actions" },
    { label: "Redo", keys: "Ctrl Shift Z", group: "Actions" },
    { label: "Toggle theme", keys: "Ctrl J", group: "Actions" },
    { label: "Fit the view on load", group: "Actions" },
    { label: "Start the product tour", group: "Actions" },
    { label: "Keyboard shortcuts", keys: "?", group: "Actions" },
];

export interface TemplateChip {
    name: string;
    tables: string[];
}

/** The three bundled templates (src/data/schemas/index.ts). */
export const templateChips: TemplateChip[] = [
    { name: "Blog", tables: ["users", "posts", "comments"] },
    { name: "Shop", tables: ["customers", "products", "orders", "order_items"] },
    { name: "Team workspace", tables: ["users", "organizations", "memberships", "invitations"] },
];

/** The first lines of the JSON export of the example schema. */
export const jsonSample = [
    "[",
    "  {",
    '    "name": "users",',
    '    "columns": [',
    '      { "name": "id",',
    '        "dataType": "serial",',
    '        "isPrimaryKey": true },',
    '      { "name": "username",',
    '        "dataType": "varchar",',
    '        "unique": true }',
    "    ]",
    "  }",
    "]",
];

export interface ExportFile {
    name: string;
    note: string;
}

export const exportFiles: ExportFile[] = [
    { name: "databaseScheme.json", note: "the schema, re-importable" },
    { name: "tables.sql", note: "PostgreSQL, MySQL or SQLite" },
    { name: "schema.prisma", note: "Prisma, three dialects" },
    { name: "schema.ts", note: "Knex, Kysely or Drizzle" },
    { name: "canvas.png", note: "1024 × 768" },
];

export interface CodeToken {
    cls: "" | "k" | "f" | "n" | "c";
    text: string;
}

const KEYWORDS = new Set([
    "export", "import", "from", "const", "let", "var", "function", "return", "type", "interface",
    "extends", "implements", "new", "as", "default", "true", "false", "null", "undefined", "async", "await",
    "CREATE", "TABLE", "PRIMARY", "KEY", "FOREIGN", "REFERENCES", "NOT", "NULL", "UNIQUE", "SERIAL",
    "INTEGER", "VARCHAR", "TEXT", "BOOLEAN", "TIMESTAMP", "DEFAULT", "IF", "EXISTS", "ALTER", "ADD",
    "CONSTRAINT", "model", "string", "number", "boolean", "Int", "String", "Boolean", "DateTime", "uuid",
    "pgTable", "mysqlTable", "sqliteTable", "serial", "integer", "varchar", "text", "boolean", "references",
    "z", "object", "infer", "nullable", "optional", "Schema", "DataTypes", "define", "module", "exports",
]);

/** A small scanner that colours one line of generated code. */
export function tokenizeLine(line: string): CodeToken[] {
    const out: CodeToken[] = [];
    let buf = "";
    let i = 0;

    const push = (cls: CodeToken["cls"], text: string) => {
        if (!text) return;
        if (!cls && out.length && out[out.length - 1].cls === "") {
            out[out.length - 1].text += text;
            return;
        }
        out.push({ cls, text });
    };

    while (i < line.length) {
        const ch = line[i];
        const next = line[i + 1];

        if ((ch === "/" && next === "/") || (ch === "-" && next === "-") || ch === "#") {
            push("", buf);
            buf = "";
            push("c", line.slice(i));
            return out;
        }

        if (ch === '"' || ch === "'" || ch === "`") {
            let j = i + 1;
            while (j < line.length && line[j] !== ch) {
                if (line[j] === "\\") j++;
                j++;
            }
            push("", buf);
            buf = "";
            push("n", line.slice(i, Math.min(j + 1, line.length)));
            i = j + 1;
            continue;
        }

        if (/[A-Za-z_$]/.test(ch)) {
            let j = i + 1;
            while (j < line.length && /[\w$]/.test(line[j])) j++;
            const word = line.slice(i, j);
            push("", buf);
            buf = "";
            const isCall = line[j] === "(";
            push(KEYWORDS.has(word) ? "k" : isCall ? "f" : "", word);
            i = j;
            continue;
        }

        if (/\d/.test(ch) && !/[\w$]/.test(line[i - 1] ?? "")) {
            let j = i + 1;
            while (j < line.length && /[\d.]/.test(line[j])) j++;
            push("", buf);
            buf = "";
            push("n", line.slice(i, j));
            i = j;
            continue;
        }

        buf += ch;
        i++;
    }

    push("", buf);
    return out;
}

/** Two letters for a generator's monogram tile. */
export function monogram(label: string): string {
    const words = label.replace(/[^A-Za-z ]/g, " ").trim().split(/\s+/);
    if (words.length > 1) return (words[0][0] + words[1][0]).toUpperCase();
    return label.slice(0, 2).toUpperCase();
}
