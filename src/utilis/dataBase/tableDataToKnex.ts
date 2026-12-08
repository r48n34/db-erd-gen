import { Table } from "../../interface/inputData";
import { getPostgresType, isIntegerLikeType, sortTablesByDependency } from "./typeLookup";
import { tab } from "../generateTab";

export function tableDataToKnexScheme(tables: Table[]){

    let schemeArray:string[] = [];

    for(let table of sortTablesByDependency(tables)){
        let tableStr:string[] = []

        for(let col of table.columns){

            // knex's `increments()` creates the column itself (primary key +
            // not null) and can only be used for an integer primary key named `id`
            const isIncrementsId = col.isPrimaryKey && col.name === "id" && isIntegerLikeType(col.dataType);

            if(isIncrementsId){
                tableStr.push(tab(3) + "table.increments()");
            }
            else {
                const currentType = getPostgresType(col.dataType)
                let strs = tab(3) + ``

                if(currentType.knexKey.key === "specificType"){
                    // some entries (bytea) have no specificTypeName, fall back to the raw type
                    const specificType = currentType.knexKey.specificTypeName ?? col.dataType;
                    strs += `table.specificType("${col.name}", "${specificType}")`;
                }
                else {
                    strs += `table.${currentType.knexKey.key}("${col.name}")`
                }

                // every other primary key keeps its declared type
                col.isPrimaryKey && (strs += `.primary()`)
                col.unique  && (strs += `.unique()`)
                col.notNull && (strs += `.notNullable()`)

                tableStr.push(strs)
            }

            // Emitted for every column, including the `increments()` shortcut above,
            // otherwise a primary key that is also a foreign key loses its constraint
            if(col.foreignTo){
                const forientStr = tab(3) 
                    + `table.foreign("${col.name}").references("${col.foreignTo.name}.${col.foreignTo.column}")`;
                tableStr.push(forientStr)
            }
        }

        const finalTableStr = tab(1) + `if ( !(await knex.schema.hasTable("${table.name}")) ) { \n`
            + tab(2) + `await knex.schema.createTable("${table.name}", (table) => { \n`
            + tableStr.join("\n") + `\n`
            + tab(2) + `}); \n`
            + tab(1) + `} \n`

        schemeArray.push(finalTableStr);
    }

    // Drop in reverse creation order, otherwise a table is removed while another
    // table still holds a foreign key pointing at it
    let reverseArr = [...sortTablesByDependency(tables)]
        .reverse()
        .map( v => tab(1) + `await knex.schema.dropTableIfExists("${v.name}");`);

    return `import { Knex } from "knex"; \n \n`
        + `export async function up(knex: Knex): Promise<void> { \n \n `
        + schemeArray.join("\n")
        + `} \n \n`
        + `export async function down(knex: Knex): Promise<void> { \n`
        + reverseArr.join("\n")
        + `\n` + `}`
}