import { Box, Image, Loader, Stack, Text } from "@mantine/core"

function LoadingPage() {
    return (
        <Box style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh" }}>
            <Stack align="center" gap="sm">
                <Image src="/logo.ico" h={40} w={40} radius="md" alt="DB graphers" />
                <Loader color="blue" type="dots" />
                <Text c="dimmed" size="sm">
                    Loading...
                </Text>
            </Stack>
        </Box>
    )
}

export default LoadingPage
