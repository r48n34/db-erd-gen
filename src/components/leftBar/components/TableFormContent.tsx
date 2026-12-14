import { useMemo, useState } from "react";
import type { Table } from "../../../interface/inputData";
import { initialTableFormValues, toTableColumns, type FormObject } from "../../../utilis/tableFormUtils";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { useForm } from "@mantine/form";
import { Tooltip, ActionIcon, Group, Button, TextInput, Switch, Select, Center, Box, Input, Text } from "@mantine/core";
import { IconSquarePlus, IconTrash, IconDeviceFloppy, IconGripVertical, IconRefresh } from "@tabler/icons-react";
import useTableStore from "../../../store/zustandStore";
import { uuidGen } from "../../../utilis/uuidGen";
import { notifyError, notifySuccess } from "../../../utilis/notificationUtilis";
import { normalizeName } from "../../../utilis/nameUtils";
import { groupedPostgresTypeArray } from "../../../data/database/postgresType";
import ColumnTypeList from "../../dataSample/ColumnTypeList";
import useSettingStoreStore from "../../../store/settingStore";
import classes from "../../../styles/TableForm.module.css";

export interface TableFormContentProps {
    mode: "create" | "edit";
    allTableData?: Table[];
    editData?: Table;
    onClose: () => void;
}

export default function TableFormContent({ mode, allTableData: tables, editData, onClose }: TableFormContentProps) {
    const allTableData = useTableStore((state) => tables ?? state.tableArray);
    const addTableObjStore = useTableStore((state) => state.addTableObj);
    const updateTableObj = useTableStore((state) => state.updateTableObj);

    const defaultToNotNull = useSettingStoreStore((state) => state.settings.defaultToNotNull);
    const tablesByName = useMemo(() => new Map(allTableData.map((table) => [table.name, table])), [allTableData]);
    const foreignTables = useMemo(
        () =>
            allTableData.map((table) => ({
                value: table.name,
                label: table.name,
                disabled: table.name === editData?.name,
            })),
        [allTableData, editData?.name],
    );

    const [initialValues] = useState(() => initialTableFormValues(mode, editData));
    const form = useForm({
        initialValues,
        validate: {
            tableName: (v) => (normalizeName(v).length <= 1 ? "Table name should be larger than one" : null),
            columns: {
                name: (v) => (normalizeName(v).length === 0 ? "Invalid names" : null),
                dataType: (v) => (!v ? "Select a column type" : null),
            },
        },
    });

    const tablesField = form.values.columns.map((v, index) => (
        <Draggable key={"col_" + v.id} index={index} draggableId={"col_" + v.id}>
            {(provided, snapshot) => (
                <Box
                    ref={provided.innerRef}
                    {...provided.draggableProps}
                    className={`${classes.row} ${snapshot.isDragging ? classes.rowDragging : ""}`}
                >
                    <Box className={classes.controls}>
                        <Center className={classes.grip} {...provided.dragHandleProps}>
                            <IconGripVertical size="1.2rem" />
                        </Center>

                        <Tooltip label="Delete column">
                            <ActionIcon variant="subtle" color="red" onClick={() => form.removeListItem("columns", index)}>
                                <IconTrash size={16} />
                            </ActionIcon>
                        </Tooltip>
                    </Box>

                    <TextInput
                        withAsterisk
                        label="Column name"
                        placeholder="id"
                        {...form.getInputProps(`columns.${index}.name`)}
                    />

                    <Select
                        label={
                            <div style={{ display: "inline-block" }}>
                                <ColumnTypeList />
                            </div>
                        }
                        placeholder="integer"
                        withAsterisk
                        searchable
                        data={groupedPostgresTypeArray}
                        {...form.getInputProps(`columns.${index}.dataType`)}
                    />

                    <Box>
                        <Input.Label>Constraints</Input.Label>
                        {/* Order and count of the switches are relied upon by the tests */}
                        <Box className={classes.flags}>
                            <Switch
                                label="PK"
                                size="xs"
                                {...form.getInputProps(`columns.${index}.isPrimaryKey`, { type: "checkbox" })}
                            />

                            <Switch
                                label="FK"
                                size="xs"
                                disabled={!v.isForeignKey && allTableData.length <= 1 && mode === "edit"}
                                {...form.getInputProps(`columns.${index}.isForeignKey`, { type: "checkbox" })}
                            />

                            <Switch
                                label="Unique"
                                size="xs"
                                {...form.getInputProps(`columns.${index}.unique`, { type: "checkbox" })}
                            />

                            <Switch
                                label="Not Null"
                                size="xs"
                                {...form.getInputProps(`columns.${index}.notNull`, { type: "checkbox" })}
                            />
                        </Box>
                    </Box>

                    {v.isForeignKey ? (
                        <>
                            <Select
                                label="FK Table name"
                                placeholder="name"
                                withAsterisk
                                disabled={allTableData.length <= 1 && mode === "edit"}
                                data={foreignTables}
                                {...form.getInputProps(`columns.${index}.foreignTo.name`)}
                            />

                            <Select
                                label="FK Column"
                                placeholder="id"
                                withAsterisk
                                disabled={!v.foreignTo.name}
                                data={
                                    v.foreignTo.name
                                        ? (tablesByName.get(v.foreignTo.name)?.columns ?? []).map((v) => v.name)
                                        : []
                                }
                                {...form.getInputProps(`columns.${index}.foreignTo.column`)}
                            />
                        </>
                    ) : (
                        <>
                            <Box />
                            <Box />
                        </>
                    )}
                </Box>
            )}
        </Draggable>
    ));

    function handleSubmit(values: FormObject) {
        try {
            // Empty table name
            if (values.columns.length === 0) {
                notifyError("Cannot save the table", "A table needs at least one column.");
                return;
            }

            // PK more than one
            if (values.columns.filter((v) => v.isPrimaryKey).length >= 2) {
                notifyError("Cannot save the table", "More than one PK exist, please remove it.");
                return;
            }

            const columns = toTableColumns(values.columns, tablesByName);
            if (!columns) {
                notifyError("Cannot save the table", "Choose a valid table and column for each foreign key.");
                return;
            }
            if (new Set(columns.map((column) => column.name)).size !== columns.length) {
                notifyError("Cannot save the table", "Duplicated column name");
                return;
            }

            const normalizedTableName = normalizeName(values.tableName);
            const storeObj: Table = { name: normalizedTableName, columns };

            // Create table
            if (mode === "create") {
                // Table name already exist (compared after normalisation, which is what gets stored)
                if (tablesByName.has(normalizedTableName)) {
                    notifyError("Cannot create the table", `A table named "${normalizedTableName}" already exists.`);
                    return;
                }

                addTableObjStore(storeObj);

                notifySuccess(`Table "${normalizedTableName}" created`, {
                    actionLabel: "Undo",
                    onAction: () => useTableStore.getState().undo(),
                });
            } else if (mode === "edit") {
                // Edit table
                // The form is prefilled with the stored name, so a different name on
                // submit means the table is being renamed. The store re-points every
                // foreign key and refuses a name that is already taken.
                const previousName = editData?.name;

                // The store refuses the update when a still referenced column would be
                // dropped; in that case the modal stays open and the store already
                // reported why, so no success toast is shown.
                if (!updateTableObj(storeObj, previousName)) {
                    return;
                }

                notifySuccess(
                    previousName && previousName !== normalizedTableName
                        ? `Table renamed to "${normalizedTableName}"`
                        : `Table "${normalizedTableName}" updated`,
                );
            }

            onClose();
        } catch (error) {
            console.error(error);
        }
    }

    return (
        <form onSubmit={form.onSubmit(handleSubmit)}>
            <TextInput
                withAsterisk
                label="Table name"
                placeholder="some_table_name"
                description={
                    mode === "edit"
                        ? "Renaming updates every foreign key that points at this table."
                        : "Lower case and underscores, as it will appear in the generated SQL."
                }
                {...form.getInputProps("tableName")}
            />

            <Group justify="space-between" mt="lg" mb="sm">
                <Text size="sm" fw={500}>
                    Columns
                </Text>

                <Button
                    variant="light"
                    size="xs"
                    leftSection={<IconSquarePlus size={16} />}
                    onClick={() =>
                        form.insertListItem("columns", {
                            id: uuidGen(),
                            name: "name",
                            dataType: "varchar",
                            isPrimaryKey: false,
                            isForeignKey: false,
                            notNull: defaultToNotNull,
                            unique: false,
                            foreignTo: {
                                name: null,
                                column: null,
                            },
                        })
                    }
                >
                    + Add column
                </Button>
            </Group>

            <DragDropContext
                onDragEnd={({ destination, source }) =>
                    destination?.index !== undefined &&
                    form.reorderListItem("columns", { from: source.index, to: destination.index })
                }
            >
                <Droppable droppableId="dnd-list" direction="vertical">
                    {(provided) => (
                        <div {...provided.droppableProps} ref={provided.innerRef} className={classes.rows}>
                            {tablesField}
                            {provided.placeholder}
                        </div>
                    )}
                </Droppable>
            </DragDropContext>

            <Box className={classes.footer}>
                <Group justify="space-between">
                    <Tooltip label="Reset to changes state">
                        <Button
                            onClick={() => form.reset()}
                            variant="subtle"
                            color="gray"
                            leftSection={<IconRefresh size={16} />}
                        >
                            Reset all
                        </Button>
                    </Tooltip>

                    <Group gap="sm">
                        <Button variant="default" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button type="submit" leftSection={<IconDeviceFloppy size={18} />}>
                            Save Changes
                        </Button>
                    </Group>
                </Group>
            </Box>
        </form>
    );
}
