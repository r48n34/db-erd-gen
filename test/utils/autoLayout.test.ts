import { describe, expect, test } from 'vitest'

import { computeAutoLayout } from '../../src/utilis/layout/autoLayout'
import { getNodeHeight, NODE_WIDTH } from '../../src/components/node/nodeLayout'
import type { Column, Table } from '../../src/interface/inputData'

const PADDING = 80
const COLUMN_GAP = 160
const ROW_GAP = 80

function column(name: string, foreignTo?: { name: string, column: string }): Column {
    return {
        name,
        dataType: 'integer',
        isPrimaryKey: name === 'id',
        notNull: true,
        ...(foreignTo ? { foreignTo } : {}),
    }
}

function table(name: string, columns: Column[]): Table {
    return { name, columns }
}

const users = table('users', [column('id'), column('email')])
const posts = table('posts', [column('id'), column('user_id', { name: 'users', column: 'id' })])
const comments = table('comments', [column('id'), column('post_id', { name: 'posts', column: 'id' })])

describe('computeAutoLayout', () => {
    test('returns nothing for an empty schema', () => {
        expect(computeAutoLayout([])).toEqual({})
    })

    test('places a single table at the padding of the first column', () => {
        expect(computeAutoLayout([users])).toEqual({
            users: { x: PADDING, y: PADDING },
        })
    })

    test('pushes a referencing table one column to the right', () => {
        const positions = computeAutoLayout([posts, users])

        expect(positions.users).toEqual({ x: PADDING, y: PADDING })
        expect(positions.posts).toEqual({ x: PADDING + NODE_WIDTH + COLUMN_GAP, y: PADDING })
    })

    test('follows a chain of references', () => {
        const positions = computeAutoLayout([comments, posts, users])
        const step = NODE_WIDTH + COLUMN_GAP

        expect(positions.users.x).toBe(PADDING)
        expect(positions.posts.x).toBe(PADDING + step)
        expect(positions.comments.x).toBe(PADDING + 2 * step)
    })

    test('stacks a layer by name and separates the cards by a row gap', () => {
        const audit = table('audit', [column('id')])
        const auditPost = table('audit_post', [column('id'), column('audit_id', { name: 'audit', column: 'id' })])

        const positions = computeAutoLayout([users, posts, audit, auditPost])

        // layer 0 holds audit and users, sorted by name
        expect(positions.audit).toEqual({ x: PADDING, y: PADDING })
        expect(positions.users).toEqual({
            x: PADDING,
            y: PADDING + getNodeHeight(audit.columns.length) + ROW_GAP,
        })

        // layer 1 holds audit_post and posts, again sorted by name
        const layerOneX = PADDING + NODE_WIDTH + COLUMN_GAP

        expect(positions.audit_post).toEqual({ x: layerOneX, y: PADDING })
        expect(positions.posts).toEqual({
            x: layerOneX,
            y: PADDING + getNodeHeight(auditPost.columns.length) + ROW_GAP,
        })
    })

    test('is deterministic between two runs', () => {
        const first = computeAutoLayout([users, posts, comments])
        const second = computeAutoLayout([comments, users, posts])

        expect(first).toEqual(second)
    })

    test('a self reference does not create a column of its own', () => {
        const node = table('node', [column('id'), column('parent_id', { name: 'node', column: 'id' })])

        expect(computeAutoLayout([node])).toEqual({ node: { x: PADDING, y: PADDING } })
    })

    test('a cycle terminates and still places both tables', () => {
        const a = table('a', [column('id'), column('b_id', { name: 'b', column: 'id' })])
        const b = table('b', [column('id'), column('a_id', { name: 'a', column: 'id' })])

        const positions = computeAutoLayout([a, b])

        expect(Object.keys(positions).sort()).toEqual(['a', 'b'])
        // both are on some column, but not on the same one
        expect(positions.a.x).not.toBe(positions.b.x)
    })

    test('a dangling reference is ignored', () => {
        const orphan = table('orphan', [column('id'), column('ghost_id', { name: 'ghost', column: 'id' })])

        expect(computeAutoLayout([orphan])).toEqual({ orphan: { x: PADDING, y: PADDING } })
    })

    test('rows accumulate the height of the tables above them', () => {
        const small = table('small', [column('id')])
        const big = table('big', [column('id'), column('a'), column('b')])

        const positions = computeAutoLayout([big, small])

        expect(positions.big).toEqual({ x: PADDING, y: PADDING })
        expect(positions.small).toEqual({
            x: PADDING,
            y: PADDING + getNodeHeight(big.columns.length) + ROW_GAP,
        })
    })
})
