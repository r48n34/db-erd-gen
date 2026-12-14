import { beforeEach, describe, expect, test, vi } from 'vitest'

vi.mock('../../src/utilis/notificationUtilis', () => ({
    failedDelete: vi.fn(),
    notifyError: vi.fn(),
    notifySuccess: vi.fn(),
}))

import useTableStore from '../../src/store/zustandStore'
import { failedDelete, notifyError } from '../../src/utilis/notificationUtilis'
import type { Table } from '../../src/interface/inputData'

const users: Table = {
    name: 'users',
    position: { x: 40, y: 60 },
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

const comments: Table = {
    name: 'comments',
    columns: [
        { id: 'comments_id', name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: true },
        {
            id: 'comments_user_id',
            name: 'user_id',
            dataType: 'integer',
            isPrimaryKey: false,
            notNull: false,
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
        tableArray: [users, posts, comments],
        update: 0,
        forceUpdate: false,
        savedAt: null,
        past: [],
        future: [],
    })
})

describe('renameTable', () => {
    test('renames the table and re-points every foreign key', () => {
        const result = useTableStore.getState().renameTable('users', 'accounts')

        const state = useTableStore.getState()
        const accounts = state.tableArray.find(v => v.name === 'accounts')

        expect(result).toBe('accounts')
        expect(state.tableArray.map(v => v.name)).toEqual(['accounts', 'posts', 'comments'])

        for (const tableName of ['posts', 'comments']) {
            const table = state.tableArray.find(v => v.name === tableName)

            expect(table?.columns.find(v => v.name === 'user_id')?.foreignTo).toEqual({
                name: 'accounts',
                column: 'id',
            })
        }

        // Columns and the canvas position survive the rename
        expect(accounts?.columns.map(v => v.name)).toEqual(['id', 'email'])
        expect(accounts?.position).toEqual({ x: 40, y: 60 })
    })

    test('normalises the new name', () => {
        const result = useTableStore.getState().renameTable('users', '  My Users ')

        expect(result).toBe('my_users')
        expect(useTableStore.getState().tableArray.map(v => v.name)).toContain('my_users')
    })

    test('refuses a name another table already owns', () => {
        const result = useTableStore.getState().renameTable('users', 'posts')

        expect(result).toBeNull()
        expect(useTableStore.getState().tableArray.map(v => v.name)).toEqual(['users', 'posts', 'comments'])
        expect(notifyError).toHaveBeenCalledWith(
            'Rename failed',
            'A table named "posts" already exists.'
        )
    })

    test('refuses an empty or one character name', () => {
        expect(useTableStore.getState().renameTable('users', ' ')).toBeNull()
        expect(useTableStore.getState().renameTable('users', 'a')).toBeNull()
        expect(useTableStore.getState().tableArray.map(v => v.name)).toEqual(['users', 'posts', 'comments'])
    })

    test('refuses an unknown table', () => {
        expect(useTableStore.getState().renameTable('nope', 'other')).toBeNull()
        expect(notifyError).toHaveBeenCalledWith('Rename failed', 'There is no table named "nope".')
    })

    test('renaming to the same normalised name is a no-op success without history', () => {
        const result = useTableStore.getState().renameTable('users', 'USERS')

        expect(result).toBe('users')
        expect(useTableStore.getState().past).toEqual([])
    })

    test('a self reference follows the rename', () => {
        useTableStore.setState({ tableArray: [node] })

        useTableStore.getState().renameTable('node', 'tree')

        const tree = useTableStore.getState().tableArray[0]

        expect(tree.name).toBe('tree')
        expect(tree.columns.find(v => v.name === 'parent_id')?.foreignTo).toEqual({
            name: 'tree',
            column: 'id',
        })
    })
})

describe('updateTableObj with a previous name', () => {
    test('looks the table up by the old name and drops the old columns', () => {
        useTableStore.getState().updateTableObj({
            name: 'accounts',
            columns: [
                { name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: true },
                { name: 'email', dataType: 'varchar', isPrimaryKey: false, notNull: true },
                { name: 'created_at', dataType: 'timestamp', isPrimaryKey: false, notNull: false },
            ],
        }, 'users')

        const accounts = useTableStore.getState().tableArray.find(v => v.name === 'accounts')

        expect(accounts?.columns.map(v => v.name)).toEqual(['id', 'email', 'created_at'])
        expect(useTableStore.getState().tableArray).toHaveLength(3)
    })

    test('keeps the dangling reference protection while renaming', () => {
        // Dropping users.id would orphan posts.user_id, so the rename is refused
        const result = useTableStore.getState().updateTableObj({
            name: 'accounts',
            columns: [{ name: 'email', dataType: 'varchar', isPrimaryKey: false, notNull: true }],
        }, 'users')

        expect(result).toBe(false)
        expect(useTableStore.getState().tableArray.map(v => v.name)).toEqual(['users', 'posts', 'comments'])
        expect(notifyError).toHaveBeenCalledWith(
            'Column still referenced',
            expect.stringContaining('user_id')
        )
    })

    test('refuses a rename onto a taken name without recording history', () => {
        const result = useTableStore.getState().updateTableObj({ ...users, name: 'posts' }, 'users')

        expect(result).toBe(false)
        expect(useTableStore.getState().past).toEqual([])
        expect(notifyError).toHaveBeenCalledWith(
            'Rename failed',
            'A table named "posts" already exists.'
        )
    })

    test('refuses a one character name', () => {
        const result = useTableStore.getState().updateTableObj({ ...users, name: 'x' }, 'users')

        expect(result).toBe(false)
        expect(notifyError).toHaveBeenCalledWith(
            'Rename failed',
            'Table name should be longer than one character.'
        )
    })

    test('still blocks dropping a referenced column without a rename', () => {
        const result = useTableStore.getState().updateTableObj({
            name: 'users',
            columns: [{ name: 'email', dataType: 'varchar', isPrimaryKey: false, notNull: true }],
        })

        expect(result).toBe(false)
        expect(failedDelete).not.toHaveBeenCalled()
    })

    test('allows removing a self reference and its target while retaining the source column', () => {
        useTableStore.setState({ tableArray: [node] })
        const result = useTableStore.getState().updateTableObj({
            name: 'node',
            columns: [{ ...node.columns[1], foreignTo: undefined }],
        })
        expect(result).toBe(true)
    })

    test('allows dropping a self referencing column together with its target', () => {
        useTableStore.setState({ tableArray: [node] })

        const result = useTableStore.getState().updateTableObj({
            name: 'node',
            columns: [{ name: 'label', dataType: 'varchar', isPrimaryKey: false, notNull: false }],
        })

        expect(result).toBe(true)
    })
})

describe('duplicateTable', () => {
    test('appends a copy with fresh column ids and an offset position', () => {
        const copyName = useTableStore.getState().duplicateTable('users')

        const state = useTableStore.getState()
        const copy = state.tableArray.find(v => v.name === copyName)

        expect(copyName).toBe('users_copy')
        expect(copy?.columns.map(v => v.name)).toEqual(['id', 'email'])
        expect(copy?.columns.map(v => v.id)).not.toEqual(users.columns.map(v => v.id))
        expect(copy?.position).toEqual({ x: 88, y: 108 })
    })

    test('picks a free name when the first copy name is taken', () => {
        expect(useTableStore.getState().duplicateTable('users')).toBe('users_copy')
        expect(useTableStore.getState().duplicateTable('users')).toBe('users_copy_2')

        const third = useTableStore.getState().duplicateTable('users')

        expect(third).toBe('users_copy_3')
    })

    test('copies self references onto the copy', () => {
        useTableStore.setState({ tableArray: [node] })

        const copyName = useTableStore.getState().duplicateTable('node')
        const copy = useTableStore.getState().tableArray.find(v => v.name === copyName)

        expect(copy?.columns.find(v => v.name === 'parent_id')?.foreignTo).toEqual({
            name: 'node_copy',
            column: 'id',
        })
        // the original keeps pointing at itself
        expect(node.columns.find(v => v.name === 'parent_id')?.foreignTo).toEqual({
            name: 'node',
            column: 'id',
        })
    })

    test('copies foreign keys to other tables unchanged', () => {
        const copyName = useTableStore.getState().duplicateTable('posts')
        const copy = useTableStore.getState().tableArray.find(v => v.name === copyName)

        expect(copy?.columns.find(v => v.name === 'user_id')?.foreignTo).toEqual({
            name: 'users',
            column: 'id',
        })
    })

    test('a table without a position stays without one', () => {
        const copyName = useTableStore.getState().duplicateTable('posts')
        const copy = useTableStore.getState().tableArray.find(v => v.name === copyName)

        expect(copy?.position).toBeUndefined()
    })

    test('refuses an unknown source', () => {
        expect(useTableStore.getState().duplicateTable('nope')).toBeNull()
        expect(useTableStore.getState().tableArray).toHaveLength(3)
        expect(notifyError).toHaveBeenCalledWith('Duplicate failed', 'There is no table named "nope".')
    })
})
