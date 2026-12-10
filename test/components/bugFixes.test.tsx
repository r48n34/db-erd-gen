// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import type { ReactElement } from 'react'

vi.mock('@mantine/modals', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@mantine/modals')>()
    return {
        ...actual,
        modals: {
            ...actual.modals,
            open: vi.fn(),
            closeAll: vi.fn(),
        },
    }
})

vi.mock('../../src/utilis/notificationUtilis', () => ({
    notifySuccess: vi.fn(),
    notifyError: vi.fn(),
    failedDelete: vi.fn(),
}))

import { modals } from '@mantine/modals'
import { notifyError, notifySuccess } from '../../src/utilis/notificationUtilis'
import ImportJsonFormat from '../../src/components/debug/ImportJsonFormat'
import SavedScheme from '../../src/components/debug/SavedSchemeBtn'
import ColumnTypeList from '../../src/components/dataSample/ColumnTypeList'
import DataTableNode from '../../src/components/node/DataTableNode'
import useTableStore from '../../src/store/zustandStore'
import useTemplateStoreStore from '../../src/store/templateStore'
import useUiStore from '../../src/store/uiStore'
import { importString } from '../../src/data/testInputData'
import { postgresTypeArray, postgresTypeGroup } from '../../src/data/database/postgresType'
import type { Table } from '../../src/interface/inputData'
import { renderWithProviders } from './testUtils'

afterEach(() => {
    cleanup()
    vi.clearAllMocks()
})

function openModalChildren(): { children: ReactElement; container: HTMLElement } {
    const options = vi.mocked(modals.open).mock.calls[0][0] as { children: ReactElement }
    const { container } = renderWithProviders(options.children)

    return { children: options.children, container }
}

describe('ImportJsonFormat', () => {
    beforeEach(() => {
        useTableStore.setState({ tableArray: [], update: 0, forceUpdate: false })
    })

    test('opens a modal whose content is a component, not frozen jsx', () => {
        renderWithProviders(<ImportJsonFormat showsFormat="NavLink" />)

        fireEvent.click(screen.getByText('Import JSON'))

        expect(modals.open).toHaveBeenCalledTimes(1)

        const options = vi.mocked(modals.open).mock.calls[0][0] as { children: ReactElement }
        expect(typeof options.children.type).toBe('function')
    })

    test('imports the default json into the store', () => {
        renderWithProviders(<ImportJsonFormat showsFormat="NavLink" />)
        fireEvent.click(screen.getByText('Import JSON'))

        const { container } = openModalChildren()

        fireEvent.click(within(container).getByRole('button', { name: 'Import' }))

        expect(useTableStore.getState().tableArray.length).toBeGreaterThan(0)
        expect(notifySuccess).toHaveBeenCalledTimes(1)
        expect(modals.closeAll).toHaveBeenCalledTimes(1)
        expect(notifyError).not.toHaveBeenCalled()
    })

    test('reports an empty input instead of failing silently', () => {
        renderWithProviders(<ImportJsonFormat showsFormat="NavLink" />)
        fireEvent.click(screen.getByText('Import JSON'))

        const { container } = openModalChildren()

        const textarea = container.querySelector('textarea') as HTMLTextAreaElement
        fireEvent.change(textarea, { target: { value: '' } })
        fireEvent.click(within(container).getByRole('button', { name: 'Import' }))

        expect(notifyError).toHaveBeenCalledWith('Import failed', 'The JSON input is empty.')
        expect(useTableStore.getState().tableArray).toEqual([])
    })

    test('reports invalid json', () => {
        renderWithProviders(<ImportJsonFormat showsFormat="NavLink" />)
        fireEvent.click(screen.getByText('Import JSON'))

        const { container } = openModalChildren()

        const textarea = container.querySelector('textarea') as HTMLTextAreaElement
        fireEvent.change(textarea, { target: { value: 'not json at all' } })
        fireEvent.click(within(container).getByRole('button', { name: 'Import' }))

        expect(notifyError).toHaveBeenCalledWith('Import failed', 'Please check the JSON format.')
        expect(useTableStore.getState().tableArray).toEqual([])
    })
})

describe('SavedScheme', () => {
    const tables = (): Table[] => JSON.parse(importString)

    const pressCtrlS = () => fireEvent.keyDown(document.documentElement, { key: 's', ctrlKey: true })

    beforeEach(() => {
        useTableStore.setState({ tableArray: tables(), update: 0, forceUpdate: false })
        useTemplateStoreStore.getState().deleteAllTemplate()
        // The save dialog is hosted by the UI store, so its open flag must not
        // leak from one test into the next
        useUiStore.setState({ saveSchemeOpen: false })
    })

    test('ctrl+s does not open the modal from the list instance', () => {
        renderWithProviders(<SavedScheme types="list" />)

        pressCtrlS()

        expect(screen.queryByText('Named current project')).toBeNull()
    })

    test('ctrl+s opens the modal from the button instance', async () => {
        renderWithProviders(<SavedScheme types="btn" />)

        pressCtrlS()

        expect(await screen.findByText('Named current project')).toBeTruthy()
    })

    test('saves a deep copy so later edits cannot mutate the template', async () => {
        renderWithProviders(<SavedScheme types="btn" />)

        pressCtrlS()
        fireEvent.click(await screen.findByRole('button', { name: 'Save' }))

        expect(useTemplateStoreStore.getState().templateArray).toHaveLength(1)
        expect(useTemplateStoreStore.getState().templateArray[0].name).toBe('project')

        const before = JSON.stringify(useTemplateStoreStore.getState().templateArray[0].data)

        // Replace the live tables completely: a shallow reference would follow along
        useTableStore.getState().importTableObj([
            { name: 'only_table', columns: [{ name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: true }] },
        ])

        expect(JSON.stringify(useTemplateStoreStore.getState().templateArray[0].data)).toBe(before)
    })

    test('refuses a duplicated name', async () => {
        renderWithProviders(<SavedScheme types="btn" />)

        pressCtrlS()
        fireEvent.click(await screen.findByRole('button', { name: 'Save' }))

        pressCtrlS()
        fireEvent.click(await screen.findByRole('button', { name: 'Save' }))

        expect(useTemplateStoreStore.getState().templateArray).toHaveLength(1)
        expect(notifyError).toHaveBeenCalledWith('Cannot save the scheme', 'Duplicated name, please input another name.')
    })

    test('refuses an empty name', async () => {
        renderWithProviders(<SavedScheme types="btn" />)

        pressCtrlS()

        const input = await screen.findByDisplayValue('project')
        fireEvent.change(input, { target: { value: '' } })
        fireEvent.click(screen.getByRole('button', { name: 'Save' }))

        expect(useTemplateStoreStore.getState().templateArray).toHaveLength(0)
        expect(notifyError).toHaveBeenCalledWith('Cannot save the scheme', 'Please input a name.')
    })
})

describe('ColumnTypeList', () => {
    test('opens with the first group selected and renders the type labels', async () => {
        const { container } = renderWithProviders(<ColumnTypeList />)

        const trigger = container.querySelector('button') as HTMLButtonElement
        fireEvent.click(trigger)

        const tabs = await screen.findAllByRole('tab')

        expect(tabs).toHaveLength(postgresTypeGroup.length)
        expect(tabs[0].getAttribute('aria-selected')).toBe('true')
        expect(screen.getAllByRole('tabpanel').length).toBeGreaterThan(0)

        const firstLabel = postgresTypeArray.find(t => t.group === postgresTypeGroup[0])?.label
        expect(firstLabel).toBeTruthy()
        expect(document.body.textContent).toContain(`- ${firstLabel}`)
    })
})

describe('DataTableNode handles', () => {
    const table: Table = {
        name: 'users',
        columns: [
            { name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: true },
            { name: 'team_id', dataType: 'integer', isPrimaryKey: false, notNull: false, foreignTo: { name: 'teams', column: 'id' } },
        ],
    }

    test('left handles are targets and right handles are sources', () => {
        const { container } = renderWithProviders(<DataTableNode data={table} />)

        const lefts = container.querySelectorAll('[data-handleid$="_left"]')
        const rights = container.querySelectorAll('[data-handleid$="_right"]')

        expect(lefts.length).toBe(table.columns.length)
        expect(rights.length).toBe(table.columns.length)

        lefts.forEach(handle => expect(handle.className).toContain('target'))
        rights.forEach(handle => expect(handle.className).toContain('source'))
    })
})
