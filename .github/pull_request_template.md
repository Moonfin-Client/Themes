# Pull Request

## Summary
Provide a brief description of what this PR changes and why.

## Related Issues
Link related issues or tickets separated by commas.

- Closes #
- Fixes #
- Related to #

## Type of Change
- [ ] New theme
- [ ] Theme update
- [ ] Tooling / CI change
- [ ] Documentation update
- [ ] Other (describe):

## Changes Made
List the key changes included in this PR.

- 
- 
- 

## Checklist
- [ ] The file is named `<id>.theme.json` and the `id` inside it matches
- [ ] `index.json`, `index-v2.json` and `v1/` were regenerated with `node scripts/generate-index.mjs` (or I don't have Node and a maintainer will run it)
- [ ] `node scripts/validate-themes.mjs` passes locally with no warnings for my theme
- [ ] For tooling changes, `node scripts/test-fixtures.mjs` passes and `SCHEMA.md` still matches
- [ ] The theme was previewed in a Moonfin client

## Screenshots
Include a screenshot of the theme applied in a client.
