import { Table } from "../../interface/inputData";
import { getPostgresType, sortTablesByDependency } from "./typeLookup";
import { tab } from "../generateTab";
import { toIdentifier, toPascalIdentifier } from "../identifierUtils";

function rawSnakeToCamel(snakeStr: string): string {
  return snakeStr
    .split('_')
    .map((word, index) => {
      word = word.toLowerCase();
      if (index === 0) {
        return word;
      }
      // Capitalize first letter of other words
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join('');
}

// camelCasing alone is not enough: "my-table" stays "my-table", which is not a
// valid JS identifier, so the remaining illegal characters are replaced
function camelIdentifier(rawName: string): string {
  return toIdentifier(rawSnakeToCamel(rawName));
}

export function tableDataToDrizzleScheme(tables: Table[], dbTypes: "postgresql" | "mySQL" | "sqlite" | "" = "postgresql"){

    let schemeArray:string[] = [];
    const importSet: Set<string> = new Set();

    const importType = dbTypes === "postgresql"
        ? { from: "drizzle-orm/pg-core", table: "pgTable" }
        : dbTypes === "sqlite"
        ? { from: "drizzle-orm/sqlite-core", table: "sqliteTable" }
        : dbTypes === "mySQL"
        ? { from: "drizzle-orm/mysql-core", table: "mysqlTable" }
        : { from: "drizzle-orm/pg-core", table: "pgTable" }

    const tableNameSet = new Set(tables.map(v => v.name));

    // Reverse lookup: which tables reference this one. Built once instead of
    // scanning every table and every column inside the per-table loop, which
    // made this generator O(tables² x columns).
    const referencedBy = new Map<string, Table[]>();
    const seenReference = new Set<string>();
    for (const candidate of tables) {
        for (const column of candidate.columns) {
            const target = column.foreignTo?.name;
            if (!target || target === candidate.name || !tableNameSet.has(target)) {
                continue;
            }
            // A table is listed once per referenced table, even when several of
            // its columns point at the same target: a duplicate many() entry
            // would repeat a relation key inside one relations() block.
            const pairKey = target + "\u0000" + candidate.name;
            if (seenReference.has(pairKey)) {
                continue;
            }
            seenReference.add(pairKey);

            const list = referencedBy.get(target);
            if (list) {
                list.push(candidate);
            }
            else {
                referencedBy.set(target, [candidate]);
            }
        }
    }

    for(let table of sortTablesByDependency(tables)){
        let tableStr: string[] = []

        for(let col of table.columns){

            const currentType = getPostgresType(col.dataType)

            const rawDataType = dbTypes === "postgresql"
                ? currentType.drizzleKey.psql
                : dbTypes === "sqlite"
                ? currentType.drizzleKey.sqlite
                : dbTypes === "mySQL"
                ? currentType.drizzleKey.mySQL
                : currentType.drizzleKey.psql

            const dataType = rawDataType ?? "text()"

            importSet.add(dataType.split("(")[0])

            const camoWord = camelIdentifier(col.name)

            let finalStrs = tab(1) + `${camoWord}: ${dataType}`;

            // Some dialect mappings (e.g. sqlite serial) already declare the primary key
            if(col.isPrimaryKey && !dataType.includes("primaryKey")){
                finalStrs += `.primaryKey()`;
            }

            // Only emit a reference when the target table is part of this scheme
            if(col.foreignTo && tableNameSet.has(col.foreignTo.name)){
                finalStrs += `.references(() => ${camelIdentifier(col.foreignTo.name)}.${camelIdentifier(col.foreignTo.column)})`
            }
            col.notNull && (finalStrs += `.notNull()`);
            col.unique  && (finalStrs += `.unique()`);

            tableStr.push(finalStrs)
        }

        const camoWordTable = camelIdentifier(table.name)

        const finalTableStr = `export const ${camoWordTable} = ${importType.table}("${table.name}", { \n`
            + tableStr.join(",\n")
            + `\n}); \n`;

        schemeArray.push(finalTableStr);
        schemeArray.push(`export type ${toPascalIdentifier(camoWordTable)} = typeof ${camoWordTable}.$inferSelect;\n`);

        const isBeingReferencesLs = referencedBy.get(table.name) ?? []

        const haveForeginLs = table.columns.filter( t => !!t.foreignTo && tableNameSet.has(t.foreignTo.name))
        if(haveForeginLs.length >= 1 || isBeingReferencesLs.length >= 1){

            const relationEntries: string[] = [];

            for(const v of isBeingReferencesLs){
                const camoWordRelationship = camelIdentifier(v.name)
                relationEntries.push(tab(1) + `${camoWordRelationship}: many(${camoWordRelationship})`)
            }

            // A relation key must be unique inside one relations() block, so fall
            // back to the foreign key column name when the same table is
            // referenced more than once (or when a table references itself).
            const targetKeyCount = new Map<string, number>();
            for(const v of haveForeginLs){
                const key = camelIdentifier(v.foreignTo!.name)
                targetKeyCount.set(key, (targetKeyCount.get(key) ?? 0) + 1)
            }

            for(const v of haveForeginLs){
                const camoWordRelationship = camelIdentifier(v.foreignTo!.name)
                const camoWordForColRelationship = camelIdentifier(v.foreignTo!.column)

                const camoWordTableRelationship = camelIdentifier(table.name)
                const camoWordColNameRelationship = camelIdentifier(v.name)

                const isSelfReference = v.foreignTo!.name === table.name
                const relationKey = isSelfReference || (targetKeyCount.get(camoWordRelationship) ?? 0) > 1
                    ? camoWordColNameRelationship
                    : camoWordRelationship

                relationEntries.push(
                    tab(1) + `${relationKey}: one(${camoWordRelationship}, { fields: [${camoWordTableRelationship}.${camoWordColNameRelationship}], references: [${camoWordRelationship}.${camoWordForColRelationship}] })`
                )
            }

            const camoWordTableRelationship = camelIdentifier(table.name)

            schemeArray.push(
                `export const ${camoWordTableRelationship}Relations = relations(${camoWordTableRelationship}, ({ one, many }) => ({\n`
                + relationEntries.join(",\n")
                + "\n}));\n"
            );

        }

    }

    return `import { ${importType.table}, ${Array.from(importSet).join(", ")} } from "${importType.from}";\n`
        + `import { relations } from "drizzle-orm";\n\n`
        + schemeArray.join("\n")
}
