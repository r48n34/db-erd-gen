import { afterEach, beforeEach, expect, test, describe, vi } from 'vitest'
import type { Table } from "../../src/interface/inputData"

vi.mock('../../src/utilis/dataBase/downloadFile', () => ({
    toDownloadFile: vi.fn(),
}))

import { exportJsonFormat, importJsonFormat } from "../../src/utilis/dataBase/jsonFormat"
import { toDownloadFile } from "../../src/utilis/dataBase/downloadFile"

const tables: Table[] = [
    {
        name: 'users',
        columns: [
            { name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: false },
        ],
        position: { x: 10, y: 20 },
    },
]

const dataUriPrefix = 'data:text/json;charset=utf-8,'

beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2024-01-02T03:04:05.000Z'))
})

afterEach(() => {
    vi.useRealTimers()
})

describe('exportJsonFormat', () => {
    test('downloads the tables as an encoded json data uri', () => {
        exportJsonFormat(tables)

        expect(toDownloadFile).toHaveBeenCalledTimes(1)

        const [dataUri, fileName] = vi.mocked(toDownloadFile).mock.calls[0]

        expect(dataUri.startsWith(dataUriPrefix)).toBe(true)
        expect(JSON.parse(decodeURIComponent(dataUri.slice(dataUriPrefix.length)))).toEqual(tables)
        expect(fileName).toBe(`data-${new Date('2024-01-02T03:04:05.000Z').getTime()}.json`)
    })

    test('supports an empty table list', () => {
        exportJsonFormat([])

        const [dataUri, fileName] = vi.mocked(toDownloadFile).mock.calls[0]

        expect(decodeURIComponent(dataUri.slice(dataUriPrefix.length))).toBe('[]')
        expect(fileName).toMatch(/^data-\d+\.json$/)
    })
})

describe('importJsonFormat', () => {
    test('parses a json string into objects', () => {
        expect(importJsonFormat('{"name":"users"}')).toEqual({ name: 'users' })
        expect(importJsonFormat('[1,2,3]')).toEqual([1, 2, 3])
    })

    test('round trips the exported tables', () => {
        exportJsonFormat(tables)

        const [dataUri] = vi.mocked(toDownloadFile).mock.calls[0]

        expect(importJsonFormat(decodeURIComponent(dataUri.slice(dataUriPrefix.length)))).toEqual(tables)
    })

    test('throws on invalid json', () => {
        expect(() => importJsonFormat('not json')).toThrow()
    })
})
