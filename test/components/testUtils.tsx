import type { ReactElement, ReactNode } from 'react'
import { MantineProvider } from '@mantine/core'
import { ReactFlowProvider } from '@xyflow/react'
import { render, type RenderOptions, type RenderResult } from '@testing-library/react'

/**
 * Renders a component with the providers the application mounts in `main.tsx`
 * (Mantine theme + the xyflow store). Component test files opt into the jsdom
 * environment through a `@vitest-environment jsdom` docblock.
 */
export function renderWithProviders(
    ui: ReactElement,
    options?: Omit<RenderOptions, 'wrapper'>
): RenderResult {
    return render(ui, {
        wrapper: ({ children }: { children: ReactNode }) => (
            <MantineProvider>
                <ReactFlowProvider>{children}</ReactFlowProvider>
            </MantineProvider>
        ),
        ...options,
    })
}
