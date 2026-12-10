import { ActionIcon, NavLink, Tooltip, Text, Group, Paper, Stack } from "@mantine/core";
import { modals } from '@mantine/modals';

import { IconListDetails, IconCloudDownload, IconTrashOff, IconInfoCircle } from '@tabler/icons-react';;

import useTemplateStoreStore, { TemplateStoreData } from "../../store/templateStore";
import useTableStore from "../../store/zustandStore";
import { notifySuccess } from "../../utilis/notificationUtilis";
import ERTableComp from "../ERTableComp";

interface SavedSchemeListProps {
    closeModal?: Function
}

function SavedSchemeList({ closeModal }: SavedSchemeListProps) {

    const templateArray = useTemplateStoreStore((state) => state.templateArray);
    const deleteOneTemplate = useTemplateStoreStore((state) => state.deleteOneTemplate);
    const importTableObj = useTableStore((state) => state.importTableObj);

    const openDeleteSchemeConfirmModal = (schemeName: string) => modals.openConfirmModal({
        title: 'Please confirm your action',
        children: (
            <Text size="sm">
                Are you sure to delete this scheme?
            </Text>
        ),
        labels: { confirm: 'Confirm', cancel: 'Cancel' },
        onCancel: () => { },
        onConfirm: () => {
            deleteOneTemplate(schemeName);
            notifySuccess(`Scheme "${schemeName}" deleted`);
        },
    });

    const contentDBViewModal = (contentData: TemplateStoreData) => modals.open({
        title: `Table view (${contentData.name})`,
        size: "85%",
        children: (
            <>
                <Text c="dimmed" fz={12} ta="right">
                    Saved date
                </Text>
                <Text c="dimmed" fz={14} ta="right">
                    {contentData.addedDate ?? "N/A"}
                </Text>
                <div style={{ height: "80vh", width: "100%" }}>
                    {/* A saved scheme is a snapshot: the preview is read only */}
                    <ERTableComp tableArray={contentData.data} readOnly />
                </div>
            </>
        ),
    });

    return (
        <>
            {templateArray.length === 0 && (
                <NavLink
                    disabled
                    label="No saved scheme"
                    leftSection={<IconListDetails size={16} stroke={1.5} />}
                />
            )}

            <Stack gap={6}>
                {templateArray.map(v => (
                    <Paper key={v.name} withBorder radius="md" px="sm" py={6}>
                        <Group justify="space-between" wrap="nowrap" gap="xs">
                            <Group gap={8} wrap="nowrap" style={{ minWidth: 0 }}>
                                <IconListDetails size={16} stroke={1.5} />
                                <Text size="sm" truncate>
                                    {v.name}
                                </Text>
                            </Group>

                            {/* Order matters: delete, info, load */}
                            <Group gap={4} wrap="nowrap">
                                <Tooltip label={`Delete ${v.name}`}>
                                    <ActionIcon
                                        variant="subtle"
                                        color="red"
                                        onClick={() => {
                                            openDeleteSchemeConfirmModal(v.name);
                                        }}
                                    >
                                        <IconTrashOff size={16} />
                                    </ActionIcon>
                                </Tooltip>

                                <Tooltip label={`Scheme info`}>
                                    <ActionIcon
                                        variant="subtle"
                                        color="gray"
                                        onClick={() => contentDBViewModal(v)}
                                    >
                                        <IconInfoCircle size={16} />
                                    </ActionIcon>
                                </Tooltip>

                                <Tooltip label={`Load ${v.name}`}>
                                    <ActionIcon
                                        variant="subtle"
                                        color="blue"
                                        onClick={() => {
                                            // Deep copy so the loaded scheme does not alias the stored template
                                            importTableObj(structuredClone(v.data));
                                            !!closeModal && closeModal()
                                            notifySuccess(`Scheme "${v.name}" loaded`);
                                        }}
                                    >
                                        <IconCloudDownload size={16} />
                                    </ActionIcon>
                                </Tooltip>
                            </Group>
                        </Group>
                    </Paper>
                ))}
            </Stack>
        </>
    )
}

export default SavedSchemeList
