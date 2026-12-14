import type { Column, Table } from "../interface/inputData";
import { normalizeName } from "./nameUtils";
import { uuidGen } from "./uuidGen";

interface FormColumn extends Omit<Column, "foreignTo"> {
    id: string;
    isForeignKey: boolean;
    foreignTo: {
        name: null | string;
        column: null | string;
    };
}

export function initialTableFormValues(mode: "create" | "edit", editData?: Table): FormObject {
    if (mode === "edit" && !!editData) {
        return {
            tableName: editData.name,
            columns: editData.columns.map((v) => {
                return {
                    ...v,
                    id: v.id ?? uuidGen(),
                    isForeignKey: !!v.foreignTo,
                    unique: v.unique ?? false,
                    foreignTo: v.foreignTo ?? { name: null, column: null },
                };
            }),
        };
    }

    return {
        tableName: "",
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
                    column: null,
                },
            },
        ],
    };
}

export interface FormObject {
    tableName: string;
    columns: FormColumn[];
}

/** The form allows incomplete references while editing. Only save valid pairs. */
export function toTableColumns(columns: FormColumn[], tables: Map<string, Table>): Column[] | null {
    const result: Column[] = [];
    for (const { isForeignKey, foreignTo, ...fields } of columns) {
        const column: Column = { ...fields, name: normalizeName(fields.name) };
        if (isForeignKey) {
            const { name, column: target } = foreignTo;
            if (!name || !target || !tables.get(name)?.columns.some((item) => item.name === target)) return null;
            column.foreignTo = { name, column: target };
        }
        result.push(column);
    }
    return result;
}
