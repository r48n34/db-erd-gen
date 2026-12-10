import { ActionIcon, Tooltip } from '@mantine/core';
import { IconCopy } from '@tabler/icons-react';

import { duplicateTableAction } from '../../../utilis/tableActions';

type DuplicateTableBtnProps = {
    tableName: string;
}

function DuplicateTableBtn({ tableName }: DuplicateTableBtnProps) {
    return (
        <Tooltip label={"Duplicate " + tableName + " table"}>
            <ActionIcon
                onClick={() => duplicateTableAction(tableName)}
                variant="light"
                size="md"
                aria-label={"Duplicate " + tableName}
            >
                <IconCopy size={14} />
            </ActionIcon>
        </Tooltip>
    );
}

export default DuplicateTableBtn;
