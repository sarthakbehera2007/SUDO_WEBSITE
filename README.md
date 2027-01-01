# SUDO Campus Files

SUIIT's Cyber Security Society portal. The boot interface links to Normal, Terminal and Game.

## Preview

Requires Node.js 20.19+ or 22.12+. From the repository root:

```sh
npm ci
npm run dev
```

Open the URL printed by Vite and choose **Game**, or append `#game` to the URL. To serve the production build, run `npm run build` and `npm run preview`. The build output is `dist/`.

## Normal Mode

Choose **Normal** after boot or append `#normal` to the preview URL. The society copy is in `normal/club.json`. Add confirmed details under `events.next`, `events.past`, `projects`, `achievements`, `team`, `gallery` or `contact`. The society page hides empty listings. The demo join form clears the inputs without storing or sending them. The theme preference stays in the browser.

## Terminal Mode

Choose Terminal after the boot sequence. The guest desktop has an Apps menu, desktop icons, a local Files app and an offline Browser. A double click launches desktop icons. On touchscreens, tap an icon once. The mobile dock keeps the current window full-screen. Press **Ctrl+Alt+T** to open Terminal and **Esc** to close menus. Right-click an empty area of the desktop for wallpaper and refresh controls.

Window title bars drag and the lower-right handle resizes. Use the title-bar controls to minimise, maximise, restore, or close. Press **Tab** to complete commands or paths, **Up/Down** to recall history, and **Ctrl+L** to clear when the browser passes the shortcut through. The Clear button is also available. `gui` opens Normal Mode. `exit` closes the terminal window.

All society copy is in `terminal/club.json`. Unconfirmed details are labeled as placeholders. The terminal has a fixed command list and read-only virtual files. The Browser opens only local SUDO pages. No shell, password prompt, or external page fetch is used.

## Campus walkthrough

- WASD or arrow keys move. Click the viewport to capture the mouse and look around. Esc releases the mouse. Drag-to-look is available if capture is unavailable.
- On touchscreens, hold the directional controls to move and drag the scene to look.
- Press 1, 2 or 3 to jump to a floor and M to toggle the map. Both stairwells connect all three floors.
- In Chapter 1, press E near a highlighted object to inspect it. Press P for your phone, B for Evidence Bag and H for hints. Collect the map at the security desk, then follow the Admin Office marker.
- Save data stays in the browser. Clear the `sudo-campus-files-progress-v1` local storage entry to reset the chapter.
- Browsers without WebGL can complete the same chapter with location buttons in Map Walkthrough. Chapter 2 starts at the kiosk after approval and implementation.
- Graphics starts in Balanced mode. Cinematic adds soft shadows, a local planar floor reflection, dust, translucent light shafts, color grading, and a light temporal trail during camera motion. Reduced-motion settings suppress character idle movement and camera trails. The procedural HDR environment, instancing and PBR materials are available in both modes.

## Edit the campus

All architectural measurements and placements are in `game/layout.json`. Coordinates are in metres. Front follows positive Z. Each room rectangle is `[minX, minZ, maxX, maxZ]`, with a corridor-facing `door` side. Optional `doorAt` and `doorWidth` set its position along that wall and its clear width. Exterior wall segments, windows, room walls, stairs, roof, the map and collisions are generated from the layout.

| Area | Implemented interpretation |
| --- | --- |
| Ground | Separate gates with reception and kiosk, front offices, rear labs and faculty, and two gardens. |
| First | Server Room over Director's Office, Labs 02 and 03 over Lab 01, and five classrooms. Network Lab and Main Library share the wing above Electronics. CCTV Room sits off the main corridor. |
| Second | Exam Cell, classrooms, library over Seminar Hall, computer lab over Labs 02 and 03, and Placement Cell over Physics Lab. The ground placement office is below Physics Lab. |

The 64 × 34 m footprint, stair runs, window rhythm and unspecified room positions are approximate. The reference photos guide the cream and terracotta facade, courtyards and open galleries. The model uses original geometry and simple materials.

Run `npm test` to check campus routes and collision, the three physical clue targets, decoder input, location validation and restoring saved progress. The CCTV console currently displays a fictional camera directory. Footage review belongs to Chapter 5.
