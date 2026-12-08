import { Table } from "../../interface/inputData";
import { getPostgresType } from "./typeLookup";
import { tab } from "../generateTab";
import { toPascalIdentifier, toPropertyKey } from "../identifierUtils";

export function tableDataToTsTypeScheme(tables: Table[]){

    let schemeArray:string[] = [];

    for(let table of tables){
        let tableStr: string[] = []

        for(let col of table.columns){

            const currentType = getPostgresType(col.dataType).tsTypes + (col.notNull || col.isPrimaryKey ? "" : " | null")

            const finalStrs = tab(1) + `${toPropertyKey(col.name)}: ${currentType};`;
            tableStr.push(finalStrs)

        }

        const uppperName = toPascalIdentifier(table.name);

        const finalTableStr = `export type ${uppperName} = { \n`
            + tableStr.join("\n") + `\n } \n`
            
        schemeArray.push(finalTableStr);
    }

    return schemeArray.join("\n")
        
}