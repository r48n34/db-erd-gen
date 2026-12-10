import { beforeEach, expect, test, describe } from 'vitest'
import useSettingStore from "../../src/store/settingStore"

const defaults = {
    defaultToNotNull: false,
    hasSeenWelcome: false,
    hasSeenTour: false,
    showMiniMap: false,
    snapToGrid: false,
    autoFitOnLoad: true,
}

beforeEach(() => {
    useSettingStore.setState({ settings: { ...defaults } })
})

describe('useSettingStore', () => {
    test('starts with the default settings', () => {
        expect(useSettingStore.getState().settings).toEqual(defaults)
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
            settings: { ...defaults, extra: 'keep me' } as never,
        })

        useSettingStore.getState().adjustSingleSetting('defaultToNotNull', true)

        expect(useSettingStore.getState().settings).toEqual({
            ...defaults,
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

    test('merges a stored object missing newer keys over the defaults', () => {
        // A visitor who last saved before this release has only the old key
        localStorage.setItem('setting-storage', JSON.stringify({
            state: { settings: { defaultToNotNull: true } },
            version: 1,
        }))

        const merged = useSettingStore.persist.getOptions().merge?.(
            { settings: { defaultToNotNull: true } },
            useSettingStore.getInitialState(),
        ) as { settings: typeof defaults }

        expect(merged.settings.defaultToNotNull).toBe(true)
        expect(merged.settings.autoFitOnLoad).toBe(true)
        expect(merged.settings.hasSeenWelcome).toBe(false)
    })
})
