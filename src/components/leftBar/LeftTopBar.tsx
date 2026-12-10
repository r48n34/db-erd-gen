import { Badge, Group, Text } from "@mantine/core";
import useTableStore from "../../store/zustandStore";
import TableForm from "./components/TableForm";

function LeftTopBar() {

    const tableArray = useTableStore((state) => state.tableArray);

    return (
        <Group justify="space-between" px="sm" py="xs" wrap="nowrap">
            <Group gap={8} wrap="nowrap">
                <Text fw={600} size="sm">
                    Tables
                </Text>
                <Badge color="gray" variant="light" radius="sm">
                    {tableArray.length}
                </Badge>
            </Group>

            {/* The only create form that answers the global "new table" request,
                so the command palette and the tour open exactly one modal. */}
            <span data-tour="new-table">
                <TableForm
                    mode={"create"}
                    allTableData={tableArray}
                    triggerLabel="New table"
                    listenForCreateSignal
                />
            </span>
        </Group>
    )
}

export default LeftTopBar
