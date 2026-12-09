import Split from '@uiw/react-split';
import useTableStore from '../store/zustandStore';

import ERTableComp from '../components/ERTableComp';
import NavBar from '../components/common/NavBar';
import LeftNavBar from '../components/leftBar/components/LeftNavBar';

import { useHotkeys } from '@mantine/hooks';
import { AppShell, Box, LoadingOverlay, useMantineColorScheme } from '@mantine/core';

/** Shared with the canvas and the sidebar so no pane hard codes a viewport height. */
export const HEADER_HEIGHT = 56;

function MainPage() {

    const forceUpdate = useTableStore((state) => state.forceUpdate);
    const tableArray = useTableStore((state) => state.tableArray);
    const updateTablePositions = useTableStore((state) => state.updateTablePositions);

    const { toggleColorScheme } = useMantineColorScheme();

    useHotkeys([
        ['mod+J', () => toggleColorScheme()],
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
            </AppShell.Main>
        </AppShell>
    )
}

export default MainPage
