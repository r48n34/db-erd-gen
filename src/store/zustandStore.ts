import { create } from 'zustand'

import { Column, Table, TablePosition } from '../interface/inputData';
import { devtools, persist } from 'zustand/middleware'
import { failedDelete, notifyError } from '../utilis/notificationUtilis';
import { normalizeName, uniqueTableName } from '../utilis/nameUtils';
import { withDefaultPositions } from '../utilis/layout/defaultPositions';
import { uuidGen } from '../utilis/uuidGen';

/** How many schema snapshots can be undone before the oldest one is dropped. */
export const HISTORY_LIMIT = 20;

interface DataState {
    tableArray: Table[]
    update: number

    forceUpdate: boolean

    /** Wall-clock time of the last schema change, shown by the save indicator. */
    savedAt: number | null
    /** False until the persisted schema has been read back on the client. */
    hydrated: boolean

    /** Undo stack: oldest first, newest last. In memory only. */
    past: Table[][]
    /** Redo stack: filled by undo, cleared by the next change. */
    future: Table[][]

    addTableObj: (obj: Table) => void // Get all data from db
    updateTableObj: (obj: Table, previousName?: string) => boolean // Update specific table content by name, returns false when a referenced column would be dropped
    renameTable: (oldName: string, newName: string) => string | null // Rename and re-point every foreign key, null when it is refused
    duplicateTable: (sourceName: string) => string | null // Append a copy, null when the source is missing
    deleteOneTable: (tableName: string) => boolean // Delete single data from db, returns false when the table is still referenced
    deleteAllRecord: () => void // Delete all data in db

    forceUpdateToggle: () => void // Force Update data

    updateTablePositions: (tableName: string, position: TablePosition) => void // Update one table position, not undoable
    applyTablePositions: (positions: Record<string, TablePosition>) => void // Update many positions as a single undoable step

    importTableObj: (newTableArr: Table[]) => void // Update specific table content by name

    undo: () => void
    redo: () => void

    setHydrated: () => void
}

/**
 * Every schema mutation goes through this helper so three invariants hold for
 * free: the previous array is pushed onto the undo stack (capped at
 * `HISTORY_LIMIT`), a fresh change clears the redo stack, and the save
 * indicator gets a timestamp.
 */
function withHistory(state: DataState, tableArray: Table[]) {
    return {
        past: [...state.past, state.tableArray].slice(-HISTORY_LIMIT),
        future: [] as Table[][],
        tableArray,
        update: state.update + 1,
        savedAt: Date.now(),
    };
}

/** Point every foreign key that targets `from` at `to` instead. */
function remapForeignKeyTarget(columns: Column[], from: string, to: string): Column[] {
    return columns.map(column => {
        if (!column.foreignTo || column.foreignTo.name !== from) {
            return column;
        }

        return { ...column, foreignTo: { ...column.foreignTo, name: to } };
    });
}

const useTableStore = create<DataState>()(
    devtools(
        persist((set, get) => ({
            // A first-time visitor starts on an empty canvas and is offered the
            // sample schema by the welcome modal; returning users rehydrate their
            // own tables below.
            tableArray: [],
            update: 0,
            forceUpdate: false,
            savedAt: null,
            hydrated: false,
            past: [],
            future: [],

            setHydrated: () => {
                set(() => ({ hydrated: true }))
            },
            addTableObj: (obj: Table) => {
                set((state) => withHistory(state, [...state.tableArray, obj]))
            },
            forceUpdateToggle: () => {
                set((state) => {
                    return {
                        tableArray: state.tableArray,
                        update: state.update + 1,
                        forceUpdate: true
                    }
                })

                setTimeout(() => {
                    set((state) => {
                        return {
                            tableArray: state.tableArray,
                            update: state.update + 1,
                            forceUpdate: false
                        }
                    });
                }, 150);
            },
            updateTableObj: (obj: Table, previousName?: string) => {
                const currentTables = get().tableArray;
                // An edit keeps the old name to look the table up by, so a rename
                // can find the row it is supposed to replace.
                const lookupName = previousName ?? obj.name;

                const targetTableObjIndex = currentTables.findIndex(v => v.name === lookupName);

                if (targetTableObjIndex <= -1) {
                    set((state) => ({
                        update: state.update + 1
                    }))
                    return false;
                }

                const isRename = lookupName !== obj.name;

                if (isRename) {
                    if (!obj.name || obj.name.length <= 1) {
                        notifyError('Rename failed', 'Table name should be longer than one character.');
                        return false;
                    }

                    if (currentTables.some((table, index) => index !== targetTableObjIndex && table.name === obj.name)) {
                        notifyError('Rename failed', `A table named "${obj.name}" already exists.`);
                        return false;
                    }
                }

                const previousColumns = currentTables[targetTableObjIndex].columns;
                const nextColumnNames = new Set(obj.columns.map(v => v.name));
                const removedColumnNames = new Set(previousColumns
                    .map(v => v.name)
                    .filter(v => !nextColumnNames.has(v)));

                // Most edits remove no columns. For a self reference, check the
                // submitted columns so an FK can be removed with its target.
                const danglingReferences = removedColumnNames.size === 0 ? [] : currentTables
                    .flatMap(table => (table.name === lookupName ? obj.columns : table.columns)
                        .filter(col => col.foreignTo?.name === lookupName && removedColumnNames.has(col.foreignTo.column))
                    );

                if (danglingReferences.length >= 1) {
                    notifyError(
                        'Column still referenced',
                        `Column is still referenced by another table: ${danglingReferences.map(v => v.name).join(", ")}`
                    );
                    return false;
                }

                // A rename has to follow the references, including the ones the
                // edited table makes to itself.
                const nextColumns = isRename
                    ? remapForeignKeyTarget(obj.columns, lookupName, obj.name)
                    : obj.columns;

                const nextTables = currentTables.map((table, index) => {
                    if (index === targetTableObjIndex) {
                        return { ...table, name: obj.name, columns: nextColumns }
                    }

                    if (!isRename) {
                        return table;
                    }

                    const remappedColumns = remapForeignKeyTarget(table.columns, lookupName, obj.name);
                    const changed = remappedColumns.some((column, columnIndex) => column !== table.columns[columnIndex]);

                    return changed ? { ...table, columns: remappedColumns } : table;
                })

                set((state) => withHistory(state, nextTables))

                return true;
            },
            renameTable: (oldName: string, newName: string) => {
                const currentTables = get().tableArray;
                const sourceTable = currentTables.find(v => v.name === oldName);

                if (!sourceTable) {
                    notifyError('Rename failed', `There is no table named "${oldName}".`);
                    return null;
                }

                const nextName = normalizeName(newName);

                if (nextName.length <= 1) {
                    notifyError('Rename failed', 'Table name should be longer than one character.');
                    return null;
                }

                if (nextName === oldName) {
                    return oldName;
                }

                if (currentTables.some(v => v.name === nextName)) {
                    notifyError('Rename failed', `A table named "${nextName}" already exists.`);
                    return null;
                }

                const renamed = get().updateTableObj({ ...sourceTable, name: nextName }, oldName);

                return renamed ? nextName : null;
            },
            duplicateTable: (sourceName: string) => {
                const currentTables = get().tableArray;
                const sourceTable = currentTables.find(v => v.name === sourceName);

                if (!sourceTable) {
                    notifyError('Duplicate failed', `There is no table named "${sourceName}".`);
                    return null;
                }

                const copyName = uniqueTableName(sourceName, currentTables.map(v => v.name));

                const copyTable: Table = {
                    name: copyName,
                    columns: sourceTable.columns.map(column => {
                        const nextColumn: Column = { ...column, id: uuidGen() };

                        if (column.foreignTo) {
                            // A self reference belongs to the copy, everything else
                            // keeps pointing at the original target.
                            nextColumn.foreignTo = column.foreignTo.name === sourceName
                                ? { ...column.foreignTo, name: copyName }
                                : { ...column.foreignTo };
                        }

                        return nextColumn;
                    }),
                    ...(sourceTable.position
                        ? { position: { x: sourceTable.position.x + 48, y: sourceTable.position.y + 48 } }
                        : {}),
                };

                set((state) => withHistory(state, [...state.tableArray, copyTable]))

                return copyName;
            },
            deleteOneTable: (tableName: string) => {
                const currentTables = get().tableArray;

                // A table referencing itself does not block its own deletion
                const isBeingReferences = currentTables
                    .filter(v => v.name !== tableName)
                    .flatMap(v => v.columns)
                    .filter(v => v.foreignTo && v.foreignTo.name === tableName);

                // In References By Other Table Currently, not allow to delete
                if (isBeingReferences.length >= 1) {
                    failedDelete(isBeingReferences.map(v => v.name));

                    return false;
                }

                // Nothing to delete: reporting success on an unchanged schema would
                // push a no-op snapshot onto the undo stack.
                if (!currentTables.some(v => v.name === tableName)) {
                    return true;
                }

                set((state) => withHistory(state, state.tableArray.filter(v => v.name !== tableName)))

                return true;
            },
            updateTablePositions: (tableName: string, position: TablePosition) => {
                set((state) => {

                    const targetTableObjIndex = state.tableArray.findIndex(v => v.name === tableName);

                    if (targetTableObjIndex === -1) {
                        return {
                            tableArray: state.tableArray,
                            update: state.update + 1
                        }
                    }

                    // Capture the displayed defaults before moving a table. Otherwise
                    // dragging the rightmost one also moves every unplaced neighbour.
                    const tables = state.tableArray.some(table => !table.position)
                        ? withDefaultPositions(state.tableArray)
                        : state.tableArray;
                    const newTableArray = tables.map((v, index) =>
                        index === targetTableObjIndex
                            ? { ...v, position: position }
                            : v
                    )

                    // Dragging happens continuously, so a position change must not
                    // flood the undo stack with viewport-only snapshots.
                    return {
                        tableArray: newTableArray,
                        update: state.update + 1,
                        savedAt: Date.now(),
                    }
                })
            },
            applyTablePositions: (positions: Record<string, TablePosition>) => {
                set((state) => {
                    const hasChange = state.tableArray.some(table =>
                        !!positions[table.name] && (
                            !table.position ||
                            table.position.x !== positions[table.name].x ||
                            table.position.y !== positions[table.name].y
                        )
                    );

                    if (!hasChange) {
                        return {};
                    }

                    const newTableArray = state.tableArray.map(table =>
                        positions[table.name] ? { ...table, position: positions[table.name] } : table
                    );

                    // Auto-arrange moves every table at once, so it is a single
                    // undoable step rather than one per moved table.
                    return withHistory(state, newTableArray);
                })
            },
            importTableObj: (newTableArr: Table[]) => {
                set((state) => withHistory(state, newTableArr))
            },
            deleteAllRecord: () => {
                set((state) => withHistory(state, []))
            },
            undo: () => {
                set((state) => {
                    const previous = state.past[state.past.length - 1];

                    if (!previous) {
                        return {};
                    }

                    return {
                        past: state.past.slice(0, -1),
                        future: [...state.future, state.tableArray].slice(-HISTORY_LIMIT),
                        tableArray: previous,
                        update: state.update + 1,
                        savedAt: Date.now(),
                    }
                })
            },
            redo: () => {
                set((state) => {
                    const next = state.future[state.future.length - 1];

                    if (!next) {
                        return {};
                    }

                    return {
                        future: state.future.slice(0, -1),
                        past: [...state.past, state.tableArray].slice(-HISTORY_LIMIT),
                        tableArray: next,
                        update: state.update + 1,
                        savedAt: Date.now(),
                    }
                })
            },
        }), {
            name: 'table-data-storage',
            version: 2,
            // History and the transient rerender flag are per session; persisting
            // them would let a reload "undo" to a schema from a previous visit.
            partialize: (state) => ({ tableArray: state.tableArray, update: state.update }),
            migrate: (persisted) => persisted as { tableArray: Table[]; update: number },
        })
    )
);

export default useTableStore;
