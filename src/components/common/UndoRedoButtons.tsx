import { ActionIcon, Group, Tooltip } from '@mantine/core';
import { IconArrowBackUp, IconArrowForwardUp } from '@tabler/icons-react';

import useTableStore from '../../store/zustandStore';

/** Header controls for the in-memory history kept by the schema store. */
function UndoRedoButtons() {

    const canUndo = useTableStore((state) => state.past.length > 0);
    const canRedo = useTableStore((state) => state.future.length > 0);
    const undo = useTableStore((state) => state.undo);
    const redo = useTableStore((state) => state.redo);

    return (
        <Group gap={2} wrap="nowrap">
            <Tooltip label="Undo (Ctrl+Z)">
                <ActionIcon
                    variant="subtle"
                    color="gray"
                    size="md"
                    onClick={() => undo()}
                    disabled={!canUndo}
                    aria-label="Undo"
                >
                    <IconArrowBackUp size={18} />
                </ActionIcon>
            </Tooltip>

            <Tooltip label="Redo (Ctrl+Shift+Z)">
                <ActionIcon
                    variant="subtle"
                    color="gray"
                    size="md"
                    onClick={() => redo()}
                    disabled={!canRedo}
                    aria-label="Redo"
                >
                    <IconArrowForwardUp size={18} />
                </ActionIcon>
            </Tooltip>
        </Group>
    );
}

export default UndoRedoButtons;
