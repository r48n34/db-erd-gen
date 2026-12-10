// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { cleanup, screen } from '@testing-library/react'

const mockStorage = vi.hoisted(() => ({ available: true }))

vi.mock('../../src/utilis/storageUtils', () => ({
    canPersistLocally: () => mockStorage.available,
}))

import SaveStatus from '../../src/components/common/SaveStatus'
import useTableStore from '../../src/store/zustandStore'
import { renderWithProviders } from './testUtils'

beforeEach(() => {
    mockStorage.available = true

    useTableStore.setState({
        tableArray: [],
        update: 0,
        forceUpdate: false,
        savedAt: null,
        hydrated: true,
        past: [],
        future: [],
    })
})

afterEach(() => {
    cleanup()
})

describe('SaveStatus', () => {
    test('says nothing is saved before the first change', () => {
        renderWithProviders(<SaveStatus />)

        expect(screen.getByText('Not saved yet')).toBeTruthy()
    })

    test('waits for the persisted schema before claiming it is saved', () => {
        useTableStore.setState({ savedAt: Date.now(), hydrated: false })

        renderWithProviders(<SaveStatus />)

        expect(screen.getByText('Not saved yet')).toBeTruthy()
    })

    test('reports the autosave once something changed', () => {
        useTableStore.setState({ savedAt: Date.now(), hydrated: true })

        renderWithProviders(<SaveStatus />)

        expect(screen.getByText('Saved to this browser')).toBeTruthy()
    })

    test('warns when the browser refuses to store anything', () => {
        mockStorage.available = false
        useTableStore.setState({ savedAt: Date.now(), hydrated: true })

        renderWithProviders(<SaveStatus />)

        expect(screen.getByText('Not saved')).toBeTruthy()
        expect(screen.queryByText('Saved to this browser')).toBeNull()
    })
})
