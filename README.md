# Legendary Feet — Painter Pals Interactive 3D Art Kit Viewer

An interactive, browser-based **3D product experience** built for the **Painter Pals** student art/education app. The centerpiece is a photorealistic **GLB art kit box** (`ASSET.glb`) that users can tap to open, inspect, and explore—complete with latch animation, hinged lid motion, camera choreography, optional sound and haptics, and **extensible supply-click hooks** for a future app phase.

This repository delivers **Replit-ready**, production-oriented source code: React 19, React Three Fiber, Three.js, GSAP timelines, and a polished MUI overlay UI. It is designed so your app developer can embed the viewer or wire callbacks without rebuilding the scene graph.

---

## Table of Contents

- [Overview](#overview)
- [Feature Summary](#feature-summary)
- [Animation Flow](#animation-flow)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [3D Model Requirements](#3d-model-requirements)
- [Viewer State Machine](#viewer-state-machine)
- [Integration Guide](#integration-guide)
- [Supply Interaction Hooks](#supply-interaction-hooks)
- [Lid Tuning (Developer Tool)](#lid-tuning-developer-tool)
- [UI & Viewer Controls](#ui--viewer-controls)
- [Hooks Reference](#hooks-reference)
- [Performance & Optimization](#performance--optimization)
- [Mobile & Accessibility](#mobile--accessibility)
- [Deployment](#deployment)
- [Scope: Phase 1 vs Future Work](#scope-phase-1-vs-future-work)
- [Troubleshooting](#troubleshooting)
- [Scripts Reference](#scripts-reference)
- [License & Credits](#license--credits)

---

## Overview

**Client context:** *legendaryfeet* commissioned an interactive web animation for an existing **Painter Pals art kit** 3D model. The box is not a passive render—it is the **primary app experience**: closed hero view → user interaction → mechanical opening sequence → open showcase with orbit controls and selectable supplies.

**What this repo is:**

| Aspect | Description |
|--------|-------------|
| **Runtime** | Single-page Vite app; full-viewport WebGL canvas |
| **Model format** | glTF Binary (`.glb`) with **named, separable meshes** |
| **Interaction** | Raycast click/tap on box and individual supply meshes |
| **Animation** | GSAP master timelines for open/close; `useFrame` idle motion |
| **Extensibility** | Typed `onSupplyTarget` callbacks; no full supply UI in Phase 1 |
| **Deliverable** | Source code suitable for Replit, Vercel, Netlify, or static hosting |

**What this repo is not (Phase 1):** A complete education app, auth, lessons, or polished supply-selection UI. Those are explicitly **out of scope** and planned as a follow-on phase.

---

## Feature Summary

### Core 3D experience

- **Closed-box hero view** — Front-oriented presentation with subtle idle rotation and vertical bob
- **Hover feedback** — Slower idle motion + emissive pulse on base/lid materials when pointer is over the box
- **Click/tap to toggle** — Opens from `closed`; closes from `open` (same interaction surface)
- **Latch animation** — Left and right latches animate independently before the lid opens
- **Hinged lid assembly** — Lid, handle, hinges, top tray, and lid-mounted supplies grouped and rotated from a configurable hinge pivot
- **Camera transition** — GSAP-driven camera reposition during open/close
- **Supply “pop” choreography** — Items lift and stagger forward when the box opens; collision-aware selection lift when a supply is targeted
- **Orbit inspection** — `@react-three/drei` `OrbitControls` with damping, polar angle limits, and mobile-friendly touch mapping

### Sensory feedback (optional)

- **Sound** — `useSound` hook; pass `soundSrc` to `SceneCanvas` / `AssetModel` (requires user gesture; autoplay may be blocked)
- **Haptic vibration** — `navigator.vibrate` pattern `[60, 40, 90]` on open/close when supported

### Developer & demo tooling

- **Lid Tuning panel** — Live sliders for hinge position, closed pose, bottom hinge offsets (align lid to model without re-exporting)
- **Background presets** — Studio, Classroom, Gallery, Paper
- **Light/dark MUI theme** — Overlay chrome adapts to theme mode
- **Screenshot export** — PNG via `canvas.toBlob` (`preserveDrawingBuffer: true`)
- **Canvas video recording** — `MediaRecorder` + `captureStream` when the browser supports it
- **Idle rotation toggle** — Disable auto-spin for captures or accessibility

### Extensibility (Phase 1 foundation)

- **12 supply target IDs** with labels and `THREE.Object3D` references
- **`onSupplyTarget` / `onSupplyTargetClear`** callbacks wired to React state in `App.tsx`
- **Tray** mesh click handler for future grouping
- **Placeholder model path** (`PlaceholderModel.tsx` + `animation/timeline.ts`) for prototyping without the GLB

---

## Animation Flow

The agreed client flow (from `client-requirment.md` / Fiverr scope) is implemented as follows:

```mermaid
stateDiagram-v2
    [*] --> loading: App mount
    loading --> ready: GLB parsed
    ready --> opening: User click/tap
    opening --> open: GSAP onComplete
    open --> closing: User click/tap
    closing --> closed: Reset parts + idle
    closed --> opening: User click/tap
    open --> open: Supply click (select/deselect)
```

### Step-by-step (open sequence)

1. **Initial view** — Box scaled for viewport (mobile vs desktop breakpoints); closed root rotation `(-0.18, 0.06, 0)`; idle Y-rotation and sine bob when `rotationEnabled` is true.
2. **User click** — `handleToggle` → `handleOpen` if state is `closed`.
3. **Latch release** — Both latches move up (`y + 0.01`) with `back.out`, then settle.
4. **Lid opens** — `lidAssemblyRef` rotates from `closedRotation` to `openRotation` and moves to `hingePosition` (tunable).
5. **Box reorientation** — Root group rotates to open showcase euler angles; scale increases (mobile `3.35` / desktop `4.75`).
6. **Camera** — Animates to `(0, 1.12, 3.75)`.
7. **Supplies** — Bottom-tray and lid-tray items animate to “presented” offsets with staggered `back.out` eases.
8. **State** — `ViewerState` becomes `open`; user can orbit and click supplies.

### Close sequence

Reverse order: restore supply positions → close lid → scale/position/rotation/camera back to closed defaults → re-enable idle motion.

---

## Tech Stack

| Layer | Technology | Version (approx.) |
|-------|------------|-------------------|
| UI framework | React | 19.x |
| Build tool | Vite | 8.x |
| Language | TypeScript | 5.9 |
| 3D engine | Three.js | 0.184 |
| React 3D | `@react-three/fiber`, `@react-three/drei` | 9.x / 10.x |
| Animation | GSAP | 3.15 |
| UI components | MUI (Material UI) + Emotion | 7.x |
| Icons / font | `@mui/icons-material`, `@fontsource/roboto` | — |
| Linting | ESLint 9 + typescript-eslint | — |

---

## Architecture

High-level data and control flow:

```text
┌─────────────────────────────────────────────────────────────────┐
│  App.tsx (MUI shell, state, toolbar, lid tuning, callbacks)      │
│    │ onOpen / onClose / onSupplyTarget / onStateChange           │
│    ▼                                                             │
│  SceneCanvas.tsx (R3F Canvas, lights, env, shadows, controls)   │
│    │                                                             │
│    ▼                                                             │
│  AssetModel.tsx (GLTF nodes, GSAP timelines, idle, raycasts)     │
│    ├── useSound / useVibration                                   │
│    ├── lidTuning props → lid assembly pivot                      │
│    └── SupplyTarget → parent callbacks                           │
└─────────────────────────────────────────────────────────────────┘
```

### Key design decisions

1. **Manual mesh composition** — Instead of dumping the entire GLB scene graph, each logical part is rendered via `ModelMesh` with explicit `position` constants (`POS` map). This guarantees independent latch/lid animation and stable supply refs.
2. **Lid assembly group** — Everything that must move with the hinge (lid, handle, top tray, lid supplies) lives under `lidAssemblyRef`.
3. **Single master timeline** — `masterTlRef` is killed on each open/close to prevent overlapping GSAP conflicts.
4. **Collision-aware supply selection** — `Box3.intersectsBox` nudges selected items forward in Z if neighbors overlap.
5. **Lazy-loaded canvas** — `SceneCanvas` is `React.lazy`’d to defer WebGL chunk weight until needed.

---

## Project Structure

```text
legendaryfeet/
├── public/
│   ├── icons.svg
│   └── model/
│       └── ASSET.glb          # ← Place client model here (not always in git)
├── src/
│   ├── main.tsx               # Entry, Roboto imports
│   ├── App.tsx                # Shell, viewer state, toolbar, recording
│   ├── theme.ts               # Standalone MUI theme (App uses inline theme too)
│   ├── animation/
│   │   └── timeline.ts        # Generic open/close timelines (placeholder mesh)
│   ├── hooks/
│   │   ├── useObjectClick.ts  # Toggle open/close click helper
│   │   ├── useSound.ts        # HTMLAudioElement wrapper
│   │   └── useVibration.ts    # navigator.vibrate wrapper
│   └── components/
│       ├── scene/
│       │   ├── SceneCanvas.tsx
│       │   ├── AssetModel.tsx      # Primary GLB logic (~860 lines)
│       │   ├── PlaceholderModel.tsx
│       │   ├── lidTuning.ts        # DEFAULT_LID_TUNING constants
│       │   ├── Controls.tsx
│       │   └── Lights.tsx
│       └── ui/
│           ├── ViewerToolbar.tsx
│           ├── LidTuningPanel.tsx
│           ├── HintChip.tsx
│           └── StatusBadge.tsx
├── client-requirment.md       # Original client brief (conversation export)
├── fiverr-order.md            # Agreed delivery scope summary
├── index.html
├── vite.config.ts
├── tsconfig.json / tsconfig.app.json / tsconfig.node.json
├── eslint.config.js
├── package.json
└── README.md
```

---

## Prerequisites

- **Node.js** 20+ recommended (Vite 8 / React 19)
- **npm**, **pnpm**, or **yarn** (repo includes both `package-lock.json` and `pnpm-lock.yaml`)
- **ASSET.glb** — Client-provided Painter Pals kit model with named nodes (see [3D Model Requirements](#3d-model-requirements))

---

## Quick Start

### 1. Clone and install

```bash
git clone <your-repo-url> legendaryfeet
cd legendaryfeet
npm install
# or: pnpm install
```

### 2. Add the 3D model

Copy the client GLB into the public assets path:

```bash
mkdir -p public/model
cp /path/to/ASSET.glb public/model/ASSET.glb
```

The app loads it from **`/model/ASSET.glb`** (see `SceneCanvas.tsx` and `useGLTF.preload`).

### 3. Run development server

```bash
npm run dev
```

Open the URL Vite prints (typically `http://localhost:5173`).

### 4. Production build

```bash
npm run build
npm run preview   # optional local preview of dist/
```

Output is in `dist/` — deploy as static files.

### 5. Optional latch sound

Place an audio file (e.g. `public/sounds/latch.mp3`) and pass it into the scene:

```tsx
<SceneCanvas soundSrc="/sounds/latch.mp3" /* ...other props */ />
```

(`App.tsx` does not pass `soundSrc` by default; wire it when you have assets.)

---

## 3D Model Requirements

The implementation expects a GLB exported from Blender with **preserved object names**. `AssetModel.tsx` types the following nodes and materials:

### Mesh nodes (must match names)

| Node name | Role |
|-----------|------|
| `Base` | Box body |
| `Lid` | Hinged lid surface |
| `Latch_Left`, `Latch_Right` | Animated latches |
| `Latch_Left.001`, `Latch_Right.001` | Latch lock geometry |
| `Hinge_left`, `Hinge_Right`, `Hinge_Lock_left`, `Hinge_Lock_right` | Lid hinge hardware |
| `Handle_Grip`, `Handle_connection_left`, `Handle_connection_Right` | Handle |
| `Handle_Hinge_left`, `Handle_Hinge_right` | Handle hinges |
| `Botton_hinge_Left`, `Botton_hinge_Right` | Bottom hinge (typo preserved from source) |
| `tray_one`, `tray_two` | Interior trays |
| `CRAYONS`, `oil_pastels`, `MARKERS`, `GlueStick`, `Eraser`, `Paper_clips` | Bottom-tray supplies |
| `WaterColor`, `PaintBrush`, `colored_pencils`, `Sharpener`, `Ruler`, `PlasticGlass` | Lid-tray supplies |

### Materials (expected names)

`GlueStick`, `Hinge_Latch`, `Base_Lid`, `tray`, `TopTrayItems`, `CRAYON_OIL`, `PlasticGlass`, `MARKERS`

If your export renames nodes, update the `GLTFResult` type and `nodes.*` references in `AssetModel.tsx`, or re-export with consistent naming from Blender.

### Draco compression

The Fiverr offer mentions **Draco compression** for faster loads. This codebase uses `useGLTF` without a Draco decoder by default. To enable Draco:

1. Compress the GLB with [gltf-pipeline](https://github.com/CesiumGS/gltf-pipeline) or Blender’s glTF Draco option.
2. Register `DRACOLoader` with `useGLTF` / drei’s loader setup per [drei useGLTF docs](https://github.com/pmndrs/drei#usegltf).

### Replacing the model path

```tsx
<AssetModel src="/model/YOUR_MODEL.glb" />
```

Update `useGLTF.preload(...)` at the bottom of `AssetModel.tsx` to match.

---

## Viewer State Machine

Exported type from `SceneCanvas.tsx`:

```ts
type ViewerState =
  | 'loading'
  | 'ready'
  | 'opening'
  | 'open'
  | 'closing'
  | 'closed'
  | 'error';
```

| State | Meaning |
|-------|---------|
| `loading` | Suspense / `useProgress` loader active |
| `ready` | Model mounted; idle; waiting for interaction |
| `opening` | GSAP open timeline playing |
| `open` | Box open; supplies clickable |
| `closing` | GSAP close timeline playing |
| `closed` | Fully reset (also set on unmount cleanup) |
| `error` | Reserved for future error surfacing |

`App.tsx` mirrors open state into UI (`StatusBadge`, `HintChip`, interaction caption).

---

## Integration Guide

### Embed in an existing React app

1. Copy `src/components/scene`, `src/hooks`, and `src/animation` (if using placeholder).
2. Install peer dependencies from `package.json` (`three`, `@react-three/fiber`, `@react-three/drei`, `gsap`).
3. Host `ASSET.glb` under your static `public` path.
4. Render:

```tsx
import { SceneCanvas } from './components/scene/SceneCanvas';

function PainterPalsViewer() {
  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <SceneCanvas
        onOpen={() => console.log('box opened')}
        onClose={() => console.log('box closed')}
        onSupplyTarget={(target) => {
          console.log(target.id, target.label, target.object);
        }}
        onStateChange={(state) => console.log('viewer', state)}
      />
    </div>
  );
}
```

### Replit

- Use the **Node** template (`.bolt/config.json` indicates `"template": "node"`).
- Set run command: `npm run dev` (or `npm run build && npm run preview` for production).
- Ensure `public/model/ASSET.glb` is uploaded; Replit static paths mirror Vite’s `public/` folder.

### iframe / LMS embedding

Build with `npm run build` and serve `dist/`. Prefer **same-origin** or configure CORS for GLB fetches. For WebGL in iframes, allow fullscreen and pointer events on the canvas (`touchAction: 'none'` is already set).

---

## Supply Interaction Hooks

Phase 1 delivers **detection + callbacks**, not full lesson UI.

### `SupplyTarget` type

```ts
type SupplyTargetId =
  | 'coloredPencils' | 'crayons' | 'eraser' | 'glue' | 'markers'
  | 'oilPastels' | 'paintBrush' | 'paperClips' | 'plasticGlass'
  | 'ruler' | 'sharpener' | 'tray' | 'watercolor';

type SupplyTarget = {
  id: SupplyTargetId;
  label: string;           // Human-readable, e.g. "Crayons"
  object: THREE.Object3D;  // Clicked mesh; use for highlights / outlines
};
```

### Callbacks on `SceneCanvas`

| Prop | When fired |
|------|------------|
| `onSupplyTarget` | User selects a supply while box is `open` |
| `onSupplyTargetClear` | User clicks the same supply again (deselect) |
| `onOpen` / `onClose` | Box finished toggling (timeline started from click) |
| `onStateChange` | Any `ViewerState` transition |
| `onCanvasReady` | WebGL canvas element available (screenshots/recording) |

### Behavior notes

- Clicking a supply while the box is **closed** triggers **open** first (via `handleToggle`).
- Selecting a supply runs a **lift + forward** GSAP tween with **neighbor collision resolution**.
- `App.tsx` shows `Target ready: {label}` in the footer caption—replace with your routing, modal, or lesson step.

### Example: route to lesson step

```tsx
const LESSON_BY_SUPPLY: Partial<Record<SupplyTarget['id'], string>> = {
  crayons: '/lesson/coloring-basics',
  watercolor: '/lesson/watercolor-intro',
};

const handleSupplyTarget = (target: SupplyTarget) => {
  const path = LESSON_BY_SUPPLY[target.id];
  if (path) navigate(path);
};
```

---

## Lid Tuning (Developer Tool)

If the hinged lid alignment is slightly off after model updates, use the in-app **Lid Tuning** panel (toolbar tune icon) instead of re-authoring the GLB.

Defaults live in `src/components/scene/lidTuning.ts`:

```ts
export const DEFAULT_LID_TUNING: LidTuning = {
  hingePosition: [0.001, 0.018, -0.118],
  closedPosition: [0.001, 0.024, -0.113],
  closedRotation: Math.PI / 2,
  openRotation: 0,
  bottomHingeLeftRotation: [0, 0, 0],
  bottomHingeRightRotation: [0, 0, 0],
  bottomHingeLeftYOffset: 0,
  bottomHingeRightYOffset: 0,
};
```

Pass tuned values from React state (as `App.tsx` does with `lidTuning` / `setLidTuning`). Copy final numbers back into `lidTuning.ts` when satisfied.

---

## UI & Viewer Controls

| Control | Location | Description |
|---------|----------|-------------|
| Background preset | Toolbar select | `studio`, `classroom`, `gallery`, `paper` |
| Theme toggle | Toolbar | Light / dark MUI palette for chrome |
| Lid tuning | Toolbar | Opens `LidTuningPanel` |
| Idle rotation | Toolbar | Enables/disables `useFrame` auto-spin |
| Screenshot | Toolbar | Downloads PNG snapshot |
| Record | Toolbar | Starts/stops canvas video (browser-dependent) |
| Status badge | Header | “OPENED” when `isOpen` |
| Hint chip | Bottom | “Click the object” / “Click to close” |
| Interaction line | Footer | Orbit hints + supply target feedback |

---

## Hooks Reference

### `useSound(src?: string)`

Returns `{ play, stop }`. `play()` resets `currentTime` and swallows autoplay policy errors.

### `useVibration(pattern = 100)`

Returns `{ vibrate }`. No-op when `navigator.vibrate` is unavailable.

### `useObjectClick(onClickOpen, onClickClose?)`

Toggle helper used by `PlaceholderModel`; production flow uses inline handlers in `AssetModel`.

---

## Performance & Optimization

Implemented optimizations:

| Technique | Where |
|-----------|--------|
| `AdaptiveDpr` | Reduces pixel ratio on weak GPUs |
| `dpr={[1, 2]}` | Caps retina cost |
| `powerPreference: 'high-performance'` | WebGL context hint |
| `useGLTF.preload` | Starts fetch before suspense |
| Lazy `SceneCanvas` | Code-splitting |
| Shadow map 2048 | Directional light only |
| `Center` from drei | Auto-centers model in frame |
| Mobile scale breakpoints | `size.width < 600` reduces geometry stress |

Recommended next steps for production:

- **Draco-compress** `ASSET.glb` (2–3× smaller transfers).
- **KTX2 / Basis** textures if you re-export materials.
- **CDN** + `Cache-Control` for `/model/ASSET.glb`.
- Monitor with Lighthouse; target LCP after model load.

---

## Mobile & Accessibility

- **Touch:** `touchAction: 'none'` on canvas; OrbitControls `touches={{ ONE: 0, TWO: 2 }}` (rotate with one finger, zoom with two).
- **Haptics:** Best-effort on Android; limited on iOS Safari.
- **Sound:** Requires user gesture; first open click unlocks audio in many browsers.
- **Reduced motion:** Consider respecting `prefers-reduced-motion` by disabling idle rotation and shortening GSAP durations (not yet wired—good Phase 2 item).
- **Screen readers:** Loading progress exposes `aria-label`; loader HTML uses `role="status"` and `aria-live="polite"`.

---

## Deployment

### Vercel / Netlify / Cloudflare Pages

```bash
npm run build
# Publish dist/ as static site
```

Build command: `npm run build`  
Output directory: `dist`

### Environment variables

None required for the static viewer. Add env vars only if you later proxy analytics or API routes.

### Asset checklist before deploy

- [ ] `public/model/ASSET.glb` present
- [ ] Optional `public/sounds/*.mp3` for latch audio
- [ ] `index.html` title/meta updated from template defaults
- [ ] Favicon at `/favicon.svg` (referenced in `index.html`)

---

## Scope: Phase 1 vs Future Work

Aligned with `fiverr-order.md` and client conversation in `client-requirment.md`.

### Included in Phase 1 (this repo)

- Full open/close animation flow
- Separate latch and lid motion
- Camera and scale choreography
- Idle motion + hover polish
- Sound + vibration hooks
- Orbit inspection controls
- Supply click detection + **callbacks**
- Lid tuning dev UI
- Screenshot / recording utilities
- Replit-ready Vite project

### Future phase (explicitly excluded)

- Advanced clickable supplies UI (lessons, tooltips, cart, etc.)
- Additional app screens or navigation
- Major post-approval redesigns
- Full Draco pipeline wired end-to-end (mentioned in offer; integrate per deploy needs)

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|---------|--------------|-----|
| Blank canvas / suspense forever | Missing GLB | Add `public/model/ASSET.glb` |
| `nodes.X is undefined` | Renamed Blender objects | Align names or update `AssetModel.tsx` |
| Lid gap or wrong pivot | Export drift | Use Lid Tuning panel; persist to `lidTuning.ts` |
| No sound | No `soundSrc` or autoplay block | Pass URL; trigger after user click |
| No vibration | Desktop browser / iOS | Expected; test on Android device |
| Screenshot black | GPU buffer | `preserveDrawingBuffer: true` is set; try after render settles |
| Recording disabled | Safari / unsupported MIME | Toolbar disables button when `MediaRecorder` unavailable |
| Supplies clip when selected | Collision solver limit | Adjust `SELECTED_SUPPLY_*` constants in `AssetModel.tsx` |
| Double animation / jitter | Rapid clicks | Timelines are killed on toggle; debounce UI if needed |

---

## Scripts Reference

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Vite dev server with HMR |
| `npm run build` | Typecheck (`tsc -b`) + production bundle |
| `npm run preview` | Serve `dist/` locally |
| `npm run lint` | Run ESLint across project |

---

## License & Credits

- **Client / product:** Painter Pals art kit experience for **legendaryfeet**
- **3D asset:** Client-provided `ASSET.glb` / `ASSET.blend` (not distributed in this repository by default)
- **Stack:** React, Vite, Three.js, React Three Fiber, GSAP, MUI

For commercial use, ensure you have rights to the Painter Pals model, textures, and trademarks. This README documents the **technical delivery**; licensing of brand assets is between the client and asset owners.

---

## Related Documents

- [`client-requirment.md`](./client-requirment.md) — Original brief and Fiverr negotiation context
- [`fiverr-order.md`](./fiverr-order.md) — Condensed delivery scope

---

**Questions or Phase 2 work** (supply UI, lessons, Draco pipeline, CMS integration): extend `SceneCanvas` props and `App.tsx` state—the scene graph and animation timelines are structured so you do not need to rebuild the box from scratch.
