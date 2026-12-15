# NVTS-Shared-Core

Reusable libraries for types, formats, resources, memory, tasks, serialization, validation, and common contracts across NVTS applications.

## Integrated third-party libraries

The registry currently contains 11 registered library runtimes: OpenColorIO, OpenImageIO, Rapier 2D, Rapier 3D, GSAP, Babylon.js 9.28.0, PixiJS 8.20.0, Dexie.js 4.4.7, Yjs 13.6.33, Apache Arrow JS 21.2.0 and DuckDB-Wasm 1.32.0. This is not the full 42-library approved NVTS inventory. Availability is recorded per library in `libraries/registry/manifest.json`; consumers must respect each entry's verification status. An adapter or loader existing does not mean every browser renderer, codec, or production workflow has been validated.

Applications consume only the libraries declared for them in the registry, through the public `@nvts/shared-core/libraries/*` exports. Libraries not present in this repository are not represented by placeholder exports.

## Status

The repository registers 11 runtime integrations (PixiJS, Babylon.js, GSAP, OpenImageIO, OpenColorIO, Rapier 2D, Rapier 3D, Dexie.js, Yjs, Apache Arrow JS, and DuckDB-Wasm), with 53 library-to-program assignments across the 30-repository ecosystem. The 42-library approved inventory is broader than the runtimes currently installed here; libraries not present in this repository are not represented by placeholder packages. Each consumer receives a program-specific lazy loader/service map. These are integration boundaries, not claims that every application's end-user workflow has already been implemented or browser-verified. OpenImageIO remains experimental. PixiJS is feature-verified in all ten selected consumers. Babylon.js, GSAP, image/color pipeline, Rapier and DuckDB consumer workflows require program-by-program validation. Dexie, Yjs, Apache Arrow and DuckDB-Wasm have no program consumers assigned yet. Apache Arrow JS 21.2.0 passed real Chrome 158 browser validation, including DOM ESM loading, typed tables and vectors, IPC file and stream round-trips, Blob/ArrayBuffer interoperability, and Int64 BigInt IPC round-tripping. DuckDB-Wasm 1.32.0 MVP/EH workers and Arrow 17/21 IPC interoperability passed direct Chrome validation; the integrated Shared Core adapter remains pending browser validation.

## Target users

Development teams working on official NVTS applications, tools, and ecosystem services.

## Platform

The current library integration surface combines JavaScript/TypeScript adapters with bundled or external WebAssembly runtimes. Native Rust crates and broader platform bindings remain separate roadmap work unless present and validated in a repository module.

## Architecture

Use a Rust workspace with small crates and explicit responsibilities. Expose browser bindings through wasm-bindgen or an equivalent WebAssembly interface, with generated and validated TypeScript bindings. Provide native Rust APIs for Launcher and local services. Avoid mandatory DOM, browser, or backend dependencies.

## Proposed modules

- `nvts-types`
- `nvts-errors`
- `nvts-serialization`
- `nvts-formats`
- `nvts-migrations`
- `nvts-resource`
- `nvts-memory`
- `nvts-tasks`
- `nvts-compression`
- `nvts-integrity`
- `nvts-geometry`
- `nvts-math`
- `nvts-wasm-bindings`

## Mathematical matrix capabilities

`nvts-math` is the Rust workspace crate for reusable mathematical primitives. Its initial implementation provides a row-major `BooleanMatrix` and finite binary-relation operations without third-party dependencies. The public API includes checked construction and indexing, transpose, Boolean complement, union, intersection, Boolean product, subset checks, and relation-property analysis for reflexivity, irreflexivity, symmetry, antisymmetry, asymmetry, and transitivity.

The initial implementation is deliberately limited to Boolean matrices. It does not claim to provide numeric linear algebra, 2D/3D transformation matrices, convolution kernels, pixel grids, voxel volumes, sparse matrices, or routing matrices. Those capabilities must be added as separate modules or domain crates with suitable contracts and tests when real consumers require them. Do not combine different mathematical semantics in one generic matrix type.

The Rust crate is part of the Cargo workspace. It is not yet exposed through a JavaScript package subpath or a WebAssembly API; do not imply that TypeScript/Web consumers can import it until a binding and its generated/runtime artifacts are implemented and verified. No new runtime dependency is introduced by the initial crate.

For Rust development, run `cargo test -p nvts-math` and `cargo clippy -p nvts-math --all-targets -- -D warnings` from the repository root when the Rust toolchain is available.

## Main workflow

1. Define or extend a shared domain contract.
2. Implement and test the corresponding Rust crate.
3. Expose a minimal versioned API and generated bindings where needed.
4. Publish a compatible package and validate consumers against the contract.

## Documentation

- [GDD Ã¢â‚¬â€ Game Design Document](docs/GDD.md) Ã¢â‚¬â€ product scope, users, experience, and functional requirements.
- [TDD Ã¢â‚¬â€ Technical Design Document](docs/TDD.md) Ã¢â‚¬â€ architecture, modules, data, integration, and testing.



## License and repository

NVTS-authored source is intended to be distributed under MIT terms. Third-party assets and dependencies retain their own license notices in `libraries/THIRD_PARTY_NOTICES.txt`. This archive intentionally contains no files named `LICENSE`.

## NVTS development principles

- Apply SOLID and DRY where they improve clarity and maintainability; avoid unnecessary abstractions.
- Keep functions and methods small, with clear responsibilities.
- Avoid deeply nested control flow; prefer guard clauses and focused helper functions.
- Work incrementally, with tests and regression review after each meaningful change.
- Do not describe a feature as implemented until verifiable code and tests support that claim.


# Library-owned rendering integrations

Each rendering engine owns its vendor build, NVTS adapter boundary, and browser integration code inside its own `libraries/<library>/` directory. This keeps third-party assets adjacent to the code that loads and adapts them.

## PixiJS

- Vendor build: `libraries/rendering/pixijs/vendor/pixi.js` (PixiJS 8.20.0 as identified in the prior package inventory).
- NVTS adapter: `libraries/rendering/pixijs/adapters/index.mjs`.
- Browser loader: `libraries/rendering/pixijs/integration/index.mjs` (`loadPixiJS()`).
- Package entry: `@nvts/shared-core/libraries/pixijs`.

## Babylon.js

- Vendor build: `libraries/rendering/babylonjs/vendor/babylon.js` (Babylon.js 9.28.0).
- NVTS adapter: `libraries/rendering/babylonjs/adapters/index.mjs`.
- Browser loader: `libraries/rendering/babylonjs/integration/index.mjs` (`loadBabylonJS()`).
- Package entry: `@nvts/shared-core/libraries/babylonjs`.

Both engines remain optional. Load the vendor build through the library integration function before creating an engine/application. Generic runtime utilities remain outside individual library folders.

## Shared application object model

The TypeScript package `packages/app-object` provides the framework-independent `@nvts/app-object` base class, lifecycle metadata, optional capability contracts, and specialized application/tool/panel/document/layer/plugin/command abstractions. Consumer applications should depend on this package rather than copying its implementation. The base remains deliberately small; composition and capability interfaces are preferred over deep inheritance.

## Optional Web Runtime Libraries

Shared Core owns the integration boundary and version registry for optional third-party browser libraries. Applications import only the subpaths they need; these modules are not initialized by importing the root package. Vendor assets are kept beside their adapters so external WASM paths remain deterministic.

Available subpaths include `@nvts/shared-core/libraries/opencolorio`, `openimageio`, `rapier-2d`, `rapier-3d`, `gsap`, `babylonjs`, and `pixijs`. Use `@nvts/shared-core/libraries` to inspect the registry and intended application consumers. CanvasKit, Filament, Cannon.js, and Box2D were removed from the active ecosystem; Rapier 2D/3D are the selected physics engines, PixiJS is the selected 2D renderer, and Babylon.js is the selected 3D renderer.

The registry records validation status rather than implying that every adapter is production-ready. OpenImageIO is experimental: this imported build requires the tracked `HEAPU8` exposure patch and currently has verified JPG, TIFF, BMP, TGA, and PPM input plus JPG, TIFF, BMP, and TGA output; PNG and RAW support are not established. PixiJS 8.20.0 is feature-verified in all ten assigned consumers based on automated tests, production builds where run, and user-confirmed browser behavior. Babylon.js, GSAP, OpenImageIO/OpenColorIO, and Rapier have reusable Shared Core service entrypoints assigned to their declared consumers; application-specific browser, GPU, codec, and physics workflows still require consumer-by-consumer validation. The old temporary separate-canvas visual harnesses remain removed. OpenColorIO 2.6.0 completed an actual built-in-config RGBA transform.

Third-party vendor code retains its own license; the intended MIT terms apply to NVTS-authored Shared Core code only. See `libraries/THIRD_PARTY_NOTICES.txt` and complete the upstream license-file audit before public redistribution.


Bundler asset resolution: Rapier 2D/3D reference their adjacent WASM files through `new URL(..., import.meta.url)` and receive the explicit URL in `init()`. This is intended for bundlers such as Vite/Rollup to emit the binary assets instead of relying on generated placeholder paths.

## Global consumer assignment matrix

| Runtime | Version | NVTS consumers | Feature service |
|---|---:|---|---|
| `opencolorio` | 2.6.0 | NVTS-PhotoMania, NVTS-Vectorize, NVTS-Pixelize, NVTS-Designer, NVTS-FusionFX, NVTS-Oven, NVTS-PremiereSurprise, NVTS-MultiEncoder, NVTS-BIM, NVTS-Light | `imagePipeline` |
| `openimageio` | 3.2.2.0 | NVTS-PhotoMania, NVTS-Vectorize, NVTS-Pixelize, NVTS-Designer, NVTS-FusionFX, NVTS-Oven, NVTS-PremiereSurprise, NVTS-MultiEncoder, NVTS-BIM, NVTS-Light | `imagePipeline` |
| `rapier-2d` | 0.21.0 | NVTS-GameEngine, NVTS-ProtoType, NVTS-SimulationEngine | `rapier2DWorld` |
| `rapier-3d` | 0.21.0 | NVTS-GameEngine, NVTS-ProtoType, NVTS-SimulationEngine | `rapier3DWorld` |
| `gsap` | 3.15.1 | NVTS-Designer, NVTS-FigGUI, NVTS-ProtoType, NVTS-Docs, NVTS-Sheets, NVTS-Deck, NVTS-Codex, NVTS-Works | `uiMotion` |
| `babylonjs` | 9.28.0 | NVTS-BIM, NVTS-CAD, NVTS-Civil, NVTS-FusionFX, NVTS-GameEngine, NVTS-Matrix, NVTS-Oven, NVTS-ProtoType, NVTS-SimulationEngine | `babylonWorkspace` |
| `pixijs` | 8.20.0 | NVTS-Deck, NVTS-Designer, NVTS-FigGUI, NVTS-FusionFX, NVTS-GameEngine, NVTS-Pixelize, NVTS-ProtoType, NVTS-SimulationEngine, NVTS-Symphony, NVTS-Vectorize | `pixiWorkspace` |

OpenImageIO remains experimental and may be used only for the formats listed in its runtime capability object. Its current verified read set is JPG, TIFF, BMP, TGA, and PPM; verified writes are JPG, TIFF, BMP, and TGA. PNG support is not present in this build, and RAW support is not established.

GSAP is assigned for interface motion only. Babylon.js owns 3D viewport rendering; PixiJS owns selected 2D workspaces; Rapier owns 2D/3D rigid-body physics. Shared Core owns the common lifecycle adapters and feature services, while each consumer retains its own domain model and user-facing workflow.

### Rapier 2D world service

`createRapier2DWorld()` owns the Rapier WASM initialization boundary and exposes explicit rigid-body lifecycle operations. `createBody()` supports dynamic or fixed bodies, ball or box colliders, initial position/rotation/linear and angular velocity, damping, fixed rotation, friction, restitution, and density. `getBodyState()` reads stable application body IDs into plain position/velocity state; `setBodyState()` updates only supplied state components. `step()` uses a caller-provided fixed time step, `removeBody()` removes one registered body, and `dispose()` frees the world. Product documents and entity identities remain application-owned.

### Rapier 3D world service

`createRapier3DWorld()` is the Shared Core lifecycle boundary for Rapier 0.21.0 3D rigid-body simulations. `createBody()` supports dynamic/fixed bodies and ball, box, or cylinder colliders, with position, normalized quaternion rotation, linear/angular velocity, damping, fixed rotation, friction, restitution, and density. `getBodyState()` returns stable application IDs with plain position, quaternion, and three-dimensional velocity vectors; `setBodyState()` validates the complete patch before applying only supplied components. `step()` accepts a caller-controlled fixed time step, while `removeBody()` and `dispose()` release registered rigid bodies and the WASM world. Consumers retain their own documents and map entities to stable physics IDs.

## Dexie.js local database runtime

- Version: 4.4.7.
- Public subpath: @nvts/shared-core/libraries/dexie.
- Runtime: browser IndexedDB, loaded lazily from the vendored modern ESM distribution.
- Shared Core exposes a database factory but does not impose application-specific database names, tables, or schemas.
- Node tests cover runtime loading, configuration validation, and registry metadata. Real IndexedDB create/read/update/delete behavior must still be verified in a browser before this entry is considered browser-validated.
- Dexie does not provide server synchronization by itself. Yjs remains a separate collaboration layer and may later use a persistence adapter.
- Consumer assignments are intentionally empty until the separate consumer-audit and integration stage.

## Yjs collaborative document runtime

- Version: 13.6.33 (stable release; the 14.0.0 release candidates are not selected).
- Public subpath: @nvts/shared-core/libraries/yjs.
- Runtime: official ESM distribution with locally vendored lib0 0.2.119 and isomorphic.js 0.2.5 dependencies; bare package imports are rewritten to local relative paths.
- Yjs provides CRDT shared types and document updates. It is network-agnostic and does not include a synchronization server or network provider in this integration.
- The runtime exposes lazy document creation, state encoding, update application and update observation.
- Consumer assignments are intentionally empty until the separate consumer-audit and integration stage.
- Browser and transport-provider verification remain pending.
## DuckDB-Wasm browser validation

DuckDB-Wasm 1.32.0 is registered as `runtime-browser-validated`. Its integrated Shared Core adapter was executed in real Chrome using the locally hosted single-threaded MVP and EH workers/WASM assets. SQL execution, insertion from the public Apache Arrow 21 API through the private Arrow 17 IPC boundary, and query results returned to Arrow 21 passed. The browser run reported no missing adapter, ESM, worker, or WASM resources. DuckDB-Wasm remains unassigned to programs (`consumers: []`). The COI/pthread variant and optional extensions are not included in this validation.
