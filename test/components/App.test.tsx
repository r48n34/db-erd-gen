// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'

vi.mock('@vercel/analytics/react', () => ({
    Analytics: () => null,
}))

// Shiki pulls in a WASM regex engine that cannot stream inside jsdom, so the
// code highlight adapter is stubbed for this smoke test.
vi.mock('@mantine/code-highlight', () => ({
    CodeHighlightAdapterProvider: ({ children }: { children: ReactNode }) => children,
    createShikiAdapter: () => () => Promise.resolve({}),
}))

import App from '../../src/App'
import useTableStore from '../../src/store/zustandStore'

afterEach(() => {
    cleanup()
    vi.clearAllMocks()
})

describe('App smoke test', () => {
    test('mounts the lazily loaded main page without hitting the error boundary', async () => {
        render(<App />)

        // MainPage is imported through React.lazy, so the canvas appears asynchronously.
        // The default 1s budget is too tight on a cold module cache, so the wait is explicit.
        await waitFor(() => {
            expect(document.querySelector('.react-flow')).toBeTruthy()
        }, { timeout: 10000 })

        // the badge mirrors the number of tables rendered on the canvas
        const expectedCount = useTableStore.getState().tableArray.length
        expect(screen.getByText(/Table count:/).textContent).toContain(String(expectedCount))
        expect(screen.queryByText('Opps, something went wrong')).toBeNull()
    })

    test('applies the dark default color scheme', async () => {
        render(<App />)

        await waitFor(() => {
            expect(document.documentElement.getAttribute('data-mantine-color-scheme')).toBe('dark')
        })
    })
})
