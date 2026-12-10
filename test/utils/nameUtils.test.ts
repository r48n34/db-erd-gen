import { describe, expect, test } from 'vitest'

import { normalizeName, uniqueTableName } from '../../src/utilis/nameUtils'

describe('normalizeName', () => {
    test('lower cases and trims', () => {
        expect(normalizeName('  Users ')).toBe('users')
    })

    test('turns spaces into underscores', () => {
        expect(normalizeName('My Table')).toBe('my_table')
        expect(normalizeName('my  table')).toBe('my__table')
    })

    test('leaves an already normalised name alone', () => {
        expect(normalizeName('order_items')).toBe('order_items')
    })

    test('handles an empty string', () => {
        expect(normalizeName('   ')).toBe('')
    })
})

describe('uniqueTableName', () => {
    test('uses the _copy suffix for the first copy', () => {
        expect(uniqueTableName('users', ['users'])).toBe('users_copy')
    })

    test('counts up while the suffix is taken', () => {
        expect(uniqueTableName('users', ['users', 'users_copy'])).toBe('users_copy_2')
        expect(uniqueTableName('users', ['users', 'users_copy', 'users_copy_2'])).toBe('users_copy_3')
    })

    test('accepts any iterable of taken names', () => {
        expect(uniqueTableName('users', new Set(['users', 'users_copy']))).toBe('users_copy_2')
    })

    test('ignores unrelated names', () => {
        expect(uniqueTableName('posts', ['users', 'comments'])).toBe('posts_copy')
    })
})
