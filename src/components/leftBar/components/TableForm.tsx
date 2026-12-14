import { lazy, Suspense, useEffect, useState } from "react";
import { ActionIcon, Button, Group, Loader, Modal, ScrollArea, Tooltip } from "@mantine/core";
import { IconSquarePlus, IconEdit } from "@tabler/icons-react";
import useUiStore from "../../../store/uiStore";
import type { TableFormContentProps } from "./TableFormContent";

const TableFormContent = lazy(() => import("./TableFormContent"));

type TableFormProps = Omit<TableFormContentProps, "onClose"> & {
    triggerLabel?: string;
    listenForCreateSignal?: boolean;
    variant?: string;
    color?: string;
    size?: string;
};

function TableForm({
    mode = "create",
    allTableData,
    editData,
    triggerLabel,
    listenForCreateSignal,
    ...rest
}: TableFormProps) {
    const [opened, setOpened] = useState<boolean>(false);

    // Only the sidebar trigger handles creation requests from the palette or tour.
    useEffect(() => {
        if (!listenForCreateSignal) return;
        return useUiStore.subscribe((state, previous) => {
            if (state.createTableSignal !== previous.createTableSignal) setOpened(true);
        });
    }, [listenForCreateSignal]);

    const close = () => setOpened(false);

    return (
        <>
            {opened && (
                <Modal
                    size="min(1180px, 96vw)"
                    opened
                    onClose={close}
                    title={mode === "create" ? "Create table" : "Edit table"}
                    scrollAreaComponent={ScrollArea.Autosize}
                >
                    <Suspense fallback={<Loader aria-label="Loading table form" />}>
                        <TableFormContent mode={mode} allTableData={allTableData} editData={editData} onClose={close} />
                    </Suspense>
                </Modal>
            )}

            {triggerLabel ? (
                <Button
                    size="xs"
                    leftSection={mode === "create" ? <IconSquarePlus size={16} /> : <IconEdit size={16} />}
                    onClick={() => setOpened(true)}
                    {...rest}
                >
                    {triggerLabel}
                </Button>
            ) : (
                <Group justify="center">
                    <Tooltip label={mode === "create" ? "Add table" : "Edit table"}>
                        <ActionIcon
                            aria-label={mode === "create" ? "Add table" : "Edit table"}
                            variant="light"
                            onClick={() => setOpened(true)}
                            size="md"
                            {...rest}
                        >
                            {mode === "create" ? <IconSquarePlus size={20} /> : <IconEdit size={18} />}
                        </ActionIcon>
                    </Tooltip>
                </Group>
            )}
        </>
    );
}

export default TableForm;
