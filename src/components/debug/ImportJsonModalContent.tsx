import { useState } from "react";
import { IconFileImport } from "@tabler/icons-react";
import { Button, JsonInput, Space, Group, LoadingOverlay } from "@mantine/core";

import { importString } from "../../data/testInputData";
import { importJsonFormat } from "../../utilis/dataBase/jsonFormat";
import { notifyError, notifySuccess } from "../../utilis/notificationUtilis";

import useTableStore from "../../store/zustandStore";
import ImportJsonFromatFile from "./ImportJsonFromatFile";
import { jsonImportScheme } from "../../interface/inputData";
import { modals } from "@mantine/modals";

// The modal body owns its own state: Mantine stores the children element that
// was passed to modals.open, so state captured by the parent would be frozen.
export default function ImportJsonModalContent() {
    const [jsonValue, setJsonValue] = useState<string>(importString);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const importTableObj = useTableStore((state) => state.importTableObj);

    function importToStore(inputValue: string) {
        setIsLoading(true);

        try {
            const result = importJsonFormat(inputValue);
            if (!Array.isArray(result) || result.length <= 0) {
                throw new Error("Invalid format");
            }

            // Store the validated (and therefore normalised) payload
            const parsedResult = jsonImportScheme.parse(result);
            importTableObj(parsedResult);

            notifySuccess("Schema imported");
            modals.closeAll();
        } catch {
            notifyError("Import failed", "Please check the JSON format.");
        } finally {
            setIsLoading(false);
        }
    }

    function importStringToStore() {
        if (!jsonValue) {
            notifyError("Import failed", "The JSON input is empty.");
            return;
        }

        importToStore(jsonValue);
    }

    return (
        <>
            <LoadingOverlay visible={isLoading} />

            <Group justify="space-between">
                <ImportJsonFromatFile setLoading={setIsLoading} setCloseModal={() => modals.closeAll()} />

                <Button
                    variant="light"
                    leftSection={<IconFileImport size={16} />}
                    onClick={() => {
                        importStringToStore();
                    }}
                >
                    Import
                </Button>
            </Group>

            <Space h="lg" />

            <JsonInput value={jsonValue} validationError="Invalid json" onChange={setJsonValue} autosize minRows={18} />
        </>
    );
}
