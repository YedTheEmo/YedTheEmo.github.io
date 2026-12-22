---
title: TEngine Deep Dive 1 - Overview
date: 2026-12-12
---
Link to Source: [TEngine Game Engine](https://www.github.com/YedTheEmo/tengine)

## Overview
This is the first article of the TEngine deep dive series that will go over and unwrap the intricacies of the engine from Architecture to design patterns and everything in-between and beyond. This will provide an overview of the entirety of the engine's architecture, subsystems, and code-specific design patterns used throughout.

First and foremost, TEngine is to a certain extent, coercing the developer to opt for a terminal-heavy workflow. This can be illustrated by the fact that there are feature-rich TUI provided by the `tengine` executable for editing hexmaps as well as the branching narrative of a developed game.

The architecture is built with modularity in mind, segregating each logical subsystem into its own module with submodules within. At a directory level, this is represented as the individual top-level folders of everything either under lib/ or include/tengine/. Speaking of the aforementioned directories, the include/ directory serves as the public interface of the engine, allowing game code to interact with the engine, abstracting away the actual implementation details within the lib/ directory. Each compiled module becomes a static library to be linked with the game's executable.

The major distinction of TEngine compared to other general-purpose game engines is the fact that it is not a general-purpose engine: it's built to create a certain type of game and is thus highly specialized. Another distinction is the lack of a graphical editor, opting for a terminal-heavy workflow.

With regards to the engine's specializations, the details are guided with the following vision in mind: cel-shaded, hexmap-based maps, branching story and dialogue options, DOOM-like billboards, and the main point being to force the work to be done in a terminal (this is the derivation for the 'T' in the engine's name).

## Modules
### Support
Support provides the shared `Error`/`Expected<T>` result types and private binary I/O helpers; it is a header-only module with no compiled library. Its `BinaryIO` utilities provide bounded little-endian `Writer`/`Reader` serialization with `packet`/`unpack` framing used by Persistence and Story.

#### Mini Glossary
1. Error - a result type that reports failure when it is true.
2. Expected<T> - a result type holding either a value or an error, true when it holds a value.
3. Header-only - a module that ships just headers and compiles into its users instead of its own library.
4. Little-endian - a byte order where the least significant byte comes first, so data reads the same on any machine.
5. Serialization - turning in-memory data into a byte stream for storage or transfer.
6. Framing - wrapping each payload with a boundary so the reader knows where it ends.

### Math
Math supplies `Vector3`, `Quaternion`, `Matrix4`, `Transform`, and template-based triangle-normal preparation without GLM. It uses right-handed coordinates, +Y up, +Z asset forward, column vectors, and column-major storage, and `prepareNormals` validates bounds and finite values and generates flat normals when needed.

#### Mini Glossary
1. Vector3 - a three-component value for positions or directions.
2. Quaternion - a four-number rotation that avoids some gimbal and interpolation problems.
3. Matrix4 - a 4x4 matrix that combines rotation, scale, and translation.
4. Transform - a position, rotation, and scale bundled together.
5. GLM - a popular C++ graphics math library; TEngine implements its own instead.
6. Normal - a unit vector pointing straight out of a surface, used for lighting.

### Platform
Platform wraps SDL-backed input, window, and audio services, plus storage, behind engine types. `WindowService` publishes input through `InputService` as immutable snapshots (Application updates action maps from them), `AudioService` mixes playback voices, and storage uses native filesystem APIs to perform atomic file replacement rather than acting as a writable content VFS.

#### Mini Glossary
1. SDL - a cross-platform library that handles windows, input, and audio.
2. Snapshot - the input state captured for one frame.
3. Action map - a mapping from physical inputs to named game actions.
4. Playback voice - one independent sound being mixed.
5. VFS - a virtual file system that maps logical paths onto real folders or packages.
6. Atomic file replacement - swapping in a fully written file so a crash never leaves a partial one.

### Timing
Timing schedules fixed simulation ticks and render deadlines without executing game callbacks, creating threads, or sleeping. Its `Clock` and `Scheduler` manage accumulators, render countdowns, catch-up limits, and pause state (with Application deciding when simulation pauses), defaulting to 60 Hz simulation with uncapped rendering and a five-step catch-up cap.

#### Mini Glossary
1. Simulation tick - one fixed step of game logic run at a steady rate.
2. Render deadline - the time by which the next frame should be drawn.
3. Accumulator - a running total of elapsed time that decides when a tick is due.
4. Catch-up - extra ticks run to make up for time lost to a slow frame.
5. Catch-up cap - a limit on extra ticks so a slow frame cannot spiral.
6. Uncapped rendering - drawing frames as fast as possible instead of at a fixed rate.

### Assets
Assets owns decoded CPU resources, typed handles, resource scopes, and read-only content access while Renderer owns GPU copies and Platform owns audio playback. It borrows a VFS that maps logical paths to directories or indexed packages, and its submodules load images, models, fonts, audio, shaders, and sprites with validation and scoped lifetime management.

#### Mini Glossary
1. Decoded resource - asset data expanded into a usable CPU-side form, like pixels or vertices.
2. Typed handle - a small identifier that only refers to one kind of resource.
3. Resource scope - a group of resources that live and are freed together.
4. VFS - a virtual filesystem that maps logical paths onto real folders or packages.
5. GPU copy - the version of a resource uploaded to graphics memory.
6. Scoped lifetime - resources are released automatically when their scope ends.

### Persistence
Persistence provides the `Bank` for game-defined string keys with typed values (bool, int64_t, double, or std::string) and checkpoints that record content identity, node metadata, and the node-entry bank without live scene state. `SaveStore` stores `.sav` slots with atomic replacement, newest-first listing, and a compact TENGSAV binary format whose version 1 rejects malformed banks and trailing data.

#### Mini Glossary
1. Bank - a container of saved values addressed by string keys.
2. Typed value - a value stored with its type: bool, int64_t, double, or std::string.
3. Checkpoint - a saved snapshot of story progress without the live scene.
4. Content identity - a stable ID for a piece of content so saves survive renames.
5. Node metadata - extra data attached to a story node, such as its current state.
6. Save slot - one .sav file the player can load or overwrite.
7. TENGSAV - TEngine's compact binary save format; version 1 rejects malformed or trailing data.

### Story
Story executes an immutable compiled `Program` against a borrowed `Bank` and `Host`, supporting node entry, dialogue, choices, event waits, and emitted actions. It enforces explicit completion or transfer, limits execution to 10,000 instructions per call, and loads TENGSTR version-1 binaries while leaving source discovery and compilation to the CLI.

#### Mini Glossary
1. Program - the compiled, read-only bytecode the story interpreter runs.
2. Interpreter - the component that executes program instructions one at a time.
3. Bank - the shared container of game values the program reads and writes.
4. Host - the game-provided interface the program calls to trigger effects.
5. Node - one step in the story graph, such as a line of dialogue or a choice.
6. Emitted action - an event the story asks the game to perform.
7. TENGSTR - TEngine's binary format for compiled story files.
8. Instruction limit - a hard cap on work per call that stops runaway scripts.

### Scene
Scene represents the 3D world as a hexmap environment. There can only be one scene on display at any given moment of time. Internally, `SceneManager` manages candidate and active resource bundles for transitions.

#### Mini Glossary
1. Hexmap - a map made of hexagonal tiles instead of a square grid.
2. Scene - the single 3D world currently on display.
3. Resource bundle - the scene, its definition, and its resource scope packaged together.
4. Candidate bundle - a bundle being prepared but not yet shown.
5. Active bundle - the bundle currently being rendered.

### Camera
Camera owns configurable view and projection data and produces matrices without implementing movement, input, or scene-loading policy. It supports first-person, top-down, and custom views plus perspective, orthographic, and custom projections. Cameras look along local -Z; Scene provides object parenting and pose interpolation.

#### Mini Glossary
1. View matrix - the transform that turns world positions into camera-relative positions.
2. Projection matrix - the transform that turns camera-relative positions into screen space.
3. First-person - a view from the camera's own position.
4. Top-down - a view looking down at the world from above.
5. Perspective - a projection where distant things appear smaller.
6. Orthographic - a projection with no size falloff, so parallel lines stay parallel.
7. Local -Z - the direction a camera looks in its own coordinate space.

### Presentation
Presentation owns text layout, widget interaction, and the default menu, dialogue, and HUD appearance, consuming Assets and Platform input and emitting Renderer draw commands. It uses a 1280 by 720 reference canvas with stable ID-based controls and a right-anchored dialogue transcript, leaving font loading, GPU uploads, simulation, and disk access to other modules.

#### Mini Glossary
1. Widget - a reusable UI control such as a button or panel.
2. Reference canvas - a fixed 1280 by 720 layout that other screen sizes scale from.
3. Stable ID - a permanent identifier so a control keeps its state across rebuilds.
4. HUD - the on-screen overlay that shows status information.
5. Dialogue transcript - the scrolling record of spoken lines.
6. Draw command - a request handed to the renderer describing what to draw.

### Renderer
Renderer borrows the window and AssetManager, owns GPU copies, and serializes work on the platform main thread. It requires incremental resource preloading and scope release around CPU lifetime, draws interpolated scenes plus screen overlays, and enforces a fixed custom-quad shader contract with a 32-byte vertex and a 32-byte environment uniform.

#### Mini Glossary
1. GPU copy - the graphics-memory version of a CPU resource.
2. Main thread - the single thread that talks to the window and graphics API.
3. Preloading - uploading resources before they are first drawn.
4. Interpolation - blending between two simulation states to smooth rendering.
5. Screen overlay - 2D drawing layered on top of the 3D scene.
6. Shader - a small program that runs on the GPU.
7. Vertex - one corner point of a mesh, with position and other attributes.
8. Uniform - a value passed to a shader that stays the same for every vertex.

### Application
Application is the orchestration module, linked through the `tengine::Application` CMake target; game code owns `main` and calls `application::run` with a `Game` instance and options. It owns the platform, renderer, resource scopes, scene manager, settings, presentation, and story session, processing events and UI before fixed simulation steps and coordinating requests, checkpoints, and versioned settings persistence.

#### Mini Glossary
1. Orchestration - the module that wires the others together and drives the frame loop.
2. CMake target - the named build unit that other code links against.
3. Game - the interface game code implements to receive callbacks.
4. Fixed simulation step - one constant-size update of game logic.
5. Story session - the running state of the story interpreter.
6. Versioned settings - saved preferences tagged with a format version.

### CLI
CLI is the separate TEngine executable that delegates to `cli::run` to discover projects, compile content, generate CMake game projects, assemble output, and launch game processes. It supports `build`, `run`, `story`, `map`, `project`, and `help` with generation-based output, optional `game.toml` configuration, story/node compilation, and watch mode that rebuilds and restarts only after success.

#### Mini Glossary
1. Executable - the runnable program, here the separate TEngine command-line tool.
2. Project - a game folder the CLI discovers and builds.
3. Content compilation - turning source assets and story files into runtime formats.
4. Generation - one complete build output placed in its own numbered folder.
5. game.toml - the optional config file describing a project's build.
6. Watch mode - automatically rebuilding and restarting when files change.

## Code-Specific Designs

At a code-level, certain patterns keep showing up across modules each with an accompanying implicit decision as to why each were used. These were somewhat influenced by the unofficially named Gang of Four book: [Gang of Four](https://www.informit.com/store/design-patterns-elements-of-reusable-object-oriented-9780201633610). Partly because of how old this book is, mostly only analogical lessons were drawn and modern implementation details were used.

Runtime owns the services through unique pointers while game contexts only borrow a reference, SceneManager owns active and candidate bundles containing the scene, its definition, and its resource scope, and the interpreter shares an immutable program but borrows its bank and host; that makes the lifetime direction visible, even though a reference can't actually enforce it.

Destructors release native resources on exceptional exits while explicit close() calls report failures and impose dependency order, and the Impl pointers in public headers keep vendors SDL, Vulkan and Jolt as well as storage details from spreading into game code.

Many resource-owning services use ::create() returning Expected<std::unique_ptr<T>>, with the occasional callback factory when the runtime has to pick a registered scene definition without knowing its concrete class, while other fallible operations return values or handles directly.

Errors stop at the boundary (the edge where responsibility changes) as Error/Expected<T>, with private take/require/fail exceptions caught by an enclosing guard so parsers and backends don't repeat propagation at every level, and variants with std::visit and if constexpr carry commands and instructions as ordinary structs instead of allocating a virtual object for every little thing.

Scenes and the CLI both prepare a candidate, validate it, and only then publish at a controlled boundary; failure is reported or cancelled with limited recovery, since release-before-load intentionally discards the old scene first.

The tradeoffs aren't free: indirection, duplicate candidate state, two error models in one call graph, and every new variant alternative means reviewing all the places that touch it.

## Putting it all together

There is one canonical tool to invoke the engine's development-related commands which is the `tengine` executable. Underneath the hood, we provide a public interface through the header files found in include/. TEngine produces static libraries which will be linked directly with the game executable. The game code must override certain virtual functions provided in the header files.

Some architectural decisions worth mentioning:
1. Explicit ownership and dependency injection instead of Singletons.
2. Pimpl for implementation encapsulation.
3. Error handling through Error and Expected<T>.
4. Fixed-timestep simulation frequency (defaults to 60hz) and an uncapped rendering frequency.
5. Scoped asset ownership and explicit resource lifetimes.
6. Separation of engine mechanisms from game-specific logic (policies).

```
⠀⠀⠀⠀⠀⣀⣠⣤⣤⣤⣤⣄⣀⠀⠀⠀⠀⠀
⠀⠀⢀⣴⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣦⡀⠀⠀
⠀⣴⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⠟⢿⣿⣷⡀⠀
⣸⣿⣿⣿⣿⣿⣿⣿⣿⣿⠟⠁⠀⣴⢿⣿⣧⠀
⣿⣿⣿⣿⣿⡿⠛⣩⠍⠀⠀⠀⠐⠉⢠⣿⣿⡇
⣿⡿⠛⠋⠉⠀⠀⠀⠀⠀⠀⠀⠀⢠⣿⣿⣿⣿
⢹⣿⣤⠄⠀⠀⠀⠀⠀⠀⠀⠀⢠⣿⣿⣿⣿⡏
⠀⠻⡏⠀⠀⠀⠀⠀⠀⠀⠀⠀⢿⣿⣿⣿⠟⠀
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢻⠟⠁⠀⠀
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀

-yedhriel
```

