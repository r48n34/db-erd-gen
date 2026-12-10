import { memo, type CSSProperties, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { useHomeKit } from "../hooks/useHomeKit";
import { useHomeLayout } from "../hooks/useHomeLayout";
import EditorPicture from "../components/home/EditorPicture";
import GeneratorFrame from "../components/home/GeneratorFrame";
import HeroCanvas from "../components/home/HeroCanvas";
import { exportFiles, jsonSample, paletteRows, templateChips, tokenizeLine } from "../components/home/homeContent";

const REPO = "https://github.com/r48n34/db-erd-gen";
const README = `${REPO}#readme`;
const LICENSE = `${REPO}/blob/main/LICENSE`;

const NAV_WORDS = [
    { label: "Generators", href: "#generators" },
    { label: "Canvas", href: "#editor" },
    { label: "Shortcuts", href: "#keyboard" },
    { label: "Templates", href: "#templates" },
    { label: "Questions", href: "#faq" },
];

const EDITOR_FACTS = [
    { value: "40 column types", note: "PostgreSQL types, in 14 groups" },
    { value: "16 px grid", note: "Tables snap to it" },
    { value: "One primary key", note: "Per table, at most one" },
    { value: "Fit on load", note: "The canvas fits the schema when it opens" },
];

const LIMIT_ROWS = [
    { name: "SVG export", note: "The canvas exports a 1024 × 768 PNG." },
    { name: "Default values and enums", note: "Mark primary key, foreign key, unique and not null." },
    { name: "Column comments", note: "The canvas shows names, types and keys." },
    { name: "Drawing a relationship", note: "Pick the table and the column in the form." },
    { name: "Mongoose", note: "The README lists a Mongoose generator as still to come." },
    { name: "Languages", note: "The interface is English for now." },
];

const FAQ_ITEMS = [
    { q: "Which React libraries draw the schema?", a: "React Flow draws the canvas, Mantine draws the controls." },
    { q: "Which SQL databases does it target?", a: "PostgreSQL, MySQL and SQLite, raw or through six ORMs." },
    { q: "Can I import an existing schema?", a: "Not from SQL. Upload a JSON export of the schema, or start from a template." },
    { q: "Can I self-host the schema editor?", a: "Yes. Clone the repository and run yarn dev, or use the Docker image." },
    { q: "Does the schema work offline?", a: "The editor keeps working in the tab. Reloading the page needs a connection." },
];

const STACK_LOGOS = [
    { src: "/assets/icons/postgres.svg", alt: "PostgreSQL" },
    { src: "/assets/icons/mysql.svg", alt: "MySQL" },
    { src: "/assets/icons/sqlite.svg", alt: "SQLite" },
    { src: "/assets/icons/prisma.svg", alt: "Prisma" },
    { src: "/assets/icons/drizzle-orm.svg", alt: "Drizzle ORM" },
];

const FORM_SWITCHES = [
    { label: "Primary key", on: true },
    { label: "Foreign key", on: true },
    { label: "Unique", on: false },
    { label: "Not null", on: true },
];

type NodeColumn = { key: string; name: string; flags: string; type: string };

const NEW_TABLE_COLUMNS: NodeColumn[] = [
    { key: "pk", name: "id", flags: "NN", type: "serial" },
    { key: "fk", name: "post_id", flags: "NN", type: "integer" },
    { key: "", name: "author", flags: "NN", type: "varchar" },
    { key: "", name: "body", flags: "", type: "text" },
    { key: "", name: "created_at", flags: "NN", type: "timestamp" },
    { key: "", name: "updated_at", flags: "", type: "timestamp" },
];

const THEME_COLUMNS: NodeColumn[] = [
    { key: "pk", name: "id", flags: "NN", type: "serial" },
    { key: "", name: "username", flags: "NN UQ", type: "varchar" },
    { key: "", name: "password", flags: "NN", type: "varchar" },
];

const STORAGE_ROWS = [
    { key: "databaseScheme.json", note: "the export" },
    { key: "table-data-storage", note: "the schema" },
    { key: "setting-storage", note: "the settings" },
    { key: "template-data-storage", note: "the templates" },
];

function MiniNode({ tone, name, columns }: { tone: "light" | "dark"; name: string; columns: NodeColumn[] }) {
    return (
        <div className={`hp-node-card hp-node-card--${tone}`}>
            <div className="hp-node-card__head">{name}</div>
            {columns.map((column) => (
                <div key={column.name} className="hp-node-card__row">
                    <span className={`hp-node-card__key${column.key === "fk" ? " hp-node-card__key--fk" : ""}`}>
                        {column.key === "pk" ? "PK" : column.key === "fk" ? "FK" : ""}
                    </span>
                    <span className="hp-node-card__name">{column.name}</span>
                    <span className="hp-node-card__flags">{column.flags}</span>
                    <span className="hp-node-card__type">{column.type}</span>
                </div>
            ))}
        </div>
    );
}

function ArrowIcon() {
    return (
        <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
            <path className="m-arrow__stem" d="M1 6h8" />
            <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
        </svg>
    );
}

function SearchIcon() {
    return (
        <svg className="ui-icon" viewBox="0 0 16 16" aria-hidden="true">
            <circle cx="7" cy="7" r="4.5" />
            <path d="M10.5 10.5 14 14" />
        </svg>
    );
}

function Keys({ keys }: { keys?: string }) {
    if (!keys) return null;
    return (
        <span className="hp-palette__keys">
            <span className="ui-kbd">{keys}</span>
        </span>
    );
}

// "statement": one line of type on its own ground is the section's picture by
// design, so the screen it takes is not read as an empty one.
const Statement = memo(function Statement() {
    return (
        <section className="section statement" id="local" aria-labelledby="local-h">
            <div className="wrap" data-moment="letters-assemble" data-moment-opts='{"heading":".mo-la__type","spread":0.4}'>
                <h2 className="mo-la__type" id="local-h">
                    Schemas stay in the browser.
                </h2>
                <p className="mo-la__sub">The diagram, the code and the JSON export are made in the tab. There is no account and no server.</p>
            </div>
        </section>
    );
});

export default function HomePage() {
    const ready = useHomeKit();
    const layout = useHomeLayout();
    const navigate = useNavigate();
    const phone = layout === "phone";

    const go = (event: MouseEvent<HTMLAnchorElement>) => {
        event.preventDefault();
        navigate("/");
    };

    if (!ready) return <div style={{ minHeight: "100vh" }} />;

    const palette = phone ? paletteRows.slice(0, 2) : paletteRows.slice(0, 6);
    const newTableColumns = phone ? NEW_TABLE_COLUMNS.slice(0, 3) : NEW_TABLE_COLUMNS;
    const themeColumns = phone ? THEME_COLUMNS.slice(0, 2) : THEME_COLUMNS;
    const storage = phone ? STORAGE_ROWS.slice(0, 2) : STORAGE_ROWS;
    const json = phone ? jsonSample.slice(0, 5) : jsonSample;
    const files = phone ? exportFiles.slice(0, 3) : exportFiles;

    return (
        <>
            <header className="nav nav--centre">
                <div className="wrap nav__bar">
                    <a className="skip-link" href="#top">
                        Skip to content
                    </a>
                    <a className="nav__logo" href="#top">
                        <img className="hp-logo" src="/logo.ico" width={24} height={24} alt="" />
                        DB graphers
                    </a>
                    <nav className="nav__links" aria-label="Main">
                        {NAV_WORDS.map((word) => (
                            <div className="nav__item" key={word.href}>
                                <a className="nav__link" href={word.href}>
                                    {word.label}
                                </a>
                            </div>
                        ))}
                    </nav>
                    <div className="nav__actions">
                        <a className="btn btn--primary" href="/" onClick={go}>
                            Start designing
                        </a>
                    </div>
                    <button className="nav__toggle" type="button" aria-expanded="false" aria-label="Menu">
                        <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                            <path d="M2 5h14M2 13h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                        </svg>
                    </button>
                </div>
            </header>

            <main id="top">
                {/* hero */}
                <section className="hero hero--centred" data-enter aria-labelledby="hero-h">
                    <div className="wrap">
                        <div className="hero-text">
                            <div className="hero__c">
                                <div className="pill">14 generators, free forever</div>
                                <h1 id="hero-h">Schema design in the browser</h1>
                                <p className="hero__lead">
                                    Draw tables and foreign keys, then export the schema as SQL, Prisma, Drizzle, Knex or Zod. Nothing to
                                    install.
                                </p>
                                <div className="btn-row">
                                    <a className="btn btn--primary" href="/" onClick={go}>
                                        Start designing
                                    </a>
                                    <a className="btn btn--secondary" href="#generators">
                                        See the generators
                                    </a>
                                </div>
                            </div>
                            <div
                                className="hero__window"
                                role="img"
                                aria-label="The DB graphers canvas: two tables joined by a foreign key"
                            >
                                <div className="ly-piece ui ui-win hp-win">
                                    <div className="ui-head">
                                        <span className="ui-dots">
                                            <i />
                                            <i />
                                            <i />
                                        </span>
                                        <span className="ui-win__crumb">
                                            <b>DB graphers</b>
                                            <i>/</i> example schema
                                        </span>
                                        <span className="ui-spacer" />
                                        <span className="ui-chip ui-chip--plain hp-win__chip">3 tables</span>
                                    </div>
                                    <HeroCanvas />
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* app frame */}
                <section className="section" id="generators" aria-labelledby="generators-h">
                    <div className="wrap">
                        <div className="grid grid--top">
                            <div className="section-head hp-head span-5">
                                <h2 id="generators-h">One schema, fourteen generators</h2>
                            </div>
                            <p className="hp-lead span-6 start-7">
                                Pick a target on the left. The right pane holds the file that target would write, generated from the
                                example schema.
                            </p>
                        </div>
                        <GeneratorFrame />
                    </div>
                </section>

                {/* editor */}
                <section className="section" id="editor" aria-labelledby="editor-h">
                    <div className="wrap">
                        <div className="grid grid--top">
                            <div className="section-head hp-head span-5">
                                <h2 id="editor-h">The schema canvas</h2>
                            </div>
                            <p className="hp-lead span-6 start-7">
                                Add a table, type a column, switch on primary key, foreign key, unique or not null. Drag the tables
                                where you want them, or press Layout to sort them by their foreign keys.
                            </p>
                        </div>
                        <div className="hp-editor-frame">
                            <EditorPicture />
                        </div>
                        <div className="grid hp-editor-facts">
                            {EDITOR_FACTS.map((fact) => (
                                <div className="span-3" key={fact.value}>
                                    <p className="t-card">{fact.value}</p>
                                    <p className="t-small muted">{fact.note}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* keyboard: bento */}
                <section className="section g2 g2m" id="keyboard" aria-labelledby="keyboard-h">
                    <div className="wrap">
                        <div className="group">
                            <div className="section-head">
                                <h2 id="keyboard-h">9 shortcuts for every edit</h2>
                                <p className="muted">
                                    The command palette lists every action and every generator. The rest of the work has a key.
                                </p>
                            </div>
                            <div className="grid">
                                <article className="card card--row span-6">
                                    <h3>Open the command palette</h3>
                                    <p>Every action, every table and every generator in one list. Type to filter.</p>
                                    <div
                                        className="panel ui ui-frag hp-panel--dark"
                                        role="img"
                                        aria-label="The command palette with its list of actions"
                                    >
                                        <div className="hp-frag">
                                            <div className="hp-palette">
                                                <div className="ui-head">
                                                    <SearchIcon />
                                                    <div className="ui-title">Command palette</div>
                                                    <span className="ui-spacer" />
                                                    <span className="ui-kbd">Ctrl K</span>
                                                </div>
                                                <div className="hp-palette__group">Actions</div>
                                                {palette.map((row) => (
                                                    <div className="hp-palette__row" key={row.label}>
                                                        <span>{row.label}</span>
                                                        <Keys keys={row.keys} />
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </article>
                                <article className="card card--row span-6">
                                    <h3>Add a table</h3>
                                    <p>Press Ctrl T, name the table and add its columns.</p>
                                    <div
                                        className="panel ui ui-frag hp-panel--dark"
                                        role="img"
                                        aria-label="A table card with six columns and their keys"
                                    >
                                        <div className="hp-frag">
                                            <MiniNode tone="dark" name="comments" columns={newTableColumns} />
                                        </div>
                                    </div>
                                </article>
                            </div>
                        </div>
                        <div className="grid">
                            {/* A phone keeps three of the five cards: the section must stay within
                                the two screens a section may take. */}
                            {!phone && (
                            <article className="card card--row span-4">
                                <h3>Undo and redo</h3>
                                <p>Twenty steps of history. Ctrl Z goes back, Ctrl Shift Z goes forward.</p>
                                <div
                                    className="panel ui ui-frag hp-panel--dark"
                                    role="img"
                                    aria-label="Twenty undo steps with the first three used"
                                >
                                    <div className="hp-frag">
                                        <div className="hp-stat">
                                            <span className="hp-stat__value">20</span>
                                            <span className="hp-stat__label">steps of history</span>
                                            <span className="hp-keys">
                                                <span className="ui-kbd">Ctrl Z</span>
                                                <span className="ui-kbd">Ctrl Shift Z</span>
                                            </span>
                                            {!phone && (
                                                <span className="hp-dots" aria-hidden="true">
                                                    {Array.from({ length: 20 }, (_, i) => (
                                                        <i key={i} className={i < 3 ? "is-on" : ""} />
                                                    ))}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </article>
                            )}
                            {/* the theme card is a desktop and tablet picture: on a phone the canvas
                                already shows both schemes in one frame */}
                            {!phone && (
                                <article className="card card--row span-4">
                                    <h3>Switch the theme</h3>
                                    <p>Ctrl J moves the canvas between the light and the dark scheme.</p>
                                    <div
                                        className="panel ui ui-frag hp-panel--dark"
                                        role="img"
                                        aria-label="The same table card in the light and the dark scheme"
                                    >
                                        <div className="hp-frag">
                                            <div className="hp-theme">
                                                <MiniNode tone="light" name="users" columns={themeColumns} />
                                                <MiniNode tone="dark" name="users" columns={themeColumns} />
                                            </div>
                                        </div>
                                    </div>
                                </article>
                            )}
                            <article className="card card--row span-4">
                                <h3>Save the scheme</h3>
                                <p>Ctrl S keeps the current schema for the next visit.</p>
                                <div
                                    className="panel ui ui-frag hp-panel--dark"
                                    role="img"
                                    aria-label="The schema file and the browser storage keys it is kept under"
                                >
                                    <div className="hp-frag">
                                        <div className="hp-storage">
                                            {storage.map((row) => (
                                                <span className="hp-storage__row" key={row.key}>
                                                    <span className="hp-storage__key">{row.key}</span>
                                                    <span className="hp-storage__note">{row.note}</span>
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </article>
                        </div>
                    </div>
                </section>

                {/* templates: steps */}
                <section className="section g2m" id="templates" aria-labelledby="templates-h">
                    <div className="wrap">
                        <div className="section-head">
                            <h2 id="templates-h">Three templates to start from</h2>
                            <p className="muted">
                                Open the blog, shop or team workspace schema, paste a JSON export, or start with an empty canvas.
                            </p>
                        </div>
                        <div className="grid">
                            <article className="card card--row span-4">
                                <span className="step-num">1</span>
                                <h3>Open a template</h3>
                                <p>Blog, shop or team workspace, each with its tables and keys.</p>
                                <div
                                    className="panel ui ui-frag hp-panel--dark"
                                    role="img"
                                    aria-label="The three templates and the tables each one holds"
                                >
                                    <div className="hp-frag">
                                        <div className="hp-chips">
                                            {templateChips.map((chip) => (
                                                <span className="hp-chip" key={chip.name}>
                                                    <span className="hp-chip__name">{chip.name}</span>
                                                    <span className="hp-chip__tables">
                                                        {phone ? `${chip.tables.length} tables` : chip.tables.join(", ")}
                                                    </span>
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </article>
                            <article className="card card--row span-4">
                                <span className="step-num">2</span>
                                <h3>Import a JSON file</h3>
                                <p>Paste it or drop the file. Duplicate table or column names are rejected.</p>
                                <div
                                    className="panel ui ui-frag hp-panel--code"
                                    role="img"
                                    aria-label="A JSON export of the example schema"
                                >
                                    <div className="hp-frag">
                                        <div className="hp-json">
                                            <div className="ui-code__tabs">
                                                <span className="ui-code__tab is-on">
                                                    <i className="ui-code__lang">json</i>
                                                    databaseScheme.json
                                                </span>
                                            </div>
                                            <pre className="ui-code__pre">
                                                <code>
                                                    {json.map((line, i) => (
                                                        <span key={i} className="ui-code__ln" data-n={i + 1}>
                                                            {tokenizeLine(line).map((token, j) =>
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
                            </article>
                            <article className="card card--row span-4">
                                <span className="step-num">3</span>
                                <h3>Export what you need</h3>
                                <p>The JSON, the generated code or a 1024 × 768 PNG of the canvas.</p>
                                <div
                                    className="panel ui ui-frag hp-panel--dark"
                                    role="img"
                                    aria-label="The files an export writes"
                                >
                                    <div className="hp-frag">
                                        <div className="hp-files">
                                            {files.map((file) => (
                                                <span className="hp-files__row" key={file.name}>
                                                    <span>{file.name}</span>
                                                    <span className="hp-files__note">{file.note}</span>
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </article>
                        </div>
                    </div>
                </section>

                <Statement />

                {/* limits */}
                <section className="section" id="limits" aria-labelledby="limits-h">
                    <div className="wrap">
                        <div className="grid grid--top">
                            <div className="span-5">
                                <div className="section-head hp-head">
                                    <h2 id="limits-h">The schema editor's limits</h2>
                                    <p className="muted">Six limits, and what the editor does instead.</p>
                                </div>
                                <ul className="rows">
                                    {LIMIT_ROWS.map((row) => (
                                        <li key={row.name}>
                                            <span className="rows__name">{row.name}</span>
                                            <p>{row.note}</p>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                            <div className="span-6 start-7">
                                <div
                                    className="panel ui ui-frag hp-panel--dark hp-form"
                                    role="img"
                                    aria-label="The column form: name, type and the four key switches"
                                >
                                    <div className="hp-form__head">
                                        <span className="ui-title">New column</span>
                                        <span className="ui-spacer" />
                                        <span className="ui-chip ui-chip--plain">comments</span>
                                    </div>
                                    <div className="hp-form__body">
                                        <div className="hp-form__field">
                                            <span className="hp-form__label">Name</span>
                                            <span className="hp-form__value">post_id</span>
                                        </div>
                                        <div className="hp-form__field">
                                            <span className="hp-form__label">Type</span>
                                            <span className="hp-form__value">integer</span>
                                        </div>
                                        {FORM_SWITCHES.map((item) => (
                                            <div className="hp-form__switch" key={item.label}>
                                                <span>{item.label}</span>
                                                <span className={"ui-switch" + (item.on ? " is-on" : "")} aria-hidden="true">
                                                    <i />
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* faq */}
                <section className="section" id="faq" aria-labelledby="faq-h">
                    <div className="wrap">
                        <div className="grid grid--top">
                            <div className="section-head hp-head span-5">
                                <h2 id="faq-h">Questions</h2>
                                <p className="muted">Five answers about the stack, databases, import, self-hosting and offline use.</p>
                                <a className="link" href={README} target="_blank" rel="noreferrer">
                                    Read the README
                                </a>
                                <div className="hp-stack" aria-label="Databases and ORMs it generates for">
                                    {STACK_LOGOS.map((logo) => (
                                        <img
                                            key={logo.alt}
                                            className="hp-stack__icon"
                                            src={logo.src}
                                            alt={logo.alt}
                                            width={32}
                                            height={32}
                                            loading="lazy"
                                            decoding="async"
                                        />
                                    ))}
                                </div>
                            </div>
                            <div className="faq span-6 start-7">
                                {FAQ_ITEMS.map((item) => (
                                    <div className="faq__item" key={item.q}>
                                        <h3>{item.q}</h3>
                                        <p>{item.a}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </section>
            </main>

            <footer className="footer closing footer--dark ground-inverse g2m" aria-labelledby="close-h">
                <div className="wrap">
                    <div className="closing__cta close--word">
                        <div className="section-head--split">
                            <div>
                                <h2 id="close-h">Design a schema in your browser</h2>
                                <p className="t-lead">Open the editor and start drawing.</p>
                            </div>
                            <a className="btn btn--primary" href="/" onClick={go}>
                                Start designing
                                <ArrowIcon />
                            </a>
                        </div>
                        <p className="close__word hp-close-word" aria-hidden="true">
                            DB graphers
                        </p>
                    </div>
                    <div className="closing__links">
                        <div className="grid">
                            <div className="span-4 stack-5">
                                <a className="footer__mark" href="#top">
                                    <img className="hp-logo" src="/logo.ico" width={24} height={24} alt="" loading="lazy" decoding="async" />
                                    DB graphers
                                </a>
                                <p className="footer__lede">Tables, keys and generated code.</p>
                            </div>
                            <div className="span-2 start-7 footer__col">
                                <h3>Product</h3>
                                <ul>
                                    <li>
                                        <a href="#generators">Generators</a>
                                    </li>
                                    <li>
                                        <a href="#editor">Canvas</a>
                                    </li>
                                    <li>
                                        <a href="#keyboard">Shortcuts</a>
                                    </li>
                                    <li>
                                        <a href="#templates">Templates</a>
                                    </li>
                                </ul>
                            </div>
                            <div className="span-2 footer__col">
                                <h3>Project</h3>
                                <ul>
                                    <li>
                                        <a href={REPO} target="_blank" rel="noreferrer">
                                            GitHub
                                        </a>
                                    </li>
                                    <li>
                                        <a href={README} target="_blank" rel="noreferrer">
                                            README
                                        </a>
                                    </li>
                                    <li>
                                        <a href={LICENSE} target="_blank" rel="noreferrer">
                                            MIT license
                                        </a>
                                    </li>
                                </ul>
                            </div>
                            <div className="span-2 footer__col">
                                <h3>More</h3>
                                <ul>
                                    <li>
                                        <a href="#limits">Limits</a>
                                    </li>
                                    <li>
                                        <a href="#faq">Questions</a>
                                    </li>
                                </ul>
                            </div>
                        </div>
                        <div className="footer__legal">
                            <span>© 2026 Reemo Studio</span>
                            <span>Product names and logos are trademarks of their owners.</span>
                        </div>
                    </div>
                </div>
            </footer>

            {createPortal(
                <nav className="actionbar" aria-label="Quick actions">
                    <a className="btn btn--primary" href="/" onClick={go}>
                        Start designing
                    </a>
                </nav>,
                document.body,
            )}
        </>
    );
}

export type { CSSProperties };
