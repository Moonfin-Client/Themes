#!/usr/bin/env node
// Runs the validator over fixtures/ as SCHEMA.md > Fixtures describes. The file name rule
// is a catalog rule, so it isn't applied here.
import assert from 'node:assert/strict';
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {RESERVED_IDS, composite, contrastRatio, parseColor, relativeLuminance, validateThemeBytes} from './validate-themes.mjs';
import {toV1} from './generate-index.mjs';

const FIXTURES = 'fixtures';

assert.equal(contrastRatio(parseColor('#FFFFFF'), parseColor('#000000')), 21);
assert.equal(contrastRatio(parseColor('#FFFFFFFF'), parseColor('#FF00A4DC')).toFixed(2), '2.86');
assert.equal(relativeLuminance(composite(parseColor('#00FFFFFF'), [0, 0, 0, 1])), 0);
assert.equal(composite(parseColor('#80FFFFFF'), [0, 0, 0, 1])[0].toFixed(3), (128 / 255).toFixed(3));
assert.deepEqual(toV1({schemaVersion: 2, id: 'a', navSurface: 'glass'}), {schemaVersion: 1, id: 'a', navSurface: 'glass', transparentNavbarSurface: true});
assert.deepEqual(toV1({id: 'a', navSurface: 'translucent'}), {schemaVersion: 1, id: 'a', navSurface: 'translucent'});
assert.deepEqual(toV1({schemaVersion: 2, navSurface: 'transparent', transparentNavbarSurface: false}), {schemaVersion: 1, navSurface: 'transparent', transparentNavbarSurface: false});

// An error is about a field when its message starts with that field's path.
const about = (msg, field) => msg === field || [' ', ':', '.', '['].some((c) => msg.startsWith(field + c));

const themes = (dir) => readdirSync(join(FIXTURES, dir)).filter((f) => f.endsWith('.theme.json')).sort();
const check = (dir, file) => validateThemeBytes(readFileSync(join(FIXTURES, dir, file)));

const failures = [];
let count = 0;
const fail = (path, why, lines = []) => failures.push([`${path}: ${why}`, ...lines.map((l) => `    - ${l}`)].join('\n'));

for (const file of themes('good')) {
  count++;
  const {errors} = check('good', file);
  if (errors.length) fail(`good/${file}`, 'expected no errors', errors);
}

for (const file of themes('bad')) {
  count++;
  const name = file.slice(0, -'.theme.json'.length);
  const expectPath = join(FIXTURES, 'bad', `${name}.expect.json`);
  if (!existsSync(expectPath)) { fail(`bad/${file}`, `missing ${name}.expect.json`); continue; }
  const {field} = JSON.parse(readFileSync(expectPath, 'utf8'));
  const {errors} = check('bad', file);
  if (!errors.length) fail(`bad/${file}`, 'expected at least one error');
  else if (!errors.some((e) => about(e, field))) fail(`bad/${file}`, `expected an error about ${field}`, errors);
}

for (const file of themes('warn')) {
  count++;
  const {errors, warnings} = check('warn', file);
  if (errors.length) fail(`warn/${file}`, 'expected no errors', errors);
  else if (!warnings.length) fail(`warn/${file}`, 'expected at least one warning');
}

// The fixture_ copies of the built-in themes are what the apps' parsers test against, so
// they must stay equal to builtin/ apart from the id.
for (const id of RESERVED_IDS) {
  const builtIn = readFileSync(join('builtin', `${id}.theme.json`), 'utf8');
  const fixture = readFileSync(join(FIXTURES, 'good', `fixture_${id}.theme.json`), 'utf8');
  if (builtIn.replace(`"id": "${id}"`, `"id": "fixture_${id}"`) !== fixture) {
    fail(`good/fixture_${id}.theme.json`, `expected builtin/${id}.theme.json with the id fixture_${id}`);
  }
  if (!validateThemeBytes(Buffer.from(builtIn)).errors.length) fail(`builtin/${id}.theme.json`, 'a reserved id must fail outside builtin/');
}

if (failures.length) {
  console.error(failures.join('\n'));
  console.error(`\n${failures.length} of ${count} fixture(s) failed.`);
  process.exit(1);
}
console.log(`All ${count} fixture(s) behave as expected.`);
