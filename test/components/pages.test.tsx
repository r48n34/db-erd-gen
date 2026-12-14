// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'

vi.mock('@vercel/analytics/react', () => ({
    Analytics: () => null,
}))

vi.mock('../../src/utilis/notificationUtilis', () => ({
    notifySuccess: vi.fn(),
    notifyError: vi.fn(),
    failedDelete: vi.fn(),
}))

// jsdom does not load the landing page's external stylesheets.
vi.mock('../../src/hooks/useHomeKit', () => ({
    useHomeKit: () => true,
}))

import MainPage from '../../src/pages/MainPage'
import HomePage from '../../src/pages/HomePage'
import useTableStore from '../../src/store/zustandStore'
import { exampleSchema } from '../../src/components/home/homeContent'
import { importString } from '../../src/data/testInputData'
import type { Table } from '../../src/interface/inputData'
import { renderWithProviders } from './testUtils'

const tables = (): Table[] => JSON.parse(importString)

afterEach(() => {
    cleanup()
    vi.clearAllMocks()
})

describe('MainPage', () => {
    beforeEach(() => {
        useTableStore.setState({ tableArray: tables(), update: 0, forceUpdate: false })
    })

    test('renders the nav bar, the table list and the canvas', () => {
        renderWithProviders(<MainPage />)

        expect(document.querySelector('.react-flow')).toBeTruthy()
        expect(screen.getByText('Tables')).toBeTruthy()
        expect(screen.getByText(/Table count:/).textContent).toContain(String(tables().length))
    })

    test('keeps the canvas mounted and blocks it with the overlay while forcing an update', () => {
        useTableStore.setState({ forceUpdate: true })

        renderWithProviders(<MainPage />)

        // Unmounting the graph rebuilt every node and reset the viewport on each
        // edit, so the canvas now stays mounted behind the overlay
        expect(document.querySelector('.react-flow')).toBeTruthy()
        expect(document.querySelector('.mantine-LoadingOverlay-root')).toBeTruthy()
    })

    test('ctrl+J flips the color scheme', async () => {
        renderWithProviders(<MainPage />)

        const initial = document.documentElement.getAttribute('data-mantine-color-scheme')

        fireEvent.keyDown(document.documentElement, { key: 'j', ctrlKey: true })

        await vi.waitFor(() => {
            expect(document.documentElement.getAttribute('data-mantine-color-scheme')).not.toBe(initial)
        })
    })
})

describe('HomePage', () => {
    const renderHome = () =>
        renderWithProviders(
            <MemoryRouter initialEntries={['/home']}>
                <Routes>
                    <Route path="/home" element={<HomePage />} />
                    <Route path="/" element={<div>main route</div>} />
                </Routes>
            </MemoryRouter>
        )

    const hero = () => within(screen.getByRole('region', { name: 'Schema design in the browser' }))
    const footer = () => within(screen.getByRole('contentinfo'))

    afterEach(() => {
        vi.unstubAllGlobals()
    })

    test('renders the hero copy and a link to the editor', () => {
        renderHome()

        expect(hero().getByRole('heading', { level: 1, name: 'Schema design in the browser' })).toBeTruthy()
        expect(hero().getByText(/Draw tables and foreign keys/)).toBeTruthy()
        expect(hero().getByRole('link', { name: 'Start designing' }).getAttribute('href')).toBe('/')
    })

    test('navigates to the main route from the hero link', async () => {
        renderHome()

        fireEvent.click(hero().getByRole('link', { name: 'Start designing' }))

        expect(await screen.findByText('main route')).toBeTruthy()
    })

    test('renders the example schema in the desktop hero canvas', () => {
        vi.stubGlobal('innerWidth', 1440)
        renderHome()

        const canvas = hero().getByRole('img', { name: /The DB graphers canvas/ })
        expect(canvas.querySelector('.react-flow')).toBeTruthy()

        for (const table of exampleSchema) {
            expect(within(canvas).getByText(table.name)).toBeTruthy()
        }

        expect(canvas.querySelector('.db-node-card button')).toBeNull()
        expect(hero().queryByText(/Table count:/)).toBeNull()
        expect(hero().queryByRole('button', { name: 'Auto-arrange tables' })).toBeNull()
    })

    test('renders the footer year and links', () => {
        renderHome()

        expect(footer().getByText(/^© \d{4} Reemo Studio$/)).toBeTruthy()
        expect(footer().getByRole('link', { name: 'GitHub' }).getAttribute('href')).toBe(
            'https://github.com/r48n34/db-erd-gen'
        )
    })

    test('navigates to the main route from the footer link', async () => {
        renderHome()

        fireEvent.click(footer().getByRole('link', { name: 'Start designing' }))

        expect(await screen.findByText('main route')).toBeTruthy()
    })
})
