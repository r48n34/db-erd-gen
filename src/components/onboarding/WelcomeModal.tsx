import { useEffect } from "react";
import { Badge, Box, Button, Divider, Group, Modal, Paper, Stack, Text, ThemeIcon } from "@mantine/core";
import { IconDatabasePlus, IconLayoutGrid, IconSparkles, IconWand } from "@tabler/icons-react";

import useSettingStoreStore from "../../store/settingStore";
import useTableStore from "../../store/zustandStore";
import useUiStore from "../../store/uiStore";
import { grandData } from "../../data/testInputData";
import { notifySuccess } from "../../utilis/notificationUtilis";

/**
 * First-run questions, asked once.
 *
 * A visitor whose schema was restored from storage (or who already has tables)
 * never sees this: the flag is set silently for them, so the modal only appears
 * on a genuinely empty workspace.
 */
function WelcomeModal() {

    const hydrated = useTableStore((state) => state.hydrated);
    const tableArray = useTableStore((state) => state.tableArray);
    const importTableObj = useTableStore((state) => state.importTableObj);

    const settings = useSettingStoreStore((state) => state.settings);
    const adjustSingleSetting = useSettingStoreStore((state) => state.adjustSingleSetting);

    const openTemplates = useUiStore((state) => state.openTemplates);
    const startTour = useUiStore((state) => state.startTour);

    const markSeen = () => adjustSingleSetting("hasSeenWelcome", true);

    const shouldOpen = hydrated && !settings.hasSeenWelcome && tableArray.length === 0;

    // A returning visitor with a restored schema is not asked anything; the flag is
    // still set so the modal cannot appear later if they delete every table.
    const hasRestoredWork = hydrated && tableArray.length > 0 && !settings.hasSeenWelcome;

    useEffect(() => {
        if (hasRestoredWork) {
            adjustSingleSetting("hasSeenWelcome", true);
        }
    }, [hasRestoredWork, adjustSingleSetting]);

    const startBlank = () => {
        markSeen();
    };

    const loadExample = () => {
        importTableObj(structuredClone(grandData));
        markSeen();

        notifySuccess("Example schema loaded", {
            actionLabel: "Undo",
            onAction: () => useTableStore.getState().undo(),
        });
    };

    const browseTemplates = () => {
        markSeen();
        openTemplates();
    };

    const takeTour = () => {
        markSeen();
        startTour();
    };

    if (!shouldOpen) {
        return null;
    }

    return (
        <Modal
            opened
            onClose={startBlank}
            withCloseButton={false}
            size="lg"
            centered
            title={
                <Group gap="sm" wrap="nowrap">
                    <ThemeIcon variant="light" color="blue" size={36} radius="md">
                        <IconWand size={20} />
                    </ThemeIcon>
                    <Box>
                        <Text fw={600}>Welcome to DB graphers</Text>
                        <Text size="xs" c="dimmed">
                            Design a schema once, export it to any stack.
                        </Text>
                    </Box>
                </Group>
            }
        >
            <Text size="sm" c="dimmed">
                You can start from an existing shape or build your own. Nothing is
                required and everything can be changed later.
            </Text>

            <Stack gap="xs" mt="md">
                <Paper
                    withBorder
                    radius="md"
                    p="sm"
                    style={{ cursor: "pointer" }}
                    onClick={startBlank}
                >
                    <Group gap="sm" wrap="nowrap">
                        <ThemeIcon variant="light" color="gray" size={32} radius="md">
                            <IconDatabasePlus size={18} />
                        </ThemeIcon>
                        <Box>
                            <Text size="sm" fw={500}>Start blank</Text>
                            <Text size="xs" c="dimmed">
                                An empty canvas. Add your first table when you are ready.
                            </Text>
                        </Box>
                    </Group>
                </Paper>

                <Paper
                    withBorder
                    radius="md"
                    p="sm"
                    style={{ cursor: "pointer" }}
                    onClick={loadExample}
                >
                    <Group gap="sm" wrap="nowrap">
                        <ThemeIcon variant="light" color="blue" size={32} radius="md">
                            <IconSparkles size={18} />
                        </ThemeIcon>
                        <Box>
                            <Group gap={6} wrap="nowrap">
                                <Text size="sm" fw={500}>Load the example schema</Text>
                                <Badge size="xs" variant="light" radius="sm">2 tables</Badge>
                            </Group>
                            <Text size="xs" c="dimmed">
                                Users and blog content with a working foreign key.
                            </Text>
                        </Box>
                    </Group>
                </Paper>

                <Paper
                    withBorder
                    radius="md"
                    p="sm"
                    style={{ cursor: "pointer" }}
                    onClick={browseTemplates}
                >
                    <Group gap="sm" wrap="nowrap">
                        <ThemeIcon variant="light" color="teal" size={32} radius="md">
                            <IconLayoutGrid size={18} />
                        </ThemeIcon>
                        <Box>
                            <Text size="sm" fw={500}>Browse templates</Text>
                            <Text size="xs" c="dimmed">
                                Blog, shop or team workspace, already wired up.
                            </Text>
                        </Box>
                    </Group>
                </Paper>
            </Stack>

            <Divider my="md" />

            <Group justify="space-between" wrap="nowrap">
                <Button variant="subtle" size="xs" color="gray" onClick={takeTour}>
                    Take the 30-second tour
                </Button>

                <Button variant="light" size="xs" onClick={startBlank}>
                    I'll explore on my own
                </Button>
            </Group>
        </Modal>
    );
}

export default WelcomeModal;
