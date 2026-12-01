# Friendship Galaxy (PS 07)

An immersive 3D "Friendship Galaxy" built for the **Constellation** theme (PS 07). Every person is a star, every group is a constellation, and the whole network lives in a cinematic, interactive galaxy.

## Problem Statement Mapping

**PS 07 — Friendship Galaxy**
- **Add people in groups**: Add stars with name, group, closeness, met info, and memory note. Groups include School, College, Hometown, Work by default, and you can add custom groups.
- **Interactive network graph**: A 3D galaxy rendered with React Three Fiber/Three.js. Drag to orbit, scroll to zoom, click stars to focus, click background to reset.
- **Name each constellation**: Each group has an editable constellation name in the Constellation Manager.
- **Bonus - Zoom and pan**: Orbit/zoom/pan camera controls, focus transitions, reset view.
- **Bonus - Export as wallpaper**: Exports the live canvas as a PNG wallpaper with title overlay.

## Extra "Wow" Features

- Cinematic intro screen and camera drift before entering.
- Glowing instanced-feel star visuals with bloom, nebula clouds, and deep starfield.
- Constellation lines generated per group, with labels you can click to focus.
- Star detail panel with editable memory, closeness, met info, and group reassignment.
- Search stars, filter by constellation, toggle lines/labels.
- "Drop Moment" creates a shooting-star streak across the galaxy (PS 09-inspired bonus layer).
- Local persistence via Zustand `persist` (saved in browser storage).
- Export/import galaxy JSON for demo portability.
- Reduced-motion support (`prefers-reduced-motion`).

## Tech Stack

- React + TypeScript + Vite
- Three.js + @react-three/fiber + @react-three/drei
- @react-three/postprocessing (Bloom, Vignette, Noise)
- Framer Motion (UI transitions)
- Zustand (state + persistence)

## Run Locally

```bash
npm install
npm run dev
```

Build:

```bash
npm run build
npm run preview
```

## Controls

- **Drag**: orbit camera
- **Right-drag**: pan
- **Scroll**: zoom
- **Click star**: focus and open person panel
- **Click constellation label**: focus that constellation
- **Click empty space**: reset camera
- **Add Star**: create a person in a constellation
- **Constellations**: rename groups/constellation names, change colors, add/remove groups
- **Drop Moment**: launch a shooting-star moment
- **Export Wallpaper**: save a PNG snapshot

## Notes

- The app uses no external image assets for the core experience; visuals are generated with CSS/canvas/WebGL.
- Data is stored locally in the browser (`localStorage`) under `friendship-galaxy-v1`.
