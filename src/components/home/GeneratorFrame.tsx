import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { generatorGroups, resolveFileName, type GeneratorFile, type GeneratorItem } from "../../data/generators";
import { exampleSchema, monogram, SAMPLE_TIMESTAMP, tokenizeLine } from "./homeContent";

const GROUP_SHORT: Record<string, string> = {
    typescript: "Typescript",
    raw: "Raw SQL",
    knex: "Knex",
    kysely: "Kysely",
    prisma: "Prisma",
    drizzle: "Drizzle",
    sequelize: "Sequelize",
};

interface Row {
    item: GeneratorItem;
    label: string;
    language: string;
    group: string;
    tone: number;
}

const ROWS: Row[] = generatorGroups.flatMap((group) =>
    group.items.map((item, i) => ({
        item,
        label: item.label,
        language: item.files[0].language,
        group: GROUP_SHORT[group.id] ?? group.label,
        tone: (i % 5) + 1,
    })),
);

const GROUPS = generatorGroups.map((group) => ({
    id: group.id,
    label: GROUP_SHORT[group.id] ?? group.label,
    count: group.items.length,
}));

// The item open on first paint: a TypeScript generator with a long file, so the
// code pane is filled to its last line.
const DEFAULT_ITEM_ID = "zod";

// Every line shown is whole: the pane never hides the bottom of one.
const MAX_SHOWN = 60;

function codeLines(file: GeneratorFile) {
    const code = file.schemeFunc(exampleSchema, file.types ?? "");
    return code.replace(/\s+$/, "").split("\n").map(tokenizeLine);
}

function SearchIcon() {
    return (
        <svg className="ui-icon" viewBox="0 0 16 16" aria-hidden="true">
            <circle cx="7" cy="7" r="4.5" />
            <path d="M10.5 10.5 14 14" />
        </svg>
    );
}

/**
 * The app frame: the real generator list beside the file that generator writes.
 * Picking a row or a file tab is a real interaction; nothing moves on its own.
 */
export default function GeneratorFrame() {
    const [itemId, setItemId] = useState(DEFAULT_ITEM_ID);
    const [fileIndex, setFileIndex] = useState(0);
    const [shown, setShown] = useState(MAX_SHOWN);
    const codeRef = useRef<HTMLDivElement>(null);

    const row = ROWS.find((r) => r.item.id === itemId) ?? ROWS[0];
    const item = row.item;
    const fileIndexSafe = Math.min(fileIndex, item.files.length - 1);
    const file = item.files[fileIndexSafe];
    const lines = useMemo(() => codeLines(file), [file]);

    // Count the lines that fit whole: a wrapped line takes more than one row, so
    // keep the hidden rows measurable so a growing pane can reveal more.
    useLayoutEffect(() => {
        const pane = codeRef.current;
        if (!pane) return;
        const measure = () => {
            const pre = pane.querySelector<HTMLElement>(".ui-code__pre");
            if (!pre) return;
            const preBox = pre.getBoundingClientRect();
            const paneBox = pane.getBoundingClientRect();
            const pad = parseFloat(getComputedStyle(pre).paddingBottom) || 0;
            const budget = paneBox.bottom - preBox.top - pad;
            let used = 0;
            let fit = 0;
            for (const span of pre.querySelectorAll<HTMLElement>(".ui-code__ln")) {
                const h = span.getBoundingClientRect().height;
                if (used + h > budget) break;
                used += h;
                fit += 1;
            }
            setShown(Math.max(3, fit));
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(pane);
        return () => observer.disconnect();
    }, [file]);

    const pick = (id: string) => {
        setItemId(id);
        setFileIndex(0);
    };

    return (
        <div className="app ui ui-app fill hp-app">
            <div className="app__pane app__pane--list">
                <div className="ui ui-panel ui-win hp-win-list">
                    <div className="ui-win__bar">
                        <span className="ui-dots">
                            <i />
                            <i />
                            <i />
                        </span>
                        <span className="ui-win__crumb">
                            <b>Generate</b>
                        </span>
                        <span className="ui-spacer" />
                        <span className="ui-win__search">
                            <SearchIcon />
                            <span className="ui-win__ph">Search</span>
                            <span className="ui-kbd">Ctrl K</span>
                        </span>
                    </div>
                    <div className="ui-win__body">
                        <nav className="ui-win__side" aria-label="Generator groups">
                            {GROUPS.map((group) => (
                                <span key={group.id} className={"ui-win__nav" + (group.label === row.group ? " is-on" : "")}>
                                    <span>{group.label}</span>
                                    <em>{group.count}</em>
                                </span>
                            ))}
                        </nav>
                        <div className="ui-win__main">
                            <div className="hp-list" role="group" aria-label="Generators">
                                {ROWS.map((r) => (
                                    <button
                                        key={r.item.id}
                                        type="button"
                                        className={"hp-row" + (r.item.id === itemId ? " is-sel" : "")}
                                        aria-pressed={r.item.id === itemId}
                                        onClick={() => pick(r.item.id)}
                                    >
                                        <span className="ui-avatar" data-tone={r.tone}>
                                            {monogram(r.label)}
                                        </span>
                                        <span className="hp-row__label">{r.label}</span>
                                        <span className="hp-row__lang">{r.language}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <div className="app__pane app__pane--open">
                <div className="ui ui-panel ui-code hp-code" ref={codeRef} role="region" aria-label={`Generated ${file.filename}`}>
                    <div className="ui-code__tabs">
                        {item.files.map((f, i) => (
                            <button
                                key={f.filename + i}
                                type="button"
                                className={"ui-code__tab" + (i === fileIndexSafe ? " is-on" : "")}
                                aria-pressed={i === fileIndexSafe}
                                onClick={() => setFileIndex(i)}
                            >
                                <i className="ui-code__lang">{f.language}</i>
                                {resolveFileName(f.filename, SAMPLE_TIMESTAMP)}
                            </button>
                        ))}
                        <span className="ui-spacer" />
                        <span className="ui-chip ui-chip--plain ui-code__chip">
                            {item.files.length > 1 ? `${item.files.length} files` : file.language}
                        </span>
                    </div>
                    <pre className="ui-code__pre">
                        <code>
                            {lines.slice(0, MAX_SHOWN).map((tokens, i) => (
                                <span
                                    key={i}
                                    className="ui-code__ln"
                                    data-n={i + 1}
                                    style={i >= shown ? { visibility: "hidden" } : undefined}
                                >
                                    {tokens.map((token, j) =>
                                        token.cls ? (
                                            <span key={j} className={token.cls}>
                                                {token.text}
                                            </span>
                                        ) : (
                                            token.text
                                        ),
                                    )}
                                </span>
                            ))}
                        </code>
                    </pre>
                </div>
            </div>
        </div>
    );
}
