import { expect, test, describe } from 'vitest'
import {
    RELATIONSHIP,
    foreignToObjScheme,
    tablePositionScheme,
    tableDataScheme,
    jsonImportScheme,
} from "../../src/interface/inputData"

const validColumn = {
    name: 'id',
    dataType: 'serial',
    isPrimaryKey: true,
    notNull: false,
}

const validTable = {
    name: 'users',
    columns: [validColumn],
}

describe('RELATIONSHIP', () => {
    test('lists the supported relationship types', () => {
        expect(RELATIONSHIP).toEqual(['one-to-one', 'one-to-many', 'many-to-one', 'many-to-many'])
    })
})

describe('foreignToObjScheme', () => {
    test('accepts a name and a column', () => {
        expect(foreignToObjScheme.parse({ name: 'users', column: 'id' })).toEqual({
            name: 'users',
            column: 'id',
        })
    })

    test('rejects a missing column', () => {
        expect(() => foreignToObjScheme.parse({ name: 'users' })).toThrow()
    })
})

describe('tablePositionScheme', () => {
    test('accepts numeric coordinates', () => {
        expect(tablePositionScheme.parse({ x: 1, y: -2.5 })).toEqual({ x: 1, y: -2.5 })
    })

    test('rejects non numeric coordinates', () => {
        expect(() => tablePositionScheme.parse({ x: '1', y: 2 })).toThrow()
        expect(() => tablePositionScheme.parse({ x: 1 })).toThrow()
    })
})

describe('tableDataScheme', () => {
    test('accepts a minimal table', () => {
        expect(tableDataScheme.parse(validTable)).toEqual(validTable)
    })

    test('accepts the optional fields', () => {
        const table = {
            name: 'posts',
            columns: [
                {
                    ...validColumn,
                    id: 'uuid-1',
                    unique: true,
                    foreignTo: { name: 'users', column: 'id' },
                    relationship: 'many-to-one',
                },
            ],
            position: { x: 10, y: 20 },
        }

        expect(tableDataScheme.parse(table)).toEqual(table)
    })

    test('rejects a table without a name', () => {
        expect(() => tableDataScheme.parse({ columns: [validColumn] })).toThrow()
    })

    test('rejects a table without columns', () => {
        expect(() => tableDataScheme.parse({ name: 'users' })).toThrow()
    })

    test('rejects a column without dataType', () => {
        expect(() => tableDataScheme.parse({
            name: 'users',
            columns: [{ name: 'id', isPrimaryKey: true, notNull: false }],
        })).toThrow()
    })

    test('rejects a non boolean isPrimaryKey', () => {
        expect(() => tableDataScheme.parse({
            name: 'users',
            columns: [{ ...validColumn, isPrimaryKey: 'yes' }],
        })).toThrow()
    })

    test('rejects an unknown relationship', () => {
        expect(() => tableDataScheme.parse({
            name: 'users',
            columns: [{ ...validColumn, relationship: 'some-to-some' }],
        })).toThrow()
    })

    test('rejects an invalid position', () => {
        expect(() => tableDataScheme.parse({ ...validTable, position: { x: 1 } })).toThrow()
    })
})

describe('jsonImportScheme', () => {
    test('parses a list of tables', () => {
        expect(jsonImportScheme.parse([validTable])).toEqual([validTable])
    })

    test('parses an empty list', () => {
        expect(jsonImportScheme.parse([])).toEqual([])
    })

    test('rejects a single table object', () => {
        expect(() => jsonImportScheme.parse(validTable)).toThrow()
    })

    test('rejects a list with an invalid table', () => {
        expect(() => jsonImportScheme.parse([validTable, { name: 'broken' }])).toThrow()
    })

    test('rejects a duplicated table name', () => {
        // A table name doubles as the canvas node id, and the generators keep
        // only the first table of a name, so a silent duplicate loses data
        const other = { ...validTable, columns: [{ ...validColumn, name: 'email' }] }

        expect(() => jsonImportScheme.parse([validTable, other])).toThrow(/Duplicated table name: users/)
    })

    test('rejects a duplicated column name inside one table', () => {
        expect(() => jsonImportScheme.parse([
            { name: 'users', columns: [validColumn, { ...validColumn, dataType: 'text' }] },
        ])).toThrow(/Duplicated column name in table users: id/)
    })

    test('accepts the same column name in different tables', () => {
        const second = {
            name: 'posts',
            columns: [{ ...validColumn, dataType: 'integer' }],
        }

        expect(jsonImportScheme.parse([validTable, second])).toHaveLength(2)
    })

    test('reports the offending path', () => {
        const result = jsonImportScheme.safeParse([
            validTable,
            { name: 'users', columns: [validColumn] },
            { name: 'posts', columns: [validColumn, { ...validColumn, dataType: 'text' }] },
        ])

        expect(result.success).toBe(false)

        const paths = result.error!.issues.map(v => v.path.join('.'))

        expect(paths).toContain('1.name')
        expect(paths).toContain('2.columns.1.name')
    })
})
