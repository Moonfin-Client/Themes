#!/usr/bin/env node
// Writes the catalog files described in SCHEMA.md > Catalog: v1/ copies, index.json and index-v2.json.
import {mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const THEMES_DIR = 'themes';
const V1_DIR = 'v1';

// The version 1 copy that 3.1 apps get. See SCHEMA.md > Versions.
export function toV1(theme) {
  const copy = {schemaVersion: 1, ...theme};
  copy.schemaVersion = 1;
  if ((theme.navSurface === 'transparent' || theme.navSurface === 'glass') && !('transparentNavbarSurface' in theme)) {
    copy.transparentNavbarSurface = true;
  }
  return copy;
}

function features(t) {
  const out = [];
  if (t.isGlass === true || t.navSurface === 'glass') out.push('glass');
  if (t.isPixel === true) out.push('pixel');
  if (t.accentTitles === true || t.edgeGlow === true || t.outlinePanels === true || t.textGlow?.length > 0) out.push('flags');
  if (t.layout) out.push('layout');
  if (t.screens) out.push('screens');
  if (t.card || t.navSurface) out.push('geometry');
  if (t.fontFamily || t.bodyFontFamily) out.push('fonts');
  return out;
}

const json = (obj) => `${JSON.stringify(obj, null, 2)}\n`;

function main() {
  const entries = readdirSync(THEMES_DIR)
    .filter((f) => f.toLowerCase().endsWith('.json'))
    .map((file) => ({file, theme: JSON.parse(readFileSync(join(THEMES_DIR, file), 'utf8'))}));

  // Stores key saved state on the theme's own id, so a file named for another id would mislead them.
  const mismatched = entries.filter(({file, theme}) => file !== `${theme.id}.theme.json`);
  if (mismatched.length) {
    for (const {file} of mismatched) console.error(`${THEMES_DIR}/${file}: the file name doesn't match the theme's id.`);
    process.exit(1);
  }
  entries.sort((a, b) => a.theme.displayName.toLowerCase().localeCompare(b.theme.displayName.toLowerCase()));

  mkdirSync(V1_DIR, {recursive: true});
  const keep = new Set(entries.map(({file}) => file));
  for (const f of readdirSync(V1_DIR)) {
    if (f.toLowerCase().endsWith('.json') && !keep.has(f)) rmSync(join(V1_DIR, f));
  }
  for (const {file, theme} of entries) writeFileSync(join(V1_DIR, file), json(toV1(theme)));

  const base = ({theme}) => ({
    id: theme.id,
    displayName: theme.displayName,
    ...(theme.description ? {description: theme.description} : {}),
  });
  writeFileSync('index.json', json({
    schemaVersion: 1,
    themes: entries.map((e) => ({...base(e), file: `${V1_DIR}/${e.file}`})),
  }));
  writeFileSync('index-v2.json', json({
    schemaVersion: 2,
    themes: entries.map((e) => ({
      ...base(e),
      ...(e.theme.author ? {author: e.theme.author} : {}),
      file: `${THEMES_DIR}/${e.file}`,
      swatch: {
        background: e.theme.colors.background,
        surface: e.theme.colors.surface,
        accent: e.theme.colors.accent,
        focus: e.theme.borders.focusBorder.color,
      },
      features: features(e.theme),
    })),
  }));
  console.log(`Wrote index.json, index-v2.json and ${entries.length} ${V1_DIR}/ copies.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
