import type { ReactElement } from 'react';
import { Fragment } from 'react';
import { Menu, Button } from '@mantine/core';
import {
    IconBrandPrisma,
    IconBrandTypescript,
    IconCloudRain,
    IconCode,
    IconDatabase,
    IconDatabaseImport,
    IconPlayCardK,
    IconWheel,
} from '@tabler/icons-react';

import { generatorGroups, GeneratorIcon } from '../../data/generators';
import useTableStore from '../../store/zustandStore';
import { openGeneratedCodeModal } from '../debug/generatedCodeModal';

const groupIcons: Record<GeneratorIcon, ReactElement> = {
    typescript: <IconBrandTypescript size={16} />,
    database: <IconDatabase size={16} />,
    knex: <IconWheel size={16} />,
    kysely: <IconPlayCardK size={16} />,
    prisma: <IconBrandPrisma size={16} />,
    drizzle: <IconCloudRain size={16} />,
};

/**
 * Every code target the app supports, rendered from the generator registry.
 *
 * The menu used to own a hand-written copy of that list which had to be kept in
 * sync with the drawer by hand; now the groups, the entries and the file tabs all
 * come from the registry, which the command palette reads as well.
 */
function GenerateMenu() {

    const tableArray = useTableStore((state) => state.tableArray);

    return (
        <>
            <Menu
                shadow="md" width={250}
                position="bottom-start"
                trigger="hover"
                loop={false}
                withinPortal={false}
                trapFocus={false}
                menuItemTabIndex={0}
            >
                <Menu.Target>
                    <span data-tour="generate">
                        <Button variant="subtle" color="gray" size="sm" leftSection={<IconCode size={16} />}>
                            Generate
                        </Button>
                    </span>
                </Menu.Target>

                <Menu.Dropdown>
                    <Menu.Label>
                        Generations Menu
                    </Menu.Label>

                    {generatorGroups.map((group, index) => (
                        <Fragment key={group.id}>
                            <Menu.Sub>
                                <Menu.Sub.Target>
                                    <Menu.Sub.Item leftSection={groupIcons[group.icon]}>
                                        {group.label}
                                    </Menu.Sub.Item>
                                </Menu.Sub.Target>

                                <Menu.Sub.Dropdown>
                                    {group.items.map(item => (
                                        <Menu.Item
                                            key={item.id}
                                            leftSection={<IconDatabaseImport size={16} stroke={1.5} />}
                                            onClick={() => openGeneratedCodeModal(item.label, item.files, tableArray)}
                                        >
                                            {item.label}
                                        </Menu.Item>
                                    ))}
                                </Menu.Sub.Dropdown>
                            </Menu.Sub>

                            {index < generatorGroups.length - 1 && <Menu.Divider />}
                        </Fragment>
                    ))}
                </Menu.Dropdown>
            </Menu>
        </>
    );
}

export default GenerateMenu
