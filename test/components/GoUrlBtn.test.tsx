// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { IconExternalLink } from '@tabler/icons-react'
import GoUrlBtn from '../../src/components/common/GoUrlBtn'
import { renderWithProviders } from './testUtils'

afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
})

describe('GoUrlBtn', () => {
    test('renders an action button with the given icon', () => {
        renderWithProviders(
            <GoUrlBtn
                title="Open the repository"
                url="https://example.com/repo"
                icon={<IconExternalLink size={16} data-testid="go-url-icon" />}
            />
        )

        expect(screen.getByRole('button')).toBeTruthy()
        expect(screen.getByTestId('go-url-icon')).toBeTruthy()
    })

    test('opens the url in a new tab when clicked', () => {
        const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null)

        renderWithProviders(
            <GoUrlBtn
                title="Open the repository"
                url="https://example.com/repo"
                icon={<IconExternalLink size={16} />}
            />
        )

        fireEvent.click(screen.getByRole('button'))

        expect(openSpy).toHaveBeenCalledTimes(1)
        expect(openSpy).toHaveBeenCalledWith('https://example.com/repo', '_blank')
    })
})
