# How this was built

This project was made in a single Claude Code session (Claude Sonnet 5.5) with me steering. This page says what that
actually involved, so it isn't oversold.

## Two phases

**Phase 1, the build.** One agent, no subagents. The four skills in `.claude/skills/` were read as reference and followed
by hand, not invoked through the Skill tool. Most of the code, tests and the level spec came from this phase.

**Phase 2, the audit.** After the push I ran the four skills through the Skill tool and used each as a checklist against the
repo, and spawned one reviewer subagent to fact-check the findings against the paper. Results:

- Data file vs `visium-data-prep`: matches the format (2,500 unique spots, 16 genes, `expr` length matches, values 0..1).
- Code vs `visium-web-builder`: Canvas renderer, spatial-hash hit testing, DOM-free engine, synthetic fallback, locked
  "Compare with Real Paper" button all present. The skill's "Intervention Deck" was deliberately dropped because the paper
  does not support a therapy mechanic.
- Level vs `cancer-game-designer`: loop matches, tooltips under 20 words. One deviation: findings unlock per objective, not
  only after the whole level is won.
- Spec vs `cancer-paper-decoder`: same shape, with `objectives` in place of the skill's win/fail `mechanics`.
- **The reviewer subagent failed.** Its fetch of nature.com was blocked and it stopped without checking anything. I then did
  the check myself against the PMC full text (first ~100k of ~168k characters, read through a summarizing fetch, so it is
  not a line-by-line read). Result: most claims held, and five were worded too strongly and were softened: the pathologist
  agreement (the paper gives no score), how spot proportions were estimated, the per-cohort co-localization claim, the
  LAM2 T-cell types, and the takeaway line "cells that signal to each other live next to each other".

The skills are still just Markdown. Nothing in the repo executes them.

## The skills

| Skill | What it contributed | Used? |
|---|---|---|
| `cancer-paper-decoder` | The shape of the level spec JSON (niches, genes, objectives, takeaway) | Yes, as a template |
| `cancer-game-designer` | The loop: scan with a gene lens, guess, get a clue, unlock a finding | Yes, loosely |
| `visium-web-builder` | Stack choice (React, TypeScript, Tailwind, Canvas) and the hex-grid rendering approach | Yes |
| `visium-data-prep` | The positional `expr` array format for the data file | Yes, for the format only. Real data prep has not been run |

The skill files in this repo are lightly edited copies. Their examples originally described a "macrophage barrier"
level that the paper does not support (see below), so I replaced those examples. The originals are untouched in the
Claude Project they came from.

## Tools the agent used

- **WebSearch / WebFetch** to read the paper and check what it reports.
- **A Claude Project** holding the skills and design notes as docs.
- **Artifact publishing** for the playable build.
- **AskUserQuestion** to settle two design choices (which findings to teach; synthetic vs real data).
- **Scripts**: `tsx` for the engine tests, a Playwright script to play through the UI, `esbuild` plus Tailwind's JS API
  for a single-file build.

## Code layout as architecture

- `src/engine/` is pure TypeScript with no DOM. All game rules (tagging, overlap lenses, spoiler-safe reveals) live here and
  are covered by `tests/engine.test.ts`.
- `src/components/` is rendering and input only. The canvas uses a spatial hash for hit-testing, so hover and click stay
  fast on 2,500 spots.
- The level itself is data: `levels/wu-2021-immune-neighbors-spec.json`. Changing objectives or finding text does not
  touch code.

## How it was checked

1. 15 engine tests: data integrity, determinism, that each puzzle needs two genes (a single gene is never enough),
   that wrong-tag clues stay under 20 words, and that earning one finding does not reveal another's answer.
2. A scripted browser playthrough, checking for console errors and frame rate (about 60 fps).
3. Me playing it. That found the problems the tests had not (below).

## What went wrong

- **An invented mechanic.** The first version had players "unblock" T cells hidden behind a PD-L1 macrophage belt using
  checkpoint blockade. That sounds plausible but is not a finding in the paper. You pointed out you were not learning
  anything from the paper, and the level was rebuilt around findings that could be traced to the text. The agent had
  followed a skill example without checking it against the source.
- **Layout shift.** A text change in the bottom dock resized the canvas by 16 px and moved every spot, so clicks missed.
  Fixed with fixed-height cards.
- **Spoilers.** Earning objective 1 briefly outlined the answers to objectives 3 and 4. Fixed with a display-as parent niche.
- **Unwinnable balance** in an early version, and **two genes sharing one colour ramp**. Both fixed.

## Still unchecked

- Finding texts were checked once, against a partial machine-summarized read of the paper. Read them against the full text before relying on them.
- Marker genes were picked for gameplay, not taken from the paper's signatures.
- The synthetic tissue has not been compared with the real Visium sections.
