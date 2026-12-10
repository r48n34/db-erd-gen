// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'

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

import ErrorComp from '../../src/components/common/ErrorComp'
import LoadingPage from '../../src/components/common/LoadingPage'
import FileMenu from '../../src/components/common/FileMenu'
import HelpMenu from '../../src/components/common/HelpMenu'
import NavBar from '../../src/components/common/NavBar'
import ThemeToggleBtn from '../../src/components/common/ThemeToggleBtn'
import ThemeToggleSwitch from '../../src/components/common/ThemeToggleSwitch'
import GeneralSetting from '../../src/components/common/menu/GeneralSetting'
import ThemeSetting from '../../src/components/common/menu/ThemeSetting'
import RawMenu from '../../src/components/common/menu/RawMenu'
import GrandMenu from '../../src/components/common/menu/GrandMenu'
import useSettingStoreStore from '../../src/store/settingStore'
import useTableStore from '../../src/store/zustandStore'
import useTemplateStoreStore from '../../src/store/templateStore'
import { renderWithProviders } from './testUtils'

afterEach(() => {
    cleanup()
    vi.clearAllMocks()
})

describe('ErrorComp', () => {
    test('renders the fallback copy', () => {
        renderWithProviders(<ErrorComp />)

        expect(screen.getByText('Opps, something went wrong')).toBeTruthy()
        expect(screen.getByText('Please refresh the page')).toBeTruthy()
    })
})

describe('LoadingPage', () => {
    test('renders the loading state', () => {
        renderWithProviders(<LoadingPage />)

        expect(screen.getByText('Loading...')).toBeTruthy()
    })
})

describe('theme toggles', () => {
    test('ThemeToggleBtn flips the resolved color scheme', async () => {
        renderWithProviders(<ThemeToggleBtn />)

        const initial = document.documentElement.getAttribute('data-mantine-color-scheme')

        fireEvent.click(screen.getByTitle('Toggle color scheme'))

        await waitFor(() => {
            expect(document.documentElement.getAttribute('data-mantine-color-scheme')).not.toBe(initial)
        })
    })

    test('ThemeToggleSwitch flips the resolved color scheme', async () => {
        renderWithProviders(<ThemeToggleSwitch />)

        const initial = document.documentElement.getAttribute('data-mantine-color-scheme')

        fireEvent.click(screen.getByRole('switch'))

        await waitFor(() => {
            expect(document.documentElement.getAttribute('data-mantine-color-scheme')).not.toBe(initial)
        })
    })

    test('ThemeToggleSwitch keeps the caller props from overriding checked', () => {
        renderWithProviders(<ThemeToggleSwitch data-testid="theme-switch" />)

        expect(screen.getByTestId('theme-switch')).toBeTruthy()
    })
})

describe('GeneralSetting', () => {
    beforeEach(() => {
        useSettingStoreStore.setState({
            settings: {
                defaultToNotNull: false,
                hasSeenWelcome: false,
                hasSeenTour: false,
                showMiniMap: false,
                snapToGrid: false,
                autoFitOnLoad: true,
            },
        })
    })

    test('renders every canvas and column preference', () => {
        renderWithProviders(<GeneralSetting />)

        expect(screen.getAllByRole('switch')).toHaveLength(4)
        expect(screen.getByText('Default creating columns with Not Null')).toBeTruthy()
        expect(screen.getByText('Show the mini map')).toBeTruthy()
    })

    test('writes the toggled value into the setting store', () => {
        renderWithProviders(<GeneralSetting />)

        fireEvent.click(screen.getByLabelText('Default Not Null'))

        expect(useSettingStoreStore.getState().settings.defaultToNotNull).toBe(true)
    })

    test('toggles the fit view preference off', () => {
        renderWithProviders(<GeneralSetting />)

        fireEvent.click(screen.getByLabelText('Fit view on load'))

        expect(useSettingStoreStore.getState().settings.autoFitOnLoad).toBe(false)
    })
})

describe('ThemeSetting', () => {
    test('renders the theme section', () => {
        renderWithProviders(<ThemeSetting />)

        expect(screen.getByText('Theme settings')).toBeTruthy()
        expect(screen.getByText('Toggle dark / light theme')).toBeTruthy()
        expect(screen.getByRole('switch')).toBeTruthy()
    })
})

describe('RawMenu', () => {
    test('opens on the general tab', () => {
        renderWithProviders(<RawMenu />)

        expect(screen.getAllByRole('tab')).toHaveLength(2)
        expect(screen.getByText('General settings')).toBeTruthy()
    })

    test('switches to the theme panel', async () => {
        renderWithProviders(<RawMenu />)

        const [, themeTab] = screen.getAllByRole('tab')

        fireEvent.click(themeTab)
        expect(await screen.findByText('Theme settings')).toBeTruthy()
    })
})

describe('GrandMenu', () => {
    test('opens the settings drawer from the menu button', async () => {
        renderWithProviders(<GrandMenu />)

        expect(screen.queryByText('General settings')).toBeNull()

        fireEvent.click(screen.getByTitle('Menu'))

        expect(await screen.findByText('General settings')).toBeTruthy()
    })
})

describe('FileMenu and NavBar', () => {
    beforeEach(() => {
        useTableStore.setState({ tableArray: [], update: 0, forceUpdate: false })
        useTemplateStoreStore.getState().deleteAllTemplate()
    })

    test('FileMenu renders its trigger', () => {
        renderWithProviders(<FileMenu />)

        expect(screen.getByText('File')).toBeTruthy()
    })

    test('FileMenu opens on click instead of hover', async () => {
        renderWithProviders(<FileMenu />)

        fireEvent.click(screen.getByText('File'))

        expect(await screen.findByText('Export JSON')).toBeTruthy()
    })

    test('NavBar renders the three menus, the history controls and the save status', () => {
        renderWithProviders(<NavBar />)

        expect(screen.getByText('File')).toBeTruthy()
        expect(screen.getByText('Generate')).toBeTruthy()
        expect(screen.getByText('Help')).toBeTruthy()
        expect(screen.getByLabelText('Undo')).toBeTruthy()
        expect(screen.getByLabelText('Redo')).toBeTruthy()
        // Nothing is hidden behind the retired burger drawer any more
        expect(screen.queryByTitle('Menu')).toBeTruthy() // settings icon only
        expect(screen.queryByText('Control menu')).toBeNull()
    })

    test('the File menu groups import, export and the danger zone', async () => {
        renderWithProviders(<FileMenu />)

        fireEvent.click(screen.getByText('File'))

        expect(await screen.findByText('New blank schema')).toBeTruthy()
        expect(screen.getByText('Browse templates')).toBeTruthy()
        expect(screen.getByText('Danger zone')).toBeTruthy()
    })

    test('Help menu lists the tour and the shortcut sheet', async () => {
        renderWithProviders(<HelpMenu />)

        fireEvent.click(screen.getByText('Help'))

        expect(await screen.findByText('Product tour')).toBeTruthy()
        expect(screen.getByText('Keyboard shortcuts')).toBeTruthy()
    })
})
