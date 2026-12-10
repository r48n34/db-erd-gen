/**
 * Table and column names double as identifiers in every generated file and, for
 * tables, as React Flow node ids. Two spellings of the same name therefore end
 * up as two rows in the generated SQL but a single node on the canvas, so every
 * write path normalises through this helper before storing anything.
 */
export function normalizeName(raw: string): string {
    return raw.trim().toLowerCase().split(" ").join("_");
}

/**
 * First free name for a copy of `base`: `base_copy`, then `base_copy_2`, and
 * so on until a name that is not taken shows up. `taken` is the full list of
 * existing table names, so the result never collides.
 */
export function uniqueTableName(base: string, taken: Iterable<string>): string {
    const existing = new Set(taken);
    const root = `${base}_copy`;

    if (!existing.has(root)) {
        return root;
    }

    let index = 2;
    while (existing.has(`${root}_${index}`)) {
        index++;
    }

    return `${root}_${index}`;
}
