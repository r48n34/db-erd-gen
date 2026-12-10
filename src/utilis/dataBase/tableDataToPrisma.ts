import { Table } from "../../interface/inputData";
import { getPostgresType } from "./typeLookup";
import { tab } from "../generateTab";
import { toIdentifier, toPascalIdentifier } from "../identifierUtils";

type RelationEntry = { fieldName: string; relationName: string };

export function tableDataToPrismaScheme(tables: Table[], dbTypes: "postgresql" | "mySQL" | "sqlite" | "" = "postgresql") {

    const tableNameSet = new Set(tables.map(v => v.name));

    // Back-relation fields that have to be added to the referenced model
    const backRelations = new Map<string, { fieldName: string; model: string; relationName: string }[]>();

    const forwardRelations = new Map<string, Map<string, RelationEntry>>();

    for (const table of tables) {

        const fkCols = table.columns.filter(c => !!c.foreignTo && tableNameSet.has(c.foreignTo.name));

        const pairCount = new Map<string, number>();
        for (const c of fkCols) {
            const target = c.foreignTo!.name;
            pairCount.set(target, (pairCount.get(target) ?? 0) + 1);
        }

        const perColumn = new Map<string, RelationEntry>();

        for (const c of fkCols) {
            const target = c.foreignTo!.name;
            const isSelf = target === table.name;
            const needsUniqueName = isSelf || (pairCount.get(target) ?? 0) > 1;

            const relationName = needsUniqueName
                ? `${table.name}_${c.name}_${target}`
                : `${table.name}_${target}`;

            // Prisma field and model names only allow word characters, while a
            // postgres name may contain "-" or spaces, so they are sanitised here
            const fieldName = toIdentifier(
                needsUniqueName
                    ? `${c.name}_${target}`
                    : target
            );

            perColumn.set(c.name, { fieldName, relationName });

            const list = backRelations.get(target) ?? [];
            list.push({
                fieldName: toIdentifier(needsUniqueName ? `${table.name}_${c.name}` : table.name),
                model: toPascalIdentifier(table.name),
                relationName
            });
            backRelations.set(target, list);
        }

        forwardRelations.set(table.name, perColumn);
    }

    let schemeArray: string[] = [];

    for (let table of tables) {
        let tableStr: string[] = []

        const perColumn = forwardRelations.get(table.name) ?? new Map<string, RelationEntry>();

        for (let col of table.columns) {

            const currentType = getPostgresType(col.dataType)

            const isRequired = !!col.notNull || !!col.isPrimaryKey

            const prismaKey = currentType.prismaKey.key ?? `Unsupported("${col.dataType}")`

            const currentKey = prismaKey + (isRequired ? "" : "?")

            const nativeAttribute = dbTypes === "postgresql"
                ? currentType.prismaKey.nativeAttribute.psql
                : dbTypes === "mySQL"
                    ? currentType.prismaKey.nativeAttribute.mySQL
                    : null

            let finalStrs = tab(1) + `${toIdentifier(col.name)} ${currentKey}${nativeAttribute ? " " + nativeAttribute : ""}`
            col.isPrimaryKey && (finalStrs += " @id")
            col.unique && (finalStrs += " @unique")

            tableStr.push(finalStrs)

            const relation = perColumn.get(col.name)
            if (relation && col.foreignTo) {
                tableStr.push(
                    tab(1) + `${relation.fieldName} ${toPascalIdentifier(col.foreignTo.name)}${isRequired ? "" : "?"} @relation("${relation.relationName}", fields: [${toIdentifier(col.name)}], references: [${toIdentifier(col.foreignTo.column)}], onDelete: NoAction, onUpdate: NoAction)`
                )
            }

        }

        const backList = backRelations.get(table.name) ?? [];
        for (const back of backList) {
            tableStr.push(tab(1) + `${back.fieldName} ${back.model}[] @relation("${back.relationName}")`)
        }

        const finalTableStr = `model ${toPascalIdentifier(table.name)} { \n`
            + tableStr.join("\n")
            + `\n} \n`

        schemeArray.push(finalTableStr);
    }

    return (dbTypes === "postgresql" ? `// https://www.prisma.io/docs/orm/prisma-schema/data-model/unsupported-database-features#enable-postgresql-extensions-for-native-database-functions\n// For psql extentions \n` : "") + schemeArray.join("\n")

}
