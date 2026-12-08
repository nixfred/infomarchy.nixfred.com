---
name: infomarchy.io
description: The bill. A screenprinted gig poster on black stock, two inks, then the poster's small print.
colors:
  stock: "#0c0b0a"
  stock-raised: "#15130f"
  code-bg: "#080706"
  ink: "#f2ece0"
  ink-soft: "#c9c1b2"
  muted: "#a39b8d"
  fluo: "#ff4f86"
  fluo-hover: "#ff73a0"
  rule: "rgba(242, 236, 224, 0.14)"
  rule-strong: "rgba(242, 236, 224, 0.42)"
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
    backgroundColor: "{colors.fluo}"
  copy:
    backgroundColor: "{colors.fluo}"
    textColor: "{colors.stock}"
  snipe:
    backgroundColor: "{colors.ink}"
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
- One object: the poster frame with four registration marks. Nothing else on the page is framed like it.
- Two inks on warm black stock: paper white and fluorescent pink. No third hue.
- One pink flood: the contest results band directly under the poster.
- Sharp corners on the poster and the admission box; 6px only on buttons.

## Colors
- **Stock** #0c0b0a ground, **raised stock** #15130f for the admission box, **code** #080706.
- **Ink** #f2ece0 (16.7:1 on stock), **ink soft** #c9c1b2 (11:1), **muted** #a39b8d (7.1:1).
- **Fluo pink** #ff4f86 (6.3:1 on stock, and stock on pink is 6.3:1): the tagline, links, the agent dots, Copy, and the results flood.

### Named rules
- **Two inks.** Paper white and fluo pink on black. A new colour needs a reason from the product.
- **One flood.** Only the results band is solid pink. The snipe is paper white.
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
- **Poster frame:** 1px ink rule, four crosshair registration marks, a faint pink radial in the top right.
- **Lineup:** three rows of agent names, largest first, from the README's provider list. Four dots pulse (staggered, 2.4s, expo ease); idle agents get a hollow dot. This is the page's one authored motion; static with reduced motion.
- **Snipe:** paper-white strip rotated -2.2deg across the poster, bleeding past the frame, linking to #win.
- **Admission box:** "Install in three commands", note, GitHub button, and a terminal panel with a Copy bar. Copy turns to "Copied", or selects the text and says "Press Ctrl+C" if the clipboard refuses. Long commands wrap with a hanging indent.
- **Results band:** pink flood, black type: headline, the exact results sentence, the source links.

## Do's and Don'ts
- Do take every claim from the plugin README, GitHub at build time, or the official contest results.
- Do label the demo image as demo data.
- Don't add eyebrows or kickers above headings.
- Don't box features, quotes or people.
- Don't use mono outside the install commands.
- Don't put a stripe on one side of anything.
