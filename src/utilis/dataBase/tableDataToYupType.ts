import { Table } from "../../interface/inputData";
import { getPostgresType } from "./typeLookup";
import { tab } from "../generateTab";
import { toPascalIdentifier, toPropertyKey } from "../identifierUtils";

export function tableDataToYupTypeScheme(tables: Table[]){

    let schemeArray: string[] = [];

    for(let table of tables){
        let tableStr: string[] = []

        for(let col of table.columns){

            const currentType = getPostgresType(col.dataType).tsTypes

            const yumVal = `yup.${currentType.toLocaleLowerCase()}()`
            const finalZodValue = col.notNull || col.isPrimaryKey ? `${yumVal}.defined()` : `${yumVal}.nullable()`

            let finalStrs = tab(1) + `${toPropertyKey(col.name)}: ${finalZodValue},`;
            tableStr.push(finalStrs)

        }

        const uppperName = toPascalIdentifier(table.name);

        const finalTableStr = `export const ${uppperName}Scheme = yup.object({ \n`
            + tableStr.join("\n") + `\n}) \n`
            + `\nexport type ${uppperName} = yup.InferType<typeof ${uppperName}Scheme>; \n`
            
        schemeArray.push(finalTableStr);
    }

    return `import * as yup from 'yup'; \n \n`
        + schemeArray.join("\n")
        
}