import Split from '@uiw/react-split';
import useTableStore from '../store/zustandStore';

import ERTableComp from '../components/ERTableComp';
import NavBar from '../components/common/NavBar';
import LeftNavBar from '../components/leftBar/components/LeftNavBar';


import { useHotkeys } from '@mantine/hooks';
import { LoadingOverlay, useMantineColorScheme } from '@mantine/core';

function MainPage() {

    const forceUpdate = useTableStore((state) => state.forceUpdate);
    const tableArray = useTableStore((state) => state.tableArray);
    const updateTablePositions = useTableStore((state) => state.updateTablePositions);

    const { toggleColorScheme } = useMantineColorScheme();

    useHotkeys([
        ['mod+J', () => toggleColorScheme()],
    ]);

    return (
        <>
            <LoadingOverlay
                visible={forceUpdate}
                zIndex={1000}
                overlayProps={{ radius: "sm", blur: 2 }}
            />

            <NavBar />
            <Split>

                <div style={{ width: '20%' }}>
                    <LeftNavBar />
                </div>

                {/* The graph stays mounted while a table is being written back.
                    Unmounting it (the previous behaviour) rebuilt every node and reset the
                    viewport on each edit, which is far more expensive than the overlay that
                    already blocks interaction. */}
                <div style={{ width: '80%', height: "93vh" }}>
                    <ERTableComp
                        tableArray={tableArray}
                        updateTablePositions={updateTablePositions}
                    />
                </div>

            </Split>
        </>
    )
}

export default MainPage
