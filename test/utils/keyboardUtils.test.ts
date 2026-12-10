// @vitest-environment jsdom
import { afterEach, describe, expect, test } from 'vitest'

import { canUseGlobalHistory, isEditableTarget, isModalOpen } from '../../src/utilis/keyboardUtils'

afterEach(() => {
    document.body.innerHTML = ''
})

describe('isEditableTarget', () => {
    test('recognises the text fields a user types in', () => {
        const input = document.createElement('input')
        const textarea = document.createElement('textarea')
        const select = document.createElement('select')

        expect(isEditableTarget(input)).toBe(true)
        expect(isEditableTarget(textarea)).toBe(true)
        expect(isEditableTarget(select)).toBe(true)
    })

    test('recognises contenteditable hosts', () => {
        const editable = document.createElement('div')
        editable.setAttribute('contenteditable', 'true')

        expect(isEditableTarget(editable)).toBe(true)

        const bare = document.createElement('div')
        bare.setAttribute('contenteditable', '')

        expect(isEditableTarget(bare)).toBe(true)
    })

    test('treats buttons, the body and nothing as non editable', () => {
        expect(isEditableTarget(document.createElement('button'))).toBe(false)
        expect(isEditableTarget(document.body)).toBe(false)
        expect(isEditableTarget(null)).toBe(false)
        expect(isEditableTarget(undefined)).toBe(false)
    })
})

describe('isModalOpen', () => {
    test('is false on an empty document', () => {
        expect(isModalOpen()).toBe(false)
    })

    test('detects a Mantine modal body', () => {
        const modal = document.createElement('div')
        modal.className = 'mantine-Modal-content'
        document.body.appendChild(modal)

        expect(isModalOpen()).toBe(true)
    })

    test('detects a Mantine drawer body', () => {
        const drawer = document.createElement('div')
        drawer.className = 'mantine-Drawer-content'
        document.body.appendChild(drawer)

        expect(isModalOpen()).toBe(true)
    })
})

describe('canUseGlobalHistory', () => {
    test('is true when nothing is open and nothing is focused', () => {
        expect(canUseGlobalHistory()).toBe(true)
    })

    test('is false while a dialog is open', () => {
        const modal = document.createElement('div')
        modal.className = 'mantine-Modal-content'
        document.body.appendChild(modal)

        expect(canUseGlobalHistory()).toBe(false)
    })

    test('is false while a text field has focus', () => {
        const input = document.createElement('input')
        document.body.appendChild(input)
        input.focus()

        expect(canUseGlobalHistory()).toBe(false)
    })
})
