import { beforeEach, expect, test, describe } from 'vitest'
import type { Table } from "../../src/interface/inputData"
import useTemplateStore from "../../src/store/templateStore"

const sampleTables: Table[] = [
    {
        name: 'users',
        columns: [
            { name: 'id', dataType: 'serial', isPrimaryKey: true, notNull: false },
        ],
    },
]

beforeEach(() => {
    useTemplateStore.setState({ templateArray: [], update: 0 })
})

describe('useTemplateStore', () => {
    test('starts empty', () => {
        const state = useTemplateStore.getState()

        expect(state.templateArray).toEqual([])
        expect(state.update).toBe(0)
    })

    test('adds a template with name, data and added date', () => {
        useTemplateStore.getState().addTemplate('my template', sampleTables)

        const { templateArray, update } = useTemplateStore.getState()

        expect(templateArray).toHaveLength(1)
        expect(templateArray[0].name).toBe('my template')
        expect(templateArray[0].data).toEqual(sampleTables)
        expect(typeof templateArray[0].addedDate).toBe('string')
        expect(Number.isNaN(Date.parse(templateArray[0].addedDate as string))).toBe(false)
        expect(update).toBe(1)
    })

    test('ignores a duplicated template name but still bumps update', () => {
        const store = useTemplateStore.getState()

        store.addTemplate('my template', sampleTables)
        store.addTemplate('my template', [])

        const { templateArray, update } = useTemplateStore.getState()

        expect(templateArray).toHaveLength(1)
        expect(templateArray[0].data).toEqual(sampleTables)
        expect(update).toBe(2)
    })

    test('keeps templates with different names', () => {
        const store = useTemplateStore.getState()

        store.addTemplate('first', sampleTables)
        store.addTemplate('second', [])

        expect(useTemplateStore.getState().templateArray.map(v => v.name)).toEqual(['first', 'second'])
    })

    test('deletes a single template by name', () => {
        const store = useTemplateStore.getState()

        store.addTemplate('first', sampleTables)
        store.addTemplate('second', sampleTables)
        store.deleteOneTemplate('first')

        const { templateArray, update } = useTemplateStore.getState()

        expect(templateArray.map(v => v.name)).toEqual(['second'])
        expect(update).toBe(3)
    })

    test('does nothing when deleting an unknown template name', () => {
        const store = useTemplateStore.getState()

        store.addTemplate('first', sampleTables)
        store.deleteOneTemplate('unknown')

        expect(useTemplateStore.getState().templateArray.map(v => v.name)).toEqual(['first'])
    })

    test('deletes every template', () => {
        const store = useTemplateStore.getState()

        store.addTemplate('first', sampleTables)
        store.addTemplate('second', sampleTables)
        store.deleteAllTemplate()

        const { templateArray, update } = useTemplateStore.getState()

        expect(templateArray).toEqual([])
        expect(update).toBe(3)
    })

    test('persists the templates into localStorage', () => {
        useTemplateStore.getState().addTemplate('persisted', sampleTables)

        const persisted = localStorage.getItem('template-data-storage')

        expect(persisted).not.toBeNull()
        expect(JSON.parse(persisted as string).state.templateArray[0].name).toBe('persisted')
    })
})
