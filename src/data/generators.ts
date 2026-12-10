import { Table } from "../interface/inputData";

import { tableDataToTsTypeScheme } from "../utilis/dataBase/tableDataToTsType";
import { tableDataToZodTypeScheme } from "../utilis/dataBase/tableDataToZodType";
import { tableDataToYupTypeScheme } from "../utilis/dataBase/tableDataToYupType";
import { tableDataToValibotTypeScheme } from "../utilis/dataBase/tableDataToValibotType";
import { tableDataToPostgresScheme } from "../utilis/dataBase/tableDataToPostgres";
import { tableDataToMySQLScheme } from "../utilis/dataBase/tableDataToMySQL";
import { tableDataToSQLiteScheme } from "../utilis/dataBase/tableDataToSQLite";
import { tableDataToKnexScheme } from "../utilis/dataBase/tableDataToKnex";
import { tableDataToKyselyScheme, tableDataToKyselyTypescriptScheme } from "../utilis/dataBase/tableDataToKysely";
import { tableDataToPrismaScheme } from "../utilis/dataBase/tableDataToPrisma";
import { tableDataToDrizzleScheme } from "../utilis/dataBase/tableDataToDrizzle";
import { tableDataToSequelizeScheme } from "../utilis/dataBase/tableDataToSequelize";

/**
 * Single registry of everything the app can generate.
 *
 * The Generate menu, the command palette and the shortcuts documentation all
 * read from here, so adding a target means adding one entry instead of editing
 * two 400-line menus that had to be kept in sync by hand.
 */
export type GeneratorType = "postgresql" | "mySQL" | "sqlite" | "";

export type SchemeFunc = (tables: Table[], types?: GeneratorType) => string;

/** Replaced with the download timestamp, so repeated exports never collide. */
export const TIMESTAMP_TOKEN = "{timestamp}";

export interface GeneratorFile {
    /** Tab label inside the generated-code modal */
    tabTitle: string
    language: string
    /** Static file name, or one containing `TIMESTAMP_TOKEN` */
    filename: string
    types?: GeneratorType
    schemeFunc: SchemeFunc
}

export interface GeneratorItem {
    id: string
    /** Label of the menu entry that opens the code modal */
    label: string
    keywords?: string[]
    files: GeneratorFile[]
}

export type GeneratorIcon = "typescript" | "database" | "knex" | "kysely" | "prisma" | "drizzle";

export interface GeneratorGroup {
    id: string
    label: string
    icon: GeneratorIcon
    items: GeneratorItem[]
}

const typescriptItems: GeneratorItem[] = [
    {
        id: "ts-types",
        label: "Typescript Type",
        keywords: ["ts", "types"],
        files: [{ tabTitle: "Typescript Type", language: "ts", filename: "types.ts", schemeFunc: tableDataToTsTypeScheme }],
    },
    {
        id: "zod",
        label: "Zod Scheme",
        keywords: ["validation", "schema"],
        files: [{ tabTitle: "Zod Scheme", language: "ts", filename: "zodScheme.ts", schemeFunc: tableDataToZodTypeScheme }],
    },
    {
        id: "yup",
        label: "Yup Scheme",
        keywords: ["validation", "schema"],
        files: [{ tabTitle: "Yup Scheme", language: "ts", filename: "yupScheme.ts", schemeFunc: tableDataToYupTypeScheme }],
    },
    {
        id: "valibot",
        label: "Valibot Scheme",
        keywords: ["validation", "schema"],
        files: [{ tabTitle: "Valibot Scheme", language: "ts", filename: "valibotScheme.ts", schemeFunc: tableDataToValibotTypeScheme }],
    },
];

const rawDatabaseItems: GeneratorItem[] = [
    {
        id: "postgres",
        label: "Postgres",
        keywords: ["sql", "psql", "postgresql"],
        files: [{ tabTitle: "Postgres", language: "sql", filename: "tables.sql", schemeFunc: tableDataToPostgresScheme }],
    },
    {
        id: "mysql",
        label: "MySQL",
        keywords: ["sql", "mariadb"],
        files: [{ tabTitle: "mySQL", language: "sql", filename: "mySqlTables.sql", schemeFunc: tableDataToMySQLScheme }],
    },
    {
        id: "sqlite",
        label: "SQLite",
        keywords: ["sql"],
        files: [{ tabTitle: "SQLite", language: "sql", filename: `${TIMESTAMP_TOKEN}_migrations.db`, schemeFunc: tableDataToSQLiteScheme }],
    },
];

const knexItems: GeneratorItem[] = [
    {
        id: "knex",
        label: "knex migrations",
        keywords: ["migration"],
        files: [{ tabTitle: "knex", language: "ts", filename: `${TIMESTAMP_TOKEN}_migrations.ts`, schemeFunc: tableDataToKnexScheme }],
    },
];

function kyselyItem(id: string, label: string, types: GeneratorType, tabTitle: string, keywords: string[]): GeneratorItem {
    return {
        id,
        label,
        keywords,
        files: [
            { tabTitle, language: "ts", filename: `${TIMESTAMP_TOKEN}_migrations.ts`, types, schemeFunc: tableDataToKyselyScheme },
            { tabTitle: "Kysely Types", language: "ts", filename: "types.ts", schemeFunc: tableDataToKyselyTypescriptScheme },
        ],
    };
}

const kyselyItems: GeneratorItem[] = [
    kyselyItem("kysely-postgres", "Kysely Postgres", "postgresql", "postgresql", ["psql", "migration"]),
    kyselyItem("kysely-mysql", "Kysely MySQL", "mySQL", "MYSQL", ["migration"]),
    kyselyItem("kysely-sqlite", "Kysely SQLite", "sqlite", "sqlite", ["migration"]),
];

const prismaItems: GeneratorItem[] = [
    {
        id: "prisma",
        label: "Prisma Scheme",
        keywords: ["schema", "orm"],
        files: [
            { tabTitle: "PostgreSQL", language: "ts", filename: `${TIMESTAMP_TOKEN}_schema_psql.prisma`, types: "postgresql", schemeFunc: tableDataToPrismaScheme },
            { tabTitle: "MySQL", language: "ts", filename: `${TIMESTAMP_TOKEN}_schema_mysql.prisma`, types: "mySQL", schemeFunc: tableDataToPrismaScheme },
            { tabTitle: "Default others", language: "ts", filename: `${TIMESTAMP_TOKEN}_schema.prisma`, types: "sqlite", schemeFunc: tableDataToPrismaScheme },
        ],
    },
];

const drizzleItems: GeneratorItem[] = [
    {
        id: "drizzle",
        label: "Drizzle Scheme",
        keywords: ["orm", "schema"],
        files: [
            { tabTitle: "PostgreSQL", language: "ts", filename: `${TIMESTAMP_TOKEN}_schema_pg.ts`, types: "postgresql", schemeFunc: tableDataToDrizzleScheme },
            { tabTitle: "MySQL", language: "ts", filename: `${TIMESTAMP_TOKEN}_schema_sql.ts`, types: "mySQL", schemeFunc: tableDataToDrizzleScheme },
            { tabTitle: "Sqlite", language: "ts", filename: `${TIMESTAMP_TOKEN}_schema_sqlite.ts`, types: "sqlite", schemeFunc: tableDataToDrizzleScheme },
        ],
    },
];

const sequelizeItems: GeneratorItem[] = [
    {
        id: "sequelize",
        label: "Sequelize Scheme",
        keywords: ["orm", "schema"],
        files: [
            { tabTitle: "PostgreSQL", language: "js", filename: `${TIMESTAMP_TOKEN}_schema_pg.js`, types: "postgresql", schemeFunc: tableDataToSequelizeScheme },
            { tabTitle: "MySQL", language: "js", filename: `${TIMESTAMP_TOKEN}_schema_mysql.js`, types: "mySQL", schemeFunc: tableDataToSequelizeScheme },
            { tabTitle: "Sqlite", language: "js", filename: `${TIMESTAMP_TOKEN}_schema_sqlite.js`, types: "sqlite", schemeFunc: tableDataToSequelizeScheme },
        ],
    },
];

export const generatorGroups: GeneratorGroup[] = [
    { id: "typescript", label: "Typescript", icon: "typescript", items: typescriptItems },
    { id: "raw", label: "Raw Databases", icon: "database", items: rawDatabaseItems },
    { id: "knex", label: "Knex", icon: "knex", items: knexItems },
    { id: "kysely", label: "Kysely", icon: "kysely", items: kyselyItems },
    { id: "prisma", label: "Prisma", icon: "prisma", items: prismaItems },
    { id: "drizzle", label: "Drizzle ORM", icon: "drizzle", items: drizzleItems },
    { id: "sequelize", label: "Sequelize ORM", icon: "database", items: sequelizeItems },
];

/** Every generator item, in menu order. */
export const generatorItems: GeneratorItem[] = generatorGroups.flatMap(group => group.items);

export function findGeneratorItem(id: string): GeneratorItem | undefined {
    return generatorItems.find(item => item.id === id);
}

/** Replaces the timestamp token so two exports in one session never collide. */
export function resolveFileName(filename: string, now: number = Date.now()): string {
    return filename.split(TIMESTAMP_TOKEN).join(String(now));
}
