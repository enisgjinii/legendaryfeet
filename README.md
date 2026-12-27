# Legendary Feet — Painter Pals Interactive 3D Art Kit Viewer

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![Three.js](https://img.shields.io/badge/Three.js-0.184-black?logo=threedotjs)](https://threejs.org/)
[![R3F](https://img.shields.io/badge/React%20Three%20Fiber-9.6-ff6b6b)](https://docs.pmnd.rs/react-three-fiber)
[![GSAP](https://img.shields.io/badge/GSAP-3.15-88CE02?logo=greensock)](https://gsap.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)

An interactive, browser-based **3D product experience** for the **Painter Pals** student art/education app. Users tap a photorealistic **GLB art kit** (`ASSET.glb`) to release latches, open the hinged lid, orbit the open box, and select supplies—wired through typed callbacks for Phase 2 lesson UI.

**Deliverable:** Replit-ready Vite + React 19 + R3F source with GSAP choreography, MUI overlay, and extension hooks.

---

## Table of Contents

- [At a Glance](#at-a-glance)
- [System Context](#system-context)
- [Feature Matrix](#feature-matrix)
- [Animation Flow](#animation-flow)
- [GSAP Open Timeline](#gsap-open-timeline)
- [Interaction Sequence](#interaction-sequence)
- [Scene Graph Hierarchy](#scene-graph-hierarchy)
- [Supply Target Map](#supply-target-map)
- [Tech Stack & Dependencies](#tech-stack--dependencies)
- [Architecture](#architecture)
- [Component Map](#component-map)
- [Render & Event Pipeline](#render--event-pipeline)
- [API & Callback Contract](#api--callback-contract)
- [Camera & Responsive Scale](#camera--responsive-scale)
- [Lighting & Environment](#lighting--environment)
- [Background Presets](#background-presets)
- [Project Structure](#project-structure)
- [Quick Start](#quick-start)
- [3D Model Requirements](#3d-model-requirements)
- [Viewer State Machine](#viewer-state-machine)
- [Integration Guide](#integration-guide)
- [Lid Tuning](#lid-tuning)
- [Performance Budget](#performance-budget)
- [Browser & Device Matrix](#browser--device-matrix)
- [Security Considerations](#security-considerations)
- [Deployment Topology](#deployment-topology)
- [Phase Roadmap](#phase-roadmap)
- [Scope: Phase 1 vs Future](#scope-phase-1-vs-future)
- [Troubleshooting](#troubleshooting)
- [Scripts Reference](#scripts-reference)
- [License & Credits](#license--credits)

---

## At a Glance

### Delivery metrics

| Metric | Value |
|--------|-------|
| Primary source files | ~20 TS/TSX modules |
| Core 3D logic | `AssetModel.tsx` (~860 LOC) |
| GLB mesh nodes wired | **28** named meshes |
| Supply click targets | **13** IDs (12 supplies + tray) |
| GSAP open timeline steps | **11** labeled segments |
| Viewer states | **7** (`ViewerState`) |
| Background presets | **4** |
| Agreed delivery (Fiverr) | **$750** · **7 days** · **2 revisions** |

### Capability radar (Phase 1)

```text
                    Animation ████████████ 100%
              Click / Raycast ████████████ 100%
           Mobile / Touch UX ███████████░  92%
        Supply Callback Hooks ███████████░  92%
                  Sound/Haptic ████████░░░░  70%  (hooks ready; assets optional)
              Draco Pipeline  ████░░░░░░░░  35%  (documented; not wired)
           Full Lesson UI     ██░░░░░░░░░░  15%  (Phase 2)
```

### Repository health checklist

| Area | Status | Notes |
|------|--------|-------|
| Build (`npm run build`) | ✅ | `tsc -b` + Vite |
| Lint (`npm run lint`) | ✅ | ESLint 9 flat config |
| GLB in repo | ⚠️ | Place at `public/model/ASSET.glb` |
| Sound asset | ⚠️ | Pass `soundSrc` when available |
| Production meta | ⚠️ | Update `index.html` title/OG |

---

## System Context

How this viewer sits inside the broader Painter Pals product:

```mermaid
flowchart TB
    Student["Student"]
    Developer["App Developer"]
    Viewer["Legendary Feet Viewer"]
    Host["Replit or static host"]
    CDN["CDN public assets"]
    Phase2["Phase 2 app future"]

    Student -->|"tap orbit select"| Viewer
    Developer -->|"embed callbacks"| Viewer
    Viewer -->|"fetch GLB"| CDN
    Viewer -->|"deploy SPA"| Host
    Developer -->|"supply routes"| Phase2
    Viewer -.->|"events Phase 1 only"| Phase2
```

### Data flow (assets → pixels)

```mermaid
flowchart LR
  subgraph Static["public assets"]
    GLB["model ASSET.glb"]
    SND["sounds mp3"]
  end

  subgraph Load["Load phase"]
    PRE["useGLTF preload"]
    SUS["Suspense and useProgress"]
  end

  subgraph Runtime["Runtime"]
    R3F["R3F Canvas"]
    AM["AssetModel meshes"]
    GSAP["GSAP timelines"]
    RAF["useFrame idle"]
  end

  subgraph Output["Output"]
    WEBGL["WebGL frame"]
    UI["MUI overlay"]
    CB["React callbacks"]
  end

  GLB --> PRE --> SUS --> R3F --> AM
  SND -.-> AM
  AM --> GSAP
  AM --> RAF
  R3F --> WEBGL
  AM --> CB
  CB --> UI
```

---

## Feature Matrix

| Feature | Closed | Opening | Open | Closing | Implementation |
|---------|:------:|:-------:|:----:|:-------:|----------------|
| Idle Y-spin | ✅ | ❌ | ❌ | ❌ | `useFrame` + `idleActive` |
| Idle sine bob | ✅ | ❌ | ❌ | ❌ | `useFrame` position.y |
| Hover emissive pulse | ✅ | ❌ | ❌ | ❌ | `Base_Lid` / `tray` materials |
| Latch pop | ❌ | ✅ | — | — | GSAP position.y |
| Lid hinge rotate | ❌ | ✅ | — | ✅ | `lidAssemblyRef` |
| Root showcase rotate | ❌ | ✅ | — | ✅ | `groupRef.rotation` |
| Scale punch | ❌ | ✅ | — | ✅ | mobile/desktop scale |
| Camera dolly | ❌ | ✅ | — | ✅ | `camera.position` |
| Supply pop stagger | ❌ | ✅ | — | — | GSAP stagger |
| Orbit controls | ✅ | ⚠️ | ✅ | ⚠️ | Always on; best when open |
| Supply select lift | ❌ | ❌ | ✅ | ❌ | `Box3` collision solver |
| Sound / haptic | — | ✅ | — | ✅ | open + close triggers |
| Screenshot / record | ✅ | ✅ | ✅ | ✅ | `App.tsx` canvas APIs |

---

## Animation Flow

### State machine (detailed)

```mermaid
stateDiagram-v2
    direction LR

    [*] --> loading
    loading --> ready
    loading --> error

    ready --> opening
    opening --> open

    open --> open: supply select
    open --> open: supply clear
    open --> closing

    closing --> closed
    closed --> opening

    note right of opening
        playSound and vibrate
        idleActive false
        kill prior timeline
    end note

    note right of open
        Orbit and supply raycasts
        selectedSupplyTween active
    end note
```

> Simplified labels for GitHub: no chained arrows, no plus signs in notes, minimal punctuation in transition text.

### Client journey (Painter Pals brief)

```mermaid
journey
    title Student Open-Box Journey
    section Discover
      See closed box front: 5: Student
      Notice idle motion: 4: Student
    section Interact
      Tap box: 5: Student
      Hear/Feel latch (optional): 4: Student
    section Explore
      Watch lid open: 5: Student
      Orbit open kit: 5: Student
      Tap crayons/markers: 4: Student
    section Phase 2
      Launch lesson from supply: 3: Developer
```

---

## GSAP Open Timeline

Approximate **master open timeline** from `AssetModel.handleOpen` (durations in seconds).

> **Note:** GitHub’s Mermaid renderer does not support Gantt charts with `dateFormat X` and sub-second numeric offsets (it raises `Invalid date:0.28`). Use the **ASCII timeline** and **segment table** below on GitHub; the **flowchart** version renders everywhere.

### Visual timeline (ASCII — GitHub-safe)

Times are approximate wall-clock positions on the master timeline (~**1.45s** total active choreography).

```text
seconds   0.0    0.2    0.4    0.6    0.8    1.0    1.2    1.4    1.6
          |------|------|------|------|------|------|------|------|
Latches   [lift 0.18][settle 0.16]
Lid              [======== rotate + hinge move 0.82 ========]
Box                      [=== root rot 0.75 ===]
                         [=== scale 0.75 ====]
                         [==== camera 0.85 =====]
Supplies                              [crayons 0.44]
                                       [markers 0.44]
                                        [oil 0.40]
                                         [glue/eraser/clips 0.38]
                                         [lid-tray stagger 0.42]
                                         [micro-rotations 0.42]
          ^       ^       ^ overlapping GSAP offsets (<, -=) tie segments together
```

### Parallel lanes (Mermaid flowchart — GitHub-safe)

```mermaid
flowchart LR
    subgraph T0["0.00s to 0.34s"]
        L1["Latch lift 0.18s"]
        L2["Latch settle 0.16s"]
        L1 --> L2
    end

    subgraph T1["0.28s to 1.10s"]
        LD["Lid rotate and hinge 0.82s"]
    end

    subgraph T2["0.58s to 1.43s"]
        RT["Root rotation 0.75s"]
        SC["Scale and Y 0.75s"]
        CM["Camera 0.85s"]
    end

    subgraph T3["1.01s to 1.45s"]
        SP["Supply pops and rotations"]
    end

    T0 --> T1
    T1 --> T2
    T2 --> T3
```

### Event order (Mermaid timeline — GitHub-safe)

```mermaid
timeline
    title Open sequence (chronological milestones)
    section Latches
        0.00s : Timeline starts idle stops
        0.18s : Latch lift complete
        0.34s : Latches settled
    section Lid and box
        0.28s : Lid rotation begins overlaps latches
        1.10s : Lid at open pose
        0.58s : Root scale rotation camera begin
        1.43s : Camera at showcase position
    section Supplies
        1.01s : Bottom and lid supplies pop staggered
        1.45s : onComplete sets state to open
```

### Timeline segment reference

| Segment | Target | Duration | Ease | Offset |
|---------|--------|----------|------|--------|
| 1 | `Latch_Left/Right.position.y` ↑ | 0.18s | `back.out(2)` | 0 |
| 2 | Latches settle | 0.16s | `power2.out` | chain |
| 3 | `lidAssembly.rotation.x` → open | 0.82s | `power3.inOut` | `-=0.06` |
| 4 | `lidAssembly.position` → hinge | 0.82s | `power3.inOut` | `<` |
| 5 | `groupRef.rotation` showcase | 0.75s | `power3.out` | `-=0.52` |
| 6 | `groupRef.scale` | 0.75s | `power2.out` | `<` |
| 7 | `groupRef.position.y` | 0.75s | `power2.out` | `<` |
| 8 | `camera.position` | 0.85s | `power2.inOut` | `<` |
| 9–14 | Supply pops + rotations | 0.38–0.44s | `back.out` / stagger | overlapping |

### Close timeline (reverse)

```mermaid
flowchart TD
    A["User click while open"] --> B["restoreSupplyTargets"]
    B --> C["Close lid rotation and position"]
    C --> D["Scale down and Y reset"]
    D --> E["Camera to closed"]
    E --> F["Root rotation to CLOSED_ROOT"]
    F --> G["resetMovingParts idle on"]
    G --> H["state closed"]
```

---

## Interaction Sequence

### Open box (click while closed)

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant DOM as Canvas DOM
    participant R3F as React Three Fiber
    participant AM as AssetModel
    participant GSAP as GSAP Timeline
    participant App as App layer
    participant Audio as useSound
    participant Hap as useVibration

    User->>DOM: click or tap
    DOM->>R3F: raycast hits groupRef
    R3F->>AM: onClick calls handleToggle
    AM->>AM: verify state is closed
    AM->>App: onStateChange opening
    AM->>Audio: playSound
    AM->>Hap: vibrate 60-40-90 pattern
    AM->>App: onOpen callback
    AM->>GSAP: kill old timeline and build new
    GSAP->>AM: run open timeline segments
    GSAP->>AM: timeline onComplete
    AM->>App: onStateChange open
    Note over User,App: Orbit and supply clicks enabled
```

> GitHub Mermaid cannot parse `loop` blocks or `;` inside message labels — segments are shown as one grouped step above.

### Supply select (click while open)

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Mesh as Supply Mesh
    participant AM as AssetModel
    participant GSAP as GSAP Tween
    participant App as App layer

    User->>Mesh: click crayons
    Mesh->>AM: handleSupplyTarget stops propagation
    alt same supply already selected
        AM->>App: onSupplyTargetClear
        AM->>AM: clear selected supply id
    else new supply selected
        AM->>App: onSupplyTarget with id and label
        AM->>AM: store selected supply id
        AM->>AM: resolveCollisionFreeZ
        AM->>GSAP: lift mesh 0.34 seconds
        App->>App: update footer target label
    end
```

### Click propagation model

```text
                    ┌─────────────────────────────────────┐
                    │  groupRef (box toggle open/close)      │
                    │  onClick → handleToggle               │
                    └─────────────────┬───────────────────┘
                                      │ bubbles unless stopped
          ┌───────────────────────────┼───────────────────────────┐
          ▼                           ▼                           ▼
   ┌─────────────┐            ┌─────────────┐            ┌─────────────┐
   │ Latch meshes │            │ tray_two    │            │ Supply mesh │
   │ (no onClick) │            │ onClick     │            │ onClick     │
   │              │            │ → tray id   │            │ stopProp    │
   └─────────────┘            └─────────────┘            └─────────────┘
```

---

## Scene Graph Hierarchy

Logical Three.js tree (not raw GLTF export):

```mermaid
flowchart TB
    ROOT["groupRef root kit"]
    BASE["Base"]
    TRAY2["tray_two"]
    BH_L["Botton_hinge_Left"]
    BH_R["Botton_hinge_Right"]
    LAT_L["Latch_Left anim"]
    LAT_R["Latch_Right anim"]
    LAT_L2["Latch_Left lock mesh"]
    LAT_R2["Latch_Right lock mesh"]

    subgraph BottomSupplies["Bottom tray supplies"]
        CR["CRAYONS"]
        MK["MARKERS"]
        GL["GlueStick"]
        OP["oil_pastels"]
        ER["Eraser"]
        PC["Paper_clips"]
    end

    subgraph LidAssembly["lidAssemblyRef hinge group"]
        LID["Lid"]
        T1["tray_one"]
        HINGES["Hinges and Handle parts"]
        subgraph LidSupplies["Lid-mounted supplies"]
            WC["WaterColor"]
            PG["PlasticGlass"]
            PB["PaintBrush"]
            CP["colored_pencils"]
            SH["Sharpener"]
            RL["Ruler"]
        end
    end

    ROOT --> BASE
    ROOT --> TRAY2
    ROOT --> BH_L
    ROOT --> BH_R
    ROOT --> LAT_L
    ROOT --> LAT_R
    ROOT --> LAT_L2
    ROOT --> LAT_R2
    ROOT --> BottomSupplies
    ROOT --> LidAssembly
    LidAssembly --> LID
    LidAssembly --> T1
    LidAssembly --> HINGES
    LidAssembly --> LidSupplies
```

---

## Supply Target Map

```mermaid
mindmap
  root((Supply Targets))
    Bottom Tray
      crayons
      oilPastels
      markers
      glue
      eraser
      paperClips
      tray
    Lid Tray
      watercolor
      plasticGlass
      paintBrush
      coloredPencils
      sharpener
      ruler
```

| `SupplyTargetId` | GLB node | Label | Tray |
|------------------|----------|-------|------|
| `crayons` | `CRAYONS` | Crayons | Bottom |
| `oilPastels` | `oil_pastels` | Oil pastels | Bottom |
| `markers` | `MARKERS` | Markers | Bottom |
| `glue` | `GlueStick` | Glue stick | Bottom |
| `eraser` | `Eraser` | Eraser | Bottom |
| `paperClips` | `Paper_clips` | Paper clips | Bottom |
| `tray` | `tray_two` | Tray | Bottom |
| `watercolor` | `WaterColor` | Watercolor | Lid |
| `plasticGlass` | `PlasticGlass` | Plastic glass | Lid |
| `paintBrush` | `PaintBrush` | Paint brush | Lid |
| `coloredPencils` | `colored_pencils` | Colored pencils | Lid |
| `sharpener` | `Sharpener` | Sharpener | Lid |
| `ruler` | `Ruler` | Ruler | Lid |

### Selection physics constants

| Constant | Value | Purpose |
|----------|-------|---------|
| `SELECTED_SUPPLY_LIFT` | `0.014` | Y bump when selected |
| `SELECTED_SUPPLY_FORWARD_OFFSET` | `0.052` | Base Z push toward camera |
| `SUPPLY_COLLISION_CLEARANCE` | `0.006` | AABB padding |
| `SUPPLY_COLLISION_FORWARD_STEP` | `0.012` | Z step per resolve iteration |
| `SUPPLY_COLLISION_MAX_STEPS` | `8` | Max resolve loops |
| `SUPPLY_SELECT_DURATION` | `0.34s` | GSAP select tween |

---

## Tech Stack & Dependencies

### Layer diagram

```mermaid
flowchart TB
    subgraph uiLayer ["UI layer"]
        MUI["MUI 7 and Emotion"]
        Roboto["fontsource Roboto"]
    end

    subgraph appLayer ["App layer"]
        React["React 19"]
        Vite["Vite 8"]
        TS["TypeScript 5.9"]
    end

    subgraph threeLayer ["3D layer"]
        FiberPkg["react-three-fiber"]
        DreiPkg["react-three-drei"]
        Three["three"]
    end

    subgraph animLayer ["Animation"]
        GSAP["GSAP 3"]
    end

    subgraph browserLayer ["Browser APIs"]
        WebGL["WebGL 2"]
        Audio["Web Audio"]
        Vibrate["Vibration API"]
        MediaRec["MediaRecorder"]
    end

    uiLayer --> appLayer --> threeLayer
    threeLayer --> animLayer
    appLayer --> browserLayer
```

### Dependency graph (runtime)

> Use **quoted labels** and simple node IDs on GitHub — unquoted `@`, `/`, and `.` in `[...]` break the parser.

```mermaid
flowchart TB
    AppRoot["App.tsx"]
    SceneCanvas["SceneCanvas"]
    UIChrome["ViewerToolbar and LidTuningPanel"]
    AssetModel["AssetModel"]
    ControlsNode["Controls"]
    LightsNode["Lights"]
    GsapLib["GSAP"]
    GltfHook["useGLTF"]
    SoundHook["useSound"]
    VibrationHook["useVibration"]
    FiberCanvas["react-three-fiber Canvas"]
    ThreeLib["three"]
    DreiKit["drei Environment Center Shadows"]

    AppRoot --> SceneCanvas
    AppRoot --> UIChrome
    SceneCanvas --> AssetModel
    SceneCanvas --> ControlsNode
    SceneCanvas --> LightsNode
    AssetModel --> GsapLib
    AssetModel --> GltfHook
    AssetModel --> SoundHook
    AssetModel --> VibrationHook
    SceneCanvas --> FiberCanvas
    FiberCanvas --> ThreeLib
    SceneCanvas --> DreiKit
```

| Package | Role |
|---------|------|
| `react` / `react-dom` | UI shell, state, lazy canvas |
| `three` | Scene graph, math, materials |
| `@react-three/fiber` | React renderer for Three.js |
| `@react-three/drei` | `useGLTF`, `OrbitControls`, `Environment`, `ContactShadows`, `AdaptiveDpr` |
| `gsap` | Master timelines + supply tweens |
| `@mui/material` | Toolbar, tuning panel, theme |
| `gsap` + `useFrame` | Timeline + per-frame idle |

---

## Architecture

### Layered architecture

```text
┌──────────────────────────────────────────────────────────────────────────┐
│ LAYER 4 — Product UI (MUI)                                                │
│  Header · StatusBadge · HintChip · ViewerToolbar · LidTuningPanel        │
│  Screenshot · MediaRecorder · Background presets · Theme toggle          │
├──────────────────────────────────────────────────────────────────────────┤
│ LAYER 3 — Application State (React 19)                                    │
│  isOpen · viewerState · lidTuning · lastSupplyTarget · rotationEnabled   │
├──────────────────────────────────────────────────────────────────────────┤
│ LAYER 2 — Scene Orchestration (R3F Canvas)                              │
│  Camera · Lights · Environment · ContactShadows · OrbitControls          │
├──────────────────────────────────────────────────────────────────────────┤
│ LAYER 1 — Asset & Animation (AssetModel)                                │
│  Manual meshes · GSAP timelines · Raycasts · Collision solver · Idle     │
├──────────────────────────────────────────────────────────────────────────┤
│ LAYER 0 — Assets & Browser APIs                                           │
│  ASSET.glb · optional sounds · WebGL · vibrate · canvas capture           │
└──────────────────────────────────────────────────────────────────────────┘
```

### Design decisions

| # | Decision | Rationale | Trade-off |
|---|----------|-----------|-----------|
| 1 | Manual `ModelMesh` composition | Predictable latch/lid refs | Must update if GLB names change |
| 2 | `lidAssemblyRef` group | Single hinge pivot | All lid children share tuning |
| 3 | Kill timelines on toggle | No GSAP overlap bugs | Restart from keyframes |
| 4 | `Box3` collision on select | Supplies don’t z-fight | Extra `updateMatrixWorld` cost |
| 5 | Lazy `SceneCanvas` | Smaller initial JS | Brief suspense on first paint |
| 6 | `preserveDrawingBuffer` | Screenshots work | Slight GPU memory cost |

---

## Component Map

```mermaid
flowchart LR
    subgraph Entry
        mainEntry["main.tsx"]
    end

    subgraph Root
        appRoot["App.tsx"]
    end

    subgraph Scene
        SC[SceneCanvas]
        AM[AssetModel]
        PL[PlaceholderModel]
        CT[Controls]
        LT[Lights]
        LTU["lidTuning.ts"]
    end

    subgraph UI
        VT[ViewerToolbar]
        LTP[LidTuningPanel]
        HC[HintChip]
        SB[StatusBadge]
    end

    subgraph Hooks
        US[useSound]
        UV[useVibration]
        UO[useObjectClick]
    end

    subgraph         Anim
        TL["timeline.ts"]
    end

    mainEntry --> appRoot
    appRoot --> SC
    appRoot --> VT
    appRoot --> LTP
    appRoot --> HC
    appRoot --> SB
    SC --> AM
    SC --> CT
    SC --> LT
    AM --> US
    AM --> UV
    AM --> LTU
    PL --> TL
    PL --> UO
```

| Component | Responsibility |
|-----------|----------------|
| `App.tsx` | Global state, MUI theme, recording, screenshots, passes `lidTuning` |
| `SceneCanvas.tsx` | R3F `Canvas`, loader HTML, composes scene |
| `AssetModel.tsx` | GLB nodes, GSAP, idle, supplies, toggles |
| `Controls.tsx` | Orbit constraints, touch mapping |
| `Lights.tsx` | Key/fill/rim/point lights + shadows |
| `ViewerToolbar.tsx` | Floating glassmorphism tool strip |
| `LidTuningPanel.tsx` | Dev sliders for hinge alignment |

---

## Render & Event Pipeline

### Per-frame pipeline

```mermaid
flowchart LR
    A["requestAnimationFrame"] --> B["useFrame in AssetModel"]
    B --> C{"idleActive"}
    C -->|yes| D["Y rotation and sine bob"]
    C -->|no| E["skip idle"]
    D --> F{"hover and idle"}
    F -->|yes| G["emissive pulse materials"]
    F -->|no| H["clear emissive"]
    G --> I["R3F render scene"]
    H --> I
    E --> I
    I --> J["composite to canvas"]
```

### React render vs simulation

| Concern | Driven by | Frequency |
|---------|-----------|-----------|
| React tree | Props/state | On interaction / tuning |
| GSAP tweens | Timelines | During open/close/select |
| Idle motion | `useFrame` | Every frame (~60fps) |
| OrbitControls | drei's update | Every frame when damping |

---

## API & Callback Contract

### `SceneCanvas` props

```mermaid
classDiagram
    class SceneCanvas {
        +LidTuning lidTuning
        +boolean rotationEnabled
        +string soundSrc
        +onCanvasReady(canvas)
        +onOpen()
        +onClose()
        +onSupplyTargetClear()
        +onSupplyTarget(target)
        +onStateChange(state)
    }

    class SupplyTarget {
        +SupplyTargetId id
        +string label
        +Object3D object
    }

    class ViewerState {
        <<enumeration>>
        loading
        ready
        opening
        open
        closing
        closed
        error
    }

    SceneCanvas --> SupplyTarget : emits
    SceneCanvas --> ViewerState : emits
```

> If `classDiagram` fails on GitHub, refer to the props table in the previous section — same contract.

### Callback timing chart

| Callback | Fires when | Payload |
|----------|------------|---------|
| `onStateChange` | Every state transition | `ViewerState` |
| `onOpen` | Open timeline **starts** | — |
| `onClose` | Close timeline **starts** | — |
| `onSupplyTarget` | New supply selected (open only) | `SupplyTarget` |
| `onSupplyTargetClear` | Same supply clicked again | — |
| `onCanvasReady` | WebGL canvas created | `HTMLCanvasElement` |

### `App.tsx` state mirror

```mermaid
flowchart LR
    VS[viewerState] --> BUSY[isBusy UI lock]
    VS --> IO[isOpen badge]
    ST[lastSupplyTarget] --> CAP[footer caption]
    LT[lidTuning] --> AM[AssetModel hinge]
    BG[background] --> GRAD[CSS gradients]
    TM[themeMode] --> MUI[MUI palette]
```

---

## Camera & Responsive Scale

### Closed vs open camera

| Mode | Position `(x, y, z)` | FOV | Near/Far |
|------|----------------------|-----|------------|
| **Initial / closed** | `(0, 1.0, 3.5)` → close `(0, 1, 3.65)` | 45° | 0.1 / 100 |
| **Open showcase** | `(0, 1.12, 3.75)` | 45° | 0.1 / 100 |

### Scale breakpoints (`size.width < 600`)

```text
                    MOBILE (<600px)          DESKTOP (≥600px)
                    ─────────────────        ─────────────────
Closed base scale   3.1                      4.25
Open target scale   3.35                     4.75
```

```text
Root scale by viewport (higher = larger on screen)

Closed Mobile  ████████████████░░░░  3.10
Open Mobile    █████████████████░░░  3.35
Closed Desktop ██████████████████████  4.25
Open Desktop   ███████████████████████ 4.75
               3.0                   4.0                   5.0
```

### Root rotation constants

| Pose | `rotation.x` | `rotation.y` | `rotation.z` |
|------|--------------|--------------|--------------|
| `CLOSED_ROOT_ROTATION` | -0.18 | 0.06 | 0 |
| `OPEN_ROOT_ROTATION` | 0.12 | ~0.44π | 0 |

---

## Lighting & Environment

```mermaid
flowchart TB
    subgraph LightsBlock ["Lights.tsx"]
        AMB["ambientLight 0.5"]
        KEY["directional warm key 1.6"]
        RIM["directional cool rim 0.5"]
        BOT["pointLight bottom bounce"]
        TOP["pointLight top fill"]
    end

    subgraph SceneAddons ["Scene additions"]
        ENV["Environment preset city"]
        CS["ContactShadows opacity 0.5"]
    end

    KEY --> CS
    AMB --> ENV
```

| Light | Color | Intensity | Position | Shadows |
|-------|-------|-----------|----------|---------|
| Ambient | white | 0.5 | — | — |
| Key | `#fff5e6` | 1.6 | `(5, 10, 6)` | ✅ 2048 |
| Rim | `#b3c8ff` | 0.5 | `(-5, 4, -5)` | — |
| Bounce | `#ffd580` | 0.35 | `(0, -3, 4)` | — |
| Top fill | `#e0e8ff` | 0.25 | `(0, 4, 0)` | — |

---

## Background Presets

| ID | Base color | Glow accent | Best for |
|----|------------|-------------|----------|
| `studio` | `#080c14` | Blue radial | Product hero shots |
| `classroom` | `#18231d` | Green radial | Education context |
| `gallery` | `#14111a` | Pink radial | Exhibition mood |
| `paper` | `#e8e2d6` | Blue radial (light) | Default; print-like |

```text
  studio     classroom    gallery      paper
  ███████    ███████      ███████      ███████
  #080c14    #18231d      #14111a      #e8e2d6
```

---

## Project Structure

```text
legendaryfeet/
├── public/
│   ├── icons.svg
│   └── model/
│       └── ASSET.glb              ← required at runtime
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── theme.ts
│   ├── animation/timeline.ts
│   ├── hooks/{useSound,useVibration,useObjectClick}.ts
│   └── components/
│       ├── scene/{SceneCanvas,AssetModel,Controls,Lights,...}
│       └── ui/{ViewerToolbar,LidTuningPanel,...}
├── client-requirment.md
├── fiverr-order.md
└── README.md
```

---

## Quick Start

```bash
git clone <repo> legendaryfeet && cd legendaryfeet
npm install
mkdir -p public/model && cp /path/to/ASSET.glb public/model/ASSET.glb
npm run dev
```

Production: `npm run build` → deploy `dist/`.

Optional sound:

```tsx
<SceneCanvas soundSrc="/sounds/latch.mp3" onOpen={...} />
```

---

## 3D Model Requirements

28 mesh nodes + 8 materials — see [Supply Target Map](#supply-target-map). Names must match Blender export (including `Botton_hinge_*` typo).

**Draco:** compress GLB externally; register `DRACOLoader` with `useGLTF` when ready.

---

## Viewer State Machine

```ts
type ViewerState =
  | 'loading' | 'ready' | 'opening' | 'open'
  | 'closing' | 'closed' | 'error';
```

```mermaid
stateDiagram-v2
    direction LR
    [*] --> loading
    loading --> ready
    loading --> error
    ready --> opening
    opening --> open
    open --> closing
    closing --> closed
    closed --> opening
```

> GitHub does not support **chained** transitions (`a --> b --> c` on one line). Each arrow must be its own line.

| State | Meaning |
|-------|---------|
| `loading` | Suspense / `useProgress` loader active |
| `ready` | Model mounted; idle; waiting for interaction |
| `opening` | GSAP open timeline playing |
| `open` | Box open; supplies clickable |
| `closing` | GSAP close timeline playing |
| `closed` | Fully reset (also set on unmount cleanup) |
| `error` | Reserved for future error surfacing |

---

## Integration Guide

```tsx
<SceneCanvas
  lidTuning={customTuning}
  rotationEnabled
  soundSrc="/sounds/latch.mp3"
  onSupplyTarget={(t) => router.push(`/lesson/${t.id}`)}
  onStateChange={(s) => analytics.track('viewer', s)}
/>
```

**Replit:** Node template · `npm run dev` · upload `public/model/ASSET.glb`.

---

## Lid Tuning

```ts
// src/components/scene/lidTuning.ts — DEFAULT_LID_TUNING
hingePosition: [0.001, 0.018, -0.118]
closedPosition:  [0.001, 0.024, -0.113]
closedRotation:  π/2
openRotation:    0
```

Use toolbar **Tune** icon → adjust → persist to `lidTuning.ts`.

---

## Performance Budget

### Target budgets (recommended production goals)

| Resource | Budget | Current mitigation |
|----------|--------|-------------------|
| GLB download | < 5 MB (Draco < 2 MB) | Preload; CDN cache |
| First interactive | < 4s on 4G | Lazy canvas + suspense |
| Frame time | < 16.7 ms (60fps) | `AdaptiveDpr`, mobile scale |
| Draw calls | Minimize materials | Shared materials per GLB |
| Shadow cost | 2048 map × 1 light | Single caster |

### Optimization stack

```mermaid
pie showData
    title "Performance Techniques in Repo"
    "AdaptiveDpr + dpr cap" : 25
    "Lazy SceneCanvas" : 20
    "useGLTF.preload" : 20
    "Mobile scale break" : 15
    "Single shadow caster" : 10
    "High-performance GL hint" : 10
```

| Technique | File | Impact |
|-----------|------|--------|
| `AdaptiveDpr` | `SceneCanvas` | ⬇️ GPU fill on weak devices |
| `dpr={[1, 2]}` | `SceneCanvas` | Caps retina |
| `useGLTF.preload` | `AssetModel` | ⬇️ time-to-ready |
| Lazy import | `App.tsx` | ⬇️ initial bundle |
| `powerPreference: 'high-performance'` | Canvas `gl` | Discrete GPU hint |

---

## Browser & Device Matrix

| Capability | Chrome Android | Safari iOS | Chrome Desktop | Firefox |
|------------|:--------------:|:----------:|:--------------:|:-------:|
| WebGL2 | ✅ | ✅ | ✅ | ✅ |
| Orbit touch | ✅ | ✅ | ✅ | ✅ |
| `navigator.vibrate` | ✅ | ❌/limited | ❌ | ❌ |
| Audio on gesture | ✅ | ✅ | ✅ | ✅ |
| `captureStream` | ✅ | ⚠️ | ✅ | ✅ |
| MediaRecorder MP4 | ⚠️ | ⚠️ | ✅ | ⚠️ |
| `preserveDrawingBuffer` | ✅ | ✅ | ✅ | ✅ |

| Platform | Fidelity | Effort | Recommendation |
|----------|:--------:|:------:|----------------|
| Chrome Desktop + record | High | Medium | **Best** for demo videos |
| Android + vibration | Medium | Low | **Best** for haptic QA |
| Firefox | Medium | Low | Screenshot-first; recording varies |
| iOS Safari | Medium–Low | High | Test early; recording often limited |

```text
  High Fidelity
       ^
       |     [Chrome Desktop record]
       |              [Firefox screenshot]
       |   [Android + vibration]
       |        [iOS Safari record]
       +------------------------------------> Low Effort
```

---

## Security Considerations

| Threat | Surface | Mitigation |
|--------|---------|------------|
| XSS via supply labels | React text in `App` | MUI Typography escapes by default |
| Malicious GLB | `useGLTF` URL | Host only trusted files; validate CDN |
| Autoplay abuse | `useSound` | Requires user gesture; errors swallowed |
| Canvas fingerprinting | WebGL | Standard for 3D apps; document in privacy policy |
| iframe clickjacking | Embed | Use CSP / `X-Frame-Options` on parent app |

No secrets in repo; no env vars required for static deploy.

---

## Deployment Topology

```mermaid
flowchart TB
    subgraph Dev["Development"]
        VITE["vite dev port 5173"]
        HMR["HMR"]
    end

    subgraph CI["Build"]
        TSC["tsc -b"]
        BUILD["vite build"]
        DIST["dist output"]
    end

    subgraph Host["Static hosts"]
        VER["Vercel"]
        NET["Netlify"]
        REPL["Replit"]
        CF["Cloudflare Pages"]
    end

    subgraph CDN["Assets"]
        GLB["model ASSET.glb"]
        SND["sounds folder"]
    end

    VITE --> HMR
    TSC --> BUILD --> DIST
    DIST --> VER
    DIST --> NET
    DIST --> REPL
    DIST --> CF
    VER --> CDN
    NET --> CDN
    CF --> CDN
```

### Build pipeline

```text
  source (src/)     ──►  tsc -b (typecheck)
         │                    │
         └──────────►  vite build (bundle)
                              │
                              ▼
                         dist/
                    ├── index.html
                    ├── assets/*.js
                    └── model/ASSET.glb (from public/)
```

---

## Phase Roadmap

```mermaid
timeline
    title Painter Pals 3D Roadmap
    section Phase 1 (Delivered)
        Interactive box open/close : Latches lid camera
        Supply callbacks : Collision select
        Dev tuning UI : Screenshot record
    section Phase 2 (Planned)
        Lesson routes per supply : Tooltips highlights
        prefers-reduced-motion : Analytics events
    section Phase 3 (Optional)
        Draco + KTX2 pipeline : Shopify-style configurator
        AR Quick Look / WebXR : Multi-kit catalog
```

### Feature coverage by phase

```mermaid
pie title Phase 1 Scope Coverage
    "Animation and interaction" : 45
    "Developer hooks" : 25
    "UI shell and tools" : 20
    "Deferred to Phase 2 plus" : 10
```

---

## Scope: Phase 1 vs Future

| Delivered now | Deferred |
|---------------|----------|
| Full open/close GSAP flow | Lesson UI per supply |
| Latch + lid separation | App navigation screens |
| `onSupplyTarget` hooks | CMS / auth integration |
| Orbit + collision select | Draco wired in loader |
| Sound/vibration **hooks** | Full haptic design per item |
| Lid tuning + capture tools | Major post-signoff redesign |

---

## Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| Infinite loader | Missing GLB | `public/model/ASSET.glb` |
| `nodes.X` undefined | Renamed export | Match names in `AssetModel.tsx` |
| Lid misaligned | Pivot drift | Lid Tuning panel → `lidTuning.ts` |
| No audio | No src / autoplay | Add `soundSrc`; click to unlock |
| Black PNG | GPU timing | Wait for `ready`; retry screenshot |
| Clip on select | Collision limit | Tune `SELECTED_SUPPLY_*` |

### Debug flowchart

```mermaid
flowchart TD
    Start["Canvas blank"] -->|yes| A{"GLB 404"}
    A -->|yes| Fix1["Add ASSET.glb to public model"]
    A -->|no| B{"nodes error in console"}
    B -->|yes| Fix2["Fix mesh names in Blender"]
    B -->|no| C["Check WebGL or GPU block"]
    Start -->|no| D["Animation wrong"]
    D --> Fix3["Open Lid Tuning panel"]
```

---

## Scripts Reference

| Command | Action |
|---------|--------|
| `npm run dev` | Dev server + HMR |
| `npm run build` | Typecheck + production build |
| `npm run preview` | Preview `dist/` |
| `npm run lint` | ESLint |

---

## License & Credits

- **Client:** legendaryfeet · **Product:** Painter Pals art kit  
- **Asset:** Client `ASSET.glb` / `ASSET.blend` (not included by default)  
- **Stack:** React · Vite · Three.js · R3F · GSAP · MUI  

### Related docs

- [`client-requirment.md`](./client-requirment.md) — Original brief  
- [`fiverr-order.md`](./fiverr-order.md) — Delivery scope  

---

> **Phase 2 integration:** Wire `onSupplyTarget` to your router or state machine—the scene graph, timelines, and typed IDs are already structured so you do not rebuild the box from scratch.

---

## Author & maintainer

**Enis Gjini** — Full-Stack Engineer & founder of [ANEN Builds](https://anenbuilds.com)  
Kosovo · Available worldwide

I build software for products that don't fit into templates — real-time 3D configurators, custom commerce platforms, business software and AI-powered tools — from the first interface to the infrastructure behind it.

**Legendary Feet — 3D Art Kit Viewer** is part of my project portfolio. It is built with React, Three.js, Vite, TypeScript. See [AUTHOR.md](AUTHOR.md) for my full profile.

[GitHub](https://github.com/enisgjinii) · [Portfolio](https://enis-gjini.framer.website/) · [ANEN Builds](https://anenbuilds.com) · [LinkedIn](https://linkedin.com/in/enisgjinii) · [hello@enis.dev](mailto:hello@enis.dev)
