import { Button, Group } from "@mantine/core";
import { IconDownload } from "@tabler/icons-react";
import { CodeHighlightTabs, CodeHighlightTabsCode } from "@mantine/code-highlight";
import { modals } from "@mantine/modals";

import { Table } from "../../interface/inputData";
import { GeneratorFile, resolveFileName } from "../../data/generators";
import { toDownloadFile } from "../../utilis/dataBase/downloadFile";
import { notifySuccess } from "../../utilis/notificationUtilis";

/**
 * Opens the read-only code modal for one generator.
 *
 * Shared by the Generate menu and the command palette so both render exactly the
 * same tabs, download the same bytes and report the same toast. Code is rendered
 * from the live schema, so the modal always reflects the current tables.
 */
export function openGeneratedCodeModal(title: string, files: GeneratorFile[], tables: Table[]) {

    if (files.length === 0) {
        return;
    }

    const code: CodeHighlightTabsCode[] = files.map(file => ({
        fileName: resolveFileName(file.filename) || file.tabTitle,
        code: file.schemeFunc(tables, file.types),
        language: file.language,
    }));

    const downloadAll = () => {
        const now = Date.now();

        files.forEach(file => {
            const codeString = file.schemeFunc(tables, file.types);
            const textString = `data:text/plain;charset=utf-8,${encodeURIComponent(codeString)}`;

            toDownloadFile(textString, resolveFileName(file.filename, now));
        });

        notifySuccess(files.length === 1 ? "File downloaded" : `${files.length} files downloaded`);
    };

    modals.open({
        title: `${title} Code`,
        size: "85%",
        children: (
            <>
                <Group justify="flex-end" mb={14}>
                    <Button
                        size="xs"
                        variant="light"
                        leftSection={<IconDownload size={16} />}
                        onClick={downloadAll}
                    >
                        Download
                    </Button>
                </Group>

                <CodeHighlightTabs
                    withExpandButton
                    defaultExpanded
                    code={code}
                />
            </>
        ),
    });
}
