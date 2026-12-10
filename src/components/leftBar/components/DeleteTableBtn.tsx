import { IconTrash } from '@tabler/icons-react';
import { ActionIcon, Tooltip } from "@mantine/core";

import { confirmDeleteTable } from '../../../utilis/tableActions';

type DeleteTableBtnProps = {
    tableName: string;
}
    
function DeleteTableBtn({ tableName }: DeleteTableBtnProps){

    return (
        <>
        <Tooltip label={ "Delete " + tableName + " table" }>
            <ActionIcon
                onClick={ () => confirmDeleteTable(tableName) }
                variant="light"
                color="red"
                size="md"
                aria-label={ "Delete " + tableName }
            >
                <IconTrash size={14}/>
            </ActionIcon>
        </Tooltip>
        </>
    )
}
    
export default DeleteTableBtn
