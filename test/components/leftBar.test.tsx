// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, screen } from '@testing-library/react'

// The confirm dialog is captured instead of rendered, so its callbacks can be invoked directly
type ConfirmConfig = { onConfirm?: () => void; onCancel?: () => void; title?: string }

const confirmCalls: ConfirmConfig[] = []

vi.mock('@mantine/modals', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@mantine/modals')>()
    return {
        ...actual,
        openConfirmModal: vi.fn((config: ConfirmConfig) => {
            confirmCalls.push(config)
        }),
        modals: {
            ...actual.modals,
            open: vi.fn(),
            openConfirmModal: vi.fn(),
            closeAll: vi.fn(),
        },
    }
})

vi.mock('../../src/utilis/notificationUtilis', () => ({
    notifySuccess: vi.fn(),
    notifyError: vi.fn(),
    failedDelete: vi.fn(),
}))

import { notifyError, notifySuccess } from '../../src/utilis/notificationUtilis'
import DeleteTableBtn from '../../src/components/leftBar/components/DeleteTableBtn'
import ReloadButton from '../../src/components/leftBar/components/ReloadButton'
import TableForm from '../../src/components/leftBar/components/TableForm'
import LeftTopBar from '../../src/components/leftBar/LeftTopBar'
import DisplayTableComp from '../../src/components/leftBar/components/DisplayTableComp'
import useTableStore from '../../src/store/zustandStore'
import useSettingStoreStore from '../../src/store/settingStore'
import { importString } from '../../src/data/testInputData'
import type { Table } from '../../src/interface/inputData'
import { renderWithProviders } from './testUtils'

const tables = (): Table[] => JSON.parse(importString)

beforeEach(() => {
    confirmCalls.length = 0
    useTableStore.setState({ tableArray: tables(), update: 0, forceUpdate: false })
})

afterEach(() => {
    cleanup()
    vi.clearAllMocks()
})

describe('DeleteTableBtn', () => {
    test('asks for confirmation before deleting', () => {
        renderWithProviders(<DeleteTableBtn tableName="blog_content" />)

        fireEvent.click(screen.getByRole('button'))

        expect(confirmCalls).toHaveLength(1)
        expect(confirmCalls[0].title).toBe('Please confirm your action')
        // nothing happens until the user confirms
        expect(useTableStore.getState().tableArray.map(v => v.name)).toEqual(['users', 'blog_content'])
    })

    test('deletes an unreferenced table and reports success', () => {
        renderWithProviders(<DeleteTableBtn tableName="blog_content" />)

        fireEvent.click(screen.getByRole('button'))
        confirmCalls[0].onConfirm?.()

        expect(useTableStore.getState().tableArray.map(v => v.name)).toEqual(['users'])
        expect(notifySuccess).toHaveBeenCalledTimes(1)
        // the toast offers to put the table back
        expect(vi.mocked(notifySuccess).mock.calls[0][1]).toMatchObject({ actionLabel: 'Undo' })
    })

    test('keeps the table and the toast quiet when the store refuses the deletion', () => {
        renderWithProviders(<DeleteTableBtn tableName="users" />)

        fireEvent.click(screen.getByRole('button'))
        confirmCalls[0].onConfirm?.()

        expect(useTableStore.getState().tableArray.map(v => v.name)).toEqual(['users', 'blog_content'])
        expect(notifySuccess).not.toHaveBeenCalled()
    })
})

describe('ReloadButton', () => {
    test('raises the loading flag when clicked', () => {
        renderWithProviders(<ReloadButton />)

        fireEvent.click(screen.getByTitle('Reload Table View'))

        expect(useTableStore.getState().forceUpdate).toBe(true)
    })
})

describe('LeftTopBar', () => {
    test('renders the table list title, the count and the create form trigger', () => {
        renderWithProviders(<LeftTopBar />)

        expect(screen.getByText('Tables')).toBeTruthy()
        expect(screen.getByText(String(tables().length))).toBeTruthy()
        // a single trigger: the labelled "New table" button
        expect(screen.getByRole('button', { name: /New table/ })).toBeTruthy()
    })
})

describe('DisplayTableComp', () => {
    test('lists every table as an accordion item with its column count', () => {
        renderWithProviders(<DisplayTableComp />)

        const controls = Array.from(document.querySelectorAll('.mantine-Accordion-control'))

        expect(controls).toHaveLength(2)
        expect(controls.map(v => v.textContent?.trim())).toEqual([
            `users${tables()[0].columns.length}`,
            `blog_content${tables()[1].columns.length}`,
        ])
    })

    test('shows the column details of an expanded table', async () => {
        renderWithProviders(<DisplayTableComp />)

        const controls = Array.from(document.querySelectorAll('.mantine-Accordion-control'))
        fireEvent.click(controls[1])

        // Panels are mounted on first expand (keepMounted={false}), so the details
        // appear one render after the click instead of at mount time.
        expect(await screen.findByText(/FK.*users.*id/)).toBeTruthy()

        // blog_content has no notNull column, but it does have a unique one and a foreign key
        expect(screen.queryAllByText('NN')).toHaveLength(0)
        expect(screen.getAllByText('UQ').length).toBeGreaterThan(0)
        expect(screen.getAllByText('serial').length).toBeGreaterThan(0)
        expect(screen.getByText('text')).toBeTruthy()
    })

    test('filters the list by table name', () => {
        renderWithProviders(<DisplayTableComp />)

        fireEvent.change(screen.getByLabelText('Filter tables'), { target: { value: 'blog' } })

        const controls = Array.from(document.querySelectorAll('.mantine-Accordion-control'))
        expect(controls).toHaveLength(1)
        expect(controls[0].textContent).toContain('blog_content')
    })

    test('reports a filter that matches nothing and can be cleared', () => {
        renderWithProviders(<DisplayTableComp />)

        fireEvent.change(screen.getByLabelText('Filter tables'), { target: { value: 'nope' } })

        expect(document.querySelectorAll('.mantine-Accordion-control')).toHaveLength(0)
        expect(screen.getByText('No tables match "nope"')).toBeTruthy()

        fireEvent.click(screen.getByRole('button', { name: 'Clear filter' }))

        expect(document.querySelectorAll('.mantine-Accordion-control')).toHaveLength(2)
    })

    test('shows an empty state with a create trigger when there is no table', () => {
        useTableStore.setState({ tableArray: [], update: 0, forceUpdate: false })

        renderWithProviders(<DisplayTableComp />)

        expect(screen.getByText('No tables yet')).toBeTruthy()
        expect(screen.getByRole('button', { name: /Create table/ })).toBeTruthy()
    })
})

describe('TableForm create mode', () => {
    function openCreateForm(allTableData: Table[] = tables()) {
        const view = renderWithProviders(<TableForm mode="create" allTableData={allTableData} />)
        fireEvent.click(view.container.querySelector('.mantine-ActionIcon-root') as HTMLElement)
        return view
    }

    test('creates a table with a normalised name', async () => {
        openCreateForm()

        expect(await screen.findByPlaceholderText('some_table_name')).toBeTruthy()

        fireEvent.change(screen.getByPlaceholderText('some_table_name'), { target: { value: 'My Table' } })
        fireEvent.click(screen.getByRole('button', { name: /Save Changes/ }))

        const created = useTableStore.getState().tableArray.find(v => v.name === 'my_table')

        expect(created).toBeTruthy()
        expect(created?.columns).toEqual([
            expect.objectContaining({ name: 'id', dataType: 'serial', isPrimaryKey: true }),
        ])
        expect(notifySuccess).toHaveBeenCalledTimes(1)
    })

    test('does not save an incomplete foreign key', async () => {
        openCreateForm()
        fireEvent.change(await screen.findByPlaceholderText('some_table_name'), { target: { value: 'posts' } })
        fireEvent.click(screen.getByRole('switch', { name: 'FK' }))
        fireEvent.click(screen.getByRole('button', { name: /Save Changes/ }))
        expect(notifyError).toHaveBeenCalledWith('Cannot save the table', expect.stringContaining('foreign key'))
        expect(useTableStore.getState().tableArray).toHaveLength(2)
    })

    test('discards cancelled drafts before the next open', async () => {
        openCreateForm()
        fireEvent.change(await screen.findByPlaceholderText('some_table_name'), { target: { value: 'draft' } })
        fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
        fireEvent.click(screen.getByRole('button', { name: 'Add table' }))
        const name = await screen.findByPlaceholderText('some_table_name') as HTMLInputElement
        expect(name.value).toBe('')
    })

    test('rejects a table name that already exists after normalisation', async () => {
        openCreateForm()

        fireEvent.change(await screen.findByPlaceholderText('some_table_name'), { target: { value: 'USERS' } })
        fireEvent.click(screen.getByRole('button', { name: /Save Changes/ }))

        expect(notifyError).toHaveBeenCalledWith(
            'Cannot create the table',
            'A table named "users" already exists.'
        )
        expect(useTableStore.getState().tableArray.map(v => v.name)).toEqual(['users', 'blog_content'])
    })

    test('rejects duplicated column names even when the casing differs', async () => {
        openCreateForm()

        fireEvent.change(await screen.findByPlaceholderText('some_table_name'), { target: { value: 'posts' } })

        fireEvent.click(screen.getByRole('button', { name: '+ Add column' }))

        const nameInputs = screen.getAllByPlaceholderText('id')
        fireEvent.change(nameInputs[1], { target: { value: 'ID' } })

        fireEvent.click(screen.getByRole('button', { name: /Save Changes/ }))

        expect(notifyError).toHaveBeenCalledWith('Cannot save the table', 'Duplicated column name')
        expect(useTableStore.getState().tableArray.map(v => v.name)).toEqual(['users', 'blog_content'])
    })

    test('rejects more than one primary key', async () => {
        openCreateForm()

        fireEvent.change(await screen.findByPlaceholderText('some_table_name'), { target: { value: 'posts' } })
        fireEvent.click(screen.getByRole('button', { name: '+ Add column' }))

        const switches = screen.getAllByRole('switch')
        // the primary key switch of the newly added column
        const pkSwitches = switches.filter(v => (v as HTMLInputElement).type === 'checkbox')
        fireEvent.click(pkSwitches[pkSwitches.length - 4])

        fireEvent.click(screen.getByRole('button', { name: /Save Changes/ }))

        expect(notifyError).toHaveBeenCalled()
        expect(useTableStore.getState().tableArray.map(v => v.name)).toEqual(['users', 'blog_content'])
    })

    test('blocks a one character table name through the form validation', async () => {
        openCreateForm()

        fireEvent.change(await screen.findByPlaceholderText('some_table_name'), { target: { value: 'a' } })
        fireEvent.click(screen.getByRole('button', { name: /Save Changes/ }))

        expect(screen.getByText('Table name should be larger than one')).toBeTruthy()
        expect(useTableStore.getState().tableArray.map(v => v.name)).toEqual(['users', 'blog_content'])
    })

    test('adds an empty column through the add button', async () => {
        openCreateForm()

        await screen.findByPlaceholderText('some_table_name')
        fireEvent.click(screen.getByRole('button', { name: '+ Add column' }))

        expect(screen.getAllByPlaceholderText('id')).toHaveLength(2)
    })
})

describe('TableForm edit mode', () => {
    const users = (): Table => tables().find(v => v.name === 'users') as Table

    test('prefills the form from the edited table, with the name editable', async () => {
        renderWithProviders(<TableForm mode="edit" allTableData={tables()} editData={users()} />)

        fireEvent.click(screen.getByRole('button'))

        const tableName = (await screen.findByPlaceholderText('some_table_name')) as HTMLInputElement

        expect(tableName.value).toBe('users')
        // Renaming is supported now that the store re-points the foreign keys
        expect(tableName.disabled).toBe(false)
        expect(screen.getByText('Edit table')).toBeTruthy()
    })

    test('renames the table and re-points the foreign key that references it', async () => {
        renderWithProviders(<TableForm mode="edit" allTableData={tables()} editData={users()} />)

        fireEvent.click(screen.getByRole('button'))

        const tableName = (await screen.findByPlaceholderText('some_table_name')) as HTMLInputElement
        fireEvent.change(tableName, { target: { value: 'accounts' } })
        fireEvent.click(screen.getByRole('button', { name: /Save Changes/ }))

        const state = useTableStore.getState()

        expect(state.tableArray.map(v => v.name)).toEqual(['accounts', 'blog_content'])

        const blogContent = state.tableArray.find(v => v.name === 'blog_content')
        const fk = blogContent?.columns.find(v => v.name === 'users_id')

        expect(fk?.foreignTo).toEqual({ name: 'accounts', column: 'id' })
        expect(notifySuccess).toHaveBeenCalledWith('Table renamed to "accounts"')
    })

    test('refuses to rename a table onto an existing name', async () => {
        renderWithProviders(<TableForm mode="edit" allTableData={tables()} editData={users()} />)

        fireEvent.click(screen.getByRole('button'))

        const tableName = (await screen.findByPlaceholderText('some_table_name')) as HTMLInputElement
        fireEvent.change(tableName, { target: { value: 'blog_content' } })
        fireEvent.click(screen.getByRole('button', { name: /Save Changes/ }))

        expect(useTableStore.getState().tableArray.map(v => v.name)).toEqual(['users', 'blog_content'])
        expect(notifyError).toHaveBeenCalledWith(
            'Rename failed',
            'A table named "blog_content" already exists.'
        )
    })

    test('writes the edited columns back into the store', async () => {
        renderWithProviders(<TableForm mode="edit" allTableData={tables()} editData={users()} />)

        fireEvent.click(screen.getByRole('button'))

        const nameInputs = await screen.findAllByPlaceholderText('id')

        fireEvent.change(nameInputs[nameInputs.length - 1], { target: { value: 'created_at' } })
        fireEvent.click(screen.getByRole('button', { name: /Save Changes/ }))

        const updated = useTableStore.getState().tableArray.find(v => v.name === 'users')

        expect(updated?.columns.map(v => v.name)).toContain('created_at')
        expect(updated?.columns).toHaveLength(users().columns.length)
        expect(useTableStore.getState().forceUpdate).toBe(false)
        expect(useTableStore.getState().update).toBe(1)
    })

    test('resets the form back to the stored values', async () => {
        renderWithProviders(<TableForm mode="edit" allTableData={tables()} editData={users()} />)

        fireEvent.click(screen.getByRole('button'))

        const nameInputs = await screen.findAllByPlaceholderText('id')
        const originalValue = (nameInputs[0] as HTMLInputElement).value

        fireEvent.change(nameInputs[0], { target: { value: 'renamed' } })
        fireEvent.click(screen.getByRole('button', { name: /Reset all/ }))

        expect((screen.getAllByPlaceholderText('id')[0] as HTMLInputElement).value).toBe(originalValue)
    })
})

describe('TableForm default not null setting', () => {
    test('a newly added column follows the not null preference', async () => {
        useSettingStoreStore.getState().adjustSingleSetting('defaultToNotNull', true)

        useTableStore.setState({ tableArray: [], update: 0, forceUpdate: false })
        const view = renderWithProviders(<TableForm mode="create" allTableData={[]} />)

        fireEvent.click(view.container.querySelector('.mantine-ActionIcon-root') as HTMLElement)
        await screen.findByPlaceholderText('some_table_name')

        fireEvent.click(screen.getByRole('button', { name: '+ Add column' }))
        fireEvent.change(screen.getByPlaceholderText('some_table_name'), { target: { value: 'posts' } })
        fireEvent.click(screen.getByRole('button', { name: /Save Changes/ }))

        const created = useTableStore.getState().tableArray.find(v => v.name === 'posts')

        expect(created?.columns[1].notNull).toBe(true)

        useSettingStoreStore.getState().adjustSingleSetting('defaultToNotNull', false)
    })
})
