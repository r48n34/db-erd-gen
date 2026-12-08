import { beforeEach, expect, test, describe } from 'vitest'
import useSettingStore from "../../src/store/settingStore"

beforeEach(() => {
    useSettingStore.setState({ settings: { defaultToNotNull: false } })
})

describe('useSettingStore', () => {
    test('starts with the default settings', () => {
        expect(useSettingStore.getState().settings).toEqual({ defaultToNotNull: false })
    })

    test('exposes the adjustSingleSetting action', () => {
        expect(typeof useSettingStore.getState().adjustSingleSetting).toBe('function')
    })

    test('updates a single setting', () => {
        useSettingStore.getState().adjustSingleSetting('defaultToNotNull', true)

        expect(useSettingStore.getState().settings.defaultToNotNull).toBe(true)
    })

    test('keeps the other settings untouched', () => {
        useSettingStore.setState({
            settings: { defaultToNotNull: false, extra: 'keep me' } as never,
        })

        useSettingStore.getState().adjustSingleSetting('defaultToNotNull', true)

        expect(useSettingStore.getState().settings).toEqual({
            defaultToNotNull: true,
            extra: 'keep me',
        })
    })

    test('can store a new setting key', () => {
        useSettingStore.getState().adjustSingleSetting('newSetting' as never, 42)

        expect((useSettingStore.getState().settings as Record<string, unknown>).newSetting).toBe(42)
    })

    test('persists the settings into localStorage', () => {
        useSettingStore.getState().adjustSingleSetting('defaultToNotNull', true)

        const persisted = localStorage.getItem('setting-storage')

        expect(persisted).not.toBeNull()
        expect(JSON.parse(persisted as string).state.settings.defaultToNotNull).toBe(true)
    })
})
