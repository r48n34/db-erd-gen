import { useEffect, useMemo, useRef, useState } from "react";
import { Column, Table } from "../../../interface/inputData";

import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';

import { useForm } from '@mantine/form';
import {
    Tooltip, ActionIcon, Modal, Group, Button, TextInput, Switch, Select, Center,
    Box, Input, ScrollArea, Text
} from "@mantine/core";

import { IconSquarePlus, IconEdit, IconTrash, IconDeviceFloppy, IconGripVertical, IconRefresh } from '@tabler/icons-react';
import useTableStore from "../../../store/zustandStore";

import { uuidGen } from "../../../utilis/uuidGen";
import { notifyError, notifySuccess } from "../../../utilis/notificationUtilis";
import { normalizeName } from "../../../utilis/nameUtils";
import useUiStore from "../../../store/uiStore";

import { groupedPostgresTypeArray } from "../../../data/database/postgresType";
import ColumnTypeList from "../../dataSample/ColumnTypeList";
import useSettingStoreStore, { SettingData } from "../../../store/settingStore";
import classes from "../../../styles/TableForm.module.css";


interface FormColumns {
    id: string
    name: string,
    dataType: string
    isPrimaryKey: boolean
    isForeignKey: boolean
    unique?: boolean
    foreignTo?: {
        name: null | string,
        column: null | string
    },
    notNull: boolean
    relationship: null | string
}

function initDataGenerator(mode: "create" | "edit", editData?: Table): FormObject {

    if (mode === "edit" && !!editData) {

        return {
            tableName: editData.name,
            columns: editData.columns.map(v => {
                return {
                    ...v,
                    id: v.hasOwnProperty("id") ? v.id : uuidGen(),
                    isForeignKey: !!v.foreignTo,
                    relationship: null,
                    unique: v.hasOwnProperty("unique") ? v.unique : false,
                    foreignTo: v.hasOwnProperty("foreignTo") ? v.foreignTo : { name: null, column: null },
                }
            }) as FormColumns[]
        }
    }

    return {
        tableName: '',
        columns: [
            {
                id: uuidGen(),
                name: "id",
                dataType: "serial",
                isPrimaryKey: true,
                isForeignKey: false,
                notNull: false,
                unique: false,
                foreignTo: {
                    name: null,
                    column: null
                },
                relationship: null
            }
        ],
    }
}

interface FormObject {
    tableName: string
    columns: FormColumns[]
}

type TableFormProps = {
    mode: "create" | "edit"
    allTableData: Table[]
    editData?: Table // Optional if creating table 
    /** Renders a labelled button instead of the default icon-only trigger */
    triggerLabel?: string
    /** Opens itself when a global "new table" request is raised (palette, tour) */
    listenForCreateSignal?: boolean

    [x: string]: any; // For ActionIcon / Button
};

function TableForm({ mode = "create", allTableData, editData, triggerLabel, listenForCreateSignal, ...rest }: TableFormProps) {

    const [opened, setOpened] = useState<boolean>(false);

    const createTableSignal = useUiStore((state) => state.createTableSignal);

    // A creation request can come from the command palette or the tour, neither of
    // which owns this modal. Only the sidebar instance listens, otherwise every
    // mounted create form would open at once.
    const lastCreateSignal = useRef<number>(createTableSignal);

    useEffect(() => {
        if (!listenForCreateSignal) {
            return;
        }

        if (createTableSignal === lastCreateSignal.current) {
            return;
        }

        lastCreateSignal.current = createTableSignal;
        setOpened(true);
    }, [createTableSignal, listenForCreateSignal]);

    const addTableObjStore = useTableStore((state) => state.addTableObj);
    const forceUpdateToggle = useTableStore((state) => state.forceUpdateToggle);
    const updateTableObj = useTableStore((state) => state.updateTableObj);

    const generalSettings = useSettingStoreStore((state) => state.settings);

    // initDataGenerator mints a uuid for every column without an id, so calling
    // it on each render allocated and threw away a full column list per render.
    const formInitialValues = useMemo(
        () => initDataGenerator(mode, editData),
        [mode, editData]
    );

    const form = useForm({
        initialValues: formInitialValues,
        validate: {
            tableName: (v) => (v.length <= 1 ? "Table name should be larger than one" : null),
            columns: {
                name: (v) => (v.length === 0 ? 'Invalid names' : null)
            }
        }
    });

    useEffect(() => {
        // Keep the reset snapshot in sync, otherwise reset() restores mount-time values
        form.setInitialValues(formInitialValues);
        form.setValues(formInitialValues);
    }, [formInitialValues])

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
                            <ActionIcon
                                variant="subtle"
                                color="red"
                                onClick={() => form.removeListItem('columns', index)}
                            >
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
                        label={<div style={{ display: "inline-block" }}><ColumnTypeList /></div>}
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
                                label="PK" size="xs"
                                {...form.getInputProps(`columns.${index}.isPrimaryKey`, { type: 'checkbox' })}
                            />

                            <Switch
                                label="FK" size="xs"
                                disabled={allTableData.length <= 1 && mode === "edit"}
                                {...form.getInputProps(`columns.${index}.isForeignKey`, { type: 'checkbox' })}
                            />

                            <Switch
                                label="Unique" size="xs"
                                {...form.getInputProps(`columns.${index}.unique`, { type: 'checkbox' })}
                            />

                            <Switch
                                label="Not Null" size="xs"
                                {...form.getInputProps(`columns.${index}.notNull`, { type: 'checkbox' })}
                            />
                        </Box>
                    </Box>

                    {form.values.columns[index].isForeignKey
                        ? (
                            <>
                                <Select
                                    label="FK Table name"
                                    placeholder="name"
                                    withAsterisk
                                    disabled={allTableData.length <= 1 && mode === "edit"}
                                    data={
                                        Array.isArray(allTableData)
                                            ? allTableData.map(v => ({ value: v.name, label: v.name, disabled: v.name === form.values.tableName }))
                                            : []
                                    }
                                    {...form.getInputProps(`columns.${index}.foreignTo.name`)}
                                />

                                <Select
                                    label="FK Column"
                                    placeholder="id"
                                    withAsterisk
                                    disabled={!form.values.columns[index].foreignTo!.name}
                                    data={
                                        form.values.columns[index].foreignTo!.name
                                            ? (allTableData.find(v => v.name === form.values.columns[index].foreignTo!.name)?.columns ?? []).map(v => v.name)
                                            : []
                                    }
                                    {...form.getInputProps(`columns.${index}.foreignTo.column`)}
                                />
                            </>)
                        : (<><Box /><Box /></>)
                    }

                </Box>
            )}
        </Draggable>

    ));

    function handleSubmit(values: FormObject) {

        try {

            // Empty table name
            if (values.columns.length === 0) {
                notifyError("Cannot save the table", "A table needs at least one column.")
                return
            }

            // PK more than one
            if (values.columns.filter(v => v.isPrimaryKey).length >= 2) {
                notifyError("Cannot save the table", "More than one PK exist, please remove it.")
                return
            }

            // Duplicated column name (compared after normalisation, which is what gets stored)
            const normalizedColumnNames = values.columns.map(v => normalizeName(v.name));
            if (Array.from(new Set(normalizedColumnNames)).length !== values.columns.length) {
                notifyError("Cannot save the table", "Duplicated column name")
                return
            }

            const normalizedTableName = normalizeName(values.tableName);

            const storeObj = {
                name: normalizedTableName,
                columns: values.columns.map(v => {
                    let baseObj = {
                        id: v.id,
                        name: normalizeName(v.name),
                        dataType: v.dataType,
                        unique: v.unique,
                        isPrimaryKey: v.isPrimaryKey
                    } as Column

                    if (v.isForeignKey && !!v.foreignTo) {
                        baseObj.foreignTo = {
                            name: v.foreignTo.name as string,
                            column: v.foreignTo.column as string
                        }
                    }

                    baseObj.notNull = v.notNull

                    return baseObj
                })
            } as Table

            // Create table
            if (mode === "create") {

                // Table name already exist (compared after normalisation, which is what gets stored)
                if (allTableData.some(v => v.name === normalizedTableName)) {
                    notifyError("Cannot create the table", `A table named "${normalizedTableName}" already exists.`)
                    return
                }

                addTableObjStore(storeObj);

                notifySuccess(`Table "${normalizedTableName}" created`, {
                    actionLabel: "Undo",
                    onAction: () => useTableStore.getState().undo(),
                });
            }
            else if (mode === "edit") { // Edit table
                // The form is prefilled with the stored name, so a different name on
                // submit means the table is being renamed. The store re-points every
                // foreign key and refuses a name that is already taken.
                const previousName = editData?.name;

                // The store refuses the update when a still referenced column would be
                // dropped; in that case the modal stays open and the store already
                // reported why, so no success toast is shown.
                if (!updateTableObj(storeObj, previousName)) {
                    return
                }

                forceUpdateToggle();

                notifySuccess(
                    previousName && previousName !== normalizedTableName
                        ? `Table renamed to "${normalizedTableName}"`
                        : `Table "${normalizedTableName}" updated`
                );
            }

            setOpened(false);

            form.reset()

        } catch (error) {
            console.error(error);
        }

    }

    return (
        <>
            <Modal
                size="min(1180px, 96vw)"
                opened={opened}
                onClose={() => setOpened(false)}
                title={mode === "create" ? "Create table" : "Edit table"}
                scrollAreaComponent={ScrollArea.Autosize}
            >
                <form onSubmit={form.onSubmit((values) => handleSubmit(values))}>

                    <TextInput
                        withAsterisk
                        label="Table name"
                        placeholder="some_table_name"
                        description={
                            mode === "edit"
                                ? "Renaming updates every foreign key that points at this table."
                                : "Lower case and underscores, as it will appear in the generated SQL."
                        }
                        {...form.getInputProps('tableName')}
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
                                form.insertListItem(
                                    'columns',
                                    {
                                        id: uuidGen(),
                                        name: "name",
                                        dataType: "varchar",
                                        isPrimaryKey: false,
                                        isForeignKey: false,
                                        notNull: generalSettings.defaultToNotNull ?? false,
                                        unique: false,
                                        foreignTo: {
                                            name: null,
                                            column: null
                                        },
                                        relationship: null
                                    }
                                )
                            }>
                            + Add column
                        </Button>
                    </Group>

                    <DragDropContext
                        onDragEnd={({ destination, source }) =>
                            destination?.index !== undefined && form.reorderListItem('columns', { from: source.index, to: destination.index })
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
                                <Button variant="default" onClick={() => setOpened(false)}>
                                    Cancel
                                </Button>
                                <Button type="submit" leftSection={<IconDeviceFloppy size={18} />}>
                                    Save Changes
                                </Button>
                            </Group>
                        </Group>
                    </Box>

                </form>
            </Modal>

            {triggerLabel
                ? (
                    <Button
                        size="xs"
                        leftSection={mode === "create" ? <IconSquarePlus size={16} /> : <IconEdit size={16} />}
                        onClick={() => setOpened(true)}
                        {...rest}
                    >
                        {triggerLabel}
                    </Button>
                )
                : (
                    <Group justify="center">
                        <Tooltip label={mode === "create" ? "Add table" : "Edit table"}>
                            <ActionIcon variant="light" onClick={() => setOpened(true)} size="md" {...rest}>
                                {mode === "create" ? <IconSquarePlus size={20} /> : <IconEdit size={18} />}
                            </ActionIcon>
                        </Tooltip>
                    </Group>
                )
            }
        </>
    );
}

export default TableForm;
