import { IconSun, IconMoonStars } from '@tabler/icons-react';
import { useComputedColorScheme, useMantineColorScheme, useMantineTheme, rem, Switch } from '@mantine/core';

function ThemeToggleSwitch({ ...props }) {

    const theme = useMantineTheme();
    const { toggleColorScheme } = useMantineColorScheme();
    // colorScheme can be 'auto', so the resolved value has to be used
    const dark = useComputedColorScheme('light', { getInitialValueInEffect: true }) === 'dark';

    const sunIcon = (
        <IconSun
            style={{ width: rem(16), height: rem(16) }}
            stroke={2.5}
            color={theme.colors.yellow[4]}
        />
    );

    const moonIcon = (
        <IconMoonStars
            style={{ width: rem(16), height: rem(16) }}
            stroke={2.5}
            color={theme.colors.blue[6]}
        />
    );

    return (
        <Switch
            {...props}
            size="sm"
            color="dark.4"
            onLabel={sunIcon}
            offLabel={moonIcon}
            checked={!dark}
            onChange={toggleColorScheme}
        />
    );
}

export default ThemeToggleSwitch
