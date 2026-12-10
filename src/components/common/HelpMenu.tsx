import { Button, Menu } from '@mantine/core';
import {
    IconBook,
    IconBrandGithub,
    IconBug,
    IconKeyboard,
    IconLifebuoy,
    IconWand,
} from '@tabler/icons-react';

import useUiStore from '../../store/uiStore';

const REPO_URL = 'https://github.com/r48n34/db-erd-gen';

/**
 * Help lives in the header rather than in a settings drawer: the tour, the
 * shortcut list and the documentation are the three things a confused visitor
 * looks for first.
 */
function HelpMenu() {

    const startTour = useUiStore((state) => state.startTour);
    const openShortcuts = useUiStore((state) => state.openShortcuts);

    const openExternal = (url: string) => {
        if (typeof window !== 'undefined') {
            window.open(url, '_blank', 'noopener,noreferrer');
        }
    };

    return (
        <Menu shadow="md" width={230} position="bottom-start" trigger="click" withinPortal={false}>
            <Menu.Target>
                <Button variant="subtle" color="gray" size="sm" leftSection={<IconLifebuoy size={16} />}>
                    Help
                </Button>
            </Menu.Target>

            <Menu.Dropdown>
                <Menu.Label>Get started</Menu.Label>

                <Menu.Item
                    leftSection={<IconWand size={16} stroke={1.5} />}
                    onClick={startTour}
                >
                    Product tour
                </Menu.Item>

                <Menu.Item
                    leftSection={<IconKeyboard size={16} stroke={1.5} />}
                    onClick={openShortcuts}
                >
                    Keyboard shortcuts
                </Menu.Item>

                <Menu.Divider />

                <Menu.Item
                    leftSection={<IconBook size={16} stroke={1.5} />}
                    onClick={() => openExternal(REPO_URL)}
                >
                    Documentation
                </Menu.Item>

                <Menu.Item
                    leftSection={<IconBug size={16} stroke={1.5} />}
                    onClick={() => openExternal(REPO_URL + '/issues')}
                >
                    Report an issue
                </Menu.Item>

                <Menu.Item
                    leftSection={<IconBrandGithub size={16} stroke={1.5} />}
                    onClick={() => openExternal(REPO_URL)}
                >
                    View on GitHub
                </Menu.Item>
            </Menu.Dropdown>
        </Menu>
    );
}

export default HelpMenu;
