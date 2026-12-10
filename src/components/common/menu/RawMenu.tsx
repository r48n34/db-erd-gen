
import { Blockquote, Box, Tabs, Text, rem } from '@mantine/core';
import { IconColorPicker, IconInfoCircle, IconMessageCircle, IconSettings } from '@tabler/icons-react';
import ThemeSetting from './ThemeSetting';
import GeneralSetting from './GeneralSetting';
// import DevLogs from './DevLogs';

function RawMenu() {

    const iconStyle = { width: rem(14), height: rem(14) };

    return (
        <>
            <Tabs orientation="vertical" defaultValue="general">
                <Tabs.List>
                    <Tabs.Tab value="general" leftSection={<IconSettings style={iconStyle} />}>
                        General
                    </Tabs.Tab>
                    <Tabs.Tab value="theme" leftSection={<IconColorPicker style={iconStyle} />}>
                        Theme
                    </Tabs.Tab>
                    {/* <Tabs.Tab value="misc" leftSection={<IconMessageCircle style={iconStyle} />}>
                        Misc
                    </Tabs.Tab> */}
                    {/* <Tabs.Tab value="devLogs" leftSection={<IconDeviceImac style={iconStyle} />}>
                        Dev Logs
                    </Tabs.Tab> */}
                </Tabs.List>

                <Tabs.Panel value="general" pl="md">
                    <GeneralSetting />
                </Tabs.Panel>

                <Tabs.Panel value="theme" pl="md">
                    <ThemeSetting />
                </Tabs.Panel>

                {/* <Tabs.Panel value="misc" pl="md">
                    <Box>
                        <Text fz={24} fw={600}>
                            Misc
                        </Text>

                        <Blockquote color="blue" cite="– Forrest Gump" icon={<IconInfoCircle />} mt="xl">
                            Life is like an npm install – you never know what you are going to get.
                        </Blockquote>
                    </Box>
                </Tabs.Panel> */}
{/* 
                <Tabs.Panel value="devLogs">
                    <DevLogs />
                </Tabs.Panel> */}

            </Tabs>
        </>
    )
}

export default RawMenu
