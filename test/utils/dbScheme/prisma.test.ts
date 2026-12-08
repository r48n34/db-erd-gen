import { dummyScheme } from '../dummyDataTest';
import { expect, test, describe } from 'vitest'
import type { Table } from '../../../src/interface/inputData'
import { tableDataToPrismaScheme } from '../../../src/utilis/dataBase/tableDataToPrisma'

// TODO MySQL and Default
describe('For Postgres Scheme Postgresql', () => {

	const schemeStr = tableDataToPrismaScheme(dummyScheme, "postgresql");

	test('Test import and export basic string', () => {
		expect(schemeStr).toContain(`model Event {`)
		expect(schemeStr).toContain(`model Team_task_history {`)
	})

	test('Test table relationship and terms', () => {
		expect(schemeStr).toContain(`id Int @db.Int @default(autoincrement()) @id`)
		expect(schemeStr).toContain(`event_uid String @db.VarChar(255) @unique`)
		expect(schemeStr).toContain(`username String @db.VarChar(255) @unique`)
		expect(schemeStr).toContain(`selectable_choice JSONB? @db.JsonB`)
		expect(schemeStr).toContain(`is_correct Boolean?`)
	})

	test('marks a not null column as required and a nullable one as optional', () => {
		// event_uid is notNull, name is nullable
		expect(schemeStr).toContain(`event_uid String @db.VarChar(255) @unique`)
		expect(schemeStr).toContain(`name String? @db.VarChar(255)`)
		expect(schemeStr).not.toContain(`event_uid String?`)
	})

	test('emits a forward relation and a matching back relation', () => {
		expect(schemeStr).toContain(`event Event? @relation("teams_event", fields: [event_id], references: [id], onDelete: NoAction, onUpdate: NoAction)`)
		expect(schemeStr).toContain(`teams Teams[] @relation("teams_event")`)
		// every declared relation name must appear on both sides
		const names = [...schemeStr.matchAll(/@relation\("([a-z_]+)"/g)].map(m => m[1]);
		const unique = new Set(names);
		for (const name of unique) {
			expect(names.filter(n => n === name).length).toBeGreaterThanOrEqual(2);
		}
	})

})

describe('For Prisma Scheme MySQL and other dialects', () => {

	const mySQLSchemeStr = tableDataToPrismaScheme(dummyScheme, "mySQL");
	const sqliteSchemeStr = tableDataToPrismaScheme(dummyScheme, "sqlite");
	const emptySchemeStr = tableDataToPrismaScheme(dummyScheme, "");

	test('Test mySQL native attributes', () => {
		expect(mySQLSchemeStr).toContain(`event_uid String @db.VarChar(255) @unique`)
		expect(mySQLSchemeStr).toContain(`model Event {`)
	})

	test('Test dialects without native attributes', () => {
		expect(sqliteSchemeStr).toContain(`event_uid String @unique`)
		expect(sqliteSchemeStr).not.toContain(`@db.VarChar(255)`)
		expect(emptySchemeStr).toContain(`event_uid String @unique`)
		expect(emptySchemeStr).not.toContain(`@db.VarChar(255)`)
	})

	test('Test only the postgresql dialect gets the extension comment', () => {
		expect(tableDataToPrismaScheme(dummyScheme, "postgresql")).toContain(`enable-postgresql-extensions-for-native-database-functions`)
		expect(mySQLSchemeStr).not.toContain(`enable-postgresql-extensions-for-native-database-functions`)
		expect(sqliteSchemeStr).not.toContain(`enable-postgresql-extensions-for-native-database-functions`)
		expect(emptySchemeStr).not.toContain(`enable-postgresql-extensions-for-native-database-features`)
	})
})

describe('For Prisma Scheme edge cases', () => {

	const users: Table = {
		name: 'users',
		columns: [
			{ name: 'user_id', dataType: 'uuid', isPrimaryKey: true, notNull: true },
			{ name: 'email', dataType: 'varchar', isPrimaryKey: false, notNull: true, unique: true },
		],
	}

	test('marks a primary key with a non default name with @id', () => {
		const schemeStr = tableDataToPrismaScheme([users], "postgresql")

		expect(schemeStr).toContain(`user_id String @db.Uuid @id`)
		expect(schemeStr).toContain(`email String @db.VarChar(255) @unique`)
	})

	test('gives two foreign keys to the same model distinct relation names', () => {
		const posts: Table = {
			name: 'posts',
			columns: [
				{ name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: true },
				{ name: 'author_id', dataType: 'uuid', isPrimaryKey: false, notNull: true, foreignTo: { name: 'users', column: 'user_id' } },
				{ name: 'editor_id', dataType: 'uuid', isPrimaryKey: false, notNull: false, foreignTo: { name: 'users', column: 'user_id' } },
			],
		}

		const schemeStr = tableDataToPrismaScheme([users, posts], "postgresql")

		expect(schemeStr).toContain(`author_id_users Users @relation("posts_author_id_users", fields: [author_id], references: [user_id], onDelete: NoAction, onUpdate: NoAction)`)
		expect(schemeStr).toContain(`editor_id_users Users? @relation("posts_editor_id_users", fields: [editor_id], references: [user_id], onDelete: NoAction, onUpdate: NoAction)`)
		expect(schemeStr).toContain(`posts_author_id Posts[] @relation("posts_author_id_users")`)
		expect(schemeStr).toContain(`posts_editor_id Posts[] @relation("posts_editor_id_users")`)
	})

	test('names both sides of a self relation', () => {
		const tree: Table = {
			name: 'node',
			columns: [
				{ name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: true },
				{ name: 'parent_id', dataType: 'integer', isPrimaryKey: false, notNull: false, foreignTo: { name: 'node', column: 'id' } },
			],
		}

		const schemeStr = tableDataToPrismaScheme([tree], "postgresql")

		expect(schemeStr).toContain(`parent_id_node Node? @relation("node_parent_id_node", fields: [parent_id], references: [id], onDelete: NoAction, onUpdate: NoAction)`)
		expect(schemeStr).toContain(`node_parent_id Node[] @relation("node_parent_id_node")`)
	})

	test('skips a relation to a model that is not in the scheme', () => {
		const orphan: Table = {
			name: 'orphan',
			columns: [
				{ name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: true },
				{ name: 'ghost_id', dataType: 'integer', isPrimaryKey: false, notNull: false, foreignTo: { name: 'ghost', column: 'id' } },
			],
		}

		const schemeStr = tableDataToPrismaScheme([orphan], "postgresql")

		expect(schemeStr).toContain(`ghost_id Int?`)
		expect(schemeStr).not.toContain(`@relation`)
	})

	test('falls back to Unsupported() for an unknown data type instead of crashing', () => {
		const odd: Table = {
			name: 'odd',
			columns: [{ name: 'weird', dataType: 'not_a_real_type', isPrimaryKey: false, notNull: true }],
		}

		expect(() => tableDataToPrismaScheme([odd], "postgresql")).not.toThrow()
		expect(tableDataToPrismaScheme([odd], "postgresql")).toContain(`weird Unsupported("not_a_real_type")`)
	})
})
