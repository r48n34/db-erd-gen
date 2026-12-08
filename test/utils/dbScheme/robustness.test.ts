import { describe, expect, test } from 'vitest'
import type { Table } from '../../../src/interface/inputData'
import { tableDataToKnexScheme } from '../../../src/utilis/dataBase/tableDataToKnex'
import { tableDataToSQLiteScheme } from '../../../src/utilis/dataBase/tableDataToSQLite'
import { tableDataToPostgresScheme } from '../../../src/utilis/dataBase/tableDataToPostgres'
import { tableDataToSequelizeScheme } from '../../../src/utilis/dataBase/tableDataToSequelize'
import { tableDataToTsTypeScheme } from '../../../src/utilis/dataBase/tableDataToTsType'
import { tableDataToZodTypeScheme } from '../../../src/utilis/dataBase/tableDataToZodType'
import { tableDataToYupTypeScheme } from '../../../src/utilis/dataBase/tableDataToYupType'
import { tableDataToValibotTypeScheme } from '../../../src/utilis/dataBase/tableDataToValibotType'

const oddTable: Table = {
    name: 'odd',
    columns: [
        { name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: true },
        { name: 'weird', dataType: 'not_a_real_type', isPrimaryKey: false, notNull: true },
        { name: 'lsn', dataType: 'pg_lsn', isPrimaryKey: false, notNull: false },
        { name: 'blob', dataType: 'bytea', isPrimaryKey: false, notNull: false },
    ],
}

const child: Table = {
    name: 'child',
    columns: [
        { name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: true },
        { name: 'parent_id', dataType: 'integer', isPrimaryKey: false, notNull: true, foreignTo: { name: 'parent', column: 'id' } },
    ],
}

const parent: Table = {
    name: 'parent',
    columns: [{ name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: true }],
}

const pkTable: Table = {
    name: 'users',
    columns: [
        { name: 'user_id', dataType: 'uuid', isPrimaryKey: true, notNull: true },
        { name: 'email', dataType: 'varchar', isPrimaryKey: false, notNull: true, unique: true },
    ],
}

describe('an unknown data type never crashes a generator', () => {
    test('knex', () => {
        expect(() => tableDataToKnexScheme([oddTable])).not.toThrow()

        const str = tableDataToKnexScheme([oddTable])

        expect(str).toContain(`table.specificType("weird", "not_a_real_type")`)
        expect(str).not.toContain(`"undefined"`)
        // bytea has no specificTypeName, the raw type must be used
        expect(str).toContain(`table.specificType("blob", "bytea")`)
    })

    test('sqlite', () => {
        expect(() => tableDataToSQLiteScheme([oddTable])).not.toThrow()

        const str = tableDataToSQLiteScheme([oddTable])

        expect(str).toContain(`weird TEXT`)
        expect(str).toContain(`lsn TEXT`)
        expect(str).not.toContain(` null`)
    })

    test('postgres', () => {
        expect(() => tableDataToPostgresScheme([oddTable])).not.toThrow()
        expect(tableDataToPostgresScheme([oddTable])).toContain(`weird not_a_real_type`)
    })

    test('sequelize', () => {
        expect(() => tableDataToSequelizeScheme([oddTable], 'postgresql')).not.toThrow()
        expect(tableDataToSequelizeScheme([oddTable], 'postgresql')).toContain(`createTable('odd'`)
    })

    test('typescript / zod / yup / valibot', () => {
        expect(() => tableDataToTsTypeScheme([oddTable])).not.toThrow()
        expect(tableDataToTsTypeScheme([oddTable])).toContain(`string`)

        expect(() => tableDataToZodTypeScheme([oddTable])).not.toThrow()
        expect(tableDataToZodTypeScheme([oddTable])).toContain(`string`)

        expect(() => tableDataToYupTypeScheme([oddTable])).not.toThrow()
        expect(tableDataToYupTypeScheme([oddTable])).toContain(`string`)

        expect(() => tableDataToValibotTypeScheme([oddTable])).not.toThrow()
        expect(tableDataToValibotTypeScheme([oddTable])).toContain(`string`)
    })
})

describe('a primary key that is not a serial id keeps its declared type', () => {
    test('knex marks it with .primary() instead of increments()', () => {
        const str = tableDataToKnexScheme([pkTable])

        expect(str).not.toContain(`table.increments()`)
        expect(str).toContain(`.primary()`)
    })

    test('sqlite and postgres emit a PRIMARY KEY clause', () => {
        expect(tableDataToSQLiteScheme([pkTable])).toContain(`PRIMARY KEY`)
        expect(tableDataToPostgresScheme([pkTable])).toContain(`primary key`)
    })
})

describe('referenced tables are created first', () => {
    const order = (str: string, marker: (name: string) => string) =>
        str.indexOf(marker('parent')) < str.indexOf(marker('child'))

    test('knex', () => {
        expect(order(tableDataToKnexScheme([child, parent]), n => `createTable("${n}"`)).toBe(true)
    })

    test('sqlite', () => {
        expect(order(tableDataToSQLiteScheme([child, parent]), n => `CREATE TABLE ${n} (`)).toBe(true)
    })

    test('postgres', () => {
        expect(order(tableDataToPostgresScheme([child, parent]), n => `CREATE TABLE ${n} (`)).toBe(true)
    })

    test('sequelize', () => {
        const str = tableDataToSequelizeScheme([child, parent], 'postgresql')

        expect(order(str, n => `createTable('${n}'`)).toBe(true)
        // the foreign key constraint may only be added once every table exists
        expect(str.indexOf(`addConstraint`)).toBeGreaterThan(str.lastIndexOf(`createTable(`))
    })
})
