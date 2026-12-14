// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'

vi.mock('@xyflow/react', () => ({
    ReactFlowProvider: ({ children }: { children: ReactNode }) => children,
    useReactFlow: () => ({
        getNodes: () => [{ id: 'a', position: { x: 0, y: 0 }, width: 10, height: 10 }],
    }),
    getNodesBounds: () => ({ x: 0, y: 0, width: 100, height: 100 }),
    getViewportForBounds: () => ({ x: 10, y: 20, zoom: 1.5 }),
}))

vi.mock('html-to-image', () => ({
    // never resolves, so the download side effect stays out of the assertions
    toPng: vi.fn(() => new Promise<string>(() => { })),
}))

import { toPng } from 'html-to-image'
import DownloadButton from '../../src/components/leftBar/components/DownloadButton'
import { renderWithProviders } from './testUtils'

afterEach(() => {
    cleanup()
    vi.clearAllMocks()
    document.querySelectorAll('.react-flow__viewport').forEach(v => v.remove())
})

describe('DownloadButton', () => {
    test('passes pixel units and the viewport transform to toPng', async () => {
        const viewport = document.createElement('div')
        viewport.className = 'react-flow__viewport'
        document.body.appendChild(viewport)

        renderWithProviders(<DownloadButton />)

        fireEvent.click(screen.getByTitle('Download Image'))

        await waitFor(() => expect(toPng).toHaveBeenCalledTimes(1))

        const options = vi.mocked(toPng).mock.calls[0][1] as {
            width: number
            height: number
            backgroundColor: string
            style: { width: string; height: string; transform: string }
        }

        expect(options.width).toBe(1024)
        expect(options.height).toBe(768)
        expect(options.backgroundColor).toBe('#1a365d')
        expect(options.style.width).toBe('1024px')
        expect(options.style.height).toBe('768px')
        expect(options.style.transform).toBe('translate(10px, 20px) scale(1.5)')
    })

    test('does nothing when the canvas is not mounted', () => {
        renderWithProviders(<DownloadButton />)

        fireEvent.click(screen.getByTitle('Download Image'))

        expect(toPng).not.toHaveBeenCalled()
    })
})
