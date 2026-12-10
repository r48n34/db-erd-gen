import { Box, Button, Group, Paper, Stack, Text, ThemeIcon } from "@mantine/core";
import { IconDatabasePlus, IconLayoutGrid, IconSparkles } from "@tabler/icons-react";

import useUiStore from "../../store/uiStore";
import useTableStore from "../../store/zustandStore";
import { grandData } from "../../data/testInputData";
import { notifySuccess } from "../../utilis/notificationUtilis";
import TableForm from "../leftBar/components/TableForm";

/**
 * The first thing a new visitor sees is an empty canvas, so the canvas itself
 * has to offer the two ways out of it: build a table, or start from a schema
 * that already exists.
 *
 * Read-only canvases (`readOnly`, used by the home page hero and the saved-scheme
 * preview) never mount this.
 */
function CanvasEmptyState() {

    const tableArray = useTableStore((state) => state.tableArray);
    const importTableObj = useTableStore((state) => state.importTableObj);
    const openTemplates = useUiStore((state) => state.openTemplates);

    const loadExample = () => {
        // A fresh parse, so editing the canvas cannot mutate the shared sample
        importTableObj(structuredClone(grandData));
        notifySuccess("Example schema loaded", {
            actionLabel: "Undo",
            onAction: () => useTableStore.getState().undo(),
        });
    };

    return (
        <Box
            style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                pointerEvents: "none",
                zIndex: 5,
            }}
        >
            <Paper
                withBorder
                shadow="sm"
                radius="lg"
                p="xl"
                maw={420}
                style={{ pointerEvents: "auto" }}
            >
                <Stack align="center" gap="sm">
                    <ThemeIcon variant="light" color="blue" size={48} radius="md">
                        <IconDatabasePlus size={26} />
                    </ThemeIcon>

                    <Text fw={600} fz="lg" ta="center">
                        No tables yet
                    </Text>

                    <Text size="sm" c="dimmed" ta="center">
                        Design your schema on this canvas: create a table, mark its primary
                        and foreign keys, then export SQL, Prisma or Drizzle code.
                    </Text>

                    <Group gap="sm" mt="sm" justify="center">
                        <TableForm
                            mode="create"
                            allTableData={tableArray}
                            triggerLabel="Create table"
                        />

                        <Button
                            variant="default"
                            size="xs"
                            leftSection={<IconLayoutGrid size={16} />}
                            onClick={openTemplates}
                        >
                            Browse templates
                        </Button>
                    </Group>

                    <Button
                        variant="subtle"
                        size="xs"
                        leftSection={<IconSparkles size={16} />}
                        onClick={loadExample}
                    >
                        Load the example schema
                    </Button>
                </Stack>
            </Paper>
        </Box>
    );
}

export default CanvasEmptyState;
