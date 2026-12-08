import { expect, test, describe } from 'vitest'
import { importString, grandData } from "../../src/data/testInputData"
import { jsonImportScheme } from "../../src/interface/inputData"

describe('testInputData', () => {
    test('importString is valid json matching the import schema', () => {
        const parsed = JSON.parse(importString)

        expect(() => jsonImportScheme.parse(parsed)).not.toThrow()
    })

    test('grandData is the parsed importString', () => {
        expect(grandData).toEqual(JSON.parse(importString))
    })

    test('contains the users and blog_content sample tables', () => {
        expect(grandData.map(v => v.name)).toEqual(['users', 'blog_content'])
    })

    test('blog_content references users through a foreign key', () => {
        const blogContent = grandData.find(v => v.name === 'blog_content')
        const usersId = blogContent?.columns.find(v => v.name === 'users_id')

        expect(usersId?.foreignTo).toEqual({ name: 'users', column: 'id' })
    })

    test('every table has a position', () => {
        for (const table of grandData) {
            expect(table.position).toBeTypeOf('object')
            expect(typeof table.position?.x).toBe('number')
            expect(typeof table.position?.y).toBe('number')
        }
    })
})
