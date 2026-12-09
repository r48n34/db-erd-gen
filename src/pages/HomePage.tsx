import { Box, Button, Container, Group, Image, Paper, Stack, Text, Title } from "@mantine/core";
import ERTableComp from "../components/ERTableComp";

import { dummySchemeHome } from "./dummyDataTest";
import Footer from "../components/home/Footer";
import { IconArrowRight, IconBrandGithub } from '@tabler/icons-react';
import { useNavigate } from "react-router-dom";
import { FeaturesTitle } from "../components/home/FeaturesTitle";
import classes from "../styles/HomePage.module.css";

function HomePage() {

    const navigate = useNavigate();

    return (
        <>
            <Container size="lg" pt={72} pb={48}>
                <Stack align="center" gap={0}>
                    <Image src="/logo.ico" h={48} w={48} radius="md" alt="DB graphers" mb="md" />

                    <Title
                        order={1}
                        ta="center"
                        fw={700}
                        fz={{ base: 40, sm: 64 }}
                        style={{ letterSpacing: "-0.02em", lineHeight: 1.1 }}
                    >
                        <Text span c="blue" inherit>DB</Text> graphers
                    </Title>

                    <Text fz={18} c="dimmed" ta="center" mt="sm">
                        Open sources, free forever sql scheme design tools
                    </Text>

                    <Group justify="center" mt="xl" gap="sm">
                        <Button
                            size="md"
                            rightSection={<IconArrowRight size={16} />}
                            onClick={() => navigate("/")}
                        >
                            Get started !
                        </Button>

                        <Button
                            size="md"
                            variant="default"
                            leftSection={<IconBrandGithub size={16} />}
                            component="a"
                            href="https://github.com/r48n34/db-erd-gen"
                            target="_blank"
                            rel="noreferrer"
                        >
                            View on GitHub
                        </Button>
                    </Group>
                </Stack>

                {/* Read only preview framed like an app window */}
                <Paper withBorder radius="lg" shadow="md" mt={56} style={{ overflow: "hidden" }}>
                    <Group gap={8} px="md" py="xs" className={classes.windowBar}>
                        <Box className={classes.dot} />
                        <Box className={classes.dot} />
                        <Box className={classes.dot} />
                        <Text size="xs" c="dimmed" ml="xs">
                            Live preview — drag the tables around
                        </Text>
                    </Group>

                    <Box style={{ height: "min(70vh, 640px)" }}>
                        <ERTableComp tableArray={dummySchemeHome} />
                    </Box>
                </Paper>
            </Container>

            <Container size="lg">
                <FeaturesTitle />
            </Container>

            <Footer />
        </>
    )
}

export default HomePage
