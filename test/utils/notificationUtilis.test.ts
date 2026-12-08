import { expect, test, describe, vi } from 'vitest'

vi.mock('@mantine/notifications', () => ({
    showNotification: vi.fn(),
}))

import { showNotification } from '@mantine/notifications'
import {
    failedDelete,
    failedDeleteMessage,
    commonSuccessActions,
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

describe('failedDeleteMessage', () => {
    test('shows the given message inside a red notification', () => {
        failedDeleteMessage('Something went wrong')

        expect(showNotification).toHaveBeenCalledWith({
            color: 'red',
            title: 'Failed to delete',
            message: 'Something went wrong',
        })
    })
})

describe('commonSuccessActions', () => {
    test('shows the default success notification', () => {
        commonSuccessActions()

        expect(showNotification).toHaveBeenCalledWith({
            title: 'Success',
            message: 'Success to perform the actions.',
        })
    })
})
