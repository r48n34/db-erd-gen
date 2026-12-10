import { describe, expect, test } from 'vitest'

import { findSchemaTemplate, schemaTemplates } from '../../src/data/schemas'
import { jsonImportScheme } from '../../src/interface/inputData'
import { computeAutoLayout } from '../../src/utilis/layout/autoLayout'

describe('schemaTemplates', () => {
    test('exposes the three curated templates', () => {
        expect(schemaTemplates.map(v => v.id)).toEqual(['blog', 'shop', 'team'])
    })

    test('every template parses with the import schema', () => {
        for (const template of schemaTemplates) {
            expect(() => jsonImportScheme.parse(template.tables)).not.toThrow()
        }
    })

    test('every column id is deterministic and unique inside its template', () => {
        for (const template of schemaTemplates) {
            const ids = template.tables.flatMap(table => table.columns.map(column => column.id))

            expect(ids.every(Boolean)).toBe(true)
            expect(new Set(ids).size).toBe(ids.length)
            expect(ids.every(id => id?.startsWith(template.id + '_'))).toBe(true)
        }
    })

    test('every foreign key points at a table and column that exist', () => {
        for (const template of schemaTemplates) {
            const names = new Set(template.tables.map(table => table.name))

            for (const table of template.tables) {
                for (const column of table.columns) {
                    if (!column.foreignTo) {
                        continue
                    }

                    const target = template.tables.find(v => v.name === column.foreignTo?.name)

                    expect(names.has(column.foreignTo.name)).toBe(true)
                    expect(target?.columns.some(v => v.name === column.foreignTo?.column)).toBe(true)
                    expect(table.name).not.toBe(column.foreignTo.name)
                }
            }
        }
    })

    test('every table has a position the layout can work with', () => {
        for (const template of schemaTemplates) {
            for (const table of template.tables) {
                expect(typeof table.position?.x).toBe('number')
                expect(typeof table.position?.y).toBe('number')
            }
        }
    })

    test('the tables do not overlap on load', () => {
        for (const template of schemaTemplates) {
            const corners = template.tables.map(table => table.position?.x + ':' + table.position?.y)

            expect(new Set(corners).size).toBe(corners.length)
        }
    })

    test('auto-arranging a template keeps every table', () => {
        for (const template of schemaTemplates) {
            const positions = computeAutoLayout(template.tables)

            expect(Object.keys(positions)).toHaveLength(template.tables.length)
        }
    })

    test('findSchemaTemplate looks a template up by id', () => {
        expect(findSchemaTemplate('shop')?.name).toBe('Shop')
        expect(findSchemaTemplate('nope')).toBeUndefined()
    })
})
