// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { modals } from '@mantine/modals'
import TableDataToBtnView from '../../src/components/debug/TableDataToBtnView'
import { tableDataToPostgresScheme } from '../../src/utilis/dataBase/tableDataToPostgres'
import { renderWithProviders } from './testUtils'

vi.mock('@mantine/modals', () => ({
    modals: {
        open: vi.fn(),
    },
}))

afterEach(() => {
    cleanup()
    vi.clearAllMocks()
})

const generatedDataList = [
    {
        title: 'PostgreSQL',
        types: 'postgresql' as const,
        downloadFileName: 'scheme.sql',
        schemeFunc: tableDataToPostgresScheme,
        codeLanguages: 'sql',
    },
]

describe('TableDataToBtnView', () => {
    test('renders a nav link with the generated title', () => {
        renderWithProviders(
            <TableDataToBtnView
                showsFormat="NavLink"
                title="PostgreSQL"
                generatedDataList={generatedDataList}
            />
        )

        expect(screen.getByText('Generate PostgreSQL')).toBeTruthy()
    })

    test('opens the code modal when the nav link is clicked', () => {
        renderWithProviders(
            <TableDataToBtnView
                showsFormat="NavLink"
                title="PostgreSQL"
                generatedDataList={generatedDataList}
            />
        )

        fireEvent.click(screen.getByText('Generate PostgreSQL'))

        expect(modals.open).toHaveBeenCalledTimes(1)

        const firstCall = (modals.open as unknown as { mock: { calls: [{ title: string }][] } }).mock.calls[0][0]

        expect(firstCall.title).toBe('PostgreSQL Code')
    })

    test('renders an empty list without crashing', () => {
        renderWithProviders(
            <TableDataToBtnView
                showsFormat="NavLink"
                title="Empty"
                generatedDataList={[]}
            />
        )

        expect(screen.getByText('Generate Empty')).toBeTruthy()
    })
})
