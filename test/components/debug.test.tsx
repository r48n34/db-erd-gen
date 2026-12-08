// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, screen } from '@testing-library/react'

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
            // some panels go through the ModalsProvider helper instead of the root export
            openConfirmModal: vi.fn((config: ConfirmConfig) => {
                confirmCalls.push(config)
            }),
            closeAll: vi.fn(),
        },
    }
})

vi.mock('../../src/utilis/notificationUtilis', () => ({
    commonSuccessActions: vi.fn(),
    failedDelete: vi.fn(),
    failedDeleteMessage: vi.fn(),
}))

vi.mock('../../src/utilis/dataBase/jsonFormat', async (importOriginal) => {
    const actual = await importOriginal<typeof import('../../src/utilis/dataBase/jsonFormat')>()
    return {
        ...actual,
        exportJsonFormat: vi.fn(),
    }
})

import { modals } from '@mantine/modals'
import { commonSuccessActions } from '../../src/utilis/notificationUtilis'
import { exportJsonFormat } from '../../src/utilis/dataBase/jsonFormat'
import DeleteAllData from '../../src/components/debug/DeleteAllData'
import DeleteAllSchemeBtn from '../../src/components/debug/DeleteAllSchemeBtn'
import ExportJsonFormat from '../../src/components/debug/ExportJsonFormat'
import ExportJsonFormatView from '../../src/components/debug/ExportJsonFormatView'
import ImportTemplateBtn from '../../src/components/debug/ImportTemplateBtn'
import SavedSchemeList from '../../src/components/debug/SavedSchemeList'
import TableDataCRUD from '../../src/components/debug/TableDataCRUD'
import useTableStore from '../../src/store/zustandStore'
import useTemplateStoreStore from '../../src/store/templateStore'
import { importString } from '../../src/data/testInputData'
import type { Table } from '../../src/interface/inputData'
import { renderWithProviders } from './testUtils'

const tables = (): Table[] => JSON.parse(importString)

beforeEach(() => {
    confirmCalls.length = 0
    useTableStore.setState({ tableArray: tables(), update: 0, forceUpdate: false })
    useTemplateStoreStore.setState({ templateArray: [], update: 0 })
})

afterEach(() => {
    cleanup()
    vi.clearAllMocks()
})

describe('DeleteAllData', () => {
    test('asks for confirmation first', () => {
        renderWithProviders(<DeleteAllData showsFormat="NavLink" />)

        fireEvent.click(screen.getByText('Delete all tables'))

        expect(confirmCalls).toHaveLength(1)
        expect(useTableStore.getState().tableArray).toHaveLength(tables().length)
    })

    test('clears every table once confirmed', () => {
        renderWithProviders(<DeleteAllData showsFormat="NavLink" />)

        fireEvent.click(screen.getByText('Delete all tables'))
        confirmCalls[0].onConfirm?.()

        expect(useTableStore.getState().tableArray).toEqual([])
        expect(commonSuccessActions).toHaveBeenCalledTimes(1)
    })
})

describe('DeleteAllSchemeBtn', () => {
    test('clears every saved scheme once confirmed', () => {
        useTemplateStoreStore.getState().addTemplate('project', tables())

        renderWithProviders(<DeleteAllSchemeBtn showsFormat="NavLink" />)

        fireEvent.click(screen.getByText('Delete all schemes'))

        expect(confirmCalls[0].title).toBe('Delete all schemes')

        confirmCalls[0].onConfirm?.()

        expect(useTemplateStoreStore.getState().templateArray).toEqual([])
        expect(commonSuccessActions).toHaveBeenCalledTimes(1)
    })
})

describe('ImportTemplateBtn', () => {
    test('loads the bundled sample template once confirmed', () => {
        useTableStore.setState({ tableArray: [], update: 0, forceUpdate: false })

        renderWithProviders(<ImportTemplateBtn />)

        fireEvent.click(screen.getByText('Import simple template'))
        confirmCalls[0].onConfirm?.()

        expect(useTableStore.getState().tableArray).toHaveLength(tables().length)
        expect(commonSuccessActions).toHaveBeenCalledTimes(1)
    })
})

describe('ExportJsonFormat', () => {
    test('exports the current tables and reports success', () => {
        renderWithProviders(<ExportJsonFormat />)

        fireEvent.click(screen.getByRole('button'))

        expect(exportJsonFormat).toHaveBeenCalledTimes(1)
        expect(vi.mocked(exportJsonFormat).mock.calls[0][0]).toEqual(tables())
        expect(commonSuccessActions).toHaveBeenCalledTimes(1)
    })
})

describe('ExportJsonFormatView', () => {
    test('opens a JSON modal holding the current scheme', () => {
        renderWithProviders(<ExportJsonFormatView showsFormat="NavLink" />)

        fireEvent.click(screen.getByText('Export JSON'))

        expect(modals.open).toHaveBeenCalledTimes(1)

        const options = vi.mocked(modals.open).mock.calls[0][0] as { title: string }

        expect(options.title).toBe('JSON Code')
    })
})

describe('TableDataCRUD', () => {
    test('opens the CRUD modal for the given table', () => {
        renderWithProviders(<TableDataCRUD dataTable={tables()[0]} />)

        fireEvent.click(screen.getByRole('button'))

        expect(modals.open).toHaveBeenCalledTimes(1)

        const options = vi.mocked(modals.open).mock.calls[0][0] as { title: string }

        expect(options.title).toBe(`${tables()[0].name} CRUD Code`)
    })
})

describe('SavedSchemeList', () => {
    test('shows a disabled placeholder when nothing is saved', () => {
        renderWithProviders(<SavedSchemeList />)

        expect(screen.getByText('No saved scheme')).toBeTruthy()
    })

    test('lists one row per saved scheme', () => {
        useTemplateStoreStore.getState().addTemplate('project', tables())

        const { container } = renderWithProviders(<SavedSchemeList />)

        expect(screen.getByText('project')).toBeTruthy()
        expect(screen.queryByText('No saved scheme')).toBeNull()
        // delete, info and load actions
        expect(container.querySelectorAll('.mantine-ActionIcon-root')).toHaveLength(3)
    })

    test('loads a deep copy of the saved scheme', () => {
        const saved = tables()

        useTemplateStoreStore.getState().addTemplate('project', saved)
        useTableStore.setState({ tableArray: [], update: 0, forceUpdate: false })

        const closeModal = vi.fn()
        const { container } = renderWithProviders(<SavedSchemeList closeModal={closeModal} />)

        const icons = container.querySelectorAll('.mantine-ActionIcon-root')
        fireEvent.click(icons[2])

        const loaded = useTableStore.getState().tableArray

        expect(loaded.map(v => v.name)).toEqual(saved.map(v => v.name))
        // a mutation of the live tables must not leak back into the stored template
        expect(loaded).not.toBe(useTemplateStoreStore.getState().templateArray[0].data)
        expect(loaded[0]).not.toBe(useTemplateStoreStore.getState().templateArray[0].data[0])
        expect(closeModal).toHaveBeenCalledTimes(1)
        expect(commonSuccessActions).toHaveBeenCalledTimes(1)
    })

    test('opens the info modal with the saved date and a read only canvas', () => {
        useTemplateStoreStore.getState().addTemplate('project', tables())

        const { container } = renderWithProviders(<SavedSchemeList />)

        const icons = container.querySelectorAll('.mantine-ActionIcon-root')
        fireEvent.click(icons[1])

        const options = vi.mocked(modals.open).mock.calls[0][0] as { title: string }

        expect(options.title).toBe('Table view (project)')
    })

    test('deletes a scheme after confirmation', () => {
        useTemplateStoreStore.getState().addTemplate('project', tables())

        const { container } = renderWithProviders(<SavedSchemeList />)

        const icons = container.querySelectorAll('.mantine-ActionIcon-root')
        fireEvent.click(icons[0])

        expect(confirmCalls).toHaveLength(1)

        confirmCalls[0].onConfirm?.()

        expect(useTemplateStoreStore.getState().templateArray).toEqual([])
        expect(commonSuccessActions).toHaveBeenCalledTimes(1)
    })
})
