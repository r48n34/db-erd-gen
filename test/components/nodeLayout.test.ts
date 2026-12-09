import { describe, expect, test } from 'vitest'
import {
    NODE_HEADER_HEIGHT,
    NODE_PADDING_BOTTOM,
    NODE_ROW_HEIGHT,
    NODE_WIDTH,
    getHandleTop,
    getNodeHeight,
} from '../../src/components/node/nodeLayout'

describe('nodeLayout', () => {
    test('a handle sits at the vertical centre of its column row', () => {
        expect(getHandleTop(0)).toBe(NODE_HEADER_HEIGHT + NODE_ROW_HEIGHT / 2)
        expect(getHandleTop(3)).toBe(NODE_HEADER_HEIGHT + 3 * NODE_ROW_HEIGHT + NODE_ROW_HEIGHT / 2)
    })

    test('handles of consecutive rows are exactly one row apart', () => {
        expect(getHandleTop(1) - getHandleTop(0)).toBe(NODE_ROW_HEIGHT)
    })

    test('the card height covers the header, every row and the bottom padding', () => {
        expect(getNodeHeight(0)).toBe(NODE_HEADER_HEIGHT + NODE_PADDING_BOTTOM)
        expect(getNodeHeight(4)).toBe(NODE_HEADER_HEIGHT + 4 * NODE_ROW_HEIGHT + NODE_PADDING_BOTTOM)
    })

    test('the last handle stays inside the card', () => {
        const columns = 6

        expect(getHandleTop(columns - 1)).toBeLessThan(getNodeHeight(columns))
    })

    test('keeps the node width used by the saved positions', () => {
        expect(NODE_WIDTH).toBe(320)
    })
})
