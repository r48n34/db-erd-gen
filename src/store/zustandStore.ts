import { create } from 'zustand'

import { Table, TablePosition } from '../interface/inputData';
import { grandData } from '../data/testInputData';
import { devtools, persist } from 'zustand/middleware'
import { failedDelete, failedDeleteMessage } from '../utilis/notificationUtilis';

interface DataState {
    tableArray: Table[]
    update: number

    forceUpdate: boolean

    addTableObj: (obj: Table) => void // Get all data from db
    updateTableObj: (obj: Table) => boolean // Update specific table content by name, returns false when a referenced column would be dropped
    deleteOneTable: (tableName: string) => boolean // Delete single data from db, returns false when the table is still referenced
    deleteAllRecord: () => void // Delete all data in db

    forceUpdateToggle: () => void // Force Update data

    updateTablePositions: (tableName: string, position: TablePosition) => void // Update 

    importTableObj: (newTableArr: Table[]) => void // Update specific table content by name
}

const useTableStore = create<DataState>()(
    devtools(
        persist((set, get) => ({
            tableArray: grandData,
            update: 0,
            forceUpdate: false,
            addTableObj: (obj: Table) => {
                set((state) => {
                    return {
                        tableArray: [...state.tableArray, obj],
                        update: state.update + 1
                    }
                })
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
            updateTableObj: (obj: Table) => {
                const currentTables = get().tableArray;

                const targetTableObjIndex = currentTables.findIndex(v => v.name === obj.name);

                if (targetTableObjIndex <= -1) {
                    set((state) => ({
                        tableArray: state.tableArray,
                        update: state.update + 1
                    }))
                    return false;
                }

                const previousColumns = currentTables[targetTableObjIndex].columns;
                const nextColumnNames = new Set(obj.columns.map(v => v.name));
                const removedColumnNames = previousColumns
                    .map(v => v.name)
                    .filter(v => !nextColumnNames.has(v));

                // Refuse the update when a column that is still referenced would disappear.
                // A self reference only blocks the update when the referencing column itself
                // survives, otherwise dropping both columns at once could never succeed.
                const danglingReferences = currentTables
                    .flatMap(table => table.columns
                        .filter(col => col.foreignTo && col.foreignTo.name === obj.name && removedColumnNames.includes(col.foreignTo.column))
                        .filter(col => table.name !== obj.name || nextColumnNames.has(col.name))
                    );

                if (danglingReferences.length >= 1) {
                    failedDeleteMessage(`Column is still referenced by another table: ${danglingReferences.map(v => v.name).join(", ")}`);
                    return false;
                }

                set((state) => {
                    const newTableArray = state.tableArray.map((v, index) =>
                        index === targetTableObjIndex
                            ? { ...v, columns: obj.columns }
                            : v
                    )

                    return {
                        tableArray: newTableArray,
                        update: state.update + 1
                    }
                })

                return true;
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

                set((state) => {
                    return {
                        tableArray: state.tableArray.filter(v => v.name !== tableName),
                        update: state.update + 1
                    }
                })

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

                    const newTableArray = state.tableArray.map((v, index) =>
                        index === targetTableObjIndex
                            ? { ...v, position: position }
                            : v
                    )

                    return {
                        tableArray: newTableArray,
                        update: state.update + 1
                    }
                })
            },
            importTableObj: (newTableArr: Table[]) => {
                set((state) => {
                    return {
                        tableArray: newTableArr,
                        update: state.update + 1
                    }
                })
            },
            deleteAllRecord: () => {
                set((state) => {
                    return {
                        tableArray: [],
                        update: state.update + 1
                    }
                })
            },
        }), { name: 'table-data-storage' })
    )
);

export default useTableStore;
