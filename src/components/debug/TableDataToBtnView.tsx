import { Fragment, type ReactElement } from "react";

import { Button, Group, NavLink, Menu } from "@mantine/core";
import useTableStore from "../../store/zustandStore";
import { IconDownload } from "@tabler/icons-react";

import { IconDatabaseImport } from "@tabler/icons-react";
import CodePreview from "../common/CodePreview";

import { Table } from "../../interface/inputData";
import { toDownloadFile } from "../../utilis/dataBase/downloadFile";
import { modals } from "@mantine/modals";

type DBFunc = (tables: Table[], types?: "postgresql" | "mySQL" | "sqlite" | "") => string;

type GeneratedData = {
    title: string;
    types?: "postgresql" | "mySQL" | "sqlite" | "";
    downloadFileName: string;
    schemeFunc: DBFunc;
    codeLanguages: string;
    icon?: ReactElement;
};

interface TableDataToBtnViewProps {
    showsFormat: "Menu" | "NavLink";
    title: string;
    generatedDataList: GeneratedData[];
}

function TableDataToBtnView({ showsFormat = "NavLink", title, generatedDataList = [] }: TableDataToBtnViewProps) {
    const tableArray = useTableStore((state) => state.tableArray);

    const openGenerateModal = (data: GeneratedData[]) => {
        const previews = data.map((file) => ({
            fileName: file.title,
            code: file.schemeFunc(tableArray, file.types),
            language: file.codeLanguages,
            icon: file.icon,
        }));

        modals.open({
            title: title + " Code",
            size: "85%",
            children: (
                <>
                    <Group justify="flex-end" mb={14}>
                        <Button
                            size="xs"
                            variant="light"
                            leftSection={<IconDownload size={16} />}
                            onClick={() => {
                                data.forEach((v, index) => {
                                    const str = previews[index].code;
                                    const textString = `data:text/plain;charset=utf-8,${encodeURIComponent(str)}`;

                                    toDownloadFile(textString, v.downloadFileName);
                                });
                            }}
                        >
                            Download
                        </Button>
                    </Group>

                    <CodePreview withExpandButton defaultExpanded code={previews} />
                </>
            ),
        });
    };

    return (
        <Fragment>
            {showsFormat === "NavLink" ? (
                <NavLink
                    label={"Generate " + title}
                    onClick={() => {
                        openGenerateModal(generatedDataList);
                    }}
                    leftSection={<IconDatabaseImport size={16} stroke={1.5} />}
                />
            ) : (
                <Menu.Item
                    onClick={() => {
                        openGenerateModal(generatedDataList);
                    }}
                    leftSection={<IconDatabaseImport size={16} stroke={1.5} />}
                >
                    {title}
                </Menu.Item>
            )}
        </Fragment>
    );
}

export default TableDataToBtnView;
