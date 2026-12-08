import { expect, test, describe } from 'vitest'
import {
    postgresTypeArray,
    groupedPostgresTypeArray,
    postgresTypeArrayString,
    postgresTypeGroup,
} from "../../src/data/database/postgresType"

describe('postgresTypeArray', () => {
    test('is not empty', () => {
        expect(postgresTypeArray.length).toBeGreaterThan(0)
    })

    test('every entry has the required keys', () => {
        for (const type of postgresTypeArray) {
            expect(typeof type.label).toBe('string')
            expect(typeof type.value).toBe('string')
            expect(typeof type.group).toBe('string')
            expect(['string', 'number', 'boolean', 'object', 'null', 'Date']).toContain(type.tsTypes)

            expect(type.knexKey).toBeTypeOf('object')
            expect(typeof type.knexKey.key).toBe('string')
            expect(type.sqLiteKey).toHaveProperty('key')
            expect(type.mySQLKey).toHaveProperty('key')
            expect(type.prismaKey).toHaveProperty('key')
            expect(type.prismaKey.nativeAttribute).toHaveProperty('psql')
            expect(type.prismaKey.nativeAttribute).toHaveProperty('mySQL')
            expect(type.drizzleKey).toBeTypeOf('object')
        }
    })

    test('has unique type values', () => {
        const values = postgresTypeArray.map(v => v.value)

        expect(new Set(values).size).toBe(values.length)
    })

    test('contains the common postgres types', () => {
        expect(postgresTypeArrayString.has('bigint')).toBe(true)
        expect(postgresTypeArrayString.has('boolean')).toBe(true)
        expect(postgresTypeArrayString.has('varchar')).toBe(true)
        expect(postgresTypeArrayString.has('date')).toBe(true)
    })
})

describe('postgresTypeArrayString', () => {
    test('holds every type value', () => {
        expect(postgresTypeArrayString.size).toBe(postgresTypeArray.length)

        for (const type of postgresTypeArray) {
            expect(postgresTypeArrayString.has(type.value)).toBe(true)
        }
    })
})

describe('postgresTypeGroup', () => {
    test('holds every group without duplicates', () => {
        const groups = postgresTypeArray.map(v => v.group)

        expect(new Set(postgresTypeGroup).size).toBe(postgresTypeGroup.length)
        expect(postgresTypeGroup).toEqual(Array.from(new Set(groups)))
    })
})

describe('groupedPostgresTypeArray', () => {
    test('has one entry per group', () => {
        expect(groupedPostgresTypeArray).toHaveLength(postgresTypeGroup.length)
        expect(groupedPostgresTypeArray.map(v => v.group).sort()).toEqual([...postgresTypeGroup].sort())
    })

    test('exposes only value and label for each item', () => {
        for (const group of groupedPostgresTypeArray) {
            expect(group.items.length).toBeGreaterThan(0)

            for (const item of group.items) {
                expect(Object.keys(item).sort()).toEqual(['label', 'value'])
            }
        }
    })

    test('covers every type exactly once', () => {
        const items = groupedPostgresTypeArray.flatMap(v => v.items)

        expect(items).toHaveLength(postgresTypeArray.length)
        expect(new Set(items.map(v => v.value)).size).toBe(postgresTypeArray.length)
    })
})
