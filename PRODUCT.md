# Product

<!-- impeccable:product-schema 1 -->

> Written 2026-12-08 by Website Builder Bot from Fred Nix's brief ("Now go do https://infomarchy.io/") plus the nixfred/infomarchy README, the current site copy and git history. No live interview was possible (subagent run); every fact below comes from the repo, the official contest results or the brief, and inferred items are marked (inferred).

## Platform

web

## Users
- Omarchy users (Arch linux plus Hyprland) who run several AI coding agents at once (Claude Code, Codex, Cursor, Grok, Ollama...) and lose track of which one is thinking, waiting on them, or burning their weekly limit. They live in terminals, judge a project by its install line and its honesty. (inferred from README "Why")
- Secondary: people arriving from the @omarchy contest announcement, X posts, and contributors. (inferred)

## Product Purpose
Infomarchy is an MIT licensed Omarchy plugin that turns the desktop wallpaper into a live, clickable information desk: every running AI agent, what it is doing, what it cost, and how the machine is holding up, drawn in the current Omarchy theme. The site's job: announce the contest win loudly and accurately, make the offer clear in one screen, hand over the three install commands, and credit the people who built it.

## Positioning
Not a bar widget and not another window: it is the wallpaper itself. Agents are detected straight from /proc with no agent-side hooks. Usage reuses Omarchy's own omarchy.agents cache, so no extra logins and no API keys. It has no colors of its own: it reads the active Omarchy theme.

## Operating Context
- Quickshell QML views on the background and overlay layers, a bun + TypeScript collector.
- Install: `sudo pacman -S --needed bun`, `omarchy plugin add https://github.com/nixfred/infomarchy.git --enable --yes`, `omarchy restart shell` (first time only).
- SUPER + I toggles the desk after the README shortcut setup.

## Capabilities and Constraints
- Live AI sessions (one card per agent, pulsing dot while thinking, click to jump to the terminal, tmux/Herdr/Boomux aware), usage and limits (5-hour and 7-day meters, 7-day token trend), 7-day activity heatmap, recent tasks, machine stats, Local AI (Ollama load/unload), FLEET (agents on other hosts over ssh, read-only), Hermes hosts, Operations intelligence (What Changed, Next Actions, Project Health), Web Mode (browser view of the desk over a trusted LAN, Tailscale or your own HTTPS).
- Requires Omarchy Quattro with third-party shell plugins, bun, iw, iproute2, ping.
- Fred Nix uses Omarchy; he did not build it. Infomarchy is by Fred Nix and Larry.

## Brand Commitments
- Part of nixfred.com. The nixfred hexagon logo is locked: byte copies from nixfredOS brand/, never edited, never the Larry smiley inside the hexagon.
- Voice: short, plain, direct sentences. No em dashes. "linux" lowercase in prose.
- Contest win (verified): Omarchy Plugin Contest #2, 100 plugins, 575 votes; Infomarchy ("Fred Nix & Larry") placed 7th with 17 votes, $650 prize; announced by @omarchy on Nov 27, 2026 (https://x.com/omarchy/status/2126403652361523630), results at https://contest.omarchy.org/. The banner must never wear a side accent stripe (criticized as "vibe coded").

## Evidence on Hand
- preview-1600.webp / preview-800.webp: the real plugin rendered in its built-in demo mode. Always labelled demo data.
- Nine verbatim, linked X quotes in src/content.ts. Never edited, never added to without a real post.
- Contributors from GitHub with write-ups cited to merged PRs.
- Stars, forks from the GitHub API at build time, never typed by hand.
- Absent: user counts, install counts, benchmarks. Never invent them.

## Product Principles
1. The win is the headline, stated exactly as the official results state it.
2. The install line is the call to action.
3. Every claim traces to the repo or the contest; every image says it is demo data.
4. Credit the builders by name, with links.

## Accessibility & Inclusion
WCAG 2.2 AA: 4.5:1 body contrast, 44px touch targets on phones, keyboard reachable copy control, reduced-motion respected.
