import { useState } from 'react';
import { ActionIcon, Button, Group, Modal, NavLink, TextInput, Tooltip } from "@mantine/core";
import { IconCloudDownload, IconDeviceFloppy, IconFileImport } from '@tabler/icons-react';
import { useHotkeys } from '@mantine/hooks';

import { notifyError, notifySuccess } from "../../utilis/notificationUtilis";

import useTableStore from "../../store/zustandStore";
import useTemplateStoreStore from "../../store/templateStore";
import useUiStore from "../../store/uiStore";

interface SavedSchemeProps {
    /**
     * `btn` shows the header action, `list` a nav link, and `dialog` renders only
     * the modal so the app can host it once and let menus open it.
     */
    types: "btn" | "list" | "dialog"
}

function SavedScheme({ types }: SavedSchemeProps) {

    const [schemeName, setSchemeName] = useState('project');

    // The dialog is owned by the UI store so the File menu and Ctrl+S open the
    // same single instance instead of mounting a second form.
    const opened = useUiStore((state) => state.saveSchemeOpen);
    const openSaveScheme = useUiStore((state) => state.openSaveScheme);
    const closeSaveScheme = useUiStore((state) => state.closeSaveScheme);

    const templateArray = useTemplateStoreStore((state) => state.templateArray);
    const addTemplate = useTemplateStoreStore((state) => state.addTemplate);
    const importTableObj = useTableStore((state) => state.tableArray);

    // Only the header instance answers the shortcut, so Ctrl+S cannot open two
    // dialogs when the list variant is mounted as well.
    useHotkeys([
        ['ctrl+S', () => { types === "btn" && openSaveScheme() }],
    ]);

    function addCurrentSchemeToTemplateList() {
        if (!schemeName) {
            notifyError("Cannot save the scheme", "Please input a name.");
            return;
        }

        if (templateArray.findIndex(v => v.name === schemeName) >= 0) {
            notifyError("Cannot save the scheme", "Duplicated name, please input another name.");
            return;
        }

        // Deep copy so later edits of the live tables cannot mutate the saved template
        addTemplate(schemeName, structuredClone(importTableObj));
        notifySuccess(`Scheme "${schemeName}" saved`);
        closeSaveScheme();
    }

    const dialog = (
        <Modal
            opened={opened}
            onClose={closeSaveScheme}
            title="Save Current Scheme"
        >
            <TextInput
                label="Named current project"
                placeholder="my_project"
                value={schemeName}
                onChange={(event) => setSchemeName(event.currentTarget.value)}
            />

            <Group justify="flex-end" mt={16}>
                <Button
                    leftSection={<IconDeviceFloppy size={18} />}
                    variant="light"
                    onClick={() => addCurrentSchemeToTemplateList()}
                >
                    Save
                </Button>
            </Group>
        </Modal>
    );

    if (types === "dialog") {
        return dialog;
    }

    return (
        <>
            {dialog}

            {types === "btn"
                ? (
                    <Tooltip label="Save Current Scheme">
                        <ActionIcon onClick={() => openSaveScheme()} variant="light" aria-label="Save Current Scheme">
                            <IconCloudDownload size={16} />
                        </ActionIcon>
                    </Tooltip>
                )
                : (
                    <NavLink
                        label="Save Current Scheme"
                        leftSection={<IconFileImport size={16} stroke={1.5} />}
                        onClick={() => openSaveScheme()}
                    />
                )
            }
        </>
    )
}

export default SavedScheme
