# How this was built

This project was made in a single Claude Code session (Claude Sonnet 5.5) with me steering. This page says what that
actually involved, so it isn't oversold.

## What was not used

- **No subagents.** One agent did all the work. Nothing was fanned out or run in parallel.
- **The skills were not a pipeline.** The four skills in `.claude/skills/` are Markdown instructions. They were read as
  reference and followed by hand. No script in this repo calls them, and nothing runs them automatically.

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

- Finding texts are paraphrased from the paper by the agent and should be read against it before being relied on.
- Marker genes were picked for gameplay, not taken from the paper's signatures.
- The synthetic tissue has not been compared with the real Visium sections.
