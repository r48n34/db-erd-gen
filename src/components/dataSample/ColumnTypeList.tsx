import { Modal, Group, ActionIcon, Text, Tabs, SimpleGrid } from "@mantine/core";
import { useState } from "react";
import { postgresTypeArray, postgresTypeGroup } from "../../data/database/postgresType";
import { IconProgressHelp } from '@tabler/icons-react';

function ColumnTypeList() {
    const [opened, setOpened] = useState(false);

    return (
        <>
            <Modal
                size={"lg"}
                opened={opened}
                onClose={() => setOpened(false)}
                title="Postgres Type List"
            >
                <Tabs defaultValue={postgresTypeGroup[0]}>
                    <Tabs.List>
                        {postgresTypeGroup.map(v => (
                            <Tabs.Tab key={v} value={v}>
                                {v}
                            </Tabs.Tab>
                        ))}
                    </Tabs.List>

                    {postgresTypeGroup.map(v => (
                        <Tabs.Panel value={v} pt="sm" key={v}>
                            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing={4}>
                                {postgresTypeArray
                                    .filter(k => k.group === v)
                                    .map(k => <Text key={k.value} size="sm">- {k.label}</Text>)
                                }
                            </SimpleGrid>
                        </Tabs.Panel>
                    ))}

                </Tabs>
            </Modal>

            <Group gap={6}>
                <Text fw={500} fz="sm">Type</Text>
                <ActionIcon variant="subtle" color="gray" size="sm" onClick={() => setOpened(true)} aria-label="Postgres type list">
                    <IconProgressHelp size={14} />
                </ActionIcon>
            </Group>

        </>
    );
}

export default ColumnTypeList
