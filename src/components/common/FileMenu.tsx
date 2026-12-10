import { Menu, Button, Text } from '@mantine/core';
import { modals, openConfirmModal } from '@mantine/modals';
import { IconFile, IconFilePlus, IconFolder, IconLayoutGrid, IconSparkles } from '@tabler/icons-react';

import ExportJsonFormatView from '../debug/ExportJsonFormatView';
import ImportJsonFormat from '../debug/ImportJsonFormat';
import DeleteAllData from '../debug/DeleteAllData';
import DeleteAllSchemeBtn from '../debug/DeleteAllSchemeBtn';
import SavedSchemeList from '../debug/SavedSchemeList';

import useTableStore from '../../store/zustandStore';
import useUiStore from '../../store/uiStore';
import { grandData } from '../../data/testInputData';
import { notifySuccess } from '../../utilis/notificationUtilis';

/**
 * The File menu: everything that replaces, saves or moves the whole schema.
 *
 * Items that overwrite existing work ask first, and every replacement is a
 * single undoable step with an Undo action on its toast. Destructive items sit
 * at the bottom, below a divider, so nothing dangerous is the first row.
 */
function FileMenu() {

    const tableArray = useTableStore((state) => state.tableArray);
    const importTableObj = useTableStore((state) => state.importTableObj);
    const deleteAllRecord = useTableStore((state) => state.deleteAllRecord);

    const openTemplates = useUiStore((state) => state.openTemplates);
    const openSaveScheme = useUiStore((state) => state.openSaveScheme);

    const replaceSchema = (apply: () => void) => {
        if (tableArray.length === 0) {
            apply();
            return;
        }

        openConfirmModal({
            title: 'Replace your current schema?',
            children: (
                <Text size="sm">
                    The {tableArray.length} table{tableArray.length === 1 ? '' : 's'} you have now will be replaced.
                    You can undo this with Ctrl+Z.
                </Text>
            ),
            labels: { confirm: 'Confirm', cancel: 'Cancel' },
            onCancel: () => {},
            onConfirm: apply,
        });
    };

    const newBlankSchema = () => replaceSchema(() => {
        deleteAllRecord();
        notifySuccess('Started a blank schema', {
            actionLabel: 'Undo',
            onAction: () => useTableStore.getState().undo(),
        });
    });

    const loadExample = () => replaceSchema(() => {
        // A fresh parse, so editing the canvas cannot mutate the shared sample
        importTableObj(structuredClone(grandData));
        notifySuccess('Example schema loaded', {
            actionLabel: 'Undo',
            onAction: () => useTableStore.getState().undo(),
        });
    });

    const openSavedSchemes = () => modals.open({
        title: 'Saved schemes',
        children: (
            <SavedSchemeList closeModal={() => modals.closeAll()} />
        ),
    });

    return (
        <Menu
            shadow="md" width={250}
            position="bottom-start"
            trigger="click"
            loop={false}
            withinPortal={false}
            trapFocus={false}
            menuItemTabIndex={0}
        >
            <Menu.Target>
                <span data-tour="file">
                    <Button variant="subtle" color="gray" size="sm" leftSection={<IconFile size={16} />}>
                        File
                    </Button>
                </span>
            </Menu.Target>

            <Menu.Dropdown>
                <Menu.Label>
                    Workspace
                </Menu.Label>

                <Menu.Item
                    leftSection={<IconFilePlus size={16} stroke={1.5} />}
                    onClick={newBlankSchema}
                >
                    New blank schema
                </Menu.Item>

                <Menu.Item
                    leftSection={<IconLayoutGrid size={16} stroke={1.5} />}
                    onClick={openTemplates}
                >
                    Browse templates
                </Menu.Item>

                <Menu.Item
                    leftSection={<IconSparkles size={16} stroke={1.5} />}
                    onClick={loadExample}
                >
                    Load example schema
                </Menu.Item>

                <Menu.Divider />

                <Menu.Item
                    leftSection={<IconFolder size={16} stroke={1.5} />}
                    onClick={openSavedSchemes}
                >
                    Open saved scheme
                </Menu.Item>

                <Menu.Item
                    leftSection={<IconFile size={16} stroke={1.5} />}
                    onClick={openSaveScheme}
                >
                    Save current scheme
                </Menu.Item>

                <Menu.Divider />
                <Menu.Label>
                    Import / Export Scheme
                </Menu.Label>

                <ExportJsonFormatView showsFormat="Menu" />
                <ImportJsonFormat showsFormat="Menu" />

                <Menu.Divider />
                <Menu.Label c="red">
                    Danger zone
                </Menu.Label>

                <DeleteAllSchemeBtn showsFormat="Menu" />
                <DeleteAllData showsFormat="Menu" />
            </Menu.Dropdown>
        </Menu>
    );
}

export default FileMenu
