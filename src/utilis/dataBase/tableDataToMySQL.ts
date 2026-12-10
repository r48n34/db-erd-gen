import { Table } from "../../interface/inputData";
import { getPostgresType, isIntegerLikeType, sortTablesByDependency } from "./typeLookup";

export function tableDataToMySQLScheme(tables: Table[]){
    let schemeArray:string[] = [];

    for(let table of sortTablesByDependency(tables)){
        let tableStr:string[] = []
        let uniqueKeys: string[] = []; 

        for(let col of table.columns){

            const currentType = getPostgresType(col.dataType)
            // Types without a MySQL equivalent (pg_lsn, pg_snapshot, ...) fall back to TEXT
            const bareKey = currentType.mySQLKey.key ?? "TEXT";

            // MySQL requires a length for varchar / char ("VARCHAR" alone is a syntax
            // error); the type table carries it in defaultValue, for example "(255)".
            const mappedKey = currentType.defaultValue && !bareKey.includes("(")
                ? bareKey + currentType.defaultValue
                : bareKey;

            // The mapped type may already carry AUTO_INCREMENT (serial -> "INTEGER AUTO_INCREMENT"),
            // but MySQL only accepts it on a key column, so a plain serial column must lose it
            const keyWithoutAutoIncrement = mappedKey
                .replace(/\s*AUTO_INCREMENT/i, "")
                .trim();

            const mySQLKey = col.isPrimaryKey ? mappedKey : keyWithoutAutoIncrement;
            // AUTO_INCREMENT is implicit in the serial aliases; only add it when the
            // mapped type does not already carry it on an auto incrementing primary key
            const needsAutoIncrement = col.isPrimaryKey
                && isIntegerLikeType(col.dataType)
                && !mappedKey.toUpperCase().includes("AUTO_INCREMENT");
            const isPrimary = col.isPrimaryKey ? "PRIMARY KEY" : "";
            const isNotNull = col.notNull ? "NOT NULL" : "";

            col.unique && uniqueKeys.push(col.name)

            const currentString = `  ${col.name} ${mySQLKey} ${needsAutoIncrement ? "AUTO_INCREMENT " : ""}${isPrimary} ${isNotNull}`;
            tableStr.push(currentString)

            if(col.foreignTo){
                const joinString = `  FOREIGN KEY (${col.name}) REFERENCES ${col.foreignTo.name}(${col.foreignTo.column})`
                tableStr.push(joinString)
            }
        }

        uniqueKeys.length >= 1 && tableStr.push(`  UNIQUE (${uniqueKeys.join(", ")})`)

        const finalTableStr = `CREATE TABLE ${table.name} ( \n` + tableStr.join(", \n") + `\n` + `); \n`
        schemeArray.push(finalTableStr);
    }

    return schemeArray.join("\n")
}