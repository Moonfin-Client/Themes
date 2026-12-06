#!/usr/bin/env node
// Checks themes against SCHEMA.md. Run it bare to check themes/, or import the
// functions below, as test-fixtures.mjs does.
import {createHash} from 'node:crypto';
import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const THEMES_DIR = 'themes';
const GRANDFATHER_FILE = 'scripts/warning-grandfather.json';
const MAX_FILE_BYTES = 256 * 1024;

const ID_RE = /^[a-z0-9_-]{2,40}$/;
const HEX_RE = /^#(?:[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$/;
const RESERVED_IDS = ['moonfin', 'neon_pulse', 'glass', '8bit_hero'];
const FONTS = ['Roboto', 'ArchivoNarrow', 'NeonPulseDisplay', 'NeonPulseBody', 'EightBitHero'];

const REQUIRED_COLOR_KEYS = [
  'background', 'onBackground', 'surface', 'onSurface', 'surfaceVariant', 'scrim',
  'accent', 'onAccent', 'buttonNormal', 'buttonFocused', 'buttonDisabled', 'buttonActive',
  'onButtonNormal', 'onButtonFocused', 'onButtonDisabled', 'inputBackground', 'inputFocused',
  'inputBorder', 'inputBorderFocused', 'rangeTrack', 'rangeProgress', 'rangeThumb', 'seekbarBuffered',
  'badgeBackground', 'onBadge', 'badgeUnplayed', 'badgeWatched', 'recordingActive', 'recordingScheduled',
];
const REQUIRED_SEMANTIC_KEYS = [
  'statusAvailable', 'statusRequested', 'statusPending', 'statusDownloading',
  'mediaTypeBadgeMovie', 'mediaTypeBadgeShow',
];
// Optional fields the lists above don't cover. A wrong type still breaks theme loading,
// and the flags go through a hard cast, so they throw rather than fall back to a default.
const OPTIONAL_COLOR_KEYS = ['error', 'card', 'accentSecondary'];
const OPTIONAL_FLAG_KEYS = ['transparentNavbarSurface', 'isGlass', 'isPixel', 'accentTitles', 'edgeGlow', 'outlinePanels'];
const REQUIRED_BOOK_COLOR_KEYS = [
  'background', 'accent', 'mutedText', 'primaryText', 'sectionTitle', 'divider',
  'placeholder', 'shadow', 'gradientTop', 'gradientBottom', 'inactiveChip',
];
const RADIUS_CORNERS = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'];
const NAV_SURFACES = ['solid', 'translucent', 'transparent', 'glass'];
const FOCUS_EFFECTS = ['ring', 'glow'];
const LAYOUT_SCOPES = ['global', 'tv', 'mobile', 'desktop'];
const BLUR = 'blur';
const LAYOUT_VALUES = {
  navbarPosition: ['top', 'left', 'bottom'],
  topNavbarStyle: ['classic', 'tabline', 'atlas'],
  sidebarStyle: ['classic', 'reel', 'mosaic'],
  bottomNavbarStyle: ['dock', 'split', 'strip'],
  detailScreenStyle: ['classic', 'modern', 'spotlight', 'nouveau', 'minimalist', 'stage', 'premiere', 'quickLook', 'frost', 'marquee'],
  homeRowsStyle: ['v1', 'v2', 'carousel'],
  libraryStyle: ['classic', 'modern', 'docked'],
  musicLibraryStyle: ['classic', 'quickAccess', 'immersive'],
  bookLibraryStyle: ['classic', 'readingRoom', 'bookstore'],
  calendarStyle: ['agenda', 'countdown'],
  mediaBarMode: ['moonfin', 'makd', 'bookshelf', 'gallery', 'banner', 'aya', 'off'],
  homeBackdropStyle: ['off', 'fullScreen', 'corner', 'top'],
  detailsBackdropEnabled: [true, false],
  detailsScreenBlur: BLUR,
  browsingBlur: BLUR,
  detailExpandedTabs: [true, false],
  posterSize: ['small', 'medium', 'large', 'extraLarge'],
};

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

function color(owner, key, path, e) {
  if (!isObj(owner) || !(key in owner)) { e.push(`${path} is required`); return; }
  colorVal(owner[key], path, e);
}
function colorVal(v, path, e) {
  if (typeof v !== 'string' || !HEX_RE.test(v)) e.push(`${path} must be a color (#RRGGBB or #AARRGGBB)`);
}
function num(owner, key, path, min, max, e) {
  if (!isObj(owner) || !(key in owner)) { e.push(`${path} is required`); return; }
  numVal(owner[key], path, min, max, e);
}
function numVal(v, path, min, max, e) {
  if (!isNum(v)) { e.push(`${path} must be a number`); return; }
  if (v < min || v > max) e.push(`${path} must be between ${min} and ${max}`);
}
function optColor(owner, key, path, e) {
  if (key in owner) colorVal(owner[key], path, e);
}
function optBool(owner, key, path, e) {
  if (key in owner && typeof owner[key] !== 'boolean') e.push(`${path} must be true or false`);
}
function optStr(owner, key, path, e) {
  if (key in owner && typeof owner[key] !== 'string') e.push(`${path} must be a string`);
}
function optEnum(owner, key, path, values, e) {
  if (key in owner && !values.includes(owner[key])) e.push(`${path} must be one of ${values.join(', ')}`);
}
function reqObj(owner, key, path, e) {
  if (!isObj(owner) || !(key in owner)) { e.push(`${path} is required`); return null; }
  if (!isObj(owner[key])) { e.push(`${path} must be an object`); return null; }
  return owner[key];
}
function optObj(owner, key, path, e) {
  if (!(key in owner)) return null;
  if (!isObj(owner[key])) { e.push(`${path} must be an object`); return null; }
  return owner[key];
}
function reqStr(owner, key, path, e) {
  if (!(key in owner)) { e.push(`${path} is required`); return ''; }
  const v = owner[key];
  if (typeof v !== 'string') { e.push(`${path} must be a string`); return ''; }
  if (!v.trim()) { e.push(`${path} cannot be empty`); return ''; }
  return v;
}
function borderObj(b, path, e) {
  color(b, 'color', `${path}.color`, e);
  num(b, 'width', `${path}.width`, 0, 16, e);
}
function reqBorder(owner, key, path, e) {
  const b = reqObj(owner, key, path, e);
  if (b) borderObj(b, path, e);
}
function radius(owner, key, path, e) {
  if (!isObj(owner) || !(key in owner)) { e.push(`${path} is required`); return; }
  const r = owner[key];
  if (isNum(r)) { numVal(r, path, 0, 9999, e); return; }
  if (!isObj(r)) { e.push(`${path} must be a number or corner object`); return; }
  for (const c of RADIUS_CORNERS) num(r, c, `${path}.${c}`, 0, 9999, e);
}
function shadowArray(arr, path, allowSpread, e) {
  if (!Array.isArray(arr)) { e.push(`${path} must be an array`); return; }
  if (arr.length > 8) e.push(`${path} must contain at most 8 entries`);
  arr.forEach((entry, i) => {
    const p = `${path}[${i}]`;
    if (!isObj(entry)) { e.push(`${p} must be an object`); return; }
    color(entry, 'color', `${p}.color`, e);
    num(entry, 'blurRadius', `${p}.blurRadius`, 0, 64, e);
    num(entry, 'offsetX', `${p}.offsetX`, -500, 500, e);
    num(entry, 'offsetY', `${p}.offsetY`, -500, 500, e);
    if ('spreadRadius' in entry) {
      if (!allowSpread) {
        if (!isNum(entry.spreadRadius) || Math.abs(entry.spreadRadius) > 0) e.push(`${p}.spreadRadius must be 0 for textGlow`);
      } else {
        numVal(entry.spreadRadius, `${p}.spreadRadius`, -32, 32, e);
      }
    } else if (allowSpread) {
      e.push(`${p}.spreadRadius is required`);
    }
  });
}
function blurVal(v, path, e) {
  const n = typeof v === 'string' && /^[0-9]{1,2}$/.test(v) ? Number(v) : v;
  if (!Number.isInteger(n) || n < 0 || n > 25) e.push(`${path} must be a whole number from 0 to 25`);
}
function layout(l, e) {
  // Unknown scopes and keys pass so a newer app can add them without breaking older validators.
  for (const scope of LAYOUT_SCOPES) {
    const s = optObj(l, scope, `layout.${scope}`, e);
    if (!s) continue;
    for (const [key, allowed] of Object.entries(LAYOUT_VALUES)) {
      if (!(key in s)) continue;
      const path = `layout.${scope}.${key}`;
      if (allowed === BLUR) blurVal(s[key], path, e);
      else optEnum(s, key, path, allowed, e);
    }
  }
}
const hasScript = (s) => /<\/?script/i.test(s);

function validate(t, e) {
  if (!isObj(t)) { e.push('theme must be a JSON object'); return; }

  if ('schemaVersion' in t && t.schemaVersion !== 1 && t.schemaVersion !== 2) e.push('schemaVersion must be 1 or 2');

  const id = reqStr(t, 'id', 'id', e);
  if (id && !ID_RE.test(id)) e.push('id must match ^[a-z0-9_-]{2,40}$');
  else if (RESERVED_IDS.includes(id)) e.push(`id "${id}" is reserved for a built-in theme`);

  const displayName = reqStr(t, 'displayName', 'displayName', e);
  if (hasScript(displayName)) e.push('displayName cannot contain script tags');
  optStr(t, 'description', 'description', e);
  if (typeof t.description === 'string' && hasScript(t.description)) e.push('description cannot contain script tags');
  optStr(t, 'author', 'author', e);
  if (typeof t.author === 'string') {
    if (t.author.length > 80) e.push('author must be at most 80 characters');
    if (hasScript(t.author)) e.push('author cannot contain script tags');
  }
  optStr(t, 'fontFamily', 'fontFamily', e);
  optStr(t, 'bodyFontFamily', 'bodyFontFamily', e);
  for (const k of OPTIONAL_FLAG_KEYS) optBool(t, k, k, e);
  optEnum(t, 'navSurface', 'navSurface', NAV_SURFACES, e);

  const card = optObj(t, 'card', 'card', e);
  if (card) {
    if ('focusScale' in card) numVal(card.focusScale, 'card.focusScale', 1, 1.15, e);
    optEnum(card, 'focusEffect', 'card.focusEffect', FOCUS_EFFECTS, e);
  }
  const l = optObj(t, 'layout', 'layout', e);
  if (l) layout(l, e);

  const colors = reqObj(t, 'colors', 'colors', e);
  if (colors) {
    for (const k of REQUIRED_COLOR_KEYS) color(colors, k, `colors.${k}`, e);
    for (const k of OPTIONAL_COLOR_KEYS) optColor(colors, k, `colors.${k}`, e);
  }

  const semantic = reqObj(t, 'semantic', 'semantic', e);
  if (semantic) {
    for (const k of REQUIRED_SEMANTIC_KEYS) color(semantic, k, `semantic.${k}`, e);
    optColor(semantic, 'statusError', 'semantic.statusError', e);
  }

  const book = reqObj(t, 'book', 'book', e);
  if (book) {
    for (const k of REQUIRED_BOOK_COLOR_KEYS) color(book, k, `book.${k}`, e);
    if (!('placeholderPalette' in book)) e.push('book.placeholderPalette is required');
    else if (!Array.isArray(book.placeholderPalette)) e.push('book.placeholderPalette must be an array');
    else {
      if (book.placeholderPalette.length < 1 || book.placeholderPalette.length > 16) e.push('book.placeholderPalette must contain 1 to 16 colors');
      book.placeholderPalette.forEach((c, i) => colorVal(c, `book.placeholderPalette[${i}]`, e));
    }
  }

  const borders = reqObj(t, 'borders', 'borders', e);
  if (borders) {
    reqBorder(borders, 'cardBorder', 'borders.cardBorder', e);
    reqBorder(borders, 'chipBorder', 'borders.chipBorder', e);
    reqBorder(borders, 'focusBorder', 'borders.focusBorder', e);
    radius(borders, 'cardRadius', 'borders.cardRadius', e);
    radius(borders, 'chipRadius', 'borders.chipRadius', e);
    color(borders, 'chipBackground', 'borders.chipBackground', e);
    if ('navBorder' in borders && borders.navBorder !== null) {
      if (!isObj(borders.navBorder)) e.push('borders.navBorder must be an object when provided');
      else borderObj(borders.navBorder, 'borders.navBorder', e);
    }
    if (!('focusGlow' in borders)) e.push('borders.focusGlow is required');
    else shadowArray(borders.focusGlow, 'borders.focusGlow', true, e);
  }

  if ('textGlow' in t) shadowArray(t.textGlow, 'textGlow', false, e);
  if ('navColorCycle' in t) {
    if (!Array.isArray(t.navColorCycle)) e.push('navColorCycle must be an array when provided');
    else {
      if (t.navColorCycle.length > 16) e.push('navColorCycle must contain at most 16 colors');
      t.navColorCycle.forEach((c, i) => colorVal(c, `navColorCycle[${i}]`, e));
    }
  }
}

// Colors as [r, g, b, a], each 0 to 1. Hex is #RRGGBB or #AARRGGBB.
export function parseColor(hex) {
  const h = hex.slice(1);
  const n = (i) => parseInt(h.slice(i, i + 2), 16) / 255;
  return h.length === 6 ? [n(0), n(2), n(4), 1] : [n(2), n(4), n(6), n(0)];
}

export function composite(fg, bg) {
  const a = fg[3];
  return [0, 1, 2].map((i) => fg[i] * a + bg[i] * (1 - a)).concat(1);
}

export function relativeLuminance([r, g, b]) {
  const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function contrastRatio(a, b) {
  const [hi, lo] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// Expects a theme that passed validate(). See SCHEMA.md > Warnings.
function checkWarnings(t) {
  const w = [];
  const c = t.colors;
  const bg = composite(parseColor(c.background), [0, 0, 0, 1]);
  const over = (fill) => composite(parseColor(fill), bg);
  const pairs = [
    ['colors.onBackground', c.onBackground, 'colors.background', c.background, 4.5],
    ['colors.onSurface', c.onSurface, 'colors.surface', c.surface, 4.5],
    ['colors.onAccent', c.onAccent, 'colors.accent', c.accent, 3],
    ['colors.onButtonNormal', c.onButtonNormal, 'colors.buttonNormal', c.buttonNormal, 3],
    ['colors.onButtonFocused', c.onButtonFocused, 'colors.buttonFocused', c.buttonFocused, 3],
    ['borders.focusBorder.color', t.borders.focusBorder.color, 'colors.background', c.background, 3],
  ];
  for (const [fgName, fg, fillName, fill, min] of pairs) {
    const under = over(fill);
    const ratio = contrastRatio(composite(parseColor(fg), under), under);
    if (ratio < min) w.push(`${fgName} on ${fillName} has a contrast of ${ratio.toFixed(2)}:1, below ${min}:1`);
  }
  if (relativeLuminance(bg) > 0.5) {
    w.push("Light backgrounds aren't supported yet. Parts of the apps would draw white text on them.");
  }
  for (const k of ['fontFamily', 'bodyFontFamily']) {
    if (k in t && !FONTS.includes(t[k])) {
      w.push(`${k} should be one of ${FONTS.join(', ')}. Apps use their default font for any other name.`);
    }
  }
  return w;
}

// Everything that can be said about one file's bytes, without the catalog rules.
export function validateThemeBytes(bytes) {
  if (bytes.length > MAX_FILE_BYTES) {
    return {theme: null, errors: [`size: the file is ${bytes.length} bytes, over the 256 KiB limit`], warnings: []};
  }
  let theme;
  try {
    theme = JSON.parse(bytes.toString('utf8'));
  } catch (err) {
    return {theme: null, errors: [`invalid JSON: ${err.message}`], warnings: []};
  }
  const errors = [];
  validate(theme, errors);
  return {theme, errors, warnings: errors.length ? [] : checkWarnings(theme)};
}

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

function main() {
  let files;
  try {
    files = readdirSync(THEMES_DIR).filter((f) => f.toLowerCase().endsWith('.json'));
  } catch {
    console.error(`No "${THEMES_DIR}/" directory found.`);
    process.exit(1);
  }
  const grandfathered = new Set(
    JSON.parse(readFileSync(GRANDFATHER_FILE, 'utf8')).map((g) => `${g.id}:${g.sha256}`),
  );

  const seenIds = new Map();
  let failed = false;

  for (const file of files.sort()) {
    const path = join(THEMES_DIR, file);
    const bytes = readFileSync(path);
    const {theme, errors, warnings} = validateThemeBytes(bytes);

    // Only an id that passed the pattern is echoed, since the log ends up in a PR comment.
    const id = isObj(theme) && typeof theme.id === 'string' && ID_RE.test(theme.id) ? theme.id : null;
    if (id) {
      if (file !== `${id}.theme.json`) errors.push(`file must be named "${id}.theme.json" to match its id`);
      if (seenIds.has(id)) errors.push(`duplicate id "${id}" (also in ${seenIds.get(id)})`);
      else seenIds.set(id, file);
    }

    const excused = id && grandfathered.has(`${id}:${sha256(bytes)}`);
    if (errors.length || (warnings.length && !excused)) {
      failed = true;
      console.error(`FAIL ${path}:`);
      for (const err of errors) console.error(`    - ${err}`);
      for (const warn of warnings) console.error(`    - warning: ${warn}`);
    } else if (warnings.length) {
      console.log(`WARN ${path} (grandfathered until the file changes):`);
      for (const warn of warnings) console.log(`    - ${warn}`);
    } else {
      console.log(`OK ${path}`);
    }
  }

  if (failed) {
    console.error('\nTheme validation failed. Warnings fail new and changed themes, see SCHEMA.md > Warnings.');
    process.exit(1);
  }
  console.log(`\nAll ${files.length} theme(s) valid.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
