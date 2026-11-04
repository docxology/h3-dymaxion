# `docs/` — one directory per topic, and paths that have to stay true

- Two topics, each a directory with a single `README.md`: `docs/api/README.md` documents the client's core
  components and `docs/examples/README.md` walks through usage. The root guide points at both.
- **These documents name code paths by hand** (`client/src/components/Map.tsx` and friends). A rename under
  `client/src` that leaves a path here unchanged turns the document into a lie, and nothing checks it —
  there is no link checker and no generator. Update the document in the same change as the rename.
- **Nothing generates these files.** No source file or script writes into `docs/` (checked), so they are
  hand-authored prose that a diff reviews in full. Keep it that way: these are the pages a reader trusts
  about the API, and a generated page nobody re-reads is how that trust is lost.
- **The convention is the directory**, not the file list: a new subject gets its own subdirectory with a
  `README.md`, as `api/` and `examples/` do, rather than a new section appended to an existing one. Two
  readable pages beat one long one, and the root guide already distinguishes them.
- **Quote commands from the side they run on.** The gates live in `client/` — `npm test`
  (`vitest --watch=false`), `npm run build` (`tsc -b && vite build`) and `npm run lint` (`eslint .` with
  `client/eslint.config.js`) — while the root `package.json` exposes the same three with `--prefix client`.
  Both spellings are real; say which one you ran.
- Measured on this checkout: **`npm test` passes** (27 tests in 2 files, vitest 1.6.1, ~0.4 s). **`npm run
  lint` cannot run**: `client/eslint.config.js` imports `typescript-eslint`, which is not among the client's
  dev dependencies, so ESLint 8.57.1 stops with
  `Error [ERR_MODULE_NOT_FOUND]: Cannot find package 'typescript-eslint'`. That is a missing package rather
  than a lint finding, and the dependency has to be added before this gate can be cited for anything.
