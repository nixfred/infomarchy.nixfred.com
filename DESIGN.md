---
name: infomarchy.io
description: The bill. A gig poster in the Infomarchy dashboard's own colours, navy-black ground with teal-slate glass, then the poster's small print.
colors:
  stock: "#0b1520"
  stock-raised: "#0f1c28"
  code-bg: "#08111a"
  glass: "rgba(22, 44, 56, 0.62)"
  glass-solid: "#142a36"
  glass-line: "#2a4757"
  ink: "#d6dde3"
  ink-soft: "#b9c4ce"
  muted: "#8a9aa8"
  seafoam: "#9fd0cc"
  seafoam-hover: "#b8dfdb"
  khaki: "#c4bc84"
  steel-blue: "#5aa6d6"
  slate-cyan: "#6f98a8"
  sage: "#8c9a6a"
typography:
  display:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "clamp(3.4rem, 1.4rem + 8vw, 6rem)"
    fontWeight: 800
    lineHeight: 0.92
    letterSpacing: "-0.035em"
  heading:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "clamp(2rem, 1.3rem + 2.8vw, 3.5rem)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.03em"
  body:
    fontFamily: "Schibsted Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.6
  code:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: 1.7
rounded:
  button: "6px"
  poster: "0"
spacing:
  section: "clamp(4rem, 2.8rem + 4vw, 7rem)"
  wrap: "min(1240px, 100% - 3rem)"
  tap: "44px"
components:
  button:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.stock}"
    rounded: "{rounded.button}"
    height: "44px"
  button-hover:
    backgroundColor: "{colors.seafoam}"
  copy:
    backgroundColor: "{colors.seafoam}"
    textColor: "{colors.stock}"
  snipe:
    backgroundColor: "{colors.khaki}"
    textColor: "{colors.stock}"
---

# Design System: infomarchy.io

<!-- Impeccable v4.13.1, direction roll seed:625232139896ac49 (degraded: no challengers, telemetry off), candidate 7 of 7 built. Written 2026-12-08 by Website Builder Bot. -->

## Overview

**Creative North Star: "The bill."** Infomarchy puts every agent on your machine on one surface at once, the way a gig poster puts every act of the night on one sheet. The hero is that poster, seen once: the name, the lineup of agents it detects (each with the dot that pulses while it thinks), a paper snipe pasted across it announcing the contest result, and the admission box with the three install commands. Everything below is the poster's small print, set in the same two inks.

Direction candidates considered (ordered by resonance, roll assigned 7):
1. The desk itself: glass agent cards over the neon wallpaper (the product's literal look; the rut).
2. A unixporn rice post: neofetch block, tiling gaps, swatches.
3. Broadcast control room multiviewer: monitor wall, tally lights.
4. Scene .nfo release file: CP437 box drawing, greetz.
5. Motorsport live timing tower: P7, gaps, sector colours.
6. Hotel information desk: pigeonhole key rack, brass bell.
7. **Gig poster bill (built).** Replaced an award-certificate candidate before the roll: a certificate cannot carry the product once the contest is old news.

Distinct from Fred's other Impeccable sites: buildlarry.com (airport departures board), how.nixfred.com (night field guide), blip.technology (night airmail).

**Key characteristics:**
- One object: the poster frame with four registration marks, a teal-slate glass panel with a thin cool border and a subtle backdrop blur. Nothing else on the page is framed like it.
- Palette (Fred, Dec 8, 2026: "I dont like the pink....use the colors from the screen shot."): taken from the Infomarchy dashboard laid over the rainy night city. The earlier warm black and fluorescent pink inks are gone.
- One khaki flood: the contest results band directly under the poster, and the snipe.
- Sharp corners on the poster and the admission box; 6px only on buttons.

## Colors
Contrast ratios are against the navy ground #0b1520 / the glass blend #12232f.
- **Ground** #0b1520, **second step** #0f1c28, **code** #08111a.
- **Glass** rgba(22, 44, 56, 0.62) (solid fallback #142a36), border #2a4757.
- **Ink** #d6dde3 (13.4 / 11.7:1), **ink soft** #b9c4ce, **muted** #8a9aa8 (6.4 / 5.6:1).
- **Seafoam** #9fd0cc (10.8 / 9.5:1): the main accent. Tagline, links, Copy, focus rings, selection, quote marks. Hover #b8dfdb.
- **Khaki** #c4bc84 (9.5:1 on ground; navy text on khaki 9.5:1): the contest band and the snipe, with navy text.
- **Steel blue** #5aa6d6 (6.9:1), **slate cyan** #6f98a8 (lifted from #4f7a8c, which was only 3.9:1) and **sage** #8c9a6a (6.1:1): the agent dots and feature dots only. Steel blue #3d6e9a is kept out of text (3.4:1).

### Named rules
- **Dashboard colours only.** Navy ground, teal-slate glass, seafoam, khaki, steel, slate, sage. No pink.
- **One khaki flood.** Only the results band and the snipe are solid khaki.
- **No side stripes.** Never a one-sided border or bar on any box, the results band included (the old banner's left stripe was called "vibe coded"). Full borders, rules across the full width, or floods only.

## Typography
- Display and headings: Bricolage Grotesque 800 (500 to 700 for the tagline, lineup rows and quotes), tracking -0.035em to -0.012em, max 6rem.
- Body: Schibsted Grotesk 400, 17px, 1.6, measures under 62ch. A newspaper grotesk for the small print.
- Mono: JetBrains Mono 500, only for the install commands.
- All three self-hosted, latin subsets, SIL OFL (src/public/fonts/LICENSES.txt).

## Layout
- 1240px wrap. Poster: title block left, lineup right, snipe across, admission box full width (copy left, terminal right).
- Sections: stacked heading and lead, then content. Features in CSS columns with a full-width rule above each entry; quotes in CSS columns; credits as a lead row for the maintainer then a three-column ruled list.
- Under 960px the poster stacks: title, snipe, admission, then the lineup. Under 640px features switch to their short text.

## Elevation and depth
Flat print. The snipe and the demo screenshot carry one soft offset shadow each. No glows.

## Components
- **Poster frame:** glass panel, 1px #2a4757 border, four crosshair registration marks, backdrop blur 14px. The page behind it carries two soft steel and slate radial glows so the glass reads.
- **Lineup:** three rows of agent names, largest first, from the README's provider list. Four dots pulse (staggered, 2.4s, expo ease); idle agents get a hollow dot. This is the page's one authored motion; static with reduced motion.
- **Snipe:** khaki strip with navy text, rotated -2.2deg across the poster, bleeding past the frame, linking to #win.
- **Admission box:** "Install in three commands", note, GitHub button, and a terminal panel with a Copy bar. Copy turns to "Copied", or selects the text and says "Press Ctrl+C" if the clipboard refuses. Long commands wrap with a hanging indent.
- **Results band:** khaki flood, navy type: headline, the exact results sentence, the source links.

## Do's and Don'ts
- Do take every claim from the plugin README, GitHub at build time, or the official contest results.
- Do label the demo image as demo data.
- Don't add eyebrows or kickers above headings.
- Don't box features, quotes or people.
- Don't use mono outside the install commands.
- Don't put a stripe on one side of anything.
