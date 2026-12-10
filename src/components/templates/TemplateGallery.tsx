import { Badge, Box, Button, Group, Modal, Paper, SimpleGrid, Stack, Text } from "@mantine/core";
import { IconArrowRight } from "@tabler/icons-react";
import { openConfirmModal } from "@mantine/modals";

import { schemaTemplates, SchemaTemplate } from "../../data/schemas";
import useTableStore from "../../store/zustandStore";
import useUiStore from "../../store/uiStore";
import { notifySuccess } from "../../utilis/notificationUtilis";

/**
 * Gallery of ready-made schemas.
 *
 * Every template replaces the current schema, so applying one over existing work
 * asks first and always offers an undo.
 */
function TemplateGallery() {

    const opened = useUiStore((state) => state.templatesOpen);
    const closeTemplates = useUiStore((state) => state.closeTemplates);

    const tableArray = useTableStore((state) => state.tableArray);
    const importTableObj = useTableStore((state) => state.importTableObj);

    const applyTemplate = (template: SchemaTemplate) => {
        // Deep copy: the template module is a shared constant and editing the
        // canvas must never mutate it.
        importTableObj(structuredClone(template.tables));

        closeTemplates();

        useUiStore.getState().requestFocus(template.tables[0]?.name ?? "");

        notifySuccess(`Template "${template.name}" loaded`, {
            actionLabel: "Undo",
            onAction: () => useTableStore.getState().undo(),
        });
    };

    const requestApply = (template: SchemaTemplate) => {
        if (tableArray.length === 0) {
            applyTemplate(template);
            return;
        }

        openConfirmModal({
            title: "Replace your current schema?",
            children: (
                <Text size="sm">
                    The template replaces the {tableArray.length} table
                    {tableArray.length === 1 ? "" : "s"} you have now. You can undo this with Ctrl+Z.
                </Text>
            ),
            labels: { confirm: "Use template", cancel: "Cancel" },
            onCancel: () => {},
            onConfirm: () => applyTemplate(template),
        });
    };

    return (
        <Modal
            opened={opened}
            onClose={closeTemplates}
            title="Start from a template"
            size="lg"
            centered
        >
            <Text size="sm" c="dimmed" mb="md">
                Pick a schema close to what you need, then rename tables and columns to
                match. Everything stays editable.
            </Text>

            <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
                {schemaTemplates.map((template) => (
                    <Paper key={template.id} withBorder radius="md" p="md">
                        <Stack gap={6} h="100%" justify="space-between">
                            <Box>
                                <Text fw={600} size="sm">
                                    {template.name}
                                </Text>

                                <Text size="xs" c="dimmed" mt={4}>
                                    {template.description}
                                </Text>

                                <Group gap={4} mt="xs">
                                    {template.tables.map((table) => (
                                        <Badge key={table.name} size="xs" variant="light" radius="sm">
                                            {table.name}
                                        </Badge>
                                    ))}
                                </Group>
                            </Box>

                            <Button
                                size="xs"
                                variant="light"
                                rightSection={<IconArrowRight size={14} />}
                                onClick={() => requestApply(template)}
                                mt="sm"
                            >
                                Use template
                            </Button>
                        </Stack>
                    </Paper>
                ))}
            </SimpleGrid>
        </Modal>
    );
}

export default TemplateGallery;
