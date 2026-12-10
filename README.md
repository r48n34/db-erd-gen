# 💾 db-erd-gen

<a href="https://github.com/r48n34/db-erd-gen"><img src="https://img.shields.io/github/actions/workflow/status/r48n34/db-erd-gen/test.yml" /></a>

✏️ **DB graphers** — a free, DrawSQL-like ER diagram editor that runs entirely in your browser.  
Draw tables, keys and relationships on a canvas, then generate SQL, Prisma, Drizzle, Knex, Kysely, Zod and more from the same schema. Free forever, MIT licensed.

![DB graphers banner](/assert/banner.png)

**URL:** https://db-erd-gen.vercel.app/  
**Landing page:** https://db-erd-gen.vercel.app/home

## 💡 Features

1. Free forever and open source.
2. One schema, fourteen generators — raw SQL for three databases, five ORMs and four TypeScript schema libraries.
3. Easy to use / store GUI website, with a low learning curve.
4. No server involved, everything stays in the browser (`localStorage`).
5. Undo / redo (20 steps), rename and duplicate tables, and a `Ctrl+K` command palette for every action.
6. Start from a template (blog, shop, team workspace), a JSON export, or the bundled example schema.
7. Light and dark theme (`Ctrl+J`), snap-to-grid canvas, automatic fit on load.
8. Export the diagram as a `1024 × 768` PNG, or the schema as re-importable JSON.
9. Product tour, keyboard cheat sheet (`?`) and a guided first run.
10. Dedicated landing page at `/home` with a live product preview.

## 🖼️ Screenshots

| Editor (dark) | Editor (light) |
| --- | --- |
| ![Editor dark](/assert/editor.png) | ![Editor light](/assert/editor-light.png) |

| Command palette | Generated code |
| --- | --- |
| ![Command palette](/assert/palette.png) | ![Generated Prisma schema](/assert/generate.png) |

| Templates | Keyboard shortcuts |
| --- | --- |
| ![Templates](/assert/templates.png) | ![Keyboard shortcuts](/assert/shortcuts.png) |

![Landing page](/assert/home-hero.png)

## 🔊 Current supported output

![One schema, fourteen generators](/assert/banner-outputs.png)

| Group | Generator | Output |
| --- | --- | --- |
| TypeScript | Typescript Type | `types.ts` |
| TypeScript | Zod Scheme | `zodScheme.ts` |
| TypeScript | Yup Scheme | `yupScheme.ts` |
| TypeScript | Valibot Scheme | `valibotScheme.ts` |
| Raw Databases | Postgres | `tables.sql` |
| Raw Databases | MySQL / MariaDB | `mySqlTables.sql` |
| Raw Databases | SQLite | `<timestamp>_migrations.db` |
| Knex | knex migrations | `<timestamp>_migrations.ts` |
| Kysely | Kysely Postgres / MySQL / SQLite | migrations + `types.ts` |
| Prisma | Prisma Scheme | PostgreSQL, MySQL and default `.prisma` schemas |
| Drizzle ORM | Drizzle Scheme | PostgreSQL, MySQL and SQLite `.ts` schemas |
| Sequelize ORM | Sequelize Scheme | PostgreSQL, MySQL and SQLite `.js` schemas (thanks [roshangautam07](https://github.com/roshangautam07)) |
| — | Mongoose Scheme | TBC |

Every generator reads the same canvas schema, so a renamed column or a new foreign key shows up everywhere at once.

## ⌨️ Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl/Cmd + K` | Open the command palette |
| `Ctrl/Cmd + T` | Create a table |
| `Ctrl/Cmd + S` | Save the current schema |
| `Ctrl/Cmd + Z` | Undo the last schema change |
| `Ctrl/Cmd + Shift + Z` / `Ctrl/Cmd + Y` | Redo the undone change |
| `Ctrl/Cmd + J` | Toggle light / dark theme |
| `Shift + /` | Show the shortcut list |
| `Esc` | Close the open dialog or palette |

## 📥 Import and export

- **Import** a `databaseScheme.json` export by pasting it or dropping the file; duplicate table or column names are rejected. SQL dumps cannot be imported yet.
- **Export** the schema as JSON (re-importable), the generated code for any generator, or the canvas as a `1024 × 768` PNG.

## 🗺️ Roadmap

- ✅ With Zod type checking
- ✅ Update Mantine to v7, then to v9
- ✅ Upgrade to React 19 + react-router-dom v7
- ✅ Upgrade to Vite 8
- ✅ Drizzle ORM support
- ✅ Sequelize support
- ✅ Rename / duplicate tables (foreign keys follow the rename)
- ✅ Undo / redo history for every schema change
- ✅ Command palette, keyboard cheat sheet and a guided tour
- ✅ Ready made templates (blog, shop, team workspace)
- ✅ Landing page, light / dark theme and PNG export
- ⬜️ i18n adapts (the interface is English for now)
- ⬜️ Mongoose scheme generator

## 📝 Todo

- ✅ Support kysely db migrate types output
- ✅ Support kysely ts types output
- ✅ Support SQLite types output
- ✅ Support MySQL / MariaDB types output
- ✅ Support typescript normal types
- ✅ Support zod types generate
- ✅ Support Tables CRUD code for several frameworks
- ✅ Support Drizzle ORM types output
- ✅ Support Prisma types output
- ✅ Add UNIQUE types
- ✅ Update UI
- ✅ Testing vitest
- ⬜️ Add enums options and input for enums
- ⬜️ Support defaultTo string in general
- ⬜️ Support defaultTo string in kysely
- ⬜️ Column comments and SVG export
- ⬜️ More features

## 🧪 Testing

The project uses [Vitest](https://vitest.dev/) for unit and component tests.

```bash
# Run the test suite in watch mode
yarn test

# Run the test suite once (CI friendly)
yarn test:run

# Run the test suite with a v8 coverage report (text + html)
yarn coverage

# Type check the application sources / the sources plus the tests
yarn typecheck
yarn typecheck:tests
```

* `vitest.config.ts` keeps the test runner separate from `vite.config.ts`, so the
  dev-only plugins (code inspector, sitemap) are not started during tests.
* `test/setup.ts` installs the small browser shims the stores and components need
  (`localStorage` / `sessionStorage`, `window`, `matchMedia`, `ResizeObserver`).
* Pure logic (scheme generators, stores, utils, zod schemas, i18n) is covered by
  node environment tests under `test/utils`, `test/store`, `test/interface`,
  `test/data` and `test/i18n.test.ts`.
* React components are smoke tested with `@testing-library/react` in the jsdom
  environment under `test/components` (opt in per file with a
  `// @vitest-environment jsdom` docblock).

## 🏠 Self hosting (Nodejs base)

1. Clone the project to your environment.
```bash
git clone https://github.com/r48n34/db-erd-gen.git
```

2. Install packages with npm / yarn.
```bash
# Install with yarn for samples
yarn
```

3. Start the project with dev mode.
```bash
# Start with dev
yarn dev
```

4. Build the project.
```bash
# Build to production
yarn build
```

5. Preview the build project.
```bash
yarn preview
```

## 🐳 Self hosting (Docker)

1. Build the docker container with the following command.
```bash
docker build . -t db-erd-gen
```

2. After builded, run the container.
```bash
docker run -d -p 5174:5174 db-erd-gen:latest
```

## 🚗 License

Distributed under the `MIT License`.
