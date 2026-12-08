import { PostgresTypeArray, postgresTypeArray } from "../../data/database/postgresType";
import { Table } from "../../interface/inputData";

/**
 * Look up a postgres type entry by its `value`.
 * Returns `undefined` when the type is unknown (for example when a JSON
 * schema was imported with a type that is not part of `postgresTypeArray`).
 */
// Built once: every generator looks a type up for every column, and a linear
// scan over the whole table made that the hottest allocation-free path.
const postgresTypeIndex: Map<string, PostgresTypeArray> = new Map(
    postgresTypeArray.map(v => [v.value, v])
);

export function findPostgresType(dataType: string): PostgresTypeArray | undefined {
    return postgresTypeIndex.get(dataType);
}

/**
 * A safe stand-in for an unknown type so that every generator keeps
 * producing syntactically valid output instead of throwing
 * `Cannot read properties of undefined`.
 */
const fallbackTypeCache = new Map<string, PostgresTypeArray>();

export function fallbackPostgresType(dataType: string): PostgresTypeArray {
    const cached = fallbackTypeCache.get(dataType);
    if (cached) {
        return cached;
    }

    const fallback = buildFallbackPostgresType(dataType);
    fallbackTypeCache.set(dataType, fallback);

    return fallback;
}

function buildFallbackPostgresType(dataType: string): PostgresTypeArray {
    return {
        label: dataType,
        value: dataType,
        group: "unknown",
        tsTypes: "string",
        knexKey: {
            key: "specificType",
            specificTypeName: dataType
        },
        sqLiteKey: {
            key: "TEXT"
        },
        mySQLKey: {
            key: "TEXT"
        },
        prismaKey: {
            key: `Unsupported("${dataType}")`,
            nativeAttribute: {
                psql: null,
                mySQL: null
            }
        },
        drizzleKey: {
            psql: "text()",
            mySQL: "text()",
            sqlite: "text()"
        }
    };
}

/**
 * Same as `findPostgresType` but never returns `undefined`.
 */
export function getPostgresType(dataType: string): PostgresTypeArray {
    return findPostgresType(dataType) ?? fallbackPostgresType(dataType);
}

/**
 * Postgres types that behave like an auto incrementing integer, used to decide
 * whether a primary key can safely be emitted as an identity / auto increment
 * column.
 */
export const INTEGER_LIKE_TYPES = [
    "smallint",
    "integer",
    "bigint",
    "smallserial",
    "serial",
    "bigserial"
];

const INTEGER_LIKE_TYPE_SET = new Set<string>(INTEGER_LIKE_TYPES);

export function isIntegerLikeType(dataType: string): boolean {
    return INTEGER_LIKE_TYPE_SET.has(dataType);
}

/**
 * Order tables so that a table is always emitted after the tables it
 * references. Without this, `CREATE TABLE` / `references()` statements that
 * point at a table declared later in the file fail at runtime.
 *
 * The sort is stable (tables without dependencies keep their relative order)
 * and tolerates reference cycles by keeping the original order for the
 * members of the cycle.
 */
export function sortTablesByDependency(tables: Table[]): Table[] {
    const byName = new Map<string, Table>();
    for (const table of tables) {
        if (!byName.has(table.name)) {
            byName.set(table.name, table);
        }
    }

    const done = new Set<string>();
    const visiting = new Set<string>();
    const sorted: Table[] = [];

    const visit = (table: Table) => {
        if (done.has(table.name) || visiting.has(table.name)) {
            return;
        }

        visiting.add(table.name);

        for (const column of table.columns) {
            const targetName = column.foreignTo?.name;
            if (!targetName || targetName === table.name) {
                continue;
            }
            const target = byName.get(targetName);
            if (target) {
                visit(target);
            }
        }

        visiting.delete(table.name);
        done.add(table.name);
        sorted.push(table);
    };

    for (const table of tables) {
        visit(table);
    }

    return sorted;
}
