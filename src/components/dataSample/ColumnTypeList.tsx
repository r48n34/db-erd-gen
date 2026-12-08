import { Modal, Group, ActionIcon, Text, Tabs } from "@mantine/core";
import { useState } from "react";
import { postgresTypeArray, postgresTypeGroup } from "../../data/database/postgresType";
import { IconProgressHelp, IconSettings } from '@tabler/icons-react';

function ColumnTypeList(){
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
                    { postgresTypeGroup.map( v => (
                        <Tabs.Tab key={v} value={v} leftSection={<IconSettings size={14} />}>
                            {v}
                        </Tabs.Tab>
                    ))}
                </Tabs.List>

                { postgresTypeGroup.map( v => (
                    <Tabs.Panel value={v} pt="xs" key={v}>
                        { postgresTypeArray
                            .filter( k => k.group === v )
                            .map( k => <Text key={k.value}>- {k.label}</Text> )
                        }
                    </Tabs.Panel>
                ))}

            </Tabs>
        </Modal>
  
        <Group>
            <Text fw={600} fz={14}>Type</Text>
            <ActionIcon variant="light" size="sm" onClick={ () => setOpened(true) }>
                <IconProgressHelp size={14} />
            </ActionIcon>
        </Group>
        
      </>
    );
}
    
export default ColumnTypeList
