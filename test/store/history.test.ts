import { beforeEach, describe, expect, test, vi } from 'vitest'

vi.mock('../../src/utilis/notificationUtilis', () => ({
    failedDelete: vi.fn(),
    notifyError: vi.fn(),
    notifySuccess: vi.fn(),
}))

import useTableStore, { HISTORY_LIMIT } from '../../src/store/zustandStore'
import type { Table } from '../../src/interface/inputData'

const users: Table = {
    name: 'users',
    columns: [
        { id: 'users_id', name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: true },
        { id: 'users_email', name: 'email', dataType: 'varchar', isPrimaryKey: false, notNull: true },
    ],
}

const posts: Table = {
    name: 'posts',
    columns: [
        { id: 'posts_id', name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: true },
        {
            id: 'posts_user_id',
            name: 'user_id',
            dataType: 'integer',
            isPrimaryKey: false,
            notNull: true,
            foreignTo: { name: 'users', column: 'id' },
        },
    ],
}

const node: Table = {
    name: 'node',
    columns: [
        { id: 'node_id', name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: true },
        {
            id: 'node_parent_id',
            name: 'parent_id',
            dataType: 'integer',
            isPrimaryKey: false,
            notNull: false,
            foreignTo: { name: 'node', column: 'id' },
        },
    ],
}

beforeEach(() => {
    useTableStore.setState({
        tableArray: [users, posts],
        update: 0,
        forceUpdate: false,
        savedAt: null,
        past: [],
        future: [],
    })
})

describe('history stack', () => {
    test('a mutation pushes the previous schema and clears the redo stack', () => {
        useTableStore.setState({ future: [[node]] })

        useTableStore.getState().addTableObj(node)

        const state = useTableStore.getState()

        expect(state.past).toHaveLength(1)
        expect(state.past[0].map(v => v.name)).toEqual(['users', 'posts'])
        expect(state.tableArray.map(v => v.name)).toEqual(['users', 'posts', 'node'])
        expect(state.future).toEqual([])
    })

    test('undo restores the previous schema and fills the redo stack', () => {
        useTableStore.getState().deleteOneTable('posts')
        useTableStore.getState().undo()

        const state = useTableStore.getState()

        expect(state.tableArray.map(v => v.name)).toEqual(['users', 'posts'])
        expect(state.past).toEqual([])
        expect(state.future).toHaveLength(1)
        expect(state.future[0].map(v => v.name)).toEqual(['users'])
    })

    test('redo replays the undone change', () => {
        useTableStore.getState().deleteOneTable('posts')
        useTableStore.getState().undo()
        useTableStore.getState().redo()

        expect(useTableStore.getState().tableArray.map(v => v.name)).toEqual(['users'])
        expect(useTableStore.getState().future).toEqual([])
    })

    test('undo and redo are no-ops on an empty stack', () => {
        useTableStore.getState().undo()
        useTableStore.getState().redo()

        const state = useTableStore.getState()

        expect(state.tableArray.map(v => v.name)).toEqual(['users', 'posts'])
        expect(state.update).toBe(0)
    })

    test('every history step bumps the update counter', () => {
        useTableStore.getState().deleteOneTable('posts')
        expect(useTableStore.getState().update).toBe(1)

        useTableStore.getState().undo()
        expect(useTableStore.getState().update).toBe(2)

        useTableStore.getState().redo()
        expect(useTableStore.getState().update).toBe(3)
    })

    test('the stack is capped, keeping the newest snapshots', () => {
        for (let index = 0; index < HISTORY_LIMIT + 5; index++) {
            useTableStore.getState().addTableObj({
                name: 'table_' + index,
                columns: [{ name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: true }],
            })
        }

        const past = useTableStore.getState().past

        expect(past).toHaveLength(HISTORY_LIMIT)
        // The oldest snapshot is the one dropped, so the newest one is the
        // schema right before the final insert: 25 tables.
        expect(past[past.length - 1]).toHaveLength(useTableStore.getState().tableArray.length - 1)
    })

    test('a refused delete records nothing', () => {
        // users is referenced by posts.user_id
        const result = useTableStore.getState().deleteOneTable('users')

        expect(result).toBe(false)
        expect(useTableStore.getState().past).toEqual([])
        expect(useTableStore.getState().savedAt).toBeNull()
    })

    test('a refused update records nothing', () => {
        const result = useTableStore.getState().updateTableObj({
            name: 'users',
            columns: [{ name: 'email', dataType: 'varchar', isPrimaryKey: false, notNull: true }],
        })

        expect(result).toBe(false)
        expect(useTableStore.getState().past).toEqual([])
    })

    test('an unknown table is an update without a snapshot', () => {
        useTableStore.getState().updateTableObj(node)

        const state = useTableStore.getState()

        expect(state.past).toEqual([])
        expect(state.update).toBe(1)
    })

    test('dragging a table never records history', () => {
        useTableStore.getState().updateTablePositions('users', { x: 10, y: 20 })

        const state = useTableStore.getState()

        expect(state.past).toEqual([])
        expect(state.tableArray.find(v => v.name === 'users')?.position).toEqual({ x: 10, y: 20 })
        expect(state.savedAt).not.toBeNull()
    })

    test('auto-arrange is a single undoable step', () => {
        useTableStore.getState().applyTablePositions({
            users: { x: 0, y: 0 },
            posts: { x: 480, y: 0 },
        })

        expect(useTableStore.getState().past).toHaveLength(1)

        useTableStore.getState().undo()

        expect(useTableStore.getState().tableArray.map(v => v.position)).toEqual([undefined, undefined])
    })

    test('auto-arrange to the same positions records nothing', () => {
        useTableStore.setState({
            tableArray: [
                { ...users, position: { x: 0, y: 0 } },
                { ...posts, position: { x: 480, y: 0 } },
            ],
        })

        useTableStore.getState().applyTablePositions({
            users: { x: 0, y: 0 },
            posts: { x: 480, y: 0 },
        })

        expect(useTableStore.getState().past).toEqual([])
    })

    test('a rename is one step', () => {
        useTableStore.getState().renameTable('users', 'accounts')

        expect(useTableStore.getState().past).toHaveLength(1)
    })

    test('a duplicate is one step', () => {
        useTableStore.getState().duplicateTable('users')

        expect(useTableStore.getState().past).toHaveLength(1)
    })

    test('deleting every table is undoable', () => {
        useTableStore.getState().deleteAllRecord()

        expect(useTableStore.getState().tableArray).toEqual([])

        useTableStore.getState().undo()

        expect(useTableStore.getState().tableArray.map(v => v.name)).toEqual(['users', 'posts'])
    })

    test('importing a schema is undoable', () => {
        useTableStore.getState().importTableObj([node])

        expect(useTableStore.getState().tableArray.map(v => v.name)).toEqual(['node'])

        useTableStore.getState().undo()

        expect(useTableStore.getState().tableArray.map(v => v.name)).toEqual(['users', 'posts'])
    })
})
