// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'

vi.mock('../../src/utilis/notificationUtilis', () => ({
    notifySuccess: vi.fn(),
    notifyError: vi.fn(),
    failedDelete: vi.fn(),
}))

import Tour from '../../src/components/onboarding/Tour'
import { tourSteps } from '../../src/components/onboarding/tourSteps'
import useUiStore from '../../src/store/uiStore'
import useSettingStoreStore from '../../src/store/settingStore'
import { renderWithProviders } from './testUtils'

const defaultSettings = {
    defaultToNotNull: false,
    hasSeenWelcome: true,
    hasSeenTour: false,
    showMiniMap: false,
    snapToGrid: false,
    autoFitOnLoad: true,
}

const originalRect = Element.prototype.getBoundingClientRect

/**
 * The tour targets live in the editor, which this suite does not mount, so a
 * stand-in element is added for each step. jsdom has no layout either, so the
 * rectangle is stubbed as well; without it every target would look hidden.
 */
function mountTargets() {
    for (const step of tourSteps) {
        const match = /data-tour="([^"]+)"/.exec(step.target)

        if (!match) {
            continue
        }

        const element = document.createElement('div')
        element.setAttribute('data-tour', match[1])
        document.body.appendChild(element)
    }
}

function stubLayout() {
    Element.prototype.getBoundingClientRect = function () {
        return {
            x: 20,
            y: 40,
            top: 40,
            left: 20,
            right: 220,
            bottom: 80,
            width: 200,
            height: 40,
            toJSON: () => ({}),
        } as DOMRect
    }
}

beforeEach(() => {
    document.body.innerHTML = ''
    mountTargets()
    stubLayout()

    useUiStore.setState({
        paletteOpen: false,
        shortcutsOpen: false,
        templatesOpen: false,
        saveSchemeOpen: false,
        tour: { active: false, step: 0 },
        focusRequest: null,
        createTableSignal: 0,
    })

    useSettingStoreStore.setState({ settings: { ...defaultSettings } })
})

afterEach(() => {
    Element.prototype.getBoundingClientRect = originalRect
    cleanup()
    vi.clearAllMocks()
})

describe('Tour', () => {
    test('renders nothing while inactive', () => {
        renderWithProviders(<Tour />)

        expect(screen.queryByRole('dialog')).toBeNull()
    })

    test('opens on the first step', () => {
        useUiStore.getState().startTour()

        renderWithProviders(<Tour />)

        expect(screen.getByRole('dialog').getAttribute('aria-label')).toBe(tourSteps[0].title)
        expect(screen.getByText('Step 1 of ' + tourSteps.length)).toBeTruthy()
    })

    test('walks forward and back', () => {
        useUiStore.getState().startTour()

        renderWithProviders(<Tour />)

        fireEvent.click(screen.getByRole('button', { name: 'Next' }))

        expect(screen.getByRole('dialog').getAttribute('aria-label')).toBe(tourSteps[1].title)

        fireEvent.click(screen.getByRole('button', { name: 'Back' }))

        expect(screen.getByRole('dialog').getAttribute('aria-label')).toBe(tourSteps[0].title)
    })

    test('back is disabled on the first step', () => {
        useUiStore.getState().startTour()

        renderWithProviders(<Tour />)

        expect((screen.getByRole('button', { name: 'Back' }) as HTMLButtonElement).disabled).toBe(true)
    })

    test('skipping completes the tour and remembers it', () => {
        useUiStore.getState().startTour()

        renderWithProviders(<Tour />)

        fireEvent.click(screen.getByRole('button', { name: 'Skip' }))

        expect(useUiStore.getState().tour.active).toBe(false)
        expect(useSettingStoreStore.getState().settings.hasSeenTour).toBe(true)
    })

    test('escape completes the tour too', () => {
        useUiStore.getState().startTour()

        renderWithProviders(<Tour />)

        fireEvent.keyDown(window, { key: 'Escape' })

        expect(useUiStore.getState().tour.active).toBe(false)
        expect(useSettingStoreStore.getState().settings.hasSeenTour).toBe(true)
    })

    test('the last step offers Done and finishes', () => {
        useUiStore.getState().setTourStep(tourSteps.length - 1)

        renderWithProviders(<Tour />)

        fireEvent.click(screen.getByRole('button', { name: 'Done' }))

        expect(useUiStore.getState().tour.active).toBe(false)
        expect(useSettingStoreStore.getState().settings.hasSeenTour).toBe(true)
    })

    test('starts over from the first step when reopened', () => {
        useUiStore.getState().startTour()
        useUiStore.getState().setTourStep(2)
        useUiStore.getState().stopTour()
        useUiStore.getState().startTour()

        renderWithProviders(<Tour />)

        expect(screen.getByText('Step 1 of ' + tourSteps.length)).toBeTruthy()
    })

    test('finishes when no target is on screen', async () => {
        // No layout at all: the tour must not point at a 0x0 box
        Element.prototype.getBoundingClientRect = originalRect

        useUiStore.getState().startTour()

        renderWithProviders(<Tour />)

        await waitFor(() => {
            expect(useUiStore.getState().tour.active).toBe(false)
        })

        expect(useSettingStoreStore.getState().settings.hasSeenTour).toBe(true)
    })
})
