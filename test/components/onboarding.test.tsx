// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'

type ConfirmConfig = { onConfirm?: () => void; title?: string }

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
            openConfirmModal: vi.fn((config: ConfirmConfig) => {
                confirmCalls.push(config)
            }),
            closeAll: vi.fn(),
        },
    }
})

vi.mock('../../src/utilis/notificationUtilis', () => ({
    notifySuccess: vi.fn(),
    notifyError: vi.fn(),
    failedDelete: vi.fn(),
}))

import { notifySuccess } from '../../src/utilis/notificationUtilis'
import WelcomeModal from '../../src/components/onboarding/WelcomeModal'
import TemplateGallery from '../../src/components/templates/TemplateGallery'
import CanvasEmptyState from '../../src/components/canvas/CanvasEmptyState'
import useTableStore from '../../src/store/zustandStore'
import useSettingStoreStore from '../../src/store/settingStore'
import useUiStore from '../../src/store/uiStore'
import { grandData } from '../../src/data/testInputData'
import { schemaTemplates } from '../../src/data/schemas'
import { renderWithProviders } from './testUtils'

const defaultSettings = {
    defaultToNotNull: false,
    hasSeenWelcome: false,
    hasSeenTour: false,
    showMiniMap: false,
    snapToGrid: false,
    autoFitOnLoad: true,
}

beforeEach(() => {
    confirmCalls.length = 0

    useTableStore.setState({
        tableArray: [],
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

describe('WelcomeModal', () => {
    test('asks on a first visit', async () => {
        renderWithProviders(<WelcomeModal />)

        expect(await screen.findByText('Welcome to DB graphers')).toBeTruthy()
        expect(screen.getByText('Start blank')).toBeTruthy()
        expect(screen.getByText('Load the example schema')).toBeTruthy()
        expect(screen.getByText('Browse templates')).toBeTruthy()
    })

    test('does not ask twice', () => {
        useSettingStoreStore.setState({ settings: { ...defaultSettings, hasSeenWelcome: true } })

        renderWithProviders(<WelcomeModal />)

        expect(screen.queryByText('Welcome to DB graphers')).toBeNull()
    })

    test('does not wait for storage before deciding', () => {
        useTableStore.setState({ hydrated: false })

        renderWithProviders(<WelcomeModal />)

        expect(screen.queryByText('Welcome to DB graphers')).toBeNull()
    })

    test('stays quiet for a returning visitor and flags itself seen', async () => {
        useTableStore.setState({ tableArray: grandData, hydrated: true })

        renderWithProviders(<WelcomeModal />)

        expect(screen.queryByText('Welcome to DB graphers')).toBeNull()

        await waitFor(() => {
            expect(useSettingStoreStore.getState().settings.hasSeenWelcome).toBe(true)
        })
    })

    test('start blank marks the welcome answered', async () => {
        renderWithProviders(<WelcomeModal />)

        fireEvent.click(await screen.findByText("I'll explore on my own"))

        expect(useSettingStoreStore.getState().settings.hasSeenWelcome).toBe(true)
        expect(useTableStore.getState().tableArray).toEqual([])
    })

    test('loading the example imports the sample schema as one undoable step', async () => {
        renderWithProviders(<WelcomeModal />)

        fireEvent.click(await screen.findByText('Load the example schema'))

        const state = useTableStore.getState()

        expect(state.tableArray).toHaveLength(grandData.length)
        expect(state.past).toHaveLength(1)
        expect(useSettingStoreStore.getState().settings.hasSeenWelcome).toBe(true)
        expect(vi.mocked(notifySuccess).mock.calls[0][1]).toMatchObject({ actionLabel: 'Undo' })
    })

    test('browsing templates opens the gallery', async () => {
        renderWithProviders(<WelcomeModal />)

        fireEvent.click(await screen.findByText('Browse templates'))

        expect(useUiStore.getState().templatesOpen).toBe(true)
        expect(useSettingStoreStore.getState().settings.hasSeenWelcome).toBe(true)
    })

    test('the tour button starts the guided tour', async () => {
        renderWithProviders(<WelcomeModal />)

        fireEvent.click(await screen.findByText('Take the 30-second tour'))

        expect(useUiStore.getState().tour.active).toBe(true)
        expect(useSettingStoreStore.getState().settings.hasSeenWelcome).toBe(true)
    })
})

describe('TemplateGallery', () => {
    test('lists a card per template', () => {
        useUiStore.setState({ templatesOpen: true })

        renderWithProviders(<TemplateGallery />)

        for (const template of schemaTemplates) {
            expect(screen.getByText(template.name)).toBeTruthy()
            expect(screen.getByText(template.description)).toBeTruthy()
        }

        expect(screen.getAllByText('Use template')).toHaveLength(schemaTemplates.length)
    })

    test('applies a template straight away on an empty schema', () => {
        useUiStore.setState({ templatesOpen: true })

        renderWithProviders(<TemplateGallery />)

        fireEvent.click(screen.getAllByText('Use template')[0])

        const state = useTableStore.getState()

        expect(state.tableArray.map(v => v.name)).toEqual(schemaTemplates[0].tables.map(v => v.name))
        expect(useUiStore.getState().templatesOpen).toBe(false)
        expect(confirmCalls).toHaveLength(0)
        expect(vi.mocked(notifySuccess).mock.calls[0][1]).toMatchObject({ actionLabel: 'Undo' })
    })

    test('does not alias the template data', () => {
        useUiStore.setState({ templatesOpen: true })

        renderWithProviders(<TemplateGallery />)

        fireEvent.click(screen.getAllByText('Use template')[0])

        const loaded = useTableStore.getState().tableArray

        // A shallow copy would let a canvas edit mutate the shared template
        expect(loaded[0]).not.toBe(schemaTemplates[0].tables[0])
        expect(loaded[0].columns[0]).not.toBe(schemaTemplates[0].tables[0].columns[0])
    })

    test('confirms before replacing existing work', () => {
        useTableStore.setState({ tableArray: grandData })
        useUiStore.setState({ templatesOpen: true })

        renderWithProviders(<TemplateGallery />)

        fireEvent.click(screen.getAllByText('Use template')[1])

        expect(confirmCalls).toHaveLength(1)
        expect(confirmCalls[0].title).toBe('Replace your current schema?')
        expect(useTableStore.getState().tableArray).toHaveLength(grandData.length)

        confirmCalls[0].onConfirm?.()

        expect(useTableStore.getState().tableArray.map(v => v.name))
            .toEqual(schemaTemplates[1].tables.map(v => v.name))
    })
})

describe('CanvasEmptyState', () => {
    test('explains the canvas and offers the three ways in', () => {
        renderWithProviders(<CanvasEmptyState />)

        expect(screen.getByText('No tables yet')).toBeTruthy()
        expect(screen.getByRole('button', { name: /Create table/ })).toBeTruthy()
        expect(screen.getByRole('button', { name: /Browse templates/ })).toBeTruthy()
        expect(screen.getByRole('button', { name: /Load the example schema/ })).toBeTruthy()
    })

    test('browse templates opens the gallery', () => {
        renderWithProviders(<CanvasEmptyState />)

        fireEvent.click(screen.getByRole('button', { name: /Browse templates/ }))

        expect(useUiStore.getState().templatesOpen).toBe(true)
    })

    test('loads the example schema as an undoable step', () => {
        renderWithProviders(<CanvasEmptyState />)

        fireEvent.click(screen.getByRole('button', { name: /Load the example schema/ }))

        expect(useTableStore.getState().tableArray).toHaveLength(grandData.length)
        expect(useTableStore.getState().past).toHaveLength(1)
    })
})
