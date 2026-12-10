import { useMemo, useState } from 'react';
import {
    Accordion, Group, Text, Box, Badge, ScrollArea, Tooltip, Stack, TextInput,
    CloseButton, ThemeIcon, Button
} from '@mantine/core';
import { IconDatabaseOff, IconLink, IconSearch } from '@tabler/icons-react';

import DeleteTableBtn from './DeleteTableBtn';
import DuplicateTableBtn from './DuplicateTableBtn';
import TableForm from './TableForm';
import useTableStore from '../../../store/zustandStore';
import LeftTopBar from '../LeftTopBar';
import TableDataCRUD from '../../debug/TableDataCRUD';

function DisplayTableComp() {

    const tableArray = useTableStore((state) => state.tableArray);
    const [query, setQuery] = useState<string>('');

    const visibleTables = useMemo(() => {
        const normalized = query.trim().toLowerCase();
        if (!normalized) {
            return tableArray;
        }
        return tableArray.filter(v => v.name.toLowerCase().includes(normalized));
    }, [tableArray, query]);

    return (
        <Box style={{ height: '100%', display: 'flex', flexDirection: 'column' }} data-tour="table-list">
            <LeftTopBar />

            <Box px="sm" pb="xs">
                <TextInput
                    size="xs"
                    placeholder="Filter tables"
                    aria-label="Filter tables"
                    leftSection={<IconSearch size={14} />}
                    rightSection={
                        query
                            ? <CloseButton size="xs" aria-label="Clear table filter" onClick={() => setQuery('')} />
                            : null
                    }
                    value={query}
                    onChange={(event) => setQuery(event.currentTarget.value)}
                />
            </Box>

            <ScrollArea style={{ flex: 1 }} px="sm" pb="sm">
                {tableArray.length === 0 && (
                    <Stack align="center" gap="xs" py="xl">
                        <ThemeIcon variant="light" color="gray" size={40} radius="md">
                            <IconDatabaseOff size={22} />
                        </ThemeIcon>
                        <Text size="sm" fw={500}>
                            No tables yet
                        </Text>
                        <Text size="xs" c="dimmed" ta="center">
                            Create your first table to start designing the schema.
                        </Text>
                        <TableForm
                            mode="create"
                            allTableData={tableArray}
                            triggerLabel="Create table"
                        />
                    </Stack>
                )}

                {tableArray.length > 0 && visibleTables.length === 0 && (
                    <Stack align="center" gap="xs" py="xl">
                        <Text size="sm" c="dimmed" ta="center">
                            No tables match "{query}"
                        </Text>
                        <Button variant="subtle" size="xs" onClick={() => setQuery('')}>
                            Clear filter
                        </Button>
                    </Stack>
                )}

                {/* Each panel holds a TableForm (a useForm instance plus a drag and drop
                    context). Mounting every panel for a large schema is the most expensive
                    part of this list, so panels are rendered only once expanded. */}
                {visibleTables.length > 0 && (
                    <Accordion multiple variant="separated" radius="md" keepMounted={false}>

                        {visibleTables.map(v => (
                            <Accordion.Item value={v.name} key={"tables" + v.name}>
                                <Accordion.Control>
                                    <Group gap={8} wrap="nowrap">
                                        <Text size="sm" fw={500} truncate>
                                            {v.name}
                                        </Text>
                                        <Badge color="gray" variant="light" radius="sm" size="xs">
                                            {v.columns.length}
                                        </Badge>
                                    </Group>
                                </Accordion.Control>

                                <Accordion.Panel>

                                    <Stack gap={6}>
                                        {v.columns.map(k => (
                                            <Box key={"tables_cols_" + k.name}>
                                                <Group justify="space-between" wrap="nowrap" gap="xs">
                                                    <Group gap={6} wrap="nowrap" style={{ minWidth: 0 }}>
                                                        <Text size="xs" fw={700} w={20} c={k.isPrimaryKey ? "yellow" : k.foreignTo ? "blue" : undefined}>
                                                            {k.isPrimaryKey ? "PK" : k.foreignTo ? "FK" : ""}
                                                        </Text>
                                                        <Text size="xs" ff="monospace" truncate>
                                                            {k.name}
                                                        </Text>
                                                    </Group>

                                                    <Group gap={6} wrap="nowrap">
                                                        {k.notNull && (
                                                            <Tooltip label="Not Null">
                                                                <Badge radius="sm" color="gray" size="xs" variant="outline">
                                                                    NN
                                                                </Badge>
                                                            </Tooltip>
                                                        )}
                                                        {k.unique && (
                                                            <Tooltip label="Unique">
                                                                <Badge radius="sm" color="gray" size="xs" variant="outline">
                                                                    UQ
                                                                </Badge>
                                                            </Tooltip>
                                                        )}
                                                        <Text size="xs" c="dimmed" ff="monospace">
                                                            {k.dataType}
                                                        </Text>
                                                    </Group>
                                                </Group>

                                                {k.foreignTo && (
                                                    <Badge
                                                        radius="sm" size="xs" variant="light" mt={4} ml={26}
                                                        leftSection={<IconLink size={10} />}
                                                    >
                                                        FK {k.foreignTo.name} {"→"} {k.foreignTo.column}
                                                    </Badge>
                                                )}
                                            </Box>
                                        ))}
                                    </Stack>

                                    <Group justify="space-between" mt="md">
                                        <Group gap="xs">
                                            <DeleteTableBtn tableName={v.name} />
                                            <DuplicateTableBtn tableName={v.name} />
                                        </Group>

                                        <Group gap="xs">
                                            <TableDataCRUD dataTable={v} />
                                            <TableForm mode={'edit'} allTableData={tableArray} editData={v} />
                                        </Group>
                                    </Group>

                                </Accordion.Panel>
                            </Accordion.Item>
                        ))}

                    </Accordion>
                )}
            </ScrollArea>
        </Box>
    )
}

export default DisplayTableComp
