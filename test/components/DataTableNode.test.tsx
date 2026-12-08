// @vitest-environment jsdom
import { afterEach, describe, expect, test } from 'vitest'
import { cleanup, screen } from '@testing-library/react'
import DataTableNode from '../../src/components/node/DataTableNode'
import type { Table } from '../../src/interface/inputData'
import { renderWithProviders } from './testUtils'

afterEach(cleanup)

const table: Table = {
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
        {
            id: '2',
            name: 'team_id',
            dataType: 'integer',
            isPrimaryKey: false,
            notNull: false,
            unique: false,
            foreignTo: {
                name: 'teams',
                column: 'id',
            },
        },
        {
            id: '3',
            name: 'a_really_long_column_name_that_is_truncated',
            dataType: 'varchar',
            isPrimaryKey: false,
            notNull: false,
            unique: false,
        },
    ],
}

describe('DataTableNode', () => {
    test('renders the table name and every column', () => {
        renderWithProviders(<DataTableNode data={table} />)

        expect(screen.getByText('users')).toBeTruthy()
        expect(screen.getByText('id')).toBeTruthy()
        expect(screen.getByText('team_id')).toBeTruthy()
        expect(screen.getByText('serial')).toBeTruthy()
        expect(screen.getByText('integer')).toBeTruthy()
        expect(screen.getByText('varchar')).toBeTruthy()
    })

    test('marks primary and foreign keys', () => {
        renderWithProviders(<DataTableNode data={table} />)

        expect(screen.getByText('PK')).toBeTruthy()
        expect(screen.getByText('FK')).toBeTruthy()
    })

    test('truncates column names longer than 20 characters', () => {
        renderWithProviders(<DataTableNode data={table} />)

        expect(screen.getByText('a_really_long_column...')).toBeTruthy()
    })

    test('renders two xyflow handles per column', () => {
        const { container } = renderWithProviders(<DataTableNode data={table} />)

        const handles = container.querySelectorAll('.react-flow__handle')

        expect(handles.length).toBe(table.columns.length * 2)
        expect(container.querySelector('[data-handleid="users_id_left"]')).not.toBeNull()
        expect(container.querySelector('[data-handleid="users_team_id_right"]')).not.toBeNull()
    })

    test('uses target handles for foreign key columns and source handles otherwise', () => {
        const { container } = renderWithProviders(<DataTableNode data={table} />)

        expect(container.querySelector('[data-handleid="users_team_id_left"]')?.className)
            .toContain('react-flow__handle-left')
        expect(container.querySelector('[data-handleid="users_id_left"]')?.getAttribute('data-nodeid'))
            .toBeNull()
    })
})
