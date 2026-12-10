import { openConfirmModal } from '@mantine/modals';

import useTableStore from '../store/zustandStore';
import useUiStore from '../store/uiStore';
import { notifySuccess } from './notificationUtilis';

/**
 * Copy a table, then fly the canvas to the copy.
 *
 * Kept out of the components because three places offer it (the sidebar panel,
 * the node menu and the command palette) and they must behave identically.
 */
export function duplicateTableAction(sourceName: string) {
    const copyName = useTableStore.getState().duplicateTable(sourceName);

    if (!copyName) {
        return;
    }

    useUiStore.getState().requestFocus(copyName);

    notifySuccess(`Table "${copyName}" created as a copy`, {
        actionLabel: 'Undo',
        onAction: () => useTableStore.getState().undo(),
    });
}

/**
 * Ask before deleting a table. The store refuses the deletion while another
 * table references it, and reports why itself, so success is only announced
 * when the deletion really happened.
 *
 * The body is a plain string so this module needs no JSX and can be imported
 * from non-render code such as the command palette.
 */
export function confirmDeleteTable(tableName: string) {
    openConfirmModal({
        title: 'Please confirm your action',
        children: 'You can undo this with Ctrl+Z. Are you sure to delete this table?',
        labels: { confirm: 'Confirm', cancel: 'Cancel' },
        onCancel: () => {},
        onConfirm: () => {
            if (useTableStore.getState().deleteOneTable(tableName)) {
                notifySuccess(`Table "${tableName}" deleted`, {
                    actionLabel: 'Undo',
                    onAction: () => useTableStore.getState().undo(),
                });
            }
        },
    });
}
