import { Container, Group, Anchor, Text } from '@mantine/core';
import classes from '../../styles/FooterSimple.module.css';
import { IconDatabaseExport } from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import ThemeToggleSwitch from '../common/ThemeToggleSwitch';

const links = [
    { link: '/home', label: 'Home', format: "internal" },
    { link: '/', label: 'DB graphers', format: "internal" },
    { link: 'https://github.com/r48n34/db-erd-gen', label: 'Github', format: "external" },
];

function Footer() {
    const navigate = useNavigate();

    const items = links.map((link) => (
        <Anchor<'a'>
            c="dimmed"
            key={link.label}
            href={link.link}
            onClick={(event: any) => {
                event.preventDefault();
                if (link.format === "internal") {
                    navigate(link.link)
                }
                else {
                    !!window && window.open(link.link, '_blank')
                }
            }}
            size="sm"
        >
            {link.label}
        </Anchor>
    ));

    return (
        <div className={classes.footer}>
            <Container size="lg" className={classes.inner}>
                <Group gap={8}>
                    <IconDatabaseExport size={16} />
                    <Text c="dimmed" fz={12}>
                        © {new Date().getFullYear()} Reemo Studio. All Rights Reserved.
                    </Text>
                </Group>

                <Group className={classes.links} gap="lg">
                    {items}
                    <ThemeToggleSwitch />
                </Group>
            </Container>
        </div>
    );
}

export default Footer
