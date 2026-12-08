import { Table } from "../../interface/inputData";
import { getPostgresType } from "./typeLookup";
import { tab } from "../generateTab";
import { toPascalIdentifier, toPropertyKey } from "../identifierUtils";

export function tableDataToZodTypeScheme(tables: Table[]){

    let schemeArray: string[] = [];

    for(let table of tables){
        let tableStr: string[] = []

        for(let col of table.columns){

            const currentType = getPostgresType(col.dataType).tsTypes

            const zodVal = `z.${currentType.toLocaleLowerCase()}()`
            const finalZodValue = col.notNull || col.isPrimaryKey ? zodVal : `z.optional(${zodVal})`

            let finalStrs = tab(1) + `${toPropertyKey(col.name)}: ${finalZodValue},`;
            tableStr.push(finalStrs)

        }

        const uppperName = toPascalIdentifier(table.name);

        const finalTableStr = `export const ${uppperName}Scheme = z.object({ \n`
            + tableStr.join("\n") + `\n}) \n`
            + `\nexport type ${uppperName} = z.infer<typeof ${uppperName}Scheme>; \n`
            
        schemeArray.push(finalTableStr);
    }

    return `import { z } from "zod"; \n \n`
        + schemeArray.join("\n")
        
}