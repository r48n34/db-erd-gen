import { Anchor, Divider, Group, Image, Paper, Text, Tooltip } from '@mantine/core';

import FileMenu from './FileMenu';
import GenerateMenu from './GenerateMenu';
import HelpMenu from './HelpMenu';
import GrandMenu from './menu/GrandMenu';
import SaveStatus from './SaveStatus';
import UndoRedoButtons from './UndoRedoButtons';

/**
 * Header content only: MainPage owns the AppShell, so this component stays
 * renderable on its own (tests mount it without a router). The logo is therefore a
 * plain anchor rather than a `useNavigate` call, which would need a Router above
 * it.
 *
 * Left to right: identity, the three menus, then the state cluster (history, save
 * indicator, settings). Every feature is reachable from a labelled menu, so
 * nothing important is hidden behind an unlabelled icon any more.
 */
export default function NavBar() {
    return (
        <Group h="100%" px="md" justify="space-between" wrap="nowrap">
            <Group gap="sm" wrap="nowrap">
                <Tooltip label="Home page">
                    <Anchor href="/home" underline="never" aria-label="DB graphers home page">
                        <Group gap={8} wrap="nowrap">
                            <Image src="/logo.ico" h={22} w={22} radius="sm" alt="DB graphers" />
                            <Text fw={600} size="sm" c="var(--mantine-color-text)" visibleFrom="xs">
                                DB graphers
                            </Text>
                        </Group>
                    </Anchor>
                </Tooltip>

                <Divider orientation="vertical" visibleFrom="sm" />

                <Group gap={2} visibleFrom="sm" wrap="nowrap">
                    <FileMenu />
                    <GenerateMenu />
                    <HelpMenu />
                </Group>
            </Group>

            <Paper withBorder radius="md" p={4}>
                <Group gap={6} wrap="nowrap">
                    <UndoRedoButtons />
                    <Divider orientation="vertical" />
                    <SaveStatus />
                    <Divider orientation="vertical" />
                    <GrandMenu />
                </Group>
            </Paper>
        </Group>
    );
}
