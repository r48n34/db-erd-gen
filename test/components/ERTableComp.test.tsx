// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from 'vitest'
import { cleanup, screen, waitFor } from '@testing-library/react'
import ERTableComp from '../../src/components/ERTableComp'
import type { Table } from '../../src/interface/inputData'
import { renderWithProviders } from './testUtils'

afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
})

const tables: Table[] = [
    {
        name: 'users',
        columns: [
            {
                id: '1',
                name: 'id',
                dataType: 'serial',
                isPrimaryKey: true,
                notNull: true,
                unique: false,
            },
        ],
    },
    {
        name: 'posts',
        columns: [
            {
                id: '2',
                name: 'id',
                dataType: 'serial',
                isPrimaryKey: true,
                notNull: true,
                unique: false,
            },
            {
                id: '3',
                name: 'user_id',
                dataType: 'integer',
                isPrimaryKey: false,
                notNull: false,
                unique: false,
                foreignTo: {
                    name: 'users',
                    column: 'id',
                },
            },
        ],
    },
]

describe('ERTableComp', () => {
    test('renders a react flow canvas with the table count badge', async () => {
        const { container } = renderWithProviders(<ERTableComp tableArray={tables} />)

        await waitFor(() => {
            expect(screen.getByText(/Table count:/).textContent).toContain('2')
        })

        expect(container.querySelector('.react-flow')).not.toBeNull()
    })

    test('renders the download button only when positions can be updated', async () => {
        renderWithProviders(
            <ERTableComp tableArray={tables} updateTablePositions={() => { }} />
        )

        await waitFor(() => {
            expect(screen.getByTitle('Download Image')).toBeTruthy()
        })
    })

    test('hides the download button when no position callback is given', async () => {
        renderWithProviders(<ERTableComp tableArray={tables} />)

        await waitFor(() => {
            expect(screen.getByText(/Table count:/)).toBeTruthy()
        })

        expect(screen.queryByTitle('Download Image')).toBeNull()
    })

    test('only exposes table mutations on editable canvases', () => {
        const { container, rerender } = renderWithProviders(<ERTableComp tableArray={tables} readOnly />)
        expect(container.querySelectorAll('.db-node-card')).toHaveLength(2)
        expect(container.querySelector('.db-node-card button')).toBeNull()

        rerender(<ERTableComp tableArray={tables} />)
        expect(container.querySelectorAll('button[aria-label="Edit table"]')).toHaveLength(2)
        expect(container.querySelector('button[aria-label="Actions for users"]')).toBeTruthy()
    })

    test('renders the reload button', async () => {
        renderWithProviders(<ERTableComp tableArray={tables} />)

        await waitFor(() => {
            expect(screen.getByTitle('Reload Table View')).toBeTruthy()
        })
    })
})
