# Moonfin theme format

This is the contract every Moonfin validator, client parser and editor follows. When this file and code disagree, the code is wrong.

## Versions

- `schemaVersion` is `1` or `2`. A missing value means `1`.
- Version 2 is a strict superset of version 1. No version 1 field is removed, renamed or retyped.
- Version 1 themes stay valid forever.
- Clients that read version 2 read every field they know, whatever the version number says. The number only keeps 3.1 apps, which refuse anything above 1, away from themes they can't read.

### Version 1 copies for 3.1 apps

Servers and the catalog give 3.1 apps a version 1 copy of each version 2 theme:

1. Copy the theme unchanged.
2. Set `schemaVersion` to `1`.
3. If `navSurface` is `transparent` or `glass`, and `transparentNavbarSurface` is missing, set `transparentNavbarSurface` to `true`.

Every other version 2 key stays in the copy. 3.1 parsers ignore keys they don't know.

- **Servers:** `GET /Moonfin/Themes` and `GET /Moonfin/Themes/{id}` return version 1 copies unless the request has `?schemaVersion=2`. With it, they return the stored file unchanged. The admin endpoints always return the stored file.
- **Catalog:** `index.json` lists version 1 copies under `v1/`, and `index-v2.json` lists the real files under `themes/` (see Catalog).
- **3.2 clients** always ask for version 2, through `?schemaVersion=2` and `index-v2.json`.

## Ids

- `^[a-z0-9_-]{2,40}$`, lowercase only.
- Reserved for built-in themes: `moonfin`, `neon_pulse`, `glass`, `8bit_hero`. Validators refuse them and clients never register an uploaded or catalog theme under them.
- A server must check a route id against the pattern before using it in any file path, and answer 404 when it doesn't match.

## Colors

`#RRGGBB` or `#AARRGGBB`, with alpha first. Validators accept nothing else. Clients may also accept `#RGB`.

## Fields

Everything from version 1 is unchanged:
- `id`, `displayName`, `description`
- `colors`: the 29 required keys, plus optional `error` and `card`
- `semantic`: 6 required keys, plus optional `statusError`
- `book`, `borders`, `textGlow`, `navColorCycle`, `fontFamily`
- the flags `transparentNavbarSurface`, `isGlass` and `isPixel`

### New in version 2 (all optional)

| Field | Type | Default | Meaning |
|---|---|---|---|
| `colors.accentSecondary` | color | `colors.accent` | Second highlight color, for example Neon Pulse's cyan next to its pink. |
| `accentTitles` | bool | false | Screen titles and row headings use `accent`. Secondary metadata lines under titles use `accentSecondary`. |
| `edgeGlow` | bool | false | Nav bars, rails, panels and the focused card get a 1 px `accent` edge with a soft `accent` glow, and some edges use `accentSecondary`. This is Neon Pulse's edge look. |
| `outlinePanels` | bool | false | Info panels that normally use a light tint fill use a transparent fill with a 1 px `accent` outline instead. |
| `bodyFontFamily` | font | none | Font for body text. Without it, body text uses `fontFamily`, or the app's default font when that is missing too. |
| `navSurface` | `solid`, `translucent`, `transparent`, `glass` | `solid` | How the top bar, sidebar and bottom bar are filled. `solid` uses the user's navbar color or `surface`. `translucent` uses the same color at about 70% alpha. `transparent` has no fill on top bars, back buttons and the Atlas bar. Sidebars, drawers and the phone bottom bar keep their own backing so they stay readable. `glass` draws a glass pane, which blurs where the platform can. A version 1 theme with `transparentNavbarSurface: true` reads as `transparent`. |
| `card.focusScale` | number, 1.0 to 1.15 | the app's default | How much a focused card grows. It applies only while the user's "card focus expansion" setting is on. With that setting off, cards don't grow at all. |
| `card.focusEffect` | `ring` or `glow` | `ring` | `ring` draws the focus border, and card types that already glowed before 3.2 (such as library grids and music cards) keep their glow. `glow` draws `borders.focusGlow` around every focused card. |
| `layout` | object | none | Layout picks. See Layout. |

These version 1 fields gain clearer meaning in version 2:
- **`textGlow`** draws glow shadows on display text, such as titles and headings. On its own it no longer switches fonts or title colors.
- **`isPixel`** keeps square corners and pixel bevels. The 0.6 text scale belongs to the EightBitHero font and applies wherever that font is used, whatever the flag says.
- **`isGlass`** keeps the glass look. Roku draws it as a sheen: a tint, a hairline and a top highlight, with no blur.
- **`colors.scrim`** is the color, with its alpha, of every scrim drawn over artwork, including detail backdrops. Apps no longer hardcode black there.
- **`colors.buttonActive`** fills selected tabs, chips and toggles. Their labels use `onAccent` when it has at least 3:1 contrast on `buttonActive`. Otherwise they use black or white, whichever contrasts more. There's no `onButtonActive` field. Built-in themes keep their current label colors.

### Fonts

`fontFamily` and `bodyFontFamily` should be one of these:

| Name | Face |
|---|---|
| `Roboto` | Roboto. Roku uses its system font. |
| `ArchivoNarrow` | Archivo Narrow |
| `NeonPulseDisplay` | Orbitron |
| `NeonPulseBody` | Rajdhani. Roku has no Rajdhani, so its body text uses the theme's `fontFamily` instead. |
| `EightBitHero` | Press Start 2P, drawn at 0.6 scale |

Any other value gets a warning. Clients fall back to their default font for a name they don't have.

## Layout

```json
"layout": {
  "global":  { "detailScreenStyle": "premiere", "homeRowsStyle": "carousel" },
  "tv":      { "navbarPosition": "left", "sidebarStyle": "reel" },
  "mobile":  { "navbarPosition": "bottom", "bottomNavbarStyle": "dock" },
  "desktop": { "navbarPosition": "top", "topNavbarStyle": "atlas" }
}
```

- **Scopes:** `global`, `tv`, `mobile` and `desktop`, all optional. A device merges `global`, then the scope for its own form factor.
- **Keys** are synced setting names, so every app already maps them.
- **Validators:** refuse a known key whose value isn't in the list, and allow unknown keys.
- **Clients:** skip any key or value they don't support, one at a time.

| Key | Values |
|---|---|
| `navbarPosition` | `top`, `left`, `bottom` |
| `topNavbarStyle` | `classic`, `tabline`, `atlas` |
| `sidebarStyle` | `classic`, `reel`, `mosaic` |
| `bottomNavbarStyle` | `dock`, `split`, `strip` |
| `detailScreenStyle` | `classic`, `modern`, `spotlight`, `nouveau`, `minimalist`, `stage`, `premiere`, `quickLook`, `frost`, `marquee` |
| `homeRowsStyle` | `v1`, `v2`, `carousel` |
| `libraryStyle` | `classic`, `modern`, `docked` |
| `musicLibraryStyle` | `classic`, `quickAccess`, `immersive` |
| `bookLibraryStyle` | `classic`, `readingRoom`, `bookstore` |
| `calendarStyle` | `agenda`, `countdown` |
| `mediaBarMode` | `moonfin`, `makd`, `bookshelf`, `gallery`, `banner`, `aya`, `off` |
| `homeBackdropStyle` | `off`, `fullScreen`, `corner`, `top` |
| `detailsBackdropEnabled` | `true`, `false` |
| `detailsScreenBlur` | integer 0 to 25, as a number or a string |
| `browsingBlur` | integer 0 to 25, as a number or a string |
| `detailExpandedTabs` | `true`, `false` |
| `posterSize` | `small`, `medium`, `large`, `extraLarge` |

`homeRowsStyle` sets the type for All rows. A row the user gave a type of its own keeps it.

Themes set looks only. A layout never hides sections or other content.

A layout applies only when a user picks the theme in the app. The app asks first, and Yes keeps a local, unsynced copy of the values it replaces, so "Restore my previous layout" can put them back. Sync, startup and server theme refreshes never apply a layout.

## Synced theme choice

- **A built-in pick writes both fields:** `visualTheme` in camelCase (`moonfin`, `neonPulse`, `glass`, `eightbitHero`), and `customThemeId` set to the snake reserved id (`moonfin`, `neon_pulse`, `glass`, `8bit_hero`). Every 3.1 app reads one of the two correctly.
- **A custom pick writes `customThemeId`** set to the theme's id and leaves `visualTheme` as it was.
- **A reserved `customThemeId` counts as a built-in pick.** When `customThemeId` resolves, whether to a built-in or a custom theme, it wins over `visualTheme`. 3.1 Roku writes only `customThemeId`, so it holds the newest pick.
- **A missing theme never clears the choice.** A client that can't find `customThemeId` tries the server's themes, then the catalog by id, and otherwise shows `visualTheme`. It never changes or pushes the stored value because of that.
- **Focus color:** `focusColor` set to `''` means "follow the theme's `borders.focusBorder.color`". A custom pick writes `''`. A built-in pick writes its named color, as before.

## Warnings

Warnings never make a server refuse an upload. Servers return them next to a successful result as `warnings`, a list of strings. Catalog CI fails a new or changed theme that has warnings. Themes listed in `scripts/warning-grandfather.json` keep passing until they change, and built-in themes are exempt.

- **Contrast.** Composite alpha over `background` first, and `background` itself over black. Then:
  - 4.5:1 for `onBackground` on `background` and `onSurface` on `surface`
  - 3:1 for `onAccent` on `accent`, `onButtonNormal` on `buttonNormal` and `onButtonFocused` on `buttonFocused`
  - 3:1 for `borders.focusBorder.color` on `background`
- **Light background.** Relative luminance of `background` above 0.5: "Light backgrounds aren't supported yet. Parts of the apps would draw white text on them."
- **Fonts.** `fontFamily` or `bodyFontFamily` outside the font list.

Errors stay errors: wrong types, bad colors, out-of-range numbers, unknown values for known layout keys, reserved or malformed ids, script tags, and oversized files.

## Catalog

The generator (`scripts/generate-index.mjs`) writes three things:

- **`v1/<id>.theme.json`:** the version 1 copy of every theme in `themes/`. Stale copies are deleted.
- **`index.json`:** `{ "schemaVersion": 1, "themes": [{ "id", "displayName", "description"?, "file": "v1/<id>.theme.json" }] }`. 3.1 stores read this one.
- **`index-v2.json`:** `{ "schemaVersion": 2, "themes": [{ "id", "displayName", "description"?, "author"?, "file": "themes/<id>.theme.json", "swatch": { "background", "surface", "accent", "focus" }, "features": [...] }] }`. 3.2 stores read this one and show the swatch before saving.

`features` lists the parts present:
- `glass` (isGlass, or navSurface `glass`)
- `pixel`
- `flags` (accentTitles, edgeGlow, outlinePanels or textGlow)
- `layout`
- `geometry` (card or navSurface)
- `fonts` (fontFamily or bodyFontFamily)

`swatch.focus` is `borders.focusBorder.color`. The theme's own `author` field, if it has one, is copied into the entry. That field is optional, at most 80 characters, and has the same script-tag rule as `displayName`.

## Fixtures

`fixtures/good/*.theme.json` must pass every validator and load in every client. `fixtures/bad/<name>.theme.json` must fail, and `fixtures/bad/<name>.expect.json` (`{ "field": "colors.accent" }`) names the field the error is about. `fixtures/warn/*.theme.json` must pass with at least one warning. Each repo keeps a pinned copy of `fixtures/`, refreshed by `scripts/sync-fixtures.sh` in the Themes repo.
