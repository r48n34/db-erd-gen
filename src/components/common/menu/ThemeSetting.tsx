import { Box, Group, Paper, Text } from "@mantine/core";
import ThemeToggleSwitch from "../ThemeToggleSwitch";

function ThemeSetting() {
    return (
        <Box>
            <Text fz={24} fw={600}>
                Theme settings
            </Text>

            <Paper withBorder radius="md" p="md" mt="md">
                <Group justify="space-between" wrap="nowrap" gap="md">
                    <Box>
                        <Text size="sm" fw={500}>
                            Toggle dark / light theme
                        </Text>
                        <Text size="xs" c="dimmed" mt={2}>
                            The editor and the canvas follow the selected color scheme.
                        </Text>
                    </Box>

                    <ThemeToggleSwitch />
                </Group>
            </Paper>
        </Box>
    )
}

export default ThemeSetting
