import { Table } from "../../interface/inputData";
import { isIntegerLikeType, sortTablesByDependency } from "./typeLookup";
import { tab } from "../generateTab";

interface ForeignKey {
    column: string;
    references: {
        table: string;
        field: string;
    };
}

export function tableDataToSequelizeScheme(tables: Table[], dbTypes: "postgresql" | "mySQL" | "sqlite" | "" = "postgresql") {
    let schemeArray: string[] = [];

    // Referenced tables must exist before a foreign key points at them, and the
    // down migration has to undo them in the exact opposite order.
    const orderedTables = sortTablesByDependency(tables);

    // Constraints are added after every table exists so that a foreign key can
    // point at a table that is declared later in the migration.
    const pendingConstraints: { tableName: string; fk: ForeignKey }[] = [];

    // Add imports
    schemeArray.push(`const { DataTypes } = require('sequelize');\n`);

    // Create migration function
    schemeArray.push(`module.exports = {\n`);
    schemeArray.push(tab(1) + `async up(queryInterface, Sequelize) {\n`);

    // Create tables
    for (let table of orderedTables) {
        let columns: string[] = [];
        let foreignKeys: ForeignKey[] = [];

        // Define columns
        for (let col of table.columns) {

            let dataType = "STRING"; // Default type
            let options: string[] = [];

            // Map PostgreSQL types to Sequelize types
            switch (col.dataType) {
                // serial types are the postgres shorthand for an auto incrementing integer
                case "serial":
                    dataType = "INTEGER";
                    break;
                case "smallserial":
                    dataType = "SMALLINT";
                    break;
                case "bigserial":
                    dataType = "BIGINT";
                    break;
                case "smallint":
                    dataType = "SMALLINT";
                    break;
                case "integer":
                    dataType = "INTEGER";
                    break;
                case "bigint":
                    dataType = "BIGINT";
                    break;
                case "boolean":
                    dataType = "BOOLEAN";
                    break;
                case "date":
                    dataType = "DATEONLY";
                    break;
                case "timestamp":
                case "timestamp with time zone":
                case "timestamptz":
                    dataType = "DATE";
                    break;
                case "text":
                    dataType = "TEXT";
                    break;
                case "json":
                case "jsonb":
                    dataType = "JSON";
                    break;
                case "uuid":
                    dataType = "UUID";
                    break;
                case "varchar":
                case "char":
                case "character varying":
                    dataType = "STRING";
                    break;
                case "numeric":
                case "decimal":
                    dataType = "DECIMAL";
                    break;
                case "double precision":
                    dataType = "DOUBLE";
                    break;
                case "real":
                    dataType = "FLOAT";
                    break;
            }

            // Add column options
            if (col.isPrimaryKey) {
                options.push("primaryKey: true");
                // serial / integer primary keys auto increment
                if (isIntegerLikeType(col.dataType)) {
                    options.push("autoIncrement: true");
                }
            }
            if (col.notNull) {
                options.push("allowNull: false");
            }
            if (col.unique) {
                options.push("unique: true");
            }

            // Each option is a sibling property of `type`, never a nested object:
            // `type: Sequelize.INTEGER, { primaryKey: true }` is a syntax error
            const optionStr = options.map(option => `,\n` + tab(3) + option).join("");
            columns.push(tab(2) + `${col.name}: {\n`
                + tab(3) + `type: Sequelize.${dataType}${optionStr}\n`
                + tab(2) + `}`);

            // Store foreign key information for later
            if (col.foreignTo) {
                foreignKeys.push({
                    column: col.name,
                    references: {
                        table: col.foreignTo.name,
                        field: col.foreignTo.column
                    }
                });
            }
        }

        // Create table
        schemeArray.push(tab(2) + `await queryInterface.createTable('${table.name}', {`);
        schemeArray.push(columns.join(",\n"));
        schemeArray.push(tab(2) + `});\n`);

        // Defer foreign keys until every table exists
        for (const fk of foreignKeys) {
            pendingConstraints.push({ tableName: table.name, fk });
        }
    }

    // Add foreign keys
    for (const { tableName, fk } of pendingConstraints) {
        schemeArray.push(tab(2) + `await queryInterface.addConstraint('${tableName}', {`);
        schemeArray.push(tab(3) + `fields: ['${fk.column}'],`);
        schemeArray.push(tab(3) + `type: 'foreign key',`);
        schemeArray.push(tab(3) + `name: '${tableName}_${fk.column}_fkey',`);
        schemeArray.push(tab(3) + `references: {`);
        schemeArray.push(tab(4) + `table: '${fk.references.table}',`);
        schemeArray.push(tab(4) + `field: '${fk.references.field}'`);
        schemeArray.push(tab(3) + `},`);
        schemeArray.push(tab(3) + `onDelete: 'NO ACTION',`);
        schemeArray.push(tab(3) + `onUpdate: 'NO ACTION'`);
        schemeArray.push(tab(2) + `});\n`);
    }

    // Add down migration
    schemeArray.push(tab(1) + `},\n\n`);
    schemeArray.push(tab(1) + `async down(queryInterface, Sequelize) {\n`);
    
    // Drop tables in reverse creation order to handle foreign key constraints
    for (let i = orderedTables.length - 1; i >= 0; i--) {
        const table = orderedTables[i];
        schemeArray.push(tab(2) + `await queryInterface.dropTable('${table.name}');\n`);
    }

    schemeArray.push(tab(1) + `}\n`);
    schemeArray.push(`};`);
    return schemeArray.join("\n");
} 