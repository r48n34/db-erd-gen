import { afterEach, beforeEach, expect, test, describe, vi } from 'vitest'
import type { Table } from "../../src/interface/inputData"

vi.mock('../../src/utilis/notificationUtilis', () => ({
    failedDelete: vi.fn(),
    notifyError: vi.fn(),
    notifySuccess: vi.fn(),
}))

import useTableStore from "../../src/store/zustandStore"
import { failedDelete, notifyError } from "../../src/utilis/notificationUtilis"
import { importString } from "../../src/data/testInputData"

const freshTables = (): Table[] => JSON.parse(importString)

const newTable: Table = {
    name: 'comments',
    columns: [
        { name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: false },
    ],
}

beforeEach(() => {
    useTableStore.setState({
        tableArray: freshTables(),
        update: 0,
        forceUpdate: false,
    })
})

afterEach(() => {
    vi.useRealTimers()
})

describe('useTableStore initial state', () => {
    test('starts on an empty canvas with an empty history', () => {
        // A first-time visitor is offered the sample schema by the welcome modal
        // instead of being seeded with it, so the declared default is an empty list.
        const initial = useTableStore.getInitialState()

        expect(initial.tableArray).toEqual([])
        expect(initial.update).toBe(0)
        expect(initial.forceUpdate).toBe(false)
        expect(initial.past).toEqual([])
        expect(initial.future).toEqual([])
        expect(initial.savedAt).toBeNull()
        expect(initial.hydrated).toBe(false)
    })
})

describe('addTableObj', () => {
    test('appends the table and bumps update', () => {
        useTableStore.getState().addTableObj(newTable)

        const { tableArray, update } = useTableStore.getState()

        expect(tableArray.map(v => v.name)).toEqual(['users', 'blog_content', 'comments'])
        expect(update).toBe(1)
    })
})

describe('updateTableObj', () => {
    test('replaces the columns of an existing table', () => {
        useTableStore.getState().updateTableObj({
            name: 'users',
            columns: [
                { name: 'id', dataType: 'uuid', isPrimaryKey: true, notNull: true },
            ],
        })

        const users = useTableStore.getState().tableArray.find(v => v.name === 'users')

        expect(users?.columns).toEqual([
            { name: 'id', dataType: 'uuid', isPrimaryKey: true, notNull: true },
        ])
        expect(useTableStore.getState().update).toBe(1)
    })

    test('keeps the table list when the name is unknown', () => {
        const before = useTableStore.getState().tableArray

        useTableStore.getState().updateTableObj({ ...newTable, name: 'unknown' })

        expect(useTableStore.getState().tableArray).toEqual(before)
        expect(useTableStore.getState().update).toBe(1)
    })
})

describe('deleteOneTable', () => {
    test('blocks the deletion while another table references it', () => {
        const result = useTableStore.getState().deleteOneTable('users')

        const { tableArray, update } = useTableStore.getState()

        expect(result).toBe(false)
        expect(tableArray.map(v => v.name)).toEqual(['users', 'blog_content'])
        expect(failedDelete).toHaveBeenCalledWith(['users_id'])
        expect(update).toBe(0)
    })

    test('deletes a table that is not referenced', () => {
        const result = useTableStore.getState().deleteOneTable('blog_content')

        expect(result).toBe(true)
        expect(useTableStore.getState().tableArray.map(v => v.name)).toEqual(['users'])
    })

    test('deletes a table that only references itself', () => {
        const selfRef: Table = {
            name: 'node',
            columns: [
                { name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: true },
                { name: 'parent_id', dataType: 'integer', isPrimaryKey: false, notNull: false, foreignTo: { name: 'node', column: 'id' } },
            ],
        }

        useTableStore.setState({ tableArray: [selfRef], update: 0 })

        const result = useTableStore.getState().deleteOneTable('node')

        expect(result).toBe(true)
        expect(useTableStore.getState().tableArray).toEqual([])
        expect(failedDelete).not.toHaveBeenCalled()
    })

    test('does nothing for an unknown table name', () => {
        const result = useTableStore.getState().deleteOneTable('unknown')

        expect(result).toBe(true)
        expect(useTableStore.getState().tableArray.map(v => v.name)).toEqual(['users', 'blog_content'])
        expect(failedDelete).not.toHaveBeenCalled()
    })

    test('returns a new array instead of mutating the previous one', () => {
        const before = useTableStore.getState().tableArray

        useTableStore.getState().deleteOneTable('blog_content')

        expect(useTableStore.getState().tableArray).not.toBe(before)
        expect(before.map(v => v.name)).toEqual(['users', 'blog_content'])
    })
})

describe('immutability', () => {
    test('updateTableObj replaces the array and the touched table', () => {
        const before = useTableStore.getState().tableArray
        const beforeUsers = before.find(v => v.name === 'users')

        useTableStore.getState().updateTableObj({
            name: 'users',
            columns: [{ name: 'id', dataType: 'uuid', isPrimaryKey: true, notNull: true }],
        })

        const after = useTableStore.getState().tableArray

        expect(after).not.toBe(before)
        expect(after.find(v => v.name === 'users')).not.toBe(beforeUsers)
        expect(beforeUsers?.columns.length).toBeGreaterThan(1)
    })

    test('updateTablePositions replaces the array and the touched table', () => {
        const before = useTableStore.getState().tableArray
        const beforeUsers = before.find(v => v.name === 'users')

        useTableStore.getState().updateTablePositions('users', { x: 1, y: 2 })

        const after = useTableStore.getState().tableArray

        expect(after).not.toBe(before)
        expect(after.find(v => v.name === 'users')).not.toBe(beforeUsers)
        expect(beforeUsers?.position).toEqual({ x: 159, y: 152 })
    })

    test('refuses to drop a column that another table still references', () => {
        const result = useTableStore.getState().updateTableObj({
            name: 'users',
            columns: [{ name: 'email', dataType: 'varchar', isPrimaryKey: false, notNull: true }],
        })

        // a refused update reports the failure through the return value
        expect(result).toBe(false)
        expect(useTableStore.getState().tableArray.find(v => v.name === 'users')?.columns.map(v => v.name))
            .toContain('id')
        expect(notifyError).toHaveBeenCalledTimes(1)
    })

    test('reports success when nothing referenced is dropped', () => {
        const result = useTableStore.getState().updateTableObj({
            name: 'blog_content',
            columns: [{ name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: true }],
        })

        expect(result).toBe(true)
        expect(notifyError).not.toHaveBeenCalled()
    })

    test('allows dropping a self referencing column together with its target', () => {
        const selfRef: Table = {
            name: 'node',
            columns: [
                { name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: true },
                { name: 'parent_id', dataType: 'integer', isPrimaryKey: false, notNull: false, foreignTo: { name: 'node', column: 'id' } },
            ],
        }

        useTableStore.setState({ tableArray: [selfRef], update: 0 })

        // removing both columns at once must not deadlock on the self reference
        const result = useTableStore.getState().updateTableObj({
            name: 'node',
            columns: [{ name: 'label', dataType: 'varchar', isPrimaryKey: false, notNull: false }],
        })

        expect(result).toBe(true)
        expect(useTableStore.getState().tableArray[0].columns.map(v => v.name)).toEqual(['label'])
        expect(notifyError).not.toHaveBeenCalled()
    })
})

describe('updateTablePositions', () => {
    test('dragging an unplaced table keeps its neighbours in place', () => {
        const tables = useTableStore.getState().tableArray.map(table => ({ ...table, position: undefined }))
        useTableStore.setState({ tableArray: tables })
        useTableStore.getState().updateTablePositions('users', { x: 1000, y: 50 })

        expect(useTableStore.getState().tableArray[1].position).toEqual({ x: 600, y: 500 })
    })

    test('stores the new position of an existing table', () => {
        useTableStore.getState().updateTablePositions('users', { x: 11, y: 22 })

        const users = useTableStore.getState().tableArray.find(v => v.name === 'users')

        expect(users?.position).toEqual({ x: 11, y: 22 })
        expect(useTableStore.getState().update).toBe(1)
    })

    test('keeps the table list when the name is unknown', () => {
        useTableStore.getState().updateTablePositions('unknown', { x: 1, y: 2 })

        expect(useTableStore.getState().tableArray.map(v => v.position)).toEqual([
            { x: 159, y: 152 },
            { x: 569.9866443912128, y: 271.71160262473705 },
        ])
    })
})

describe('importTableObj', () => {
    test('replaces every table', () => {
        useTableStore.getState().importTableObj([newTable])

        const { tableArray, update } = useTableStore.getState()

        expect(tableArray).toEqual([newTable])
        expect(update).toBe(1)
    })

    test('accepts an empty list', () => {
        useTableStore.getState().importTableObj([])

        expect(useTableStore.getState().tableArray).toEqual([])
    })
})

describe('deleteAllRecord', () => {
    test('empties the table list', () => {
        useTableStore.getState().deleteAllRecord()

        expect(useTableStore.getState().tableArray).toEqual([])
        expect(useTableStore.getState().update).toBe(1)
    })
})

describe('forceUpdateToggle', () => {
    test('sets forceUpdate and resets it after the timeout', () => {
        vi.useFakeTimers()

        useTableStore.getState().forceUpdateToggle()

        expect(useTableStore.getState().forceUpdate).toBe(true)

        vi.advanceTimersByTime(200)

        expect(useTableStore.getState().forceUpdate).toBe(false)
        expect(useTableStore.getState().update).toBe(2)
    })
})

describe('persistence', () => {
    test('writes the tables into localStorage', () => {
        useTableStore.getState().addTableObj(newTable)

        const persisted = localStorage.getItem('table-data-storage')

        expect(persisted).not.toBeNull()
        expect(JSON.parse(persisted as string).state.tableArray.map((v: Table) => v.name))
            .toEqual(['users', 'blog_content', 'comments'])
    })
})
