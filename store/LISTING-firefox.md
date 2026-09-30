# Firefox Add-ons (addons.mozilla.org) — listing copy

Submit at: https://addons.mozilla.org/developers/addon/submit/distribution
→ choose **"On this site"** → upload `dist/theme-hub-for-torn-<version>-firefox.xpi`.

When asked **"Do you use any of the following in your extension: code
generators, minifiers, transpilers, template engines, other tools?"** — answer
**No**. Every line of shipped code is hand-written, readable JS and CSS. Three
files are *generated data*, not code: the two CSS colour files and
`src/logos.js` (logo images as data: URIs). The reviewer notes below say so,
and the generators are in the public repo, so answering "Yes" and linking it is
also fine if the form insists.

---

## Name
Theme Hub for Torn

## Add-on URL (slug)
theme-hub-for-torn

## Summary  (≤ 250 chars — this is 129)
26 colour themes for torn.com — Midnight, Nord, Dracula, Solarized, Paper and
more. Switch instantly from the toolbar, no reload.

## Description

Give Torn a new look. Theme Hub for Torn re-colours torn.com with one of 26
hand-tuned palettes and lets you switch between them from the toolbar, with no
page reload.

**Themes**
- Dark: Midnight, Obsidian, Nord, Dracula, Tokyo Night, Catppuccin Mocha,
  Rosé Pine, Gruvbox, Monokai, Solarized Dark, Synthwave 84, Cyberpunk, Matrix,
  Forest, Ocean Deep, Crimson, Coffee, Plum, Soviet, Deep Red
- Light: Steel, Slate, Paper, Catppuccin Latte, Solarized Light, Mint
- 19 themes swap Torn's header logo for a matching TORN logo of their own.

**Built to stay readable**
- Every theme's text colours meet WCAG AA contrast (4.5:1) on every panel
  they are drawn on.
- A contrast guard catches text coloured by other scripts, TornTools included,
  or by Torn pages the themes don't know yet, and adjusts its shade so it
  stays readable. It keeps the colour's hue, so red stays red.
- Colours that carry meaning are left alone: money, energy/nerve/happy/life
  bars, status banners, errors and item rarity keep Torn's own colours.
- Jail, hospital and travel tints are kept by default so you can always tell
  your status at a glance (optional toggle to theme those too).

**Options**
- Hide Torn's decorative page backdrop
- Theme the chat panel (on/off)
- Fix hard-to-read text (on by default)
- Tone down page images for darker themes

**Safe and rule-friendly**
- Makes **no network requests** of any kind, and sends nothing anywhere.
- Only restyles the torn.com page you're actively viewing. It doesn't read
  other pages or touch game actions.
- Works alongside TornTools, and colours its panels to match your theme.
- Leaves the Torn wiki untouched (it has its own design).

Not affiliated with or endorsed by Torn.

## Categories
- Appearance
- Games & Entertainment (if a second category is offered)

## Tags
torn, theme, dark mode, dark theme, color scheme

## Support
- Support site / email: optional — or leave blank and point to the Torn forum
  thread in the description once posted.

## License
Your choice. MIT is the usual pick for open, reusable code; "All Rights
Reserved" keeps copying restricted. (You must pick one on the form.)

## Privacy policy
Paste the contents of `PRIVACY.md`.

## Screenshots  (from `store/screenshots/`)
1. `1-picker.png` — caption: "Pick from 26 themes in the toolbar popup"
2. `2-gallery.png` — caption: "Dark and light palettes, all contrast-checked"
3. Recommended: 1–2 real Torn screenshots you take yourself (e.g. the forums
   in Midnight and Paper). **Crop or blur your name, money, and other players'
   names** before uploading.

---

## Version notes for 1.5.0  (paste into "Release notes")

- 3 new themes: Soviet, Deep Red and Steel (light grey with blue accents)
- Custom TORN header logos for 19 themes
- Fixed: the selected option in Torn's radio buttons and checkboxes (e.g.
  faction "Give money / Add to balance") was invisible on every theme
- Fixed: "Also theme jail / hospital / travel screens" did nothing
- Fixed: a dark bar across the bottom of the page when chat theming was on
- New: contrast guard ("Fix hard-to-read text") keeps text readable,
  including text from TornTools and other scripts
- TornTools panels now follow the theme
- Every theme's text now meets WCAG AA contrast (4.5:1)

## Notes to reviewer  (paste into "Notes for Reviewers")

This extension only injects CSS into torn.com and sets a small `<style>` element
with CSS custom properties chosen by the user. There is no background script and
no network code; `content.js` only reads `storage.local` and writes attributes
plus that `<style>` element.

`src/contrast-guard.js` (option "Fix hard-to-read text", on by default) reads
the computed text and background colours of visible elements on the page being
viewed (`getComputedStyle`), and where text is under 4.5:1 contrast it sets an
inline `color` on that element. It reads colours only, never text content,
stores nothing and sends nothing; it restores every colour when the theme is
switched off.

`src/logos.js` holds the themes' header logos as `data:image/webp;base64`
URIs, produced by `tools/add_logo.py` (in the repository, not the package)
from the originals in `store/source/`. Data URIs are used so that nothing is
fetched and no `web_accessible_resources` are exposed.

`src/torn-vars.css` and `src/torn-rules.css` are plain, human-readable CSS
produced by a small Python script that maps grey colours in Torn's public
stylesheets onto the theme's palette. They contain no code, no `url()`s and no
remote references.

To test without a Torn account: install, open https://www.torn.com/ (the public
landing/login page is themed), and switch themes from the toolbar popup. A Torn account shows the full effect (sidebar, forums,
chat).
