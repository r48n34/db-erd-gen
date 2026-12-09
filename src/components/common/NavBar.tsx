import { Divider, Group, Image, Paper, Text } from '@mantine/core';
import ThemeToggleBtn from './ThemeToggleBtn';
import DebugModal from '../debug/DebugModal';
import SavedScheme from '../debug/SavedSchemeBtn';
import FileMenu from './FileMenu';
import GenerateMenu from './GenerateMenu';
import GrandMenu from './menu/GrandMenu';

/**
 * Header content only: `MainPage` owns the `AppShell`, so this component stays
 * renderable on its own (tests mount it without a shell).
 */
export default function NavBar() {
    return (
        <Group h="100%" px="md" justify="space-between" wrap="nowrap">
            <Group gap="sm" wrap="nowrap">
                <DebugModal />

                <Group gap={8} wrap="nowrap">
                    <Image src="/logo.ico" h={22} w={22} radius="sm" alt="DB graphers" />
                    <Text fw={600} size="sm" visibleFrom="xs">
                        DB graphers
                    </Text>
                </Group>

                <Divider orientation="vertical" visibleFrom="sm" />

                <Group gap={2} visibleFrom="sm" wrap="nowrap">
                    <FileMenu />
                    <GenerateMenu />
                </Group>
            </Group>

            <Paper withBorder radius="md" p={4}>
                <Group gap={4} wrap="nowrap">
                    <SavedScheme types="btn" />
                    <GrandMenu />
                    <ThemeToggleBtn />
                </Group>
            </Paper>
        </Group>
    );
}
