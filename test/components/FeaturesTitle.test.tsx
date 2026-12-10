// @vitest-environment jsdom
import { afterEach, describe, expect, test } from 'vitest'
import { cleanup, screen } from '@testing-library/react'
import { FeaturesTitle } from '../../src/components/home/FeaturesTitle'
import { renderWithProviders } from './testUtils'

afterEach(cleanup)

describe('FeaturesTitle', () => {
    test('renders the hero heading and the intro text', () => {
        renderWithProviders(<FeaturesTitle />)

        expect(screen.getByText('Open source entity relationship diagrams design tool')).toBeTruthy()
        expect(screen.getByText(/Free to used, no limitations/)).toBeTruthy()
    })

    test('renders every feature card', () => {
        renderWithProviders(<FeaturesTitle />)

        expect(screen.getByText('Free and open source')).toBeTruthy()
        expect(screen.getByText('PostgreSQL based')).toBeTruthy()
        expect(screen.getByText('Low learning curve UI')).toBeTruthy()
        expect(screen.getByText('For Node.js developers')).toBeTruthy()
    })

    test('uses the Mantine 9 Grid gap prop instead of the removed gutter prop', () => {
        const { container } = renderWithProviders(<FeaturesTitle />)

        const grid = container.querySelector('.mantine-Grid-root')

        expect(grid).not.toBeNull()
        expect(grid?.getAttribute('style') ?? '').not.toContain('--grid-gutter')
    })
})
