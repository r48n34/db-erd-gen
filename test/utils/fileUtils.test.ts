import { afterEach, expect, test, describe, vi } from 'vitest'
import { readJsonFromFile } from "../../src/utilis/fileUtils"

type ReaderLike = {
    result: string | null
    onload: (() => void) | null
    readAsText: (file: File) => void
}

const globalScope = globalThis as unknown as Record<string, unknown>

// `readJsonFromFile` builds its own reader, so the global FileReader has to be
// replaced by a real class (a `vi.fn()` cannot be used with `new` here).
function stubFileReader(readAsText: (this: ReaderLike, file: File) => void) {
    globalScope.FileReader = class StubFileReader {
        result: string | null = null
        onload: (() => void) | null = null

        readAsText(file: File) {
            readAsText.call(this as unknown as ReaderLike, file)
        }
    }
}

afterEach(() => {
    delete globalScope.FileReader
})

describe('readJsonFromFile', () => {
    test('resolves with the text content of the file', async () => {
        stubFileReader(function (this: ReaderLike, file: File) {
            this.result = `content of ${file.name}`
            this.onload?.()
        })

        const file = new File(['{}'], 'scheme.json', { type: 'application/json' })

        await expect(readJsonFromFile(file)).resolves.toBe('content of scheme.json')
    })

    test('passes the given file to the reader', async () => {
        const readAsText = vi.fn(function (this: ReaderLike) {
            this.result = 'ok'
            this.onload?.()
        })

        stubFileReader(readAsText)

        const file = new File(['{}'], 'scheme.json')

        await readJsonFromFile(file)

        expect(readAsText).toHaveBeenCalledTimes(1)
        expect(readAsText).toHaveBeenCalledWith(file)
    })

    test('resolves with an empty string when the reader cannot be created', async () => {
        globalScope.FileReader = class BrokenFileReader {
            constructor() {
                throw new Error('FileReader is not supported')
            }
        }

        const file = new File(['{}'], 'scheme.json')

        await expect(readJsonFromFile(file)).resolves.toBe('')
    })

    test('resolves with an empty string when readAsText throws', async () => {
        stubFileReader(function () {
            throw new Error('unreadable file')
        })

        const file = new File(['{}'], 'scheme.json')

        await expect(readJsonFromFile(file)).resolves.toBe('')
    })
})
