# Baakenhafenbrücke web viewer

## Goal
Lets anyone inspect the reconstructed bridge without BIM software: orbit it, switch parts on and off, click a part to see where its geometry came from and how far to trust it. Calm, technical, light; the model is the main thing on screen.

Built on CesiumJS (`lib/`), with the same scene, view buttons and look as the Astra page so the two can be compared directly.

## Design tokens
All in `src/tokens.css`. None is set from code; `scene.js` reads `--sky`, `--pick`, `--high`, `--medium`, `--low`.

| token | value | role |
|---|---|---|
| Colors `--sky` | #dce9f0 | behind the 3D scene |
| `--bg` / `--panel` / `--strip` | #e4edf0 / #fff / #f6f9f9 | page / header, sidebar, cards / view-button row |
| `--ink` / `--ink-soft` | #173b45 / #536f78 | text / labels and help |
| `--edge` / `--hover` | #c5d5d8 / #eaf4f3 | borders / zoom button hover |
| `--accent` / `--accent-ink` | #10635f / #fff | active view, focus, links |
| `--pick` | #e2631f | selected part |
| `--high` `--medium` `--low` | #2f9d6b #e0a02a #d0483f | confidence colours, legend and model |
| Type `--fs-title` `--fs-zoom` `--fs-body` `--fs-small` | 21-30 / 20 / 14 / 12.5 px | title / zoom buttons / controls / help |
| Spacing `--sp-1..4` | 4 / 8 / 14 / 20 px | gaps and padding |
| Radii `--radius` | 8 px | buttons, cards |
| Motion `--dur-fast` | 140 ms | hover |

## Layout
### 1. Header
Title and one-line description.
### 2. View row
Bridge, HafenCity, North up, Side, Waterline, Underside, Railing, Roadway, Lookout: Astra's names and cameras (`VIEWS` in `scene.js`). On the right: City and Water switches, both on by default. If one fails to load its switch is disabled and says so. After them the Download BIM (IFC) button (`.download`), which is left out of the offline single file.
### 3. Sidebar
- **Parts**: one checkbox per part group with element count; Show all parts.
- **Colour by**: material or confidence, with legend in confidence mode.
- **Cut**: slider that removes the bridge south of a station. City and water stay whole.
- **Help and sources**.
### 4. Stage
Cesium canvas on `.stage-view`. Drag to orbit, Shift- or right-drag to pan, wheel or pinch to zoom, click to select. States: loading, error.
- **View label** top left: view name and distance. **Zoom buttons** top right: in, out, reset.
### 5. Property card
Bottom right of the stage. Hidden until a part is selected. Name, IFC class, material, source, confidence, expected accuracy, note; Hide part and Close buttons.
Below 760 px the sidebar moves under the stage.
### 6. Page switcher (website only)
`scripts/build_site.py` adds the dark strip with Astra, Claude and Compare above the header. Its tokens are in `site/nav.css`.

## Motion
- **M1** Button hover: `--dur-fast`. Views change at once, as on the Astra page.
