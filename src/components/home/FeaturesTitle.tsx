import { Title, SimpleGrid, Text, ThemeIcon, Grid, Paper, rem, Box } from '@mantine/core';
import { IconReceiptOff, IconFlame, IconCircleDotted, IconFileCode } from '@tabler/icons-react';
import classes from '../../styles/FeaturesTitle.module.css';

const features = [
    {
        icon: IconReceiptOff,
        title: 'Free and open source',
        description: 'All packages are published under MIT license, you can host and modify by yourself.',
    },
    {
        icon: IconFileCode,
        title: 'PostgreSQL based',
        description: 'By default of PostgreSQL, but you can export over than +12 format.',
    },
    {
        icon: IconCircleDotted,
        title: 'Low learning curve UI',
        description: 'Easy to use, do not need to learn about the new syntax again.',
    },
    {
        icon: IconFlame,
        title: 'For Node.js developers',
        description: 'Export with typescript, knex, kysely, zod, prisma and more...',
    },
];

export function FeaturesTitle() {
    const items = features.map((feature) => (
        <Paper key={feature.title} withBorder radius="md" p="lg">
            <ThemeIcon
                size={40}
                radius="md"
                variant="light"
                color="blue"
            >
                <feature.icon style={{ width: rem(22), height: rem(22) }} stroke={1.5} />
            </ThemeIcon>
            <Text fz="md" mt="sm" fw={600}>
                {feature.title}
            </Text>
            <Text c="dimmed" fz="sm" mt={4}>
                {feature.description}
            </Text>
        </Paper>
    ));

    return (
        <Box className={classes.wrapper}>
            <Grid gap={48}>
                <Grid.Col span={{ base: 12, md: 5 }}>
                    <Title className={classes.title} order={2}>
                        Open source entity relationship diagrams design tool
                    </Title>
                    <Text c="dimmed">
                        Free to used, no limitations, easy to use. Create and export is just in a few clicks!
                    </Text>
                </Grid.Col>
                <Grid.Col span={{ base: 12, md: 7 }}>
                    <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                        {items}
                    </SimpleGrid>
                </Grid.Col>
            </Grid>
        </Box>
    );
}
