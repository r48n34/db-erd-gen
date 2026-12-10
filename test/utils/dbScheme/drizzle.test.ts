import { dummyScheme } from '../dummyDataTest'

import { describe, expect, test } from 'vitest'
import type { Table } from '../../../src/interface/inputData'
import { tableDataToDrizzleScheme } from '../../../src/utilis/dataBase/tableDataToDrizzle'

describe('For Drizzle Scheme', () => {
	const pgSchemeStr = tableDataToDrizzleScheme(dummyScheme, 'postgresql')
	const sqliteSchemeStr = tableDataToDrizzleScheme(dummyScheme, 'sqlite')

	test('emits postgres imports, table names, and relations', () => {
		expect(pgSchemeStr).toContain(`import { pgTable, serial, varchar, boolean, integer, jsonb } from "drizzle-orm/pg-core";`)
		expect(pgSchemeStr).toContain(`export const teams = pgTable("teams", {`)
		expect(pgSchemeStr).toContain(`export type Teams = typeof teams.$inferSelect;`)
		expect(pgSchemeStr).toContain(`teamTaskHistory: many(teamTaskHistory)`)
		expect(pgSchemeStr).toContain(`teamTaskSchedule: many(teamTaskSchedule)`)
		expect(pgSchemeStr).toContain(`event: one(event, { fields: [task.eventId], references: [event.id] })`)
	})

	test('joins every relation entry with a comma', () => {
		expect(pgSchemeStr).toContain(`members: many(members),\n\tteamTaskSchedule: many(teamTaskSchedule),\n\tevent: one(event, { fields: [teams.eventId], references: [event.id] })`)
		// a table that both references and is referenced must not produce two adjacent entries
		expect(pgSchemeStr).not.toMatch(/many\([a-zA-Z]+\)\s+[a-zA-Z]+: one\(/)
	})

	test('declares the primary key once per dialect', () => {
		expect(pgSchemeStr).toContain(`id: serial().primaryKey(),`)
		expect(pgSchemeStr).not.toContain(`generatedByDefaultAsIdentity`)
		expect(pgSchemeStr).not.toContain(`.primaryKey().primaryKey()`)
	})

	test('emits sqlite-specific column mappings', () => {
		expect(sqliteSchemeStr).toContain(`import { sqliteTable, integer, text } from "drizzle-orm/sqlite-core";`)
		expect(sqliteSchemeStr).toContain(`export const teams = sqliteTable("teams", {`)
		expect(sqliteSchemeStr).toContain(`id: integer({ mode: 'number' }).primaryKey({ autoIncrement: true }),`)
		expect(sqliteSchemeStr).not.toContain(`primaryKey({ autoIncrement: true }).primaryKey()`)
		expect(sqliteSchemeStr).toContain(`selectableChoice: text({ mode: 'json' })`)
		expect(sqliteSchemeStr).toContain(`event: one(event, { fields: [task.eventId], references: [event.id] })`)
	})
})

describe('For Drizzle Scheme MySQL and default dialect', () => {
	const mySQLSchemeStr = tableDataToDrizzleScheme(dummyScheme, 'mySQL')
	const emptyDialectSchemeStr = tableDataToDrizzleScheme(dummyScheme, '')

	test('emits mysql imports and mysql column mappings', () => {
		expect(mySQLSchemeStr).toContain(`from "drizzle-orm/mysql-core";`)
		expect(mySQLSchemeStr).toContain(`export const teams = mysqlTable("teams", {`)
		expect(mySQLSchemeStr).toContain(`eventUid: varchar({ length: 255 }).notNull().unique()`)
		expect(mySQLSchemeStr).toContain(`eventId: int().references(() => event.id)`)
		expect(mySQLSchemeStr).toContain(`export type Teams = typeof teams.$inferSelect;`)
	})

	test('falls back to the postgres dialect when the db type is empty', () => {
		expect(emptyDialectSchemeStr).toContain(`from "drizzle-orm/pg-core";`)
		expect(emptyDialectSchemeStr).toContain(`export const teams = pgTable("teams", {`)
		expect(emptyDialectSchemeStr).toContain(`eventUid: varchar({ length: 255 }).notNull().unique()`)
	})

	test('uses the postgres dialect when no db type is given at all', () => {
		expect(tableDataToDrizzleScheme(dummyScheme)).toContain(`from "drizzle-orm/pg-core";`)
	})
})

describe('For Drizzle Scheme edge cases', () => {
	const parent: Table = {
		name: 'address',
		columns: [
			{ name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: true },
			{ name: 'status', dataType: 'varchar', isPrimaryKey: false, notNull: false },
		],
	}

	test('keeps a trailing s in a camel case identifier', () => {
		const schemeStr = tableDataToDrizzleScheme([parent], 'postgresql')

		expect(schemeStr).toContain(`export const address = pgTable("address", {`)
		expect(schemeStr).toContain(`status: varchar({ length: 255 })`)
		expect(schemeStr).not.toContain(`export const addres =`)
		expect(schemeStr).not.toContain(`statu:`)
	})

	test('gives two foreign keys to the same table distinct relation keys', () => {
		const child: Table = {
			name: 'post',
			columns: [
				{ name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: true },
				{ name: 'author_id', dataType: 'integer', isPrimaryKey: false, notNull: true, foreignTo: { name: 'address', column: 'id' } },
				{ name: 'editor_id', dataType: 'integer', isPrimaryKey: false, notNull: true, foreignTo: { name: 'address', column: 'id' } },
			],
		}

		const schemeStr = tableDataToDrizzleScheme([parent, child], 'postgresql')
		const relationBlock = schemeStr.slice(schemeStr.indexOf('export const postRelations'))

		expect(relationBlock).toContain(`authorId: one(address, { fields: [post.authorId], references: [address.id] })`)
		expect(relationBlock).toContain(`editorId: one(address, { fields: [post.editorId], references: [address.id] })`)
		// no duplicated object key
		const keys = relationBlock.match(/^\s*([a-zA-Z]+): one\(/gm) ?? []
		expect(new Set(keys).size).toBe(keys.length)
	})

	test('skips a reference to a table that is not part of the scheme', () => {
		const child: Table = {
			name: 'post',
			columns: [
				{ name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: true },
				{ name: 'ghost_id', dataType: 'integer', isPrimaryKey: false, notNull: false, foreignTo: { name: 'ghost', column: 'id' } },
			],
		}

		const schemeStr = tableDataToDrizzleScheme([child], 'postgresql')

		expect(schemeStr).toContain(`ghostId: integer()`)
		expect(schemeStr).not.toContain(`.references(`)
		expect(schemeStr).not.toContain(`one(ghost`)
	})

	test('falls back to text() for an unknown data type instead of crashing', () => {
		const odd: Table = {
			name: 'odd',
			columns: [{ name: 'weird', dataType: 'not_a_real_type', isPrimaryKey: false, notNull: true }],
		}

		expect(() => tableDataToDrizzleScheme([odd], 'postgresql')).not.toThrow()
		expect(tableDataToDrizzleScheme([odd], 'postgresql')).toContain(`weird: text().notNull()`)
	})

	test('handles a self referencing table without a duplicated relation key', () => {
		const tree: Table = {
			name: 'node',
			columns: [
				{ name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: true },
				{ name: 'parent_id', dataType: 'integer', isPrimaryKey: false, notNull: false, foreignTo: { name: 'node', column: 'id' } },
			],
		}

		const schemeStr = tableDataToDrizzleScheme([tree], 'postgresql')
		const relationBlock = schemeStr.slice(schemeStr.indexOf('export const nodeRelations'))

		expect(relationBlock).toContain(`parentId: one(node, { fields: [node.parentId], references: [node.id] })`)
		expect(relationBlock).not.toContain(`many(node)`)
	})
})
