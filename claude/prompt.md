# Baakenhafenbrücke web viewer

## Goal
Lets anyone inspect the reconstructed bridge without BIM software: orbit it, switch parts on and off, click a part to see where its geometry came from and how far to trust it. Calm, technical, light; the model is the main thing on screen.

## Design tokens
All in `src/tokens.css`.

| token | value | role |
|---|---|---|
| Colors `--bg` | #e3e9ee | sky behind the model (also read by the 3D scene) |
| `--panel` | #ffffff | header, sidebar, property card |
| `--ink` / `--ink-soft` | #1c252c / #55636e | text / labels and help |
| `--edge` | #cdd6dd | borders |
| `--accent` / `--accent-ink` | #a83a16 / #ffffff | selected part, active button, focus |
| `--high` `--medium` `--low` | #2f7d5b #c98a1b #b5403a | confidence colours, legend and model |
| Type `--fs-title` `--fs-body` `--fs-small` | 18 / 14 / 12.5 px | title / controls / help |
| Spacing `--sp-1..4` | 4 / 8 / 14 / 20 px | gaps and padding |
| Radii `--radius` | 6 px | buttons, card |
| Motion `--dur-fast` | 140 ms | hover |

No tokens are set from code.

## Layout
### 1. Header
Title, one-line description, view buttons (Overview, Side, Underside, Pier, Steps, Top). Active view uses `--accent`.
### 2. Sidebar
- **Parts**: one checkbox per part group with element count.
- **Colour by**: material or confidence, with legend in confidence mode.
- **Cut**: slider that removes everything south of a station.
- **Display**: edges, city, water. City and water are on by default, load after the bridge and are the Astra scene (`city.glb`, `water.glb`); if one fails to load its switch is disabled and says so. The cut applies to the bridge only.
- **Help and data source**: mouse help, then the credits for city, map and Hamburg data.
### 3. Stage
3D canvas. Drag to orbit, right-drag to pan, wheel to zoom, click to select. States: loading, error.
### 4. Property card
Bottom right of the stage. Hidden until a part is selected. Name, IFC class, material, source, confidence, expected accuracy, note; Hide part and Close buttons.
Below 760 px the sidebar moves under the stage.

### 5. Page switcher (website only)
`scripts/build_site.py` adds the dark strip with Astra, Claude and Compare above the header. Its tokens are in `site/nav.css`.

## Motion
- **M1** Camera moves to a chosen view: view button, 700 ms ease-in-out (`FLY_MS` in `scene.js`); jumps on reduced motion.
- **M2** Button hover: `--dur-fast`.
