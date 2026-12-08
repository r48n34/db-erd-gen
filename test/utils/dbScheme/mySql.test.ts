import { dummyScheme } from '../dummyDataTest';
import { expect, test, describe } from 'vitest'
import type { Table } from '../../../src/interface/inputData'
import { tableDataToMySQLScheme } from '../../../src/utilis/dataBase/tableDataToMySQL'

describe('For MySQL Scheme', () => {

	const schemeStr = tableDataToMySQLScheme(dummyScheme);

	test('Test import and export basic string', () => {
		expect(schemeStr).toContain(`CREATE TABLE event (`)
		expect(schemeStr).toContain(`CREATE TABLE task (`)
	})

	test('Test table relationship and terms', () => {
		expect(schemeStr).toContain(`id INTEGER AUTO_INCREMENT PRIMARY KEY ,`)
		expect(schemeStr).not.toContain(`AUTO_INCREMENT AUTO_INCREMENT`)
		expect(schemeStr).toContain(`team_id INT  NOT NULL,`)
		expect(schemeStr).toContain(`FOREIGN KEY (team_id) REFERENCES teams(id),`)
		// MySQL rejects a bare VARCHAR; the length comes from the type table
		expect(schemeStr).toContain(`access_passcode VARCHAR(255)  NOT NULL`)
		expect(schemeStr).toContain(`is_leader TINYINT(1)  NOT NULL,`)
		expect(schemeStr).toContain(`UNIQUE (event_uid, title)`)
	})

	test('creates a referenced table before the table that references it', () => {
		expect(schemeStr.indexOf(`CREATE TABLE event (`)).toBeLessThan(schemeStr.indexOf(`CREATE TABLE teams (`))
		expect(schemeStr.indexOf(`CREATE TABLE teams (`)).toBeLessThan(schemeStr.indexOf(`CREATE TABLE members (`))
		expect(schemeStr.indexOf(`CREATE TABLE members (`)).toBeLessThan(schemeStr.indexOf(`CREATE TABLE team_task_history (`))
	})
})

describe('For MySQL Scheme edge cases', () => {

	test('only an integer like primary key gets AUTO_INCREMENT', () => {
		const table: Table = {
			name: 'users',
			columns: [
				{ name: 'id', dataType: 'uuid', isPrimaryKey: true, notNull: true },
				{ name: 'legacy_id', dataType: 'integer', isPrimaryKey: true, notNull: true },
			],
		}

		const schemeStr = tableDataToMySQLScheme([table])

		expect(schemeStr).not.toContain(`AUTO_INCREMENT AUTO_INCREMENT`)
		expect(schemeStr).toContain(`legacy_id INT AUTO_INCREMENT PRIMARY KEY`)
		expect(schemeStr).toContain(`id VARCHAR(36)`)
	})

	test('falls back to TEXT for a type that has no MySQL mapping', () => {
		const table: Table = {
			name: 'odd',
			columns: [
				{ name: 'lsn', dataType: 'pg_lsn', isPrimaryKey: false, notNull: true },
				{ name: 'weird', dataType: 'not_a_real_type', isPrimaryKey: false, notNull: false },
			],
		}

		expect(() => tableDataToMySQLScheme([table])).not.toThrow()

		const schemeStr = tableDataToMySQLScheme([table])

		expect(schemeStr).not.toContain(`null`)
		expect(schemeStr).toContain(`lsn TEXT  NOT NULL`)
		expect(schemeStr).toContain(`weird TEXT`)
	})

	test('orders a table after the table it references even when listed first', () => {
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

		const schemeStr = tableDataToMySQLScheme([child, parent])

		expect(schemeStr.indexOf(`CREATE TABLE parent (`)).toBeLessThan(schemeStr.indexOf(`CREATE TABLE child (`))
	})

	test('does not loop forever on a circular reference', () => {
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

		expect(() => tableDataToMySQLScheme([a, b])).not.toThrow()
		expect(tableDataToMySQLScheme([a, b])).toContain(`CREATE TABLE a (`)
		expect(tableDataToMySQLScheme([a, b])).toContain(`CREATE TABLE b (`)
	})

	test('gives varchar and char their required length', () => {
		const table: Table = {
			name: 'words',
			columns: [
				{ name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: true },
				{ name: 'label', dataType: 'varchar', isPrimaryKey: false, notNull: false },
				{ name: 'code', dataType: 'char', isPrimaryKey: false, notNull: false },
			],
		}

		const schemeStr = tableDataToMySQLScheme([table])

		// a bare VARCHAR / CHAR is a syntax error in MySQL (ERROR 1064)
		expect(schemeStr).toContain(`label VARCHAR(255)`)
		expect(schemeStr).toContain(`code CHAR(255)`)
		expect(schemeStr).not.toMatch(/\bVARCHAR\b(?!\()/)
	})

	test('drops AUTO_INCREMENT from a serial column that is not a primary key', () => {
		const table: Table = {
			name: 'counters',
			columns: [
				{ name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: true },
				{ name: 'seq', dataType: 'serial', isPrimaryKey: false, notNull: true },
				{ name: 'big_seq', dataType: 'bigserial', isPrimaryKey: false, notNull: false },
			],
		}

		const schemeStr = tableDataToMySQLScheme([table])

		// MySQL only accepts AUTO_INCREMENT on a key column
		expect(schemeStr).toContain(`seq INTEGER  NOT NULL`)
		expect(schemeStr).toContain(`big_seq BIGINT`)
		expect(schemeStr.match(/AUTO_INCREMENT/g)).toHaveLength(1)
	})
})
