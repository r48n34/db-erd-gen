import { z } from "zod";

export const RELATIONSHIP = ["one-to-one" , "one-to-many" , "many-to-one" , "many-to-many"] as const
export type Relationship = (typeof RELATIONSHIP)[number]

export const foreignToObjScheme = z.object({
    name: z.string(),
    column: z.string()
})

const tableTypesScheme = z.object({
    id: z.optional(z.string()),
    name: z.string(),
    dataType: z.string(),
    isPrimaryKey: z.boolean(),
    notNull: z.boolean(),
    unique: z.optional(z.boolean()),
    foreignTo: z.optional(foreignToObjScheme), // IF object exist, means this is a foreign key 
    relationship: z.optional(z.enum(RELATIONSHIP))
})

export const tablePositionScheme = z.object({
    x: z.number(), 
    y: z.number(), 
})

export const tableDataScheme = z.object({
    name: z.string(),
    columns: z.array(tableTypesScheme),
    position: z.optional(tablePositionScheme)
})

/**
 * Table and column names are used as node ids, map keys and foreign keys, so a
 * duplicate is not a cosmetic problem: the generators keep only the first table
 * of a name while React Flow receives two nodes with the same id.
 */
export const duplicatedNameIssues = (tables: { name: string; columns: { name: string }[] }[]) => {
    const issues: { path: (string | number)[]; message: string }[] = [];
    const seenTableNames = new Set<string>();

    tables.forEach((table, tableIndex) => {
        if (seenTableNames.has(table.name)) {
            issues.push({
                path: [tableIndex, 'name'],
                message: `Duplicated table name: ${table.name}`,
            });
        }
        seenTableNames.add(table.name);

        const seenColumnNames = new Set<string>();
        table.columns.forEach((column, columnIndex) => {
            if (seenColumnNames.has(column.name)) {
                issues.push({
                    path: [tableIndex, 'columns', columnIndex, 'name'],
                    message: `Duplicated column name in table ${table.name}: ${column.name}`,
                });
            }
            seenColumnNames.add(column.name);
        });
    });

    return issues;
};

export const jsonImportScheme = z.array(tableDataScheme).superRefine((tables, ctx) => {
    for (const issue of duplicatedNameIssues(tables)) {
        ctx.addIssue({ code: 'custom', message: issue.message, path: issue.path });
    }
});

export type Table = z.infer<typeof tableDataScheme>;
export type TablePosition = z.infer<typeof tablePositionScheme>;
export type ForeignToObj = z.infer<typeof foreignToObjScheme>;
export type Column = z.infer<typeof tableTypesScheme>;

// export interface Table {
//     name: string
//     columns: Column[]
//     position?: TablePosition // Newly added
// }

// export type TablePosition = { 
//     x: number,
//     y: number
// }

// export type Relationship = "one-to-one" | "one-to-many" | "many-to-one" | "many-to-many" // not in used now

// export interface ForeignToObj {
//     name: string
//     column: string
// }

// export interface Column {
//     id: string
//     name: string // name is unique
//     dataType: string
//     isPrimaryKey: boolean
//     notNull: boolean
//     unique?: boolean // Newly added
//     foreignTo?: ForeignToObj // IF object exist, means this is a foreign key 
//     relationship?: Relationship
// }

