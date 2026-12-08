import { expect, test, describe } from 'vitest'
import { tab, firstStrUpper, firstStrLower } from "../../src/utilis/generateTab"
import { uuidGen } from "../../src/utilis/uuidGen"

describe('tab', () => {
    test('normal functions test', () => {
        expect(tab()).toBe(`\t\t`);
        expect(tab(3)).toBe(`\t\t\t`);
        expect(tab(7)).toBe(`\t\t\t\t\t\t\t`);
        expect(tab(-1)).toBe(``);
    })

    test('zero and single tab', () => {
        expect(tab(0)).toBe(``);
        expect(tab(1)).toBe(`\t`);
    })
})

describe('firstStrUpper', () => {
    test('upper cases the first character only', () => {
        expect(firstStrUpper('hello')).toBe('Hello');
        expect(firstStrUpper('hello world')).toBe('Hello world');
        expect(firstStrUpper('Hello')).toBe('Hello');
        expect(firstStrUpper('aBC')).toBe('ABC');
    })

    test('keeps strings without a leading letter untouched', () => {
        expect(firstStrUpper('')).toBe('');
        expect(firstStrUpper('1abc')).toBe('1abc');
        expect(firstStrUpper('_abc')).toBe('_abc');
    })

    test('handles non ascii first character', () => {
        expect(firstStrUpper('über')).toBe('Über');
    })
})

describe('firstStrLower', () => {
    test('lower cases the first character only', () => {
        expect(firstStrLower('Hello')).toBe('hello');
        expect(firstStrLower('Hello World')).toBe('hello World');
        expect(firstStrLower('hello')).toBe('hello');
        expect(firstStrLower('ABC')).toBe('aBC');
    })

    test('keeps strings without a leading letter untouched', () => {
        expect(firstStrLower('')).toBe('');
        expect(firstStrLower('1ABC')).toBe('1ABC');
        expect(firstStrLower('_ABC')).toBe('_ABC');
    })
})

describe('uuidGen', () => {
    test('normal functions test', () => { 
        expect(uuidGen()).toHaveLength(32);
        expect(uuidGen(18)).toHaveLength(18);
    })

    test('falls back to the default length for non positive input', () => {
        expect(uuidGen(0)).toHaveLength(32);
        expect(uuidGen(-1)).toHaveLength(32);
        expect(uuidGen(-100)).toHaveLength(32);
    })

    test('only uses the expected hash table characters', () => {
        expect(uuidGen(64)).toMatch(/^[a-f0-9-]+$/);
    })

    test('keeps the uuid dash positions for the default length', () => {
        const uuid = uuidGen();

        expect(uuid[8]).toBe('-');
        expect(uuid[13]).toBe('-');
        expect(uuid[18]).toBe('-');
        expect(uuid[23]).toBe('-');
    })

    test('generates different values on each call', () => {
        const generated = new Set(Array.from({ length: 50 }, () => uuidGen()));

        expect(generated.size).toBe(50);
    })
})
