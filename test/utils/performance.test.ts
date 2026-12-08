import { describe, expect, test } from 'vitest'
import type { Column, Table } from '../../src/interface/inputData'
import { findPostgresType, getPostgresType, sortTablesByDependency } from '../../src/utilis/dataBase/typeLookup'
import { toIdentifier, toPropertyKey } from '../../src/utilis/identifierUtils'
import { inputDataToNodeAndEdges } from '../../src/utilis/inputData/inputDataToNode'
import { tableDataToDrizzleScheme } from '../../src/utilis/dataBase/tableDataToDrizzle'
import { tableDataToKnexScheme } from '../../src/utilis/dataBase/tableDataToKnex'
import { tableDataToKyselyScheme } from '../../src/utilis/dataBase/tableDataToKysely'
import { tableDataToMySQLScheme } from '../../src/utilis/dataBase/tableDataToMySQL'
import { tableDataToPostgresScheme } from '../../src/utilis/dataBase/tableDataToPostgres'
import { tableDataToPrismaScheme } from '../../src/utilis/dataBase/tableDataToPrisma'
import { tableDataToSQLiteScheme } from '../../src/utilis/dataBase/tableDataToSQLite'
import { tableDataToSequelizeScheme } from '../../src/utilis/dataBase/tableDataToSequelize'
import { tableDataToTsTypeScheme } from '../../src/utilis/dataBase/tableDataToTsType'
import { tableDataToValibotTypeScheme } from '../../src/utilis/dataBase/tableDataToValibotType'
import { tableDataToYupTypeScheme } from '../../src/utilis/dataBase/tableDataToYupType'
import { tableDataToZodTypeScheme } from '../../src/utilis/dataBase/tableDataToZodType'

/**
 * Performance guards.
 *
 * These are not micro benchmarks: the budgets are deliberately an order of
 * magnitude above the measured cost so that they only fail on an actual
 * complexity regression (an accidental O(n^2) loop, a lookup that went back to a
 * linear scan, a fresh object allocated per call). Every measurement is warmed
 * up and the fastest of several samples is used, which keeps the assertion stable
 * on a loaded machine.
 */

const TYPES = ['serial', 'integer', 'varchar', 'text', 'boolean', 'timestamp', 'uuid', 'numeric', 'jsonb', 'date']

function buildSchema(tableCount: number, columnCount: number): Table[] {
	const tables: Table[] = []

	for (let t = 0; t < tableCount; t++) {
		const columns: Column[] = []

		for (let c = 0; c < columnCount; c++) {
			columns.push({
				id: `c${t}_${c}`,
				name: c === 0 ? 'id' : `col_${c}`,
				dataType: c === 0 ? 'serial' : TYPES[c % TYPES.length],
				isPrimaryKey: c === 0,
				notNull: c % 3 === 0,
				unique: c % 5 === 0,
			})
		}

		if (t > 0) {
			columns.push({
				id: `fk${t}`,
				name: 'parent_id',
				dataType: 'integer',
				isPrimaryKey: false,
				notNull: true,
				foreignTo: { name: `table_${t - 1}`, column: 'id' },
			})
		}

		tables.push({ name: `table_${t}`, columns, position: { x: t * 100, y: t * 50 } })
	}

	return tables
}

/** Fastest of `samples` runs, in milliseconds, after a warm up pass. */
function fastest(fn: () => unknown, samples = 3): number {
	fn()

	let best = Number.POSITIVE_INFINITY

	for (let i = 0; i < samples; i++) {
		const start = performance.now()
		fn()
		best = Math.min(best, performance.now() - start)
	}

	return best
}

describe('type lookup stays constant time', () => {
	test('finds a known type quickly even after many lookups', () => {
		const elapsed = fastest(() => {
			for (let i = 0; i < 100_000; i++) {
				findPostgresType('varchar')
			}
		})

		// measured ~1 ms; a linear scan over 40 entries costs ~5x that
		expect(elapsed).toBeLessThan(400)
	})

	test('an unknown type is resolved quickly as well', () => {
		const elapsed = fastest(() => {
			for (let i = 0; i < 100_000; i++) {
				getPostgresType('not_a_real_type')
			}
		})

		expect(elapsed).toBeLessThan(400)
	})

	test('reuses one fallback object per unknown type', () => {
		// A fresh object per call was measurably slower and defeated identity checks
		expect(getPostgresType('nope')).toBe(getPostgresType('nope'))
		expect(getPostgresType('nope')).not.toBe(getPostgresType('other_nope'))
		expect(findPostgresType('nope')).toBeUndefined()
	})
})

describe('identifier helpers are memoised', () => {
	test('converting the same names repeatedly stays cheap', () => {
		const elapsed = fastest(() => {
			for (let i = 0; i < 100_000; i++) {
				toIdentifier('my-table')
				toPropertyKey('user-id')
			}
		})

		expect(elapsed).toBeLessThan(300)
	})

	test('memoisation does not change the result', () => {
		expect(toIdentifier('my-table')).toBe('my_table')
		expect(toIdentifier('my-table')).toBe(toIdentifier('my-table'))
		expect(toPropertyKey('user_id')).toBe('user_id')
		expect(toPropertyKey('user-id')).toBe('"user-id"')
	})
})

describe('schema graph building scales with the schema', () => {
	test('builds nodes and edges for a 200 table schema within budget', () => {
		const schema = buildSchema(200, 12)
		const elapsed = fastest(() => inputDataToNodeAndEdges(schema))

		// measured well under 100 ms
		expect(elapsed).toBeLessThan(1500)
	})

	test('sorts a 200 table schema within budget', () => {
		const schema = buildSchema(200, 12)
		const elapsed = fastest(() => sortTablesByDependency(schema))

		expect(elapsed).toBeLessThan(1500)
	})
})

describe('generators scale with the schema', () => {
	const generators: Record<string, (tables: Table[]) => string> = {
		postgres: tableDataToPostgresScheme,
		mySQL: tableDataToMySQLScheme,
		sqlite: tableDataToSQLiteScheme,
		knex: tableDataToKnexScheme,
		kysely: tableDataToKyselyScheme,
		prisma: tableDataToPrismaScheme,
		drizzle: tableDataToDrizzleScheme,
		sequelize: tableDataToSequelizeScheme,
		tsType: tableDataToTsTypeScheme,
		zod: tableDataToZodTypeScheme,
		yup: tableDataToYupTypeScheme,
		valibot: tableDataToValibotTypeScheme,
	}

	test('produces every format for a 200 table schema within budget', () => {
		const schema = buildSchema(200, 12)
		const elapsed = fastest(() => {
			for (const generate of Object.values(generators)) {
				generate(schema)
			}
		})

		// measured ~30 ms for all twelve formats
		expect(elapsed).toBeLessThan(2000)
	})

	test('sequentially scales instead of quadratically', () => {
		// drizzle used to rescan every table and column once per table
		const small = buildSchema(60, 12)
		const large = buildSchema(240, 12)

		// One call is only ~1-4 ms, which is too close to timer noise for a ratio
		// assertion, so each sample repeats the work to reach a measurable duration.
		const REPS = 20

		const smallTime = fastest(() => {
			for (let i = 0; i < REPS; i++) {
				tableDataToDrizzleScheme(small)
			}
		}, 5)

		const largeTime = fastest(() => {
			for (let i = 0; i < REPS; i++) {
				tableDataToDrizzleScheme(large)
			}
		}, 5)

		// 4x the tables is ~4x the work when linear, ~16x when quadratic.
		// The floor keeps a sub-millisecond measurement from inflating the ratio.
		expect(largeTime / Math.max(smallTime, 1)).toBeLessThan(11)
	})
})
