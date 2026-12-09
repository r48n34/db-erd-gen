import { Box, Group, Paper, Switch, Text } from "@mantine/core";
import useSettingStoreStore from "../../../store/settingStore";

function GeneralSetting() {

    const generalSettings = useSettingStoreStore((state) => state.settings);
    const adjustSingleSettingFunc = useSettingStoreStore((state) => state.adjustSingleSetting);

    return (
        <Box>
            <Text fz={24} fw={600}>
                General settings
            </Text>

            <Paper withBorder radius="md" p="md" mt="md">
                <Group justify="space-between" wrap="nowrap" gap="md">
                    <Box>
                        <Text size="sm" fw={500}>
                            Default creating columns with Not Null
                        </Text>
                        <Text size="xs" c="dimmed" mt={2}>
                            New columns start with the Not Null constraint enabled.
                        </Text>
                    </Box>

                    <Switch
                        size="sm"
                        onLabel="ON" offLabel="OFF"
                        checked={generalSettings.defaultToNotNull ?? false}
                        onChange={(event) => adjustSingleSettingFunc("defaultToNotNull", event.currentTarget.checked)}
                    />
                </Group>
            </Paper>
        </Box>
    )
}

export default GeneralSetting
