import { Box, Group, Paper, Switch, Text } from "@mantine/core";
import useSettingStoreStore from "../../../store/settingStore";

function GeneralSetting() {

    const generalSettings = useSettingStoreStore((state) => state.settings);
    const adjustSingleSettingFunc = useSettingStoreStore((state) => state.adjustSingleSetting);

    const rows = [
        {
            key: "defaultToNotNull" as const,
            title: "Default creating columns with Not Null",
            description: "New columns start with the Not Null constraint enabled.",
            getName: () => "Default Not Null",
        },
        {
            key: "autoFitOnLoad" as const,
            title: "Fit the view when the schema appears",
            description: "Centre and zoom the canvas after loading, importing or applying a template.",
            getName: () => "Fit view on load",
        },
        {
            key: "showMiniMap" as const,
            title: "Show the mini map",
            description: "Adds a small overview of the diagram in the corner of the canvas.",
            getName: () => "Show mini map",
        },
        {
            key: "snapToGrid" as const,
            title: "Snap tables to the grid",
            description: "Dragged tables line up on a 16 pixel grid.",
            getName: () => "Snap to grid",
        },
    ];

    return (
        <Box>
            <Text fz={24} fw={600}>
                General settings
            </Text>

            <Paper withBorder radius="md" p="md" mt="md">
                {rows.map((row, index) => (
                    <Group
                        key={row.key}
                        justify="space-between"
                        wrap="nowrap"
                        gap="md"
                        mt={index === 0 ? 0 : "md"}
                    >
                        <Box>
                            <Text size="sm" fw={500}>
                                {row.title}
                            </Text>
                            <Text size="xs" c="dimmed" mt={2}>
                                {row.description}
                            </Text>
                        </Box>

                        <Switch
                            size="sm"
                            onLabel="ON" offLabel="OFF"
                            aria-label={row.getName()}
                            checked={generalSettings[row.key] ?? false}
                            onChange={(event) => adjustSingleSettingFunc(row.key, event.currentTarget.checked)}
                        />
                    </Group>
                ))}
            </Paper>
        </Box>
    )
}

export default GeneralSetting
