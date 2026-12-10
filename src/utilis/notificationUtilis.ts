import { showNotification } from '@mantine/notifications';

export interface NotifyActionOptions {
    /** Label of the trailing action button, e.g. "Undo". */
    actionLabel?: string
    /** Fired when that button is pressed. */
    onAction?: () => void
}

/**
 * Mantine takes the action as a plain label plus a callback, but only when both
 * halves are present. Building the extra props here keeps every call site free
 * of that conditional spread.
 */
function actionProps(options?: NotifyActionOptions) {
    if (!options?.actionLabel || !options.onAction) {
        return {};
    }

    return { action: options.actionLabel, onAction: options.onAction };
}

/** Confirmation of something that happened, optionally undoable. */
export function notifySuccess(message: string, options?: NotifyActionOptions) {
    showNotification({
        title: 'Success',
        message,
        ...actionProps(options),
    })
}

/** A refused or failed action, explaining what to fix. */
export function notifyError(title: string, message: string, options?: NotifyActionOptions) {
    showNotification({
        color: 'red',
        title,
        message,
        ...actionProps(options),
    })
}

export function failedDelete(isBeingReferences: string[]){
    showNotification({
        color: "red",
        title: 'Failed to delete',
        message: `You still have the references on ${isBeingReferences.join(", ")}.`,
    })
}
