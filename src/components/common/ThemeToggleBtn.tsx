import { IconSun, IconMoonStars } from '@tabler/icons-react';
import { Tooltip, ActionIcon, useComputedColorScheme, useMantineColorScheme } from '@mantine/core';
    
function ThemeToggleBtn(){
    const { toggleColorScheme } = useMantineColorScheme();
    // colorScheme can be 'auto', so the resolved value has to be used
    const dark = useComputedColorScheme('light', { getInitialValueInEffect: true }) === 'dark';
  
    return (
        <Tooltip label="Toggle theme">
        <ActionIcon
            variant="light"
            onClick={() => toggleColorScheme()}
            title="Toggle color scheme"
        >
            {dark ? <IconSun size={18} /> : <IconMoonStars size={18} />}
        </ActionIcon>
        </Tooltip>
    );
}
    
export default ThemeToggleBtn
