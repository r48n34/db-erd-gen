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

            <TableForm mode={"create"} allTableData={tableArray} triggerLabel="New table" />
        </Group>
    )
}

export default LeftTopBar
