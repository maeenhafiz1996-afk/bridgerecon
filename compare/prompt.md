# Astra and Claude bridge comparison

## Goal
Shows two reconstructions of the Baakenhafenbrücke in the same place under one shared camera, and says plainly where they differ and which evidence supports which. For anyone judging the two models. Calm and factual; the two views dominate.

## Design tokens
All in `src/tokens.css`.

| token | value | role |
|---|---|---|
| Colors `--bg` `--panel` | #f3f6f7 / #fff | page / bars and table |
| `--ink` `--ink-soft` `--edge` | #16282f / #50656d / #cdd8db | text / labels / borders |
| `--astra` `--claude` | #a34e00 / #0b5f8a | each model's label and column heading |
| `--accent` | #16282f | active buttons |
| Type `--fs-title` `--fs-section` `--fs-body` `--fs-small` | 20 / 17 / 14 / 12.5 px | title / section headings / text / notes |
| Spacing `--sp-1..5` | 4 / 8 / 14 / 22 / 40 px | gaps |
| Radii `--radius` | 6 px | buttons, labels |
| Motion `--dur-fast` | 140 ms | hover |

Set from code: `--split` (swipe position, live value) on `.stage`.

## Layout
### 1. Header
Title and one-line description. On the website, `scripts/build_site.py` adds the page switcher (Astra, Claude, Compare) above it.
### 2. Controls
Compare mode (Side by side, Swipe, Blend), views (Overview, West side, South pier, Underside, Steps, Crossing, Roadway, Lookout, Top), City / Water / Match road heights.
### 3. Stage
Two Cesium panes with one camera; Astra left, Claude right. Swipe and Blend stack them and show a slider. States: loading, error.
### 4. Findings
Summary, how both models were instructed, three tables (position and shape, street and edge details, data), notes on how fair each check is, sources.
Below 760 px the two panes stack vertically.

## Motion
- **M1** Button hover, `--dur-fast`. The camera has no animation.
