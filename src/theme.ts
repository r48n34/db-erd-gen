import { createTheme } from '@mantine/core';

/**
 * Single source of truth for the visual language of the app.
 *
 * Only cosmetic defaults live here: nothing in this theme may change a DOM role
 * or add/remove an element, because the component tests render with a bare
 * `MantineProvider` and therefore never see these defaults.
 */

const fontFamily =
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", sans-serif';

const fontFamilyMonospace =
    'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace';

export const theme = createTheme({
    primaryColor: 'blue',
    primaryShade: { light: 6, dark: 6 },
    defaultRadius: 'md',
    autoContrast: true,
    cursorType: 'pointer',

    fontFamily,
    fontFamilyMonospace,

    headings: {
        fontFamily,
        fontWeight: '600',
    },

    components: {
        Button: {
            defaultProps: { radius: 'md' },
        },
        ActionIcon: {
            defaultProps: { radius: 'md' },
        },
        TextInput: {
            defaultProps: { radius: 'md' },
        },
        Select: {
            defaultProps: { radius: 'md' },
        },
        Badge: {
            defaultProps: { radius: 'sm' },
        },
        Card: {
            defaultProps: { radius: 'md', withBorder: true },
        },
        Paper: {
            defaultProps: { radius: 'md' },
        },
        Menu: {
            defaultProps: { radius: 'md', shadow: 'md' },
        },
        Tooltip: {
            defaultProps: { radius: 'sm', withArrow: true },
        },
        Modal: {
            defaultProps: {
                radius: 'md',
                overlayProps: { backgroundOpacity: 0.55, blur: 3 },
            },
        },
        Drawer: {
            defaultProps: {
                overlayProps: { backgroundOpacity: 0.45, blur: 3 },
            },
        },
    },
});

export default theme;
