import '@mantine/notifications/styles.css';
import { ModalsProvider } from '@mantine/modals';
import { Notifications } from '@mantine/notifications';
import { useEffect } from 'react';
import Split from '@uiw/react-split';
import useTableStore from '../store/zustandStore';
import useUiStore from '../store/uiStore';

import ERTableComp from '../components/ERTableComp';
import NavBar from '../components/common/NavBar';
import LeftNavBar from '../components/leftBar/components/LeftNavBar';
import CommandPalette from '../components/command/CommandPalette';
import ShortcutsModal from '../components/command/ShortcutsModal';
import TemplateGallery from '../components/templates/TemplateGallery';
import WelcomeModal from '../components/onboarding/WelcomeModal';
import Tour from '../components/onboarding/Tour';
import SavedScheme from '../components/debug/SavedSchemeBtn';

import { useHotkeys } from '@mantine/hooks';
import { AppShell, Box, LoadingOverlay, useMantineColorScheme } from '@mantine/core';
import { canUseGlobalHistory } from '../utilis/keyboardUtils';

/** Shared with the canvas and the sidebar so no pane hard codes a viewport height. */
export const HEADER_HEIGHT = 56;

export default function MainPage() {
    return (
        <ModalsProvider>
            <Notifications />
            <Editor />
        </ModalsProvider>
    );
}

function Editor() {

    const forceUpdate = useTableStore((state) => state.forceUpdate);
    const tableArray = useTableStore((state) => state.tableArray);
    const updateTablePositions = useTableStore((state) => state.updateTablePositions);
    const undo = useTableStore((state) => state.undo);
    const redo = useTableStore((state) => state.redo);

    const openPalette = useUiStore((state) => state.openPalette);
    const openShortcuts = useUiStore((state) => state.openShortcuts);
    const requestCreateTable = useUiStore((state) => state.requestCreateTable);
    const openSaveScheme = useUiStore((state) => state.openSaveScheme);

    const { toggleColorScheme } = useMantineColorScheme();

    // The save indicator needs to know when the persisted schema has been read
    // back, otherwise it claims "saved" before the first paint.
    useEffect(() => {
        // Zustand omits the persist API if the browser denies storage access.
        if (!useTableStore.persist) {
            useTableStore.getState().setHydrated();
            return;
        }
        if (useTableStore.persist.hasHydrated()) {
            useTableStore.getState().setHydrated();
        }

        return useTableStore.persist.onFinishHydration(() => {
            useTableStore.getState().setHydrated();
        });
    }, []);

    useHotkeys([
        ['mod+J', () => toggleColorScheme()],
        ['mod+K', () => openPalette()],
        ['mod+T', () => requestCreateTable()],
        ['mod+S', () => openSaveScheme()],
        ['shift+/', () => openShortcuts()],
        // Undo and redo are suppressed while a text field or a dialog owns the
        // keystroke; undoing then would mutate schema the overlay is editing.
        ['mod+Z', () => canUseGlobalHistory() && undo()],
        ['mod+shift+Z', () => canUseGlobalHistory() && redo()],
        ['mod+Y', () => canUseGlobalHistory() && redo()],
    ]);

    return (
        <AppShell header={{ height: HEADER_HEIGHT }} padding={0}>
            <AppShell.Header>
                <NavBar />
            </AppShell.Header>

            <AppShell.Main>
                {/* The shell owns the viewport math: both panes fill what is left
                    under the header instead of each one guessing a viewport height. */}
                <Box pos="relative" style={{ height: `calc(100dvh - ${HEADER_HEIGHT}px)` }}>
                    {/* Blocks the whole workspace while a table is written back */}
                    <LoadingOverlay
                        visible={forceUpdate}
                        zIndex={1000}
                        overlayProps={{ radius: "sm", blur: 2 }}
                    />

                    <Split>
                        {/* Split has no min/max props, so the drag range is clamped in CSS */}
                        <Box style={{ width: 320, minWidth: 260, maxWidth: 480, height: '100%' }}>
                            <LeftNavBar />
                        </Box>

                        {/* The graph stays mounted while a table is being written back.
                            Unmounting it (the previous behaviour) rebuilt every node and reset the
                            viewport on each edit, which is far more expensive than the overlay that
                            already blocks interaction. */}
                        <Box style={{ flex: 1, minWidth: 0, height: '100%' }}>
                            <ERTableComp
                                tableArray={tableArray}
                                updateTablePositions={updateTablePositions}
                            />
                        </Box>
                    </Split>
                </Box>

                {/* Overlay hosts. They own no visible trigger, so mounting them once
                    here lets the palette, the menus and the shortcuts open the same
                    single instance of each dialog. */}
                <CommandPalette />
                <ShortcutsModal />
                <TemplateGallery />
                <WelcomeModal />
                <Tour />
                <SavedScheme types="dialog" />
            </AppShell.Main>
        </AppShell>
    )
}
