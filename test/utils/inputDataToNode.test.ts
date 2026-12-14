import { expect, test, describe } from 'vitest'
import type { Table } from "../../src/interface/inputData"
import { inputDataToNodeAndEdges } from "../../src/utilis/inputData/inputDataToNode"

const users: Table = {
    name: 'users',
    columns: [
        { name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: false },
        { name: 'username', dataType: 'varchar', isPrimaryKey: false, notNull: true },
    ],
}

const posts: Table = {
    name: 'posts',
    columns: [
        { name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: false },
        {
            name: 'user_id',
            dataType: 'integer',
            isPrimaryKey: false,
            notNull: false,
            foreignTo: { name: 'users', column: 'id' },
        },
    ],
}

describe('inputDataToNodeAndEdges', () => {
    test('returns empty collections for an empty table list', () => {
        expect(inputDataToNodeAndEdges([])).toEqual({ nodes: [], edges: [] })
    })

    test('creates one custom node per table', () => {
        const { nodes } = inputDataToNodeAndEdges([users, posts])

        expect(nodes).toHaveLength(2)
        expect(nodes.map(v => v.id)).toEqual(['users', 'posts'])
        expect(nodes.every(v => v.type === 'textUpdater')).toBe(true)
    })

    test('keeps the table information inside the node data', () => {
        const { nodes } = inputDataToNodeAndEdges([users])
        const [node] = nodes

        expect(node.data).toEqual({
            name: 'users',
            columns: users.columns,
            position: { x: 200, y: 500 },
        })
    })

    test('leaves room for each 320px card and its edges', () => {
        const { nodes } = inputDataToNodeAndEdges([users, posts])

        expect(nodes[0].position).toEqual({ x: 200, y: 500 })
        expect(nodes[1].position).toEqual({ x: 600, y: 500 })
    })

    test('uses the stored position when the table has one', () => {
        const positioned: Table = { ...users, position: { x: 42, y: 84 } }
        const { nodes } = inputDataToNodeAndEdges([positioned])

        expect(nodes[0].position).toEqual({ x: 42, y: 84 })
        expect(nodes[0].data.position).toEqual({ x: 42, y: 84 })
    })

    test('creates no edge when no column has a foreign key', () => {
        const { edges } = inputDataToNodeAndEdges([users])

        expect(edges).toEqual([])
    })

    test('creates one edge per foreign key column', () => {
        const { edges } = inputDataToNodeAndEdges([users, posts])

        expect(edges).toHaveLength(1)
        expect(edges[0]).toEqual({
            id: 'reactflow__users_id_right_posts_user_id_left_gen',
            source: 'users',
            sourceHandle: 'users_id_right',
            target: 'posts',
            targetHandle: 'posts_user_id_left',
        })
    })

    test('emits one node per distinct table name', () => {
        const duplicate: Table = {
            name: 'users',
            columns: [{ name: 'email', dataType: 'varchar', isPrimaryKey: false, notNull: false }],
        }

        const { nodes } = inputDataToNodeAndEdges([users, duplicate])

        // A table name is the node id, so a duplicate would produce two nodes with
        // the same React Flow id and an unrenderable branch
        expect(nodes.map(v => v.id)).toEqual(['users'])
        expect(nodes[0].data.columns).toEqual(users.columns)
    })

    test('checks foreign keys against the same first duplicate the canvas displays', () => {
        const duplicate = { ...users, columns: [] }
        expect(inputDataToNodeAndEdges([users, duplicate, posts]).edges).toHaveLength(1)
        expect(inputDataToNodeAndEdges([duplicate, users, posts]).edges).toHaveLength(0)
    })

    test('creates an edge for every foreign key of every table', () => {
        const comments: Table = {
            name: 'comments',
            columns: [
                {
                    name: 'post_id',
                    dataType: 'integer',
                    isPrimaryKey: false,
                    notNull: false,
                    foreignTo: { name: 'posts', column: 'id' },
                },
                {
                    name: 'author_id',
                    dataType: 'integer',
                    isPrimaryKey: false,
                    notNull: false,
                    foreignTo: { name: 'users', column: 'id' },
                },
            ],
        }

        const { edges } = inputDataToNodeAndEdges([users, posts, comments])

        expect(edges).toHaveLength(3)
        expect(edges.map(v => v.targetHandle)).toEqual([
            'posts_user_id_left',
            'comments_post_id_left',
            'comments_author_id_left',
        ])
    })
})
