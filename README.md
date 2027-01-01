# SUDO Campus Files

SUIIT's Cyber Security Society portal. The boot interface links to Normal, Terminal and Game.

## Preview

Requires Node.js 20.19+ or 22.12+. From the repository root:

```sh
npm ci
npm run dev
```

Open the URL printed by Vite and choose **Game**, or append `#game` to the URL. To serve the production build, run `npm run build` and `npm run preview`. The build output is `dist/`.

## Campus walkthrough

- WASD or arrow keys move. Click the viewport to capture the mouse and look around. Esc releases the mouse. Drag-to-look is available if capture is unavailable.
- On touchscreens, hold the directional controls to move and drag the scene to look.
- Press 1, 2 or 3 to jump to a floor and M to toggle the map. Both stairwells connect all three floors.
- The Game Mode release is the campus structure. Chapter puzzles and progression have their own approval stages.

## Edit the campus

All architectural measurements and placements are in `game/layout.json`. Coordinates are in metres. Front follows positive Z. Each room rectangle is `[minX, minZ, maxX, maxZ]`, with a corridor-facing `door` side. Optional `doorAt` and `doorWidth` set its position along that wall and its clear width. Exterior wall segments, windows, room walls, stairs, roof, the map and collisions are generated from the layout.

| Area | Implemented interpretation |
| --- | --- |
| Ground | Separate gates with reception and kiosk, front offices, rear labs and faculty, and two gardens. |
| First | Server Room over Director's Office, Labs 02 and 03 over Lab 01, and five classrooms. Network Lab and Main Library share the wing above Electronics. CCTV Room sits off the main corridor. |
| Second | Exam Cell, classrooms, library over Seminar Hall, computer lab over Labs 02 and 03, and Placement Cell over Physics Lab. The ground placement office is below Physics Lab. |

The 64 × 34 m footprint, stair runs, window rhythm and unspecified room positions are approximate. The reference photos guide the cream and terracotta facade, courtyards and open galleries. The model uses original geometry and simple materials.

Run `npm test` to check routes to every room, doors and gates in both directions, both stairwells, exterior wall collision and the floor openings.
