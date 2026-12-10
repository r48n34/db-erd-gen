import { useMemo } from 'react';
import { Box, Group, Text, Tooltip } from '@mantine/core';
import { IconCloudCheck, IconCloudOff, IconCloudUpload } from '@tabler/icons-react';

import useTableStore from '../../store/zustandStore';
import { canPersistLocally } from '../../utilis/storageUtils';

/**
 * Always answers "is my work saved?".
 *
 * The schema is autosaved to `localStorage` on every change, so the honest states
 * are: nothing changed yet, saved (with a time), and storage blocked — the one
 * case where the visitor has to export the schema to keep it.
 */
function SaveStatus() {

    const savedAt = useTableStore((state) => state.savedAt);
    const hydrated = useTableStore((state) => state.hydrated);

    // Probing writes a throwaway key, so it must not run on every render.
    const storageAvailable = useMemo(() => canPersistLocally(), []);

    if (!storageAvailable) {
        return (
            <Tooltip label="Browser storage is blocked, so changes are not saved. Export your schema from the File menu to keep it.">
                <Group gap={6} wrap="nowrap" px={8} style={{ cursor: 'default' }}>
                    <IconCloudOff size={16} color="var(--mantine-color-red-6)" />
                    <Text size="xs" c="red" visibleFrom="sm">
                        Not saved
                    </Text>
                </Group>
            </Tooltip>
        );
    }

    if (savedAt === null || !hydrated) {
        return (
            <Tooltip label="Every change is saved to this browser automatically.">
                <Group gap={6} wrap="nowrap" px={8} style={{ cursor: 'default' }}>
                    <IconCloudUpload size={16} color="var(--mantine-color-dimmed)" />
                    <Text size="xs" c="dimmed" visibleFrom="sm">
                        Not saved yet
                    </Text>
                </Group>
            </Tooltip>
        );
    }

    const time = new Date(savedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    return (
        <Tooltip label={`Last change ${time} · autosaved in this browser`}>
            <Group gap={6} wrap="nowrap" px={8} style={{ cursor: 'default' }}>
                <Box
                    w={8}
                    h={8}
                    style={{ borderRadius: "50%", background: "var(--mantine-color-green-6)" }}
                />
                <Group gap={6} wrap="nowrap" visibleFrom="sm">
                    <IconCloudCheck size={16} color="var(--mantine-color-green-6)" />
                    <Text size="xs" c="dimmed">
                        Saved to this browser
                    </Text>
                </Group>
            </Group>
        </Tooltip>
    );
}

export default SaveStatus;
