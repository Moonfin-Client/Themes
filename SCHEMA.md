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
- **Admin:** `GET /Moonfin/Admin/Themes/{id}` returns one uploaded theme's stored file unchanged, whatever its id or version. The admin page's Download button saves it.
- **Catalog:** `index.json` lists version 1 copies under `v1/`, and `index-v2.json` lists the real files under `themes/` (see Catalog).
- **3.2 clients** always ask for version 2, through `?schemaVersion=2` and `index-v2.json`.

## Ids

- `^[a-z0-9_-]{2,40}$`, lowercase only.
- Reserved for built-in themes: `moonfin`, `neon_pulse`, `glass`, `8bit_hero`. Validators refuse them and clients never register an uploaded or catalog theme under them.
- The built-in themes themselves are JSON files in `builtin/`, one per reserved id, named `<id>.theme.json`. They follow this format like any other theme, and only they may use a reserved id. Moonfin-Core embeds a pinned copy, refreshed by `scripts/sync-builtins.sh`.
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
| `card.focusEffect` | `ring` or `glow` | `ring` | `ring` draws only the focus border around a focused card. `glow` also draws `borders.focusGlow` around it. Either one applies to every card in the app. |
| `layout` | object | none | Layout picks. See Layout. |
| `screens` | object | none | Layout trees that lay out whole screens. See Screens. |

These version 1 fields gain clearer meaning in version 2:
- **`textGlow`** draws glow shadows on display text, such as titles and headings. On its own it no longer switches fonts or title colors.
- **`isPixel`** keeps square corners and pixel bevels. The 0.6 text scale belongs to the EightBitHero font and applies wherever that font is used, whatever the flag says.
- **`isGlass`** keeps the glass look. Roku draws it as a sheen: a tint, a hairline and a top highlight, with no blur.
- **`colors.scrim`** is the color of every scrim drawn over artwork, including detail backdrops. Apps no longer hardcode black there. Most scrims set their own strength, so only the color counts for them. On details the strength follows the user's Details Background Blur.
- **`colors.card`** is the fill behind media cards, the posters and thumbnails in rows and grids. Without it, cards use `surface`. It isn't the fill of panels, dialogs or menus, which use `surface`.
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

Titles and headings use `fontFamily`, and body text uses `bodyFontFamily`. The 0.6 scale applies only to text drawn in `EightBitHero`. With `fontFamily: EightBitHero` and `bodyFontFamily: Roboto`, titles are pixel text at 0.6 scale and body text is Roboto at full size. With the two the other way around, only body text is scaled.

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
| `mediaBarRowPeek` | `true`, `false` |
| `homeBackdropStyle` | `off`, `fullScreen`, `corner`, `top` |
| `detailsBackdropEnabled` | `true`, `false` |
| `detailsScreenBlur` | integer 0 to 25, as a number or a string |
| `browsingBlur` | integer 0 to 25, as a number or a string |
| `detailExpandedTabs` | `true`, `false` |
| `posterSize` | `small`, `medium`, `large`, `extraLarge` |

`homeRowsStyle` sets the type for All rows. A row the user gave a type of its own keeps it.

Themes set looks only. A layout never hides sections or other content. The one exception is `mediaBarMode: off`, which turns Home's media bar off, the same as the user's own Off choice.

A layout applies only when a user picks the theme in the app. The app asks first, and Yes keeps a local, unsynced copy of the values it replaces, so "Restore my previous layout" can put them back. Sync, startup and server theme refreshes never apply a layout.

## Screens

A theme can lay out a whole screen as a tree. The tree is built from a small fixed set of containers, and its leaves are blocks the app draws and owns.

```json
"screens": {
  "details": {
    "global": { "type": "column", "children": [{ "block": "poster", "align": "center" }, "title", "info", "actions", "overview"] },
    "tv": {
      "type": "column", "gap": "large",
      "children": [
        { "type": "row", "gap": "large", "children": [
          { "type": "column", "flex": 1, "children": ["poster", "actions"] },
          { "type": "column", "flex": 3, "gap": "small", "children": ["title", "info", "overview", "tracks", "facts", "episodes"] }
        ] },
        { "type": "rail", "itemWidth": 0.5, "children": ["cast", "similar"] }
      ]
    }
  }
}
```

- **Screens and scopes:** each key under `screens` is a screen. Under it, `global`, `tv`, `mobile` and `desktop` each hold one tree. A device uses the tree for its own form factor, or `global` when there's none. Trees don't merge.
- **Nodes:** a block is its id as a string, or `{ "block": "<id>" }` when it needs options. A container is `{ "type": "<container>", "children": [...] }`.
- **Options on any node:** `flex`, a whole number 1 to 12, is its share of a row's width (default 1). `align` places it in the space its parent gives it. An overlay uses both directions, and every other container only the horizontal one. The values are `topStart`, `top`, `topEnd`, `start`, `center`, `end`, `bottomStart`, `bottom` and `bottomEnd`.
- **Options on a container:** `gap` is the space between its children, one of `none`, `small`, `medium` (default) or `large`. An overlay also keeps its layers that far in from its edges. `surface` is `none` (default) or `card`, which draws the theme's card behind the container: its surface color over a blur, or its glass on a glass theme, with the card border. In the media bar the card takes the user's Media Bar Overlay Color and Opacity.
- **Options on a block:** some blocks take options of their own, listed with each screen's blocks. An option on a block that doesn't have it, or a value the block doesn't list, is refused.

| Container | Lays out its children | Arrow keys between them | Own options |
|---|---|---|---|
| `column` | top to bottom, full width | Up and Down | none |
| `row` | side by side, sharing the width by `flex` | Left and Right | none |
| `grid` | in lines of `columns` cells | all four | `columns`, 2 to 6, default 2 |
| `rail` | side by side in a line that scrolls | Left and Right | `itemWidth`, 0.15 to 1, each item's share of the rail's width, default 0.4 |
| `overlay` | in layers over each other | none | `height`, 0.2 to 1, its minimum height as a share of the screen's, optional |

Containers are only decoration and never take focus. Focus moves between blocks by the tree:

- An arrow moves to the nearest sibling that way along the container's direction.
- At a container's edge, focus climbs to the nearest container that has a sibling that way. At the top of the tree it goes to the app's nav when the nav lies that way, and otherwise stays put.
- Coming back into a container lands on the child focus was last in. The first time, it lands on the child nearest to where focus came from.
- A block with nothing to focus right now, such as a missing cast, is skipped, and so is a container with nothing to focus inside it.
- Left and Right swap in right to left languages.
- The app picks where focus starts, such as Play on details. A tree never does.

Since every container is a line, a grid or a single layer, every block a tree places can be reached.

### Details blocks

| Block | What it is | Takes focus |
|---|---|---|
| `backdrop` | The title's backdrop. In an overlay it fills the overlay, elsewhere it's a 16:9 picture. Left out, it's drawn behind the whole page. Takes `scrim` and `position`. | no |
| `poster` | The poster, or an episode's still. | no |
| `title` | The logo, or the name when there's no logo. | no |
| `info` | The details line (year, runtime and the like), the ratings and the tagline. | no |
| `overview` | The overview. On a TV it opens up when it's long. | when it's long |
| `actions` | Play and the other buttons. Required. | yes |
| `tracks` | The audio, subtitle and version pickers. | yes |
| `facts` | The people and studios behind the title. | yes |
| `episodes` | A show's seasons and episodes, or the other episodes of an episode. | yes |
| `collection` | A collection's own titles. | yes |
| `cast` | The cast. | yes |
| `extras` | Extras. | yes |
| `chapters` | The title's chapters, where it has them. | yes |
| `collections` | The collections the title belongs to. | yes |
| `similar` | More like this. | yes |
| `reviews` | Reviews, where the app shows them. | yes |
| `seerrFacts` | Seerr's facts: status, release dates, budget, revenue and languages. The request buttons are part of `actions`. | yes |
| `seerrTags` | Seerr's genre and keyword chips. | yes |
| `streaming` | Where the title streams. | yes |
| `seerrCollection` | The collection Seerr says the title belongs to. | yes |
| `seerrRows` | Seerr's recommendations and similar titles. | yes |

A theme never hides content. The app adds every block a tree leaves out, apart from `backdrop` and `poster`, at the end of the top column. The user's own section switches still hide sections as before.

The details tree lays out movies, shows, seasons, episodes, collections, music videos and other videos (`Video`), from the library or from Seerr. It also lays out an item whose type isn't known yet, such as a page opened by id before the item loads, so the page doesn't change style once it arrives. A Seerr collection opens as a collection, with its titles in `collection` and a request button in `actions`. People use the `person` screen. Anything else, such as an album, an artist or a playlist, opens in the user's own details style.

`scrim` on a `backdrop` block sets how it darkens the art: `flat` (the default on details), `bottom` (darkest at the bottom, clear at the top), `start` (darkest on the start side, the left in left to right languages) or `none`. On details it's drawn in `colors.scrim`, as strong as the user's Details Background Blur makes it.

`position` on a `backdrop` block picks which part of the art stays in view when it's cropped to fill its space. It takes the `align` values, and the default is `center`. `top` keeps the top of the art, for example, and `end` keeps its end side.

### Person blocks

`screens.person` lays out a person's page, for someone in the library or from Seerr. Without a person tree, people open in the user's own details style.

| Block | What it is | Takes focus |
|---|---|---|
| `backdrop` | A backdrop for the page: the person's own, or one picked from their titles' backdrops when they have none. Takes `scrim` and `position`, as on details. | no |
| `poster` | Their photo. | no |
| `title` | Their name. | no |
| `info` | Birth and death dates, age and birthplace. | no |
| `overview` | The biography. On a TV it opens up when it's long. | when it's long |
| `actions` | Favorite, Display and their links. Someone who's only in Seerr gets the row without Favorite. | yes |
| `filmography` | Their titles in the library, a row for each kind. | yes |
| `appearances` | The titles Seerr lists them acting in. | yes |
| `crew` | The titles Seerr lists them working on behind the camera. | yes |

No block is required. As on details, the app adds every block a tree leaves out, apart from `backdrop` and `poster`, at the end of the top column, and a block with nothing to show is skipped.

### Media bar blocks

`screens.mediaBar` lays out one slide of Home's media bar. The bar is a fixed box that doesn't scroll, so its tree starts with an `overlay` instead of a column. That overlay's `height` is the bar's height as a share of the screen. Without one, the bar is as tall as the Moonfin style makes it. With Peek Home Rows on, the first row's top half lies over the bottom of the bar, whatever its height, and the blocks keep above it.

```json
"mediaBar": {
  "tv": {
    "type": "overlay", "height": 0.8, "gap": "large",
    "children": [
      { "block": "backdrop", "scrim": "start" },
      { "type": "column", "align": "start", "gap": "small", "children": ["logo", "info", "overview", "buttons"] },
      { "block": "dots", "style": "bars", "align": "bottomStart" },
      { "block": "arrows", "style": "pair", "align": "bottomEnd" }
    ]
  }
}
```

| Block | What it is | Options |
|---|---|---|
| `backdrop` | The slide's art, and its trailer. Right under the top overlay it covers the whole bar, in a nested overlay it fills that overlay, and anywhere else it's a 16:9 picture. Left out, it covers the whole bar behind the tree. A trailer only plays while the art covers the whole bar. | `scrim`, default `none`. `image` and `position`. |
| `logo` | The logo, or the title when there's none. Required. | |
| `release` | The new release label, such as a new season. | |
| `info` | Year, age rating, runtime and genres. | |
| `ratings` | Community, critic and extra ratings, as the user's media bar ratings settings pick them. | |
| `overview` | The plot, 2 lines on phones and 3 elsewhere. | |
| `buttons` | Info, Play and Favorite in the theme's button colors. A title from outside the library only gets Info. | |
| `dots` | One mark per slide. | `style`: `dots` (default) or `bars` |
| `arrows` | Previous and next, for a mouse. | `style`: `edges` (default), one at each side of the space they get, or `pair`, side by side where the tree puts them |

- Only `logo` is required, and nothing a tree leaves out comes back, apart from `arrows`. Left out, they sit at the bar's edges on a TV or a computer, since a mouse has no other way to turn a slide. Phones and tablets swipe and never show them.
- The bar is one focus stop on a TV. Without `buttons`, Left and Right turn the slides, OK opens the title and a long press of OK plays it. With `buttons`, Left and Right move across them first and then on to the next or the previous slide. Up and Down leave the bar as they always have.
- While a trailer plays, every block but the backdrop and the arrows fades out, and so does any `card` surface.
- The backdrop's scrim is drawn in the user's Media Bar Overlay Color, at their Media Bar Overlay Opacity.
- `image` on the backdrop picks the art: `backdrop` (the default), `thumb`, the title's landscape thumbnail, or `banner`, the wide banner art, which suits a short bar. A slide that lacks the art it asks for uses its backdrop, or its thumb without one, and the bar leaves out a title that has neither. Titles from outside the library have no thumb or banner, so they keep their backdrop.
- `position` on the backdrop works as on details.
- The app keeps the bar's content clear of its sidebar, its toolbars and a peeking row, and keeps the slide timing, swipes and transitions its own.
- The bar doesn't grow to fit its tree. A column too tall for its room shrinks to fit, and anything else that runs past the bottom is cut off, so a short bar, or one with Peek Home Rows on, takes fewer blocks. A nested overlay is as tall as its tallest child, as everywhere, so one that holds the backdrop beside a column needs its own `height`.
- While the user takes the theme's layout, a tree draws in place of whatever Media Bar Style they picked, unless it's Off.

#### Looks

`look` on the media bar's top overlay draws the tree the way one of the app's own bars draws: `moonfin`, `makd`, `aya` or `banner`. A tree without it draws as described above.

```json
"mediaBar": {
  "global": {
    "type": "overlay", "look": "makd",
    "children": [
      "backdrop",
      { "type": "column", "align": "bottomStart", "children": ["logo", "release", "info", "overview", "buttons"] },
      { "block": "dots", "align": "bottomEnd" },
      "arrows"
    ]
  }
}
```

- Each block draws with that bar's own parts, and the space between neighbors is that bar's, so `gap` and the card's padding don't apply inside a look bar. A block the bar doesn't have, such as `buttons` under `aya`, draws as it does without a look.
- The look places each layer of the top overlay where its bar puts that part. Under `moonfin`, a column at `topStart` lands where Moonfin's logo sits, a `card` column at `bottom` is Moonfin's info box and `dots` at `bottom` are its pill. A layer somewhere the bar puts nothing keeps that bar's margins.
- `backdrop` draws the way its bar draws the art: Moonfin's fade at the bottom, MakD's slow zoom and wash, Aya's art inside its frame, and Banner's banner whole over a blurred copy, with the shade under its text.
- `dots` draws its bar's own slide marks: MakD's and Banner's dots and Aya's bars. A `style` of the other kind, `bars` under `makd` or `banner` or `dots` under `aya`, draws the tree's own dots or bars in their place.
- `aya` and `banner` draw their frame around the whole bar, with its focus ring, and Aya's frame grows a little on focus when the user's card focus expansion is on.
- Under `banner` the logo is left out while the slide shows its banner, which carries the title. Under `makd`, `info` adds the genres on a line of their own, and leads with the scores unless the tree places `ratings` itself.
- Home treats a look bar like its own bar: how tall it is, whether the first row peeks into it, and whether trailers play. `height` on the top overlay still sets the bar's height.
- The theme editor's Start from list writes each of the four bars as a tree with its look, which a theme can then change.

### Rules

Validators refuse a tree, and apps ignore it and keep the screen's normal style, when:

- the top node isn't the one the screen starts with (`column` on details and person, `overlay` in the media bar)
- a block isn't one the screen has, or it's placed more than once
- a screen's required block is missing (`actions` on details, `logo` in the media bar, none on person)
- a container has no children or more than 24, or a node has both `block` and `type`
- the tree is nested deeper than 6 levels or has more than 64 nodes
- a rail is inside another rail
- an overlay holds more than one child that can take focus
- an option has the wrong type or is out of range, or belongs to another container or block
- `look` is anywhere but the media bar's top overlay, or isn't `moonfin`, `makd`, `aya` or `banner`

Unknown screens and scopes pass, so a newer app can add them. A block id an app doesn't know makes that app ignore the tree, so a new block needs a newer app.

Like `layout`, a theme's trees apply only after the user picks the theme and says yes. The app keeps that answer on the device in two switches and never syncs them, since only apps that read trees know what they mean:

- **Screens** covers the details and person trees. The details settings offer it while the theme has either one.
- **Media bar** covers the media bar tree. The media bar settings offer it while the theme has one.

Yes turns on the switch for each kind of tree the theme has. "Restore my previous layout" puts both switches back the way they were before the theme's layout applied.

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

Errors stay errors: wrong types, bad colors, out-of-range numbers, unknown values for known layout keys, trees that break a rule in Screens, reserved or malformed ids, script tags, and oversized files.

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
- `screens`
- `geometry` (card or navSurface)
- `fonts` (fontFamily or bodyFontFamily)

`swatch.focus` is `borders.focusBorder.color`. The theme's own `author` field, if it has one, is copied into the entry. That field is optional, at most 80 characters, and has the same script-tag rule as `displayName`.

## Fixtures

`fixtures/good/*.theme.json` must pass every validator and load in every client. `fixtures/bad/<name>.theme.json` must fail, and `fixtures/bad/<name>.expect.json` (`{ "field": "colors.accent" }`) names the field the error is about. `fixtures/warn/*.theme.json` must pass with at least one warning. Each repo keeps a pinned copy of `fixtures/`, refreshed by `scripts/sync-fixtures.sh` in the Themes repo.

`fixtures/good/fixture_<id>.theme.json` for each reserved id is `builtin/<id>.theme.json` with the id `fixture_<id>`, and `scripts/test-fixtures.mjs` checks the two stay equal.
