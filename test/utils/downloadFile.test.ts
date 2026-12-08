import { afterEach, expect, test, describe, vi } from 'vitest'
import { toDownloadFile } from "../../src/utilis/dataBase/downloadFile"

afterEach(() => {
    vi.unstubAllGlobals()
})

describe('toDownloadFile', () => {
    test('creates and clicks an anchor with the given href and file name', () => {
        const link = { href: '', download: '', click: vi.fn() }
        const createElement = vi.fn(() => link)

        vi.stubGlobal('window', {})
        vi.stubGlobal('document', { createElement })

        toDownloadFile('data:text/plain;charset=utf-8,hello', 'scheme.sql')

        expect(createElement).toHaveBeenCalledWith('a')
        expect(link.href).toBe('data:text/plain;charset=utf-8,hello')
        expect(link.download).toBe('scheme.sql')
        expect(link.click).toHaveBeenCalledTimes(1)
    })

    test('does nothing when there is no window (server side)', () => {
        const createElement = vi.fn()

        vi.stubGlobal('window', undefined)
        vi.stubGlobal('document', { createElement })

        expect(() => toDownloadFile('data:text/plain,hello', 'scheme.sql')).not.toThrow()
        expect(createElement).not.toHaveBeenCalled()
    })
})
