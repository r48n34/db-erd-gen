/** A single entry of the command palette. */
export interface Command {
    id: string
    label: string
    /** Heading the row is listed under, e.g. "Tables". */
    group: string
    /** Extra words the search should match, e.g. "prisma orm". */
    keywords?: string[]
    /** Right-aligned hint such as "Ctrl+Z". */
    shortcut?: string
    run: () => void
    disabled?: boolean
}

function normalize(value: string): string {
    return value.trim().toLowerCase();
}

/**
 * Ranking used when the query is not empty:
 * 0 the label starts with it, 1 a word of the label starts with it,
 * 2 the label or a keyword contains it. Anything else does not match.
 */
function rank(command: Command, query: string): number {
    const label = normalize(command.label);

    if (label.startsWith(query)) {
        return 0;
    }

    if (label.split(/[\s_/]+/).some(word => word.startsWith(query))) {
        return 1;
    }

    if (label.includes(query)) {
        return 2;
    }

    const keywords = command.keywords ?? [];

    if (keywords.some(keyword => normalize(keyword).includes(query))) {
        return 3;
    }

    return -1;
}

/**
 * Filter and order the palette rows for a query.
 *
 * An empty query keeps the declared order, so groups read the same every time.
 * Otherwise the best match comes first and ties keep their declared order, which
 * makes the list predictable while typing.
 */
export function filterCommands(commands: Command[], query: string): Command[] {
    const normalized = normalize(query);

    if (!normalized) {
        return [...commands];
    }

    const ranked = commands
        .map((command, index) => ({ command, index, score: rank(command, normalized) }))
        .filter(entry => entry.score >= 0);

    ranked.sort((a, b) => (a.score === b.score ? a.index - b.index : a.score - b.score));

    return ranked.map(entry => entry.command);
}

/** Rows grouped under their heading, preserving the input order of groups. */
export function groupCommands(commands: Command[]): { group: string, items: Command[] }[] {
    const groups: { group: string, items: Command[] }[] = [];

    for (const command of commands) {
        const existing = groups.find(entry => entry.group === command.group);

        if (existing) {
            existing.items.push(command);
        }
        else {
            groups.push({ group: command.group, items: [command] });
        }
    }

    return groups;
}
