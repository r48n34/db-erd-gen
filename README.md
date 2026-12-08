# 💾 db-erd-gen
<a href="https://github.com/r48n34/db-erd-gen"><img src="https://img.shields.io/github/actions/workflow/status/r48n34/db-erd-gen/test.yml" /></a>

✏️ Free DrawSQL like website but free forever  

![https://db-erd-gen.vercel.app/](/assert/banners.jpg)

URL:
https://db-erd-gen.vercel.app/

## 💡 Features  
1. Free forever and open sources. 
2. Save SQL in various DB format.   
3. Easy to use / store GUI website.  
4. Low learning curve UI.   
5. No server involved, all in local.   

## 🔊 Current supported output  
- Postgres raw  
- MySQL / MariaDB raw 
- SQLite raw
- knex.js  
- kysely ts types
- kysely Postgres
- kysely sqlite
- Typescript types
- Zod scheme types
- Yup scheme types
- Valibot scheme types
- Prisma Postgres
- Prisma MySQL
- Drizzle ORM (Postgres)
- Drizzle ORM (MySQL)
- Drizzle ORM (sqlite)
- Sequelize (Postgres, MySQL, sqlite) (Thanks [roshangautam07](https://github.com/roshangautam07))
- Mongoose Scheme (TBC)

## 🗺️ Roadmap
- ✅ With Zod type checking
- ✅ Update Maininte to v7
- ✅ Update Mantine to v9
- ✅ Upgrade to React 19 + react-router-dom v7
- ✅ Upgrade to Vite 8
- ✅ Drizzle ORM Support
- ⬜️ i18n adapts
- ⬜️ Allow to dup table

## 📝 Todo
- ✅ Support kysely db migrate types output  
- ✅ Support kysely ts types output  
- ✅ Support SQLite types output  
- ✅ Support MySQL / MariaDB types output  
- ✅ Support typescript normal types
- ✅ Support zod types generate
- ✅ Support Tables CRUD code for several frameworks
- ✅ Support Drizzle ORM types output 
- ⬜️ Add enums options and input for enums
- ⬜️ Support defaultTo string in general
- ⬜️ Support defaultTo string in kysely
- ✅ Support Prisma types output  
- ✅ Add UNIQUE types  
- ✅ Support sqlite types output    
- ⬜️ More features  
- ✅ Update UI  
- ✅ Testing vitest  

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

