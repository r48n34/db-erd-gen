import { describe, expect, test } from 'vitest'
import type { Table } from '../../../src/interface/inputData'
import {
    findPostgresType,
    fallbackPostgresType,
    getPostgresType,
    isIntegerLikeType,
    INTEGER_LIKE_TYPES,
    sortTablesByDependency,
} from '../../../src/utilis/dataBase/typeLookup'

const table = (name: string, deps: string[] = []): Table => ({
    name,
    columns: [
        { name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: true },
        ...deps.map(dep => ({
            name: `${dep}_id`,
            dataType: 'integer',
            isPrimaryKey: false,
            notNull: false,
            foreignTo: { name: dep, column: 'id' },
        })),
    ],
})

describe('findPostgresType / getPostgresType', () => {
    test('finds a known type', () => {
        expect(findPostgresType('varchar')?.value).toBe('varchar')
        expect(getPostgresType('varchar').value).toBe('varchar')
    })

    test('returns undefined for an unknown type', () => {
        expect(findPostgresType('nope')).toBeUndefined()
    })

    test('never returns undefined', () => {
        const entry = getPostgresType('nope')

        expect(entry.value).toBe('nope')
        expect(entry.group).toBe('unknown')
        expect(entry.tsTypes).toBe('string')
        expect(entry.knexKey).toEqual({ key: 'specificType', specificTypeName: 'nope' })
        expect(entry.sqLiteKey.key).toBe('TEXT')
        expect(entry.mySQLKey.key).toBe('TEXT')
        expect(entry.prismaKey.key).toBe('Unsupported("nope")')
        expect(entry.prismaKey.nativeAttribute).toEqual({ psql: null, mySQL: null })
        expect(entry.drizzleKey).toEqual({ psql: 'text()', mySQL: 'text()', sqlite: 'text()' })
    })

    test('the fallback does not share state between calls', () => {
        const a = fallbackPostgresType('a')
        const b = fallbackPostgresType('b')

        expect(a.value).toBe('a')
        expect(b.value).toBe('b')
        expect(a).not.toBe(b)
    })
})

describe('isIntegerLikeType', () => {
    test('accepts the integer family', () => {
        for (const type of INTEGER_LIKE_TYPES) {
            expect(isIntegerLikeType(type)).toBe(true)
        }
    })

    test('rejects everything else', () => {
        expect(isIntegerLikeType('uuid')).toBe(false)
        expect(isIntegerLikeType('varchar')).toBe(false)
        expect(isIntegerLikeType('')).toBe(false)
    })
})

describe('sortTablesByDependency', () => {
    test('keeps an already ordered list untouched', () => {
        const tables = [table('a'), table('b'), table('c')]

        expect(sortTablesByDependency(tables).map(v => v.name)).toEqual(['a', 'b', 'c'])
    })

    test('moves a referenced table in front of the table that references it', () => {
        const tables = [table('child', ['parent']), table('parent')]

        expect(sortTablesByDependency(tables).map(v => v.name)).toEqual(['parent', 'child'])
    })

    test('resolves a chain of dependencies', () => {
        const tables = [table('c', ['b']), table('b', ['a']), table('a')]

        expect(sortTablesByDependency(tables).map(v => v.name)).toEqual(['a', 'b', 'c'])
    })

    test('ignores a reference to a table that is not part of the scheme', () => {
        const tables = [table('a', ['ghost']), table('b')]

        expect(sortTablesByDependency(tables).map(v => v.name)).toEqual(['a', 'b'])
    })

    test('ignores a self reference', () => {
        const tables = [table('a', ['a']), table('b', ['a'])]

        expect(sortTablesByDependency(tables).map(v => v.name)).toEqual(['a', 'b'])
    })

    test('tolerates a cycle without hanging or dropping tables', () => {
        const tables = [table('a', ['b']), table('b', ['a'])]

        const sorted = sortTablesByDependency(tables)

        expect(sorted.map(v => v.name).sort()).toEqual(['a', 'b'])
    })

    test('does not mutate the input array', () => {
        const tables = [table('child', ['parent']), table('parent')]

        sortTablesByDependency(tables)

        expect(tables.map(v => v.name)).toEqual(['child', 'parent'])
    })

    test('handles an empty list', () => {
        expect(sortTablesByDependency([])).toEqual([])
    })
})
