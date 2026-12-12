<h1 align="center">Moonfin Themes</h1>
<h3 align="center">The community theme catalog for the Moonfin clients.</h3>

---

[![License](https://img.shields.io/github/license/Moonfin-Client/Themes.svg)](https://github.com/Moonfin-Client/Themes)

> **[Back to main Moonfin project](https://github.com/Moonfin-Client)**

This repository holds the themes shown in the in-app Theme Store. Every Moonfin client reads the catalog from here at runtime, lists what it finds, and lets you save any theme to your client. Moonfin 3.2 and newer read [`index-v2.json`](index-v2.json), and 3.1 apps read [`index.json`](index.json).

Themes are plain JSON files built with the Moonfin theme editor, so you don't need to write any code to contribute one. The format itself is written down in [`SCHEMA.md`](SCHEMA.md), which every Moonfin validator and client follows.

## What is this?

The Theme Store is a browser built into each Moonfin client. It fetches the catalog, shows you the available themes, and when you pick one, it downloads the theme, validates it, and registers it locally. Saved store themes are kept separate from server-pushed themes, so syncing with your server never removes them.

## Contributing a theme

1. Build your theme in the theme editor inside the Moonfin Web client and use **Export JSON**.
2. Add the file to this repo as `themes/<your-id>.theme.json`.
3. Run `node scripts/generate-index.mjs` from the repository root if you have Node, and include what it changes.
4. Open a pull request. The **Validate themes** check runs automatically and names anything that needs fixing.

<details>
<summary><b>Advanced:</b> ids, the catalog files, validation and warnings</summary>

- The `id` inside the file must use lowercase letters, numbers, `_`, or `-`, and it has to be unique across the catalog. `moonfin`, `neon_pulse`, `glass` and `8bit_hero` belong to the built-in themes and can't be used.
- `index.json`, `index-v2.json` and the copies in `v1/` are generated from the files in `themes/`, and every pull request carries the regenerated files, so `main` is always ready to serve. Run `node scripts/generate-index.mjs` from the repository root to rewrite them, and include them in the same commit. Without Node on hand, skip this and open the pull request anyway. A maintainer will run it for you before merging.
- The validator confirms every required field is present and well formed (id, displayName, all color tokens as hex, borders, and so on), and that the optional fields a theme may carry, such as `isGlass`, `navSurface`, `layout` or `screens`, are the right type and use allowed values. It also confirms the catalog files match `themes/`. If anything is wrong, it names the file and the field to fix.
- The validator also warns about text that is hard to read, light backgrounds and fonts the apps don't ship. [`SCHEMA.md`](SCHEMA.md#warnings) lists each check. A warning fails a new or changed theme. Themes that were already in the catalog are listed in `scripts/warning-grandfather.json` and keep passing until their file changes.

</details>

## Repository layout

- `SCHEMA.md` is the theme format: every field, its allowed values, the warnings, and how the catalog files are built.
- `themes/*.theme.json` are the individual themes in the editor's export format.
- `v1/*.theme.json` are generated version 1 copies of each theme for 3.1 apps, which refuse anything newer.
- `index.json` is the generated catalog for 3.1 apps: `{ schemaVersion, themes: [{ id, displayName, description, file }] }`, with `file` pointing into `v1/`.
- `index-v2.json` is the generated catalog for 3.2 apps. Each entry points into `themes/` and adds a `swatch` of the theme's main colors, the `features` it uses and its `author`.
- `builtin/*.theme.json` are the four built-in themes, one per reserved id. Moonfin-Core embeds a pinned copy, refreshed by `scripts/sync-builtins.sh`.
- `fixtures/` holds the shared test themes: `good/` must pass, `bad/` must fail on the field its `.expect.json` names, and `warn/` must pass with a warning. Every Moonfin repo keeps a pinned copy, refreshed by `scripts/sync-fixtures.sh`.
- `scripts/validate-themes.mjs` is the validator, kept in step with `SCHEMA.md` and the clients' own parsers.
- `scripts/test-fixtures.mjs` runs the validator over `fixtures/`, and checks the built-in fixtures still match `builtin/`.
- `scripts/generate-index.mjs` rebuilds `index.json`, `index-v2.json` and `v1/` from the contents of `themes/`.
- `scripts/warning-grandfather.json` lists the catalog themes whose warnings are excused, by id and file hash.
- `.github/workflows/validate.yml` is the gate. It runs on pull requests and pushes to `main`, and it fails if a theme is malformed or has new warnings, a fixture misbehaves, or the catalog files no longer match `themes/`.
- `.github/workflows/pr-comment.yml` posts the result of that gate on the pull request.

Clients fetch the raw files directly from `https://raw.githubusercontent.com/Moonfin-Client/Themes/main/`.
