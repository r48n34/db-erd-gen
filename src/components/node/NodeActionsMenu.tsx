import { ActionIcon, Menu, Tooltip } from '@mantine/core';
import { IconCopy, IconDots, IconTrash } from '@tabler/icons-react';

import { confirmDeleteTable, duplicateTableAction } from '../../utilis/tableActions';

type NodeActionsMenuProps = {
    tableName: string;
}

/** Duplicate / delete for one table card, without leaving the canvas. */
function NodeActionsMenu({ tableName }: NodeActionsMenuProps) {
    return (
        <Menu shadow="md" width={180} position="bottom-end" withinPortal>
            <Menu.Target>
                <Tooltip label="Table actions">
                    <ActionIcon
                        variant="subtle"
                        color="gray"
                        size="sm"
                        aria-label={"Actions for " + tableName}
                        onClick={(event) => event.stopPropagation()}
                    >
                        <IconDots size={16} />
                    </ActionIcon>
                </Tooltip>
            </Menu.Target>

            <Menu.Dropdown onClick={(event) => event.stopPropagation()}>
                <Menu.Item
                    leftSection={<IconCopy size={16} />}
                    onClick={() => duplicateTableAction(tableName)}
                >
                    Duplicate table
                </Menu.Item>

                <Menu.Item
                    color="red"
                    leftSection={<IconTrash size={16} />}
                    onClick={() => confirmDeleteTable(tableName)}
                >
                    Delete table
                </Menu.Item>
            </Menu.Dropdown>
        </Menu>
    );
}

export default NodeActionsMenu;
