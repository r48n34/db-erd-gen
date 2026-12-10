import { useDisclosure } from '@mantine/hooks';
import { Modal, ActionIcon, Tooltip } from '@mantine/core';
import { IconMenu2 } from '@tabler/icons-react';
import RawMenu from './RawMenu';

function GrandMenu() {

    const [opened, { open, close }] = useDisclosure(false);

    return (
        <>
            <Modal opened={opened} onClose={close} title="Settings" size="lg" centered>
                <RawMenu />
            </Modal>

            <Tooltip label="Settings">
                <ActionIcon
                    variant="subtle"
                    color="gray"
                    onClick={open}
                    title="Menu"
                >
                    <IconMenu2 size={18} />
                </ActionIcon>
            </Tooltip>
        </>
    );
}

export default GrandMenu
