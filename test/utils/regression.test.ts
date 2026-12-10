import { afterEach, describe, expect, test, vi } from 'vitest'
import type { Table } from '../../src/interface/inputData'
import { uuidGen } from '../../src/utilis/uuidGen'
import { readJsonFromFile } from '../../src/utilis/fileUtils'
import { inputDataToNodeAndEdges } from '../../src/utilis/inputData/inputDataToNode'
import { postgresTypeArray } from '../../src/data/database/postgresType'

afterEach(() => {
    vi.restoreAllMocks()
})

describe('uuidGen', () => {
    test('never emits the literal "undefined" when Math.random returns 0', () => {
        vi.spyOn(Math, 'random').mockReturnValue(0)

        const uuid = uuidGen(32)

        expect(uuid).not.toContain('undefined')
        expect(uuid).toMatch(/^[a-f0-9-]{32}$/)
    })

    test('never emits the literal "undefined" when Math.random returns almost 1', () => {
        vi.spyOn(Math, 'random').mockReturnValue(0.9999999999)

        expect(uuidGen(32)).not.toContain('undefined')
    })

    test('uses the full charset for every position', () => {
        vi.spyOn(Math, 'random').mockReturnValue(0.9999999999)

        expect(uuidGen(8)).toBe('99999999')
    })
})

describe('readJsonFromFile error handling', () => {
    class ErrorReader {
        onload: (() => void) | null = null
        onerror: (() => void) | null = null
        onabort: (() => void) | null = null
        result: string | null = null

        readAsText() {
            this.onerror?.()
        }
    }

    class AbortReader extends ErrorReader {
        readAsText() {
            this.onabort?.()
        }
    }

    const originalReader = (globalThis as { FileReader?: unknown }).FileReader

    afterEach(() => {
        ;(globalThis as { FileReader?: unknown }).FileReader = originalReader
    })

    test('resolves an empty string when the read fails', async () => {
        ;(globalThis as { FileReader?: unknown }).FileReader = ErrorReader

        await expect(readJsonFromFile({} as File)).resolves.toBe('')
    })

    test('resolves an empty string when the read is aborted', async () => {
        ;(globalThis as { FileReader?: unknown }).FileReader = AbortReader

        await expect(readJsonFromFile({} as File)).resolves.toBe('')
    })
})

describe('inputDataToNodeAndEdges', () => {
    const parent: Table = {
        name: 'parent',
        columns: [{ name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: true }],
        position: { x: 1000, y: 10 },
    }

    test('skips an edge that points at a table which is not part of the scheme', () => {
        const orphan: Table = {
            name: 'orphan',
            columns: [
                { name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: true },
                { name: 'ghost_id', dataType: 'integer', isPrimaryKey: false, notNull: false, foreignTo: { name: 'ghost', column: 'id' } },
            ],
        }

        const { nodes, edges } = inputDataToNodeAndEdges([parent, orphan])

        expect(nodes.map(v => v.id)).toEqual(['parent', 'orphan'])
        expect(edges).toEqual([])
    })

    test('skips an edge that points at a column which does not exist', () => {
        const child: Table = {
            name: 'child',
            columns: [
                { name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: true },
                { name: 'parent_id', dataType: 'integer', isPrimaryKey: false, notNull: false, foreignTo: { name: 'parent', column: 'missing' } },
            ],
        }

        const { edges } = inputDataToNodeAndEdges([parent, child])

        expect(edges).toEqual([])
    })

    test('places a new table after the right-most positioned table', () => {
        const fresh: Table = {
            name: 'fresh',
            columns: [{ name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: true }],
        }

        const { nodes } = inputDataToNodeAndEdges([parent, fresh])

        expect(nodes.find(v => v.id === 'parent')?.position).toEqual({ x: 1000, y: 10 })
        expect(nodes.find(v => v.id === 'fresh')?.position).toEqual({ x: 1250, y: 500 })
    })

    test('gives several new tables different positions', () => {
        const a: Table = { name: 'a', columns: [{ name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: true }] }
        const b: Table = { name: 'b', columns: [{ name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: true }] }

        const { nodes } = inputDataToNodeAndEdges([a, b])

        expect(nodes[0].position).not.toEqual(nodes[1].position)
    })

    test('keeps a valid edge', () => {
        const child: Table = {
            name: 'child',
            columns: [
                { name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: true },
                { name: 'parent_id', dataType: 'integer', isPrimaryKey: false, notNull: false, foreignTo: { name: 'parent', column: 'id' } },
            ],
        }

        const { edges } = inputDataToNodeAndEdges([parent, child])

        expect(edges).toHaveLength(1)
        expect(edges[0].source).toBe('parent')
        expect(edges[0].target).toBe('child')
    })
})

describe('postgresTypeArray', () => {
    test('no type value has a trailing or leading space', () => {
        for (const entry of postgresTypeArray) {
            expect(entry.value).toBe(entry.value.trim())
        }
    })

    test('bit varying is stored without a trailing space', () => {
        expect(postgresTypeArray.some(v => v.value === 'bit varying')).toBe(true)
        expect(postgresTypeArray.some(v => v.value === 'bit varying ')).toBe(false)
    })
})
