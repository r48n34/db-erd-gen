import { describe, expect, test } from 'vitest'
import type { Column, Table } from '../../src/interface/inputData'
import { isSameNodeData } from '../../src/utilis/inputData/nodeDataUtils'

function column(name: string): Column {
	return { name, dataType: 'serial', isPrimaryKey: false, notNull: false }
}

describe('isSameNodeData', () => {
	const columns = [column('id'), column('email')]
	const base: Table = { name: 'users', columns, position: { x: 1, y: 2 } }

	test('treats the same reference as unchanged', () => {
		expect(isSameNodeData(base, base)).toBe(true)
	})

	test('ignores a new payload object with equal content', () => {
		// The canvas rebuilds the payload on every store update; the columns array
		// and its elements are reused, so this must count as unchanged
		const rebuilt: Table = { name: 'users', columns, position: { x: 1, y: 2 } }

		expect(isSameNodeData(base, rebuilt)).toBe(true)
	})

	test('detects a renamed table', () => {
		expect(isSameNodeData(base, { ...base, name: 'accounts' })).toBe(false)
	})

	test('detects an added or removed column', () => {
		expect(isSameNodeData(base, { ...base, columns: [columns[0]] })).toBe(false)
		expect(isSameNodeData(base, { ...base, columns: [...columns, column('bio')] })).toBe(false)
	})

	test('detects an edited column even when the count matches', () => {
		const edited = [columns[0], { ...columns[1], notNull: true }]

		expect(isSameNodeData(base, { ...base, columns: edited })).toBe(false)
	})

	test('detects a moved table', () => {
		expect(isSameNodeData(base, { ...base, position: { x: 1, y: 3 } })).toBe(false)
	})

	test('treats a missing payload as changed', () => {
		expect(isSameNodeData(undefined, base)).toBe(false)
		expect(isSameNodeData(base, undefined)).toBe(false)
		expect(isSameNodeData(null, null)).toBe(true)
	})

	test('handles a table without columns or position', () => {
		expect(isSameNodeData({ name: 'a' }, { name: 'a' })).toBe(true)
		expect(isSameNodeData({ name: 'a' }, { name: 'a', position: { x: 0, y: 0 } })).toBe(false)
	})
})
