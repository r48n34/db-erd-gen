import { Tooltip, ActionIcon } from "@mantine/core";
import { IconDownload } from '@tabler/icons-react';

import useTableStore from "../../store/zustandStore";

import { exportJsonFormat } from "../../utilis/dataBase/jsonFormat";
import { notifySuccess } from "../../utilis/notificationUtilis";

function ExportJsonFormat() {

    const tableArray = useTableStore((state) => state.tableArray);

    return (
        <>
            <Tooltip label="Download JSON">
                <ActionIcon
                    variant="light"
                    onClick={() => {
                        exportJsonFormat(tableArray);
                        notifySuccess("JSON file downloaded");
                    }}
                >
                    <IconDownload size={18} />
                </ActionIcon>
            </Tooltip>
        </>
    )
}

export default ExportJsonFormat
