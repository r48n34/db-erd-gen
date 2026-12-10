import { describe, expect, test } from 'vitest'
import type { Table } from '../../src/interface/inputData'
import { isValidIdentifier, toIdentifier, toPascalIdentifier, toPropertyKey } from '../../src/utilis/identifierUtils'
import { tableDataToTsTypeScheme } from '../../src/utilis/dataBase/tableDataToTsType'
import { tableDataToZodTypeScheme } from '../../src/utilis/dataBase/tableDataToZodType'
import { tableDataToYupTypeScheme } from '../../src/utilis/dataBase/tableDataToYupType'
import { tableDataToValibotTypeScheme } from '../../src/utilis/dataBase/tableDataToValibotType'
import { tableDataToDrizzleScheme } from '../../src/utilis/dataBase/tableDataToDrizzle'
import { tableDataToPrismaScheme } from '../../src/utilis/dataBase/tableDataToPrisma'

// Postgres accepts these as identifiers, JS / TS does not. Every generator used
// to interpolate them verbatim and produced output that could not be parsed.
const weirdTable: Table = {
	name: 'my-table',
	columns: [
		{ name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: true },
		{ name: 'user-id', dataType: 'integer', isPrimaryKey: false, notNull: false },
		{ name: 'class', dataType: 'varchar', isPrimaryKey: false, notNull: false },
		{ name: '2fa', dataType: 'text', isPrimaryKey: false, notNull: false },
		{
			name: 'parent_id',
			dataType: 'integer',
			isPrimaryKey: false,
			notNull: false,
			foreignTo: { name: 'my-table', column: 'id' },
		},
	],
}

describe('identifierUtils', () => {
	test('recognises bare identifiers', () => {
		expect(isValidIdentifier('user_id')).toBe(true)
		expect(isValidIdentifier('_2fa')).toBe(true)
		expect(isValidIdentifier('$scope')).toBe(true)
		expect(isValidIdentifier('my-table')).toBe(false)
		expect(isValidIdentifier('2fa')).toBe(false)
		expect(isValidIdentifier('name with space')).toBe(false)
	})

	test('sanitises illegal characters', () => {
		expect(toIdentifier('my-table')).toBe('my_table')
		expect(toIdentifier('name with space')).toBe('name_with_space')
		expect(toIdentifier('2fa')).toBe('_2fa')
		expect(toIdentifier('')).toBe('_')
	})

	test('produces a PascalCase identifier', () => {
		expect(toPascalIdentifier('my-table')).toBe('My_table')
		expect(toPascalIdentifier('users')).toBe('Users')
	})

	test('only quotes property keys that need it', () => {
		expect(toPropertyKey('user_id')).toBe('user_id')
		expect(toPropertyKey('user-id')).toBe('"user-id"')
		expect(toPropertyKey('2fa')).toBe('"2fa"')
	})
})

describe('generated code stays parsable for awkward names', () => {
	test('type and validation helpers quote non identifier keys', () => {
		const outputs: Record<string, string> = {
			tsType: tableDataToTsTypeScheme([weirdTable]),
			zod: tableDataToZodTypeScheme([weirdTable]),
			yup: tableDataToYupTypeScheme([weirdTable]),
			valibot: tableDataToValibotTypeScheme([weirdTable]),
		}

		for (const [name, output] of Object.entries(outputs)) {
			expect(output, name).toContain('"user-id"')
			expect(output, name).toContain('"2fa"')
			// the reserved word is legal as a bare key
			expect(output, name).toContain('class')
			expect(output, name).not.toMatch(/=>?\)?\s*My-table/)
		}
	})

	test('the emitted type aliases are valid identifiers', () => {
		const output = tableDataToTsTypeScheme([weirdTable])

		expect(output).toContain('export type My_table = {')
		expect(output).not.toContain('My-table')
	})

	test('drizzle emits identifiers instead of raw names', () => {
		const output = tableDataToDrizzleScheme([weirdTable])

		// the real database name is preserved in the table call
		expect(output).toContain('pgTable("my-table"')
		expect(output).toContain('user_id: integer()')
		expect(output).toContain('_2fa: text()')
		// a self reference must point at the sanitised table identifier
		expect(output).toContain('references(() => my_table.id)')
		expect(output).not.toContain('my-table:')
	})

	test('prisma model and field names contain no illegal characters', () => {
		const output = tableDataToPrismaScheme([weirdTable])

		expect(output).toContain('model My_table {')
		expect(output).toContain('user_id Int?')
		expect(output).toContain('_2fa String?')
		expect(output).not.toContain('user-id Int')
	})

	test('an ordinary scheme is untouched by the sanitising', () => {
		const normal: Table = {
			name: 'users',
			columns: [
				{ name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: true },
				{ name: 'email', dataType: 'varchar', isPrimaryKey: false, notNull: true },
			],
		}

		expect(tableDataToTsTypeScheme([normal])).toContain('email: string;')
		expect(tableDataToDrizzleScheme([normal])).toContain('export const users = pgTable("users"')
		expect(tableDataToPrismaScheme([normal])).toContain('model Users {')
	})
})
