import { Table } from "../../interface/inputData";
import { getPostgresType } from "./typeLookup";
import { tab } from "../generateTab";
import { toPascalIdentifier, toPropertyKey } from "../identifierUtils";

export function tableDataToValibotTypeScheme(tables: Table[]){

    let schemeArray: string[] = [];

    for(let table of tables){
        let tableStr: string[] = []

        for(let col of table.columns){

            const currentType = getPostgresType(col.dataType).tsTypes;

            const yumVal = `v.${currentType.toLocaleLowerCase()}()`
            const finalValue = col.notNull || col.isPrimaryKey ? yumVal : `v.nullish(${yumVal})`

            let finalStrs = tab(1) + `${toPropertyKey(col.name)}: ${finalValue},`;
            tableStr.push(finalStrs)

        }

        const uppperName = toPascalIdentifier(table.name);

        const finalTableStr = `export const ${uppperName}Scheme = v.object({ \n`
            + tableStr.join("\n") + `\n}) \n`
            + `\nexport type ${uppperName} = v.InferOutput<typeof ${uppperName}Scheme>; \n`
            
        schemeArray.push(finalTableStr);
    }

    return `import * as v from 'valibot'; \n \n`
        + schemeArray.join("\n")
        
}