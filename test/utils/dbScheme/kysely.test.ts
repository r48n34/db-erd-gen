import { dummyScheme } from '../dummyDataTest';
import { expect, test, describe } from 'vitest'
import type { Table } from '../../../src/interface/inputData'
import { tableDataToKyselyScheme, tableDataToKyselyTypescriptScheme } from '../../../src/utilis/dataBase/tableDataToKysely'

// TODO MySQL and Default
describe('For Kysely Scheme', () => {

	const schemeStr = tableDataToKyselyScheme(dummyScheme, "postgresql");

	test('Test import and export basic string', () => {
		expect(schemeStr).toContain(`import { Kysely } from 'kysely';`)
		expect(schemeStr).toContain(`export async function down(db: Kysely<any>): Promise<void>`)
	})

	test('Test table relationship and terms', () => {
		expect(schemeStr).toContain(`.addColumn("event_uid", "varchar", (col) => col.notNull().unique())`)
		expect(schemeStr).toContain(`.addColumn("event_id", "integer", (col) => col.references("event.id").onDelete('cascade'))`)
		expect(schemeStr).toContain(`.createTable("task") `)
		expect(schemeStr).toContain(`.addColumn("access_passcode", "varchar", (col) => col.notNull().unique())`)
		expect(schemeStr).toContain(`.addColumn("task_id", "integer", (col) => col.references("task.id").onDelete('cascade').notNull())`)
		expect(schemeStr).toContain(`.addColumn("team_id", "integer", (col) => col.references("teams.id").onDelete('cascade').notNull())`)
	})

	test('Test The drop sections', () => {
		expect(schemeStr).toContain(`await db.schema.dropTable('team_task_schedule').execute();`)
		expect(schemeStr).toContain(`await db.schema.dropTable('team_task_history').execute();`)
		expect(schemeStr).toContain(`await db.schema.dropTable('event').execute();`)
	})

})

describe('For Kysely Scheme SQLite / MySQL / empty dialect', () => {

	const sqliteSchemeStr = tableDataToKyselyScheme(dummyScheme, "sqlite");
	const mySQLSchemeStr = tableDataToKyselyScheme(dummyScheme, "mySQL");
	const emptySchemeStr = tableDataToKyselyScheme(dummyScheme, "");

	test('Test sqlite column types', () => {
		expect(sqliteSchemeStr).toContain(`.addColumn("event_uid", "TEXT", (col) => col.notNull().unique())`)
		expect(sqliteSchemeStr).toContain(`.addColumn("event_id", "INTEGER", (col) => col.references("event.id").onDelete('cascade'))`)
	})

	test('Test mySQL column types', () => {
		expect(mySQLSchemeStr).toContain(`.addColumn("event_uid", "VARCHAR", (col) => col.notNull().unique())`)
		expect(mySQLSchemeStr).toContain(`.addColumn("event_id", "INT", (col) => col.references("event.id").onDelete('cascade'))`)
	})

	test('Test empty dialect falls back to the postgres column type', () => {
		expect(emptySchemeStr).toContain(`.addColumn("event_uid", "varchar", (col) => col.notNull().unique())`)
		expect(emptySchemeStr).not.toContain(`.addColumn("event_uid", "", `)
	})

	test('Test a primary key with a non default name is still marked', () => {
		const table: Table = {
			name: 'users',
			columns: [
				{ name: 'user_id', dataType: 'uuid', isPrimaryKey: true, notNull: true },
				{ name: 'email', dataType: 'varchar', isPrimaryKey: false, notNull: true },
			],
		}

		const str = tableDataToKyselyScheme([table], "postgresql")

		expect(str).toContain(`.addColumn("user_id", "uuid", (col) => col.primaryKey().notNull())`)
		expect(str).not.toContain(`col.primaryKey().primaryKey()`)
	})

	test('Test an unknown data type falls back to TEXT instead of crashing', () => {
		const table: Table = {
			name: 'odd',
			columns: [{ name: 'weird', dataType: 'not_a_real_type', isPrimaryKey: false, notNull: false }],
		}

		expect(() => tableDataToKyselyScheme([table], "sqlite")).not.toThrow()
		expect(tableDataToKyselyScheme([table], "sqlite")).toContain(`.addColumn("weird", "TEXT")`)
		expect(() => tableDataToKyselyTypescriptScheme([table])).not.toThrow()
	})

	test('Test a referenced table is created before the table that references it', () => {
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

		const str = tableDataToKyselyScheme([child, parent], "postgresql")

		expect(str.indexOf(`.createTable("parent")`)).toBeLessThan(str.indexOf(`.createTable("child")`))
	})

	test('Test default dialect is postgresql', () => {
		expect(tableDataToKyselyScheme(dummyScheme)).toContain(`.addColumn("event_uid", "varchar", (col) => col.notNull().unique())`)
	})

})

describe('For Kysely TS Scheme', () => {

	const schemeStr = tableDataToKyselyTypescriptScheme(dummyScheme);

	test('Test import and export basic string', () => {
		expect(schemeStr).toContain(`import { ColumnType, Generated, Insertable, Selectable, Updateable } from 'kysely'`)
	})

	test('Test normal terms', () => {
		expect(schemeStr).toContain(`team_task_history : Team_task_historyTable`)
		expect(schemeStr).toContain(`team_task_schedule : Team_task_scheduleTable`)
		expect(schemeStr).toContain(`id: Generated<number>`)
		expect(schemeStr).toContain(`selectable_choice: string | null`)
		expect(schemeStr).toContain(`email: string`)
		expect(schemeStr).toContain(`priority: number`)
	})

	test('Test export types string', () => {
		expect(schemeStr).toContain(`export type Task = Selectable<TaskTable>`)
		expect(schemeStr).toContain(`export type Team_task_historyUpdate = Updateable<Team_task_historyTable>`)
		expect(schemeStr).toContain(`export type AdminUpdate = Updateable<AdminTable>`)
		expect(schemeStr).toContain(`export type NewTeam_task_schedule = Insertable<Team_task_scheduleTable>`)
	})

	test('Test The drop sections', () => {
		expect(schemeStr).toContain(`export interface Database {`)
		expect(schemeStr).toContain(`export interface MembersTable {`)
		expect(schemeStr).toContain(`export interface Team_task_scheduleTable {`)
	})

})