import { lazy, Suspense } from "react";
import { IconFileImport } from "@tabler/icons-react";
import { Loader, Menu, NavLink } from "@mantine/core";
import { modals } from "@mantine/modals";

const ImportJsonModalContent = lazy(() => import("./ImportJsonModalContent"));

interface ImportJsonFormatProps {
    showsFormat: "Menu" | "NavLink";
}

function ImportJsonFormat({ showsFormat = "NavLink" }: ImportJsonFormatProps) {
    const openImportJsonViewModal = () =>
        modals.open({
            title: "Import JSON Code",
            size: "85%",
            children: (
                <Suspense fallback={<Loader aria-label="Loading JSON importer" />}>
                    <ImportJsonModalContent />
                </Suspense>
            ),
        });

    return (
        <>
            {showsFormat === "NavLink" && (
                <NavLink
                    label="Import JSON"
                    leftSection={<IconFileImport size={16} stroke={1.5} />}
                    onClick={() => openImportJsonViewModal()}
                />
            )}

            {showsFormat === "Menu" && (
                <Menu.Item
                    leftSection={<IconFileImport size={16} stroke={1.5} />}
                    onClick={() => {
                        openImportJsonViewModal();
                    }}
                >
                    Import JSON
                </Menu.Item>
            )}
        </>
    );
}

export default ImportJsonFormat;
