import { expect, test, describe, vi } from 'vitest'

vi.mock('@mantine/notifications', () => ({
    showNotification: vi.fn(),
}))

import { showNotification } from '@mantine/notifications'
import {
    failedDelete,
    notifyError,
    notifySuccess,
} from "../../src/utilis/notificationUtilis"

describe('failedDelete', () => {
    test('shows a red notification listing the blocking references', () => {
        failedDelete(['event_id', 'task_id'])

        expect(showNotification).toHaveBeenCalledWith({
            color: 'red',
            title: 'Failed to delete',
            message: 'You still have the references on event_id, task_id.',
        })
    })

    test('handles a single reference', () => {
        failedDelete(['event_id'])

        expect(showNotification).toHaveBeenCalledWith(expect.objectContaining({
            message: 'You still have the references on event_id.',
        }))
    })

    test('handles an empty reference list', () => {
        failedDelete([])

        expect(showNotification).toHaveBeenCalledWith(expect.objectContaining({
            message: 'You still have the references on .',
        }))
    })
})

describe('notifyError', () => {
    test('shows the given message inside a red notification', () => {
        notifyError('Cannot save the table', 'Something went wrong')

        expect(showNotification).toHaveBeenCalledWith({
            color: 'red',
            title: 'Cannot save the table',
            message: 'Something went wrong',
        })
    })

    test('carries no action when only half of it is provided', () => {
        notifyError('Title', 'Message', { actionLabel: 'Undo' })

        expect(showNotification).toHaveBeenCalledWith({
            color: 'red',
            title: 'Title',
            message: 'Message',
        })
    })
})

describe('notifySuccess', () => {
    test('shows a plain success notification', () => {
        notifySuccess('Table created')

        expect(showNotification).toHaveBeenCalledWith({
            title: 'Success',
            message: 'Table created',
        })
    })

    test('attaches the undo action when both halves are given', () => {
        const onAction = vi.fn()

        notifySuccess('Table deleted', { actionLabel: 'Undo', onAction })

        expect(showNotification).toHaveBeenCalledWith({
            title: 'Success',
            message: 'Table deleted',
            action: 'Undo',
            onAction,
        })
    })
})
