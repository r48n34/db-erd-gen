import { Box, Group, Kbd, Modal, Stack, Table, Text } from '@mantine/core';

import { shortcuts, MOD_KEY_LABEL, MOD_KEY_LABEL_MAC } from '../../data/shortcuts';
import useUiStore from '../../store/uiStore';

const isMac = typeof navigator !== 'undefined' && /mac/i.test(navigator.platform || navigator.userAgent);

function labelForKey(key: string): string {
    if (key === 'mod') {
        return isMac ? MOD_KEY_LABEL_MAC : MOD_KEY_LABEL;
    }

    return key;
}

/**
 * The keyboard cheat sheet.
 *
 * It renders the single list in src/data/shortcuts.ts, which the command palette
 * advertises too, so a shortcut cannot be documented in one place and implemented
 * in another.
 */
function ShortcutsModal() {

    const opened = useUiStore((state) => state.shortcutsOpen);
    const closeShortcuts = useUiStore((state) => state.closeShortcuts);

    const groups = ['Editing', 'View', 'Help'] as const;

    return (
        <Modal opened={opened} onClose={closeShortcuts} title="Keyboard shortcuts" size="md" centered>
            <Stack gap="lg">
                {groups.map(group => {
                    const items = shortcuts.filter(shortcut => shortcut.group === group);

                    if (items.length === 0) {
                        return null;
                    }

                    return (
                        <Box key={group}>
                            <Text fz={12} fw={600} tt="uppercase" c="dimmed" mb={6}>
                                {group}
                            </Text>

                            <Table highlightOnHover verticalSpacing="xs">
                                <Table.Tbody>
                                    {items.map(shortcut => (
                                        <Table.Tr key={shortcut.id}>
                                            <Table.Td>
                                                <Text size="sm">{shortcut.description}</Text>
                                            </Table.Td>

                                            <Table.Td w={140}>
                                                <Group gap={4} justify="flex-end" wrap="nowrap">
                                                    {shortcut.keys.map(key => (
                                                        <Kbd key={key}>{labelForKey(key)}</Kbd>
                                                    ))}
                                                </Group>
                                            </Table.Td>
                                        </Table.Tr>
                                    ))}
                                </Table.Tbody>
                            </Table>
                        </Box>
                    );
                })}
            </Stack>
        </Modal>
    );
}

export default ShortcutsModal;
