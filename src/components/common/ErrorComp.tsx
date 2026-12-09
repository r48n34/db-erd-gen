import { Text, Box, Stack, ThemeIcon } from '@mantine/core';
import { IconAlertTriangle } from '@tabler/icons-react';

function ErrorComp() {
    return (
        <Box style={{ display: "flex", height: "100vh", justifyContent: "center", alignItems: "center" }}>
            <Stack align="center" gap="xs">
                <ThemeIcon variant="light" color="red" size={40} radius="md">
                    <IconAlertTriangle size={22} />
                </ThemeIcon>
                <Text fw={600}>
                    Opps, something went wrong
                </Text>
                <Text size="sm" c="dimmed">
                    Please refresh the page
                </Text>
            </Stack>
        </Box>
    )
}

export default ErrorComp
