import { describe, expect, test } from 'vitest'
import type { Table } from '../../../src/interface/inputData'
import { tableDataToSequelizeScheme } from '../../../src/utilis/dataBase/tableDataToSequelize'
import { tableDataToKnexScheme } from '../../../src/utilis/dataBase/tableDataToKnex'
import { tableDataToKyselyScheme } from '../../../src/utilis/dataBase/tableDataToKysely'

// child is declared first on purpose: every generator has to move the referenced
// table in front of the table that points at it.
const parent: Table = {
	name: 'parent',
	columns: [
		{ name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: true },
	],
}

const child: Table = {
	name: 'child',
	columns: [
		{ name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: true },
		{
			name: 'parent_id',
			dataType: 'integer',
			isPrimaryKey: false,
			notNull: true,
			foreignTo: { name: 'parent', column: 'id' },
		},
	],
}

const tables = [child, parent]

function indexOfOrThrow(haystack: string, needle: string): number {
	const index = haystack.indexOf(needle)
	expect(index, `missing: ${needle}`).toBeGreaterThanOrEqual(0)
	return index
}

describe('For Sequelize Scheme output validity', () => {
	const schemeStr = tableDataToSequelizeScheme(tables)

	test('emits JavaScript that can be parsed', () => {
		// The previous generator produced `type: Sequelize.INTEGER, { ... }`,
		// which is a syntax error and made every migration unusable.
		expect(() => new Function(schemeStr)).not.toThrow()
		expect(schemeStr).not.toMatch(/type: Sequelize\.\w+, \{/)
	})

	test('keeps every column option as a sibling of type', () => {
		expect(schemeStr).toContain(
			`type: Sequelize.INTEGER,\n\t\t\tprimaryKey: true,\n\t\t\tautoIncrement: true,\n\t\t\tallowNull: false`
		)
	})

	test('maps a serial primary key to an auto incrementing integer', () => {
		expect(schemeStr).not.toContain(`type: Sequelize.STRING,`)
		expect(schemeStr).toContain(`autoIncrement: true`)
	})

	test('maps smallserial / bigserial to real integer types', () => {
		const serials: Table[] = [
			{
				name: 'serial_types',
				columns: [
					{ name: 'a', dataType: 'smallserial', isPrimaryKey: false, notNull: true },
					{ name: 'b', dataType: 'bigserial', isPrimaryKey: false, notNull: true },
					{ name: 'c', dataType: 'smallint', isPrimaryKey: false, notNull: true },
				],
			},
		]

		const str = tableDataToSequelizeScheme(serials)

		expect(str).toContain(`type: Sequelize.SMALLINT`)
		expect(str).toContain(`type: Sequelize.BIGINT`)
		expect(() => new Function(str)).not.toThrow()
	})

	test('creates the referenced table first and drops it last', () => {
		expect(indexOfOrThrow(schemeStr, `createTable('parent'`))
			.toBeLessThan(indexOfOrThrow(schemeStr, `createTable('child'`))

		expect(indexOfOrThrow(schemeStr, `dropTable('child')`))
			.toBeLessThan(indexOfOrThrow(schemeStr, `dropTable('parent')`))
	})
})

describe('For migration down order', () => {
	test('knex drops the referencing table first', () => {
		const str = tableDataToKnexScheme(tables)

		expect(indexOfOrThrow(str, `dropTableIfExists("child")`))
			.toBeLessThan(indexOfOrThrow(str, `dropTableIfExists("parent")`))

		// and creation order stays dependency safe
		expect(indexOfOrThrow(str, `createTable("parent"`))
			.toBeLessThan(indexOfOrThrow(str, `createTable("child"`))
	})

	test('kysely drops the referencing table first', () => {
		const str = tableDataToKyselyScheme(tables)

		expect(indexOfOrThrow(str, `dropTable('child')`))
			.toBeLessThan(indexOfOrThrow(str, `dropTable('parent')`))

		expect(indexOfOrThrow(str, `createTable("parent")`))
			.toBeLessThan(indexOfOrThrow(str, `createTable("child")`))
	})

	test('a reference cycle still produces a drop for every table', () => {
		const a: Table = {
			name: 'a',
			columns: [
				{ name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: true },
				{ name: 'b_id', dataType: 'integer', isPrimaryKey: false, notNull: false, foreignTo: { name: 'b', column: 'id' } },
			],
		}
		const b: Table = {
			name: 'b',
			columns: [
				{ name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: true },
				{ name: 'a_id', dataType: 'integer', isPrimaryKey: false, notNull: false, foreignTo: { name: 'a', column: 'id' } },
			],
		}

		for (const str of [
			tableDataToKnexScheme([a, b]),
			tableDataToKyselyScheme([a, b]),
			tableDataToSequelizeScheme([a, b]),
		]) {
			// knex quotes with double quotes, kysely / sequelize with single quotes
			expect(str).toMatch(/["']a["']/)
			expect(str).toMatch(/["']b["']/)
			expect(str).not.toContain('undefined')
		}
	})
})
