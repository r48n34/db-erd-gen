// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, screen } from '@testing-library/react'

vi.mock('@mantine/modals', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@mantine/modals')>()
    return {
        ...actual,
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

import { modals } from '@mantine/modals'
import { filterCommands, groupCommands, type Command } from '../../src/components/command/commandRegistry'
import CommandPalette from '../../src/components/command/CommandPalette'
import useTableStore from '../../src/store/zustandStore'
import useUiStore from '../../src/store/uiStore'
import useSettingStoreStore from '../../src/store/settingStore'
import { grandData } from '../../src/data/testInputData'
import { renderWithProviders } from './testUtils'

const commands: Command[] = [
    { id: 'new-table', label: 'New table', group: 'Actions', keywords: ['create'], run: () => {} },
    { id: 'templates', label: 'Browse templates', group: 'Actions', keywords: ['blog'], run: () => {} },
    { id: 'prisma', label: 'Prisma Scheme', group: 'Generate', keywords: ['orm', 'schema'], run: () => {} },
    { id: 'users', label: 'users', group: 'Tables', keywords: ['table'], run: () => {} },
    { id: 'user-settings', label: 'User settings', group: 'Actions', keywords: ['preferences'], run: () => {} },
]

const defaultSettings = {
    defaultToNotNull: false,
    hasSeenWelcome: true,
    hasSeenTour: true,
    showMiniMap: false,
    snapToGrid: false,
    autoFitOnLoad: true,
}

beforeEach(() => {
    useTableStore.setState({
        tableArray: grandData,
        update: 0,
        forceUpdate: false,
        hydrated: true,
        savedAt: null,
        past: [],
        future: [],
    })

    useSettingStoreStore.setState({ settings: { ...defaultSettings } })

    useUiStore.setState({
        paletteOpen: false,
        shortcutsOpen: false,
        templatesOpen: false,
        saveSchemeOpen: false,
        tour: { active: false, step: 0 },
        focusRequest: null,
        createTableSignal: 0,
    })
})

afterEach(() => {
    cleanup()
    vi.clearAllMocks()
})

describe('filterCommands', () => {
    test('returns the declared order for an empty query', () => {
        expect(filterCommands(commands, '   ').map(v => v.id)).toEqual(commands.map(v => v.id))
    })

    test('ranks a prefix match above a mid-word match', () => {
        const ids = filterCommands(commands, 'user').map(v => v.id)

        expect(ids).toEqual(['users', 'user-settings'])
    })

    test('matches keywords', () => {
        expect(filterCommands(commands, 'orm').map(v => v.id)).toEqual(['prisma'])
    })

    test('is case insensitive', () => {
        expect(filterCommands(commands, 'PRISMA').map(v => v.id)).toEqual(['prisma'])
    })

    test('returns nothing for an unknown query', () => {
        expect(filterCommands(commands, 'zzz')).toEqual([])
    })

    test('a word of the label outranks a keyword match', () => {
        const ids = filterCommands(commands, 'table').map(v => v.id)

        // "New table" matches on a word of its label, "users" only through a
        // keyword, so the label match comes first.
        expect(ids).toEqual(['new-table', 'users'])
    })

    test('keeps the declared order for equally ranked matches', () => {
        // Both are prefix matches, so the declaration order decides
        const ids = filterCommands(commands, 'user').map(v => v.id)

        expect(ids).toEqual(['users', 'user-settings'])
    })
})

describe('groupCommands', () => {
    test('groups rows under their heading, preserving order', () => {
        const groups = groupCommands(commands)

        expect(groups.map(v => v.group)).toEqual(['Actions', 'Generate', 'Tables'])
        expect(groups[0].items.map(v => v.id)).toEqual(['new-table', 'templates', 'user-settings'])
    })
})

describe('CommandPalette', () => {
    test('stays closed until asked', () => {
        renderWithProviders(<CommandPalette />)

        expect(screen.queryByRole('listbox')).toBeNull()
    })

    test('lists actions, tables and generators', () => {
        useUiStore.setState({ paletteOpen: true })

        renderWithProviders(<CommandPalette />)

        expect(screen.getByRole('listbox')).toBeTruthy()
        expect(screen.getByRole('option', { name: 'users' })).toBeTruthy()
        expect(screen.getByRole('option', { name: 'Prisma Scheme' })).toBeTruthy()
    })

    test('a table command asks the canvas to fly there and closes', () => {
        useUiStore.setState({ paletteOpen: true })

        renderWithProviders(<CommandPalette />)

        fireEvent.click(screen.getByRole('option', { name: 'users' }))

        expect(useUiStore.getState().focusRequest?.tableName).toBe('users')
        expect(useUiStore.getState().paletteOpen).toBe(false)
    })

    test('typing narrows the list', () => {
        useUiStore.setState({ paletteOpen: true })

        renderWithProviders(<CommandPalette />)

        fireEvent.change(screen.getByLabelText('Search commands'), { target: { value: 'prisma' } })

        expect(screen.getByRole('option', { name: 'Prisma Scheme' })).toBeTruthy()
        expect(screen.queryByRole('option', { name: 'users' })).toBeNull()
    })

    test('arrow keys follow displayed group order when ranks interleave', () => {
        useUiStore.setState({ paletteOpen: true })
        useTableStore.setState({ tableArray: [{ name: 'table', columns: [] }, { name: 'users', columns: [] }] })
        renderWithProviders(<CommandPalette />)

        const input = screen.getByLabelText('Search commands')
        fireEvent.change(input, { target: { value: 'table' } })
        const rows = screen.getAllByRole('option')
        expect(rows.length).toBeGreaterThan(2)
        for (const row of rows.slice(1)) {
            fireEvent.keyDown(input, { key: 'ArrowDown' })
            expect(row.getAttribute('aria-selected')).toBe('true')
        }
    })

    test('a generator opens the code modal', () => {
        useUiStore.setState({ paletteOpen: true })

        renderWithProviders(<CommandPalette />)

        fireEvent.click(screen.getByRole('option', { name: 'Prisma Scheme' }))

        expect(modals.open).toHaveBeenCalledTimes(1)
        expect((vi.mocked(modals.open).mock.calls[0][0] as { title: string }).title).toBe('Prisma Scheme Code')
    })

    test('generators are disabled while the schema is empty', () => {
        useTableStore.setState({ tableArray: [] })
        useUiStore.setState({ paletteOpen: true })

        renderWithProviders(<CommandPalette />)

        const option = screen.getByRole('option', { name: 'Prisma Scheme' }) as HTMLButtonElement

        expect(option.disabled).toBe(true)
    })

    test('reports a query that matches nothing', () => {
        useUiStore.setState({ paletteOpen: true })

        renderWithProviders(<CommandPalette />)

        fireEvent.change(screen.getByLabelText('Search commands'), { target: { value: 'zzzz' } })

        expect(screen.getByText(/No matches/)).toBeTruthy()
    })
})
