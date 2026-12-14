import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Box, Group, Modal, ScrollArea, Text, TextInput, UnstyledButton } from '@mantine/core';
import { IconSearch } from '@tabler/icons-react';
import { useMantineColorScheme } from '@mantine/core';

import { Command, filterCommands, groupCommands } from './commandRegistry';
import useTableStore from '../../store/zustandStore';
import useUiStore from '../../store/uiStore';
import useSettingStoreStore from '../../store/settingStore';
import { generatorItems } from '../../data/generators';
import { openGeneratedCodeModal } from '../debug/generatedCodeModal';
import { duplicateTableAction } from '../../utilis/tableActions';
import { grandData } from '../../data/testInputData';
import { notifySuccess } from '../../utilis/notificationUtilis';

/**
 * The command palette: every action and every table behind Ctrl+K.
 *
 * The list is rebuilt from the stores on each render, so it never goes stale:
 * a table created two seconds ago is searchable immediately. Filtering and
 * grouping are pure functions from commandRegistry, which the tests target.
 */
function CommandPalette() {

    const opened = useUiStore((state) => state.paletteOpen);
    return opened ? <PaletteDialog /> : null;
}

function PaletteDialog() {
    const closePalette = useUiStore((state) => state.closePalette);
    const requestFocus = useUiStore((state) => state.requestFocus);
    const requestCreateTable = useUiStore((state) => state.requestCreateTable);
    const openTemplates = useUiStore((state) => state.openTemplates);
    const openShortcuts = useUiStore((state) => state.openShortcuts);
    const openSaveScheme = useUiStore((state) => state.openSaveScheme);
    const startTour = useUiStore((state) => state.startTour);

    const tableArray = useTableStore((state) => state.tableArray);
    const importTableObj = useTableStore((state) => state.importTableObj);
    const undo = useTableStore((state) => state.undo);
    const redo = useTableStore((state) => state.redo);

    const autoFitOnLoad = useSettingStoreStore((state) => state.settings.autoFitOnLoad);
    const adjustSingleSetting = useSettingStoreStore((state) => state.adjustSingleSetting);

    const { toggleColorScheme } = useMantineColorScheme();

    const [query, setQuery] = useState('');
    const [activeIndex, setActiveIndex] = useState(0);

    const inputRef = useRef<HTMLInputElement>(null);

    const commands = useMemo<Command[]>(() => {
        const actions: Command[] = [
            {
                id: 'new-table',
                label: 'New table',
                group: 'Actions',
                keywords: ['create', 'add', 'column'],
                shortcut: 'Ctrl+T',
                run: () => requestCreateTable(),
            },
            {
                id: 'templates',
                label: 'Browse templates',
                group: 'Actions',
                keywords: ['start', 'example', 'shop', 'blog'],
                run: () => openTemplates(),
            },
            {
                id: 'load-example',
                label: 'Load example schema',
                group: 'Actions',
                keywords: ['sample', 'demo'],
                run: () => {
                    importTableObj(structuredClone(grandData));
                    notifySuccess('Example schema loaded', {
                        actionLabel: 'Undo',
                        onAction: () => useTableStore.getState().undo(),
                    });
                },
            },
            {
                id: 'save-scheme',
                label: 'Save current scheme',
                group: 'Actions',
                keywords: ['store', 'named'],
                shortcut: 'Ctrl+S',
                run: () => openSaveScheme(),
            },
            {
                id: 'undo',
                label: 'Undo',
                group: 'Actions',
                keywords: ['history', 'back'],
                shortcut: 'Ctrl+Z',
                run: () => undo(),
            },
            {
                id: 'redo',
                label: 'Redo',
                group: 'Actions',
                keywords: ['history', 'forward'],
                shortcut: 'Ctrl+Shift+Z',
                run: () => redo(),
            },
            {
                id: 'theme',
                label: 'Toggle theme',
                group: 'Actions',
                keywords: ['dark', 'light', 'color'],
                shortcut: 'Ctrl+J',
                run: () => toggleColorScheme(),
            },
            {
                id: 'fit-on-load',
                label: autoFitOnLoad ? 'Stop fitting the view on load' : 'Fit the view on load',
                group: 'Actions',
                keywords: ['zoom', 'canvas', 'setting'],
                run: () => adjustSingleSetting('autoFitOnLoad', !autoFitOnLoad),
            },
            {
                id: 'tour',
                label: 'Start the product tour',
                group: 'Actions',
                keywords: ['help', 'onboarding'],
                run: () => startTour(),
            },
            {
                id: 'shortcuts',
                label: 'Keyboard shortcuts',
                group: 'Actions',
                keywords: ['help', 'keys'],
                shortcut: '?',
                run: () => openShortcuts(),
            },
        ];

        const tableCommands: Command[] = tableArray.map(table => ({
            id: 'table:' + table.name,
            label: table.name,
            group: 'Tables',
            keywords: ['table', 'go to', 'focus'],
            run: () => requestFocus(table.name),
        }));

        const duplicateCommands: Command[] = tableArray.slice(0, 20).map(table => ({
            id: 'duplicate:' + table.name,
            label: 'Duplicate ' + table.name,
            group: 'Tables',
            keywords: ['copy', 'table'],
            run: () => duplicateTableAction(table.name),
        }));

        const generateCommands: Command[] = generatorItems.map(item => ({
            id: 'generate:' + item.id,
            label: item.label,
            group: 'Generate',
            keywords: ['generate', 'export', 'code', ...(item.keywords ?? [])],
            disabled: tableArray.length === 0,
            run: () => openGeneratedCodeModal(item.label, item.files, tableArray),
        }));

        return [...actions, ...tableCommands, ...duplicateCommands, ...generateCommands];
    }, [
        tableArray, undo, redo, toggleColorScheme, requestCreateTable, openTemplates,
        importTableObj, openSaveScheme, adjustSingleSetting, autoFitOnLoad, startTour,
        openShortcuts, requestFocus,
    ]);

    const groups = useMemo(() => groupCommands(filterCommands(commands, query)), [commands, query]);
    // A ranked search can interleave groups. Keyboard navigation follows the
    // displayed order, including when a group has several non-adjacent matches.
    const visible = useMemo(() => groups.flatMap(group => group.items), [groups]);
    const indices = useMemo(() => new Map(visible.map((item, index) => [item, index])), [visible]);

    // A narrower result list must not keep a selection that no longer exists.
    useEffect(() => {
        setActiveIndex(0);
    }, [query]);

    useEffect(() => {
        // Autofocus has to wait for the modal transition to mount the input
        const frame = requestAnimationFrame(() => inputRef.current?.focus());
        return () => cancelAnimationFrame(frame);
    }, []);

    const runCommand = useCallback((command: Command) => {
        if (command.disabled) {
            return;
        }

        closePalette();
        // The command may open a modal, so it runs after the palette closed
        command.run();
    }, [closePalette]);

    const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'ArrowDown') {
            event.preventDefault();
            setActiveIndex(index => Math.min(index + 1, Math.max(0, visible.length - 1)));
            return;
        }

        if (event.key === 'ArrowUp') {
            event.preventDefault();
            setActiveIndex(index => Math.max(0, index - 1));
            return;
        }

        if (event.key === 'Enter') {
            event.preventDefault();
            const command = visible[activeIndex];
            if (command) {
                runCommand(command);
            }
        }
    };

    return (
        <Modal
            opened
            onClose={closePalette}
            withCloseButton={false}
            size={560}
            padding={0}
            centered
            yOffset="10vh"
            overlayProps={{ backgroundOpacity: 0.4, blur: 2 }}
        >
            <Box p="sm">
                <TextInput
                    ref={inputRef}
                    variant="unstyled"
                    size="md"
                    placeholder="Search tables, generators and actions"
                    aria-label="Search commands"
                    leftSection={<IconSearch size={16} />}
                    value={query}
                    onChange={(event) => setQuery(event.currentTarget.value)}
                    onKeyDown={onKeyDown}
                />
            </Box>

            <ScrollArea.Autosize mah={420} px="xs" pb="sm">
                {visible.length === 0 && (
                    <Text size="sm" c="dimmed" ta="center" py="lg">
                        No matches. Try "table", "prisma" or "export".
                    </Text>
                )}

                <div role="listbox" aria-label="Commands">
                    {groups.map(group => (
                        <Box key={group.group} mb={6}>
                            <Text fz={11} fw={600} tt="uppercase" c="dimmed" px={8} py={4}>
                                {group.group}
                            </Text>

                            {group.items.map(command => {
                                const index = indices.get(command)!;
                                const isActive = index === activeIndex;

                                return (
                                    <UnstyledButton
                                        key={command.id}
                                        role="option"
                                        aria-selected={isActive}
                                        disabled={command.disabled}
                                        onClick={() => runCommand(command)}
                                        onMouseEnter={() => setActiveIndex(index)}
                                        w="100%"
                                        px={8}
                                        py={6}
                                        style={{
                                            borderRadius: 6,
                                            opacity: command.disabled ? 0.45 : 1,
                                            background: isActive
                                                ? 'var(--mantine-primary-color-light)'
                                                : undefined,
                                        }}
                                    >
                                        <Group justify="space-between" wrap="nowrap" gap="sm">
                                            <Text size="sm" truncate>
                                                {command.label}
                                            </Text>

                                            {command.shortcut && (
                                                <Text size="xs" c="dimmed" style={{ whiteSpace: 'nowrap' }}>
                                                    {command.shortcut}
                                                </Text>
                                            )}
                                        </Group>
                                    </UnstyledButton>
                                );
                            })}
                        </Box>
                    ))}
                </div>
            </ScrollArea.Autosize>
        </Modal>
    );
}

export default CommandPalette;
