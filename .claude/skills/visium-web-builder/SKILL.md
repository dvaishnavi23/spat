---
name: visium-web-builder
description: Builds the web-based spatial transcriptomics game using React, TypeScript, Tailwind CSS, and HTML5 Canvas for 60fps rendering of 10x Visium hexagonal grids. Use when writing frontend components, canvas renderers, or game state logic.
---

# Web Game Architecture & Rendering Standards

Build the frontend inside a clean **React + TypeScript + Vite + Tailwind CSS** app.

## 1. Hexagonal Visium Canvas Renderer (`src/components/VisiumCanvas.tsx`)
- **Use HTML5 `<canvas>` (2D context)** rather than individual DOM `<div>` elements—rendering 4,000+ DOM nodes lags, whereas Canvas renders 4,000 Visium hex spots at 60fps.
- **Hex Offset Math:** 10x Visium spots sit on an offset grid where odd rows shift horizontally by half a spot spacing (`dx * 0.5`) and vertical spacing is `dx * Math.sqrt(3) / 2`.
- **Interactive Hit-Testing:** Use spatial hashing or nearest-neighbor distance math on `onMouseMove` and `onClick` so hovering over any spot shows real-time gene expression bars in `<1ms`.

## 2. Core UI Layout
- **Center Stage (75% viewport):** Interactive Visium tissue canvas with zoom/pan and animated signaling pulses between neighboring spots.
- **Left Dock (Gene Scanner):** Toggle switches for marker genes (e.g., `EPCAM`, `CD8A`, `CD274`) with color-blind-safe viridis/magma color ramps.
- **Bottom Dock (Intervention Deck):** Action cards/tools (e.g., *Biopsy Scan*, *Checkpoint Inhibitor*, *Place Immune Cell*) with turn/energy counters.
- **Top Bar:** Level objective progress bar and a **"Compare with Real Paper"** modal unlocked at level completion.

## 3. Code Quality Rules
- Keep simulation state (spot states, turn logic, win/loss checks) in a pure TypeScript module (`src/engine/simulation.ts`) completely decoupled from Canvas drawing code.
- Include a synthetic fallback generator (`src/data/mockVisiumCancer.ts`) that mimics a 2,500-spot tumor-margin Visium slice so the game is immediately playable even before downloading external `.h5ad` files.
