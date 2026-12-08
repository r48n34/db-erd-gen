import { expect, test, describe } from 'vitest'
import i18n from "../src/i18n"
import { enLang } from "../src/i18n/en"
import { zhLang } from "../src/i18n/zh"

describe('language resources', () => {
    test('english and chinese share the same translation keys', () => {
        expect(Object.keys(enLang.translation).sort()).toEqual(Object.keys(zhLang.translation).sort())
    })

    test('every translation value is a non empty string', () => {
        for (const lang of [enLang, zhLang]) {
            for (const value of Object.values(lang.translation)) {
                expect(typeof value).toBe('string')
                expect(value.length).toBeGreaterThan(0)
            }
        }
    })
})

describe('i18n instance', () => {
    test('is initialised with english as default language', () => {
        expect(i18n.isInitialized).toBe(true)
        expect(i18n.language).toBe('en')
        expect(i18n.t('Welcome to React')).toBe(enLang.translation['Welcome to React'])
    })

    test('supports switching to chinese', async () => {
        await i18n.changeLanguage('zh')

        expect(i18n.language).toBe('zh')
        expect(i18n.t('Welcome to React')).toBe(zhLang.translation['Welcome to React'])

        await i18n.changeLanguage('en')

        expect(i18n.language).toBe('en')
    })

    test('falls back to the key for an unknown translation', () => {
        expect(i18n.t('Unknown key')).toBe('Unknown key')
    })
})
