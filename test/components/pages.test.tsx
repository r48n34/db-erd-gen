// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'

vi.mock('@vercel/analytics/react', () => ({
    Analytics: () => null,
}))

vi.mock('../../src/utilis/notificationUtilis', () => ({
    notifySuccess: vi.fn(),
    notifyError: vi.fn(),
    failedDelete: vi.fn(),
}))

import MainPage from '../../src/pages/MainPage'
import HomePage from '../../src/pages/HomePage'
import useTableStore from '../../src/store/zustandStore'
import { dummySchemeHome } from '../../src/pages/dummyDataTest'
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

    test('renders the hero copy and the clickable call to action', () => {
        renderHome()

        expect(screen.getByText('graphers')).toBeTruthy()
        expect(screen.getByText('Open sources, free forever sql scheme design tools')).toBeTruthy()
        expect(screen.getByRole('button', { name: /Get started/ })).toBeTruthy()
    })

    test('navigates to the main route from the call to action', async () => {
        renderHome()

        fireEvent.click(screen.getByRole('button', { name: /Get started/ }))

        expect(await screen.findByText('main route')).toBeTruthy()
    })

    test('renders the read only demo canvas with the home dummy scheme', () => {
        renderHome()

        expect(document.querySelector('.react-flow')).toBeTruthy()

        // Every dummy table is on the canvas, but the editor chrome (table count,
        // layout tools, empty state) stays out of the hero
        for (const table of dummySchemeHome) {
            expect(screen.getAllByText(table.name).length).toBeGreaterThan(0)
        }

        expect(screen.queryByText(/Table count:/)).toBeNull()
        expect(screen.queryByRole('button', { name: 'Auto-arrange tables' })).toBeNull()
    })

    test('renders the footer year and links', () => {
        renderHome()

        expect(screen.getByText(new RegExp(String(new Date().getFullYear())))).toBeTruthy()
        expect(screen.getByText('Github')).toBeTruthy()
    })

    test('an internal footer link navigates without a full page load', async () => {
        renderHome()

        fireEvent.click(screen.getByText('DB graphers'))

        expect(await screen.findByText('main route')).toBeTruthy()
    })
})
