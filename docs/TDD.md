# TDD — NVTS-Shared-Core

## 1. Technical purpose

Define an incremental, testable, and modular technical architecture for NVTS-Shared-Core. This document describes the target architecture; it does not claim that every module is already implemented.

## 2. Architecture and boundaries

- **Core crates:** small Rust crates with stable public contracts.
- **Bindings:** optional WebAssembly exports and generated TypeScript bindings.
- **Native consumers:** Rust APIs for Launcher and authorized local services.
- **Independence:** no mandatory DOM, browser, UI, or backend dependency.

## 3. Domain modules

- `nvts-types` — owns the corresponding domain contracts, validation, and use cases.
- `nvts-errors` — owns the corresponding domain contracts, validation, and use cases.
- `nvts-serialization` — owns the corresponding domain contracts, validation, and use cases.
- `nvts-formats` — owns the corresponding domain contracts, validation, and use cases.
- `nvts-migrations` — owns the corresponding domain contracts, validation, and use cases.
- `nvts-resource` — owns the corresponding domain contracts, validation, and use cases.
- `nvts-memory` — owns the corresponding domain contracts, validation, and use cases.
- `nvts-tasks` — owns the corresponding domain contracts, validation, and use cases.
- `nvts-compression` — owns the corresponding domain contracts, validation, and use cases.
- `nvts-integrity` — owns the corresponding domain contracts, validation, and use cases.
- `nvts-geometry` — owns the corresponding domain contracts, validation, and use cases.
- `nvts-math` — owns reusable mathematical primitives. Its initial scope is Boolean matrices and finite binary-relation operations; numeric linear algebra and spatial/graphics matrices remain separate modules until designed and verified.
- `nvts-wasm-bindings` — owns the corresponding domain contracts, validation, and use cases.

## 4. Contracts and ecosystem integration

- Consume `NVTS-Shared-Core` through pinned versions and documented public APIs.
- Consume `NVTS-Shared-UI` only for compatible icons, controls, and visual resources.
- Do not depend on private implementation details of another application.
- Isolate external formats, codecs, providers, and remote services behind adapters.
- Version public contracts and define compatibility rules before publishing them.

## 5. Data and file formats

- Define identifiers, version, metadata, resources, and validation rules for every native format.
- Separate persisted data from transient runtime state.
- Validate input before mutating the active project.
- Use deterministic migrations and fixtures for incompatible format changes.
- Never overwrite the original project until conversion or migration succeeds.

## 6. Performance and resource management

- Load specialized modules and resources on demand.
- Avoid bundling duplicate shared dependencies into application builds.
- Measure latency, peak memory, download size, initialization time, and first interaction.
- Use Workers or OffscreenCanvas when browser support and workload justify them.
- Provide progress and safe cancellation for long-running operations.

## 7. Security and privacy

- Do not store production secrets in client code or source control.
- Validate imported files, dimensions, paths, and external data.
- Limit memory, concurrency, and job duration for untrusted input.
- Keep account, payment, license, and entitlement enforcement in `NVTS-Platform-API`.
- Review dependency licenses, maintenance, and security advisories.

## 8. Testing strategy

- Unit tests for domain rules, pure algorithms, and validation.
- Integration tests for file formats, persistence, and external adapters.
- Migration and compatibility tests using representative fixtures.
- Contract tests for APIs and WebAssembly bindings.
- Regression tests for corrected defects.
- Browser functional tests for critical user workflows.
- Reproducible performance tests with representative project data.

## 9. Code quality and development workflow

- Apply SOLID and DRY without overengineering.
- Keep each function and method focused on a small number of responsibilities.
- Prefer guard clauses, pure functions, and small helpers over deeply nested control flow.
- Separate domain logic, application orchestration, adapters, and UI.
- Refactor incrementally and preserve behavior through regression tests.

## 10. Build and release

- Install dependencies from the committed lockfile.
- Run formatting, linting, type checking, tests, and production builds in CI.
- Build WebAssembly only when the repository contains modules that require it.
- Publish versioned artifacts with checksums and documented compatibility.
- Do not release production artifacts from unprotected branches.

## Renderer Integration Boundary

Vendored PixiJS and Babylon.js builds live under `libraries/rendering/`; thin ES module adapters validate that their global builds are loaded. Keep renderer dependencies outside the Rust workspace crates. Consumers must load the relevant vendor build and adapter explicitly.

## AppObject Architecture

- Keep `AppObject` free of DOM, renderer, persistence, and framework dependencies.
- Use optional capability interfaces (`Updatable`, `Renderable`, `Serializable`, and `Selectable`) instead of adding unrelated methods to the base class.
- Prefer composition and narrow interfaces over deep inheritance.
- Consumer repositories must depend on the versioned `@nvts/app-object` package from NVTS-Shared-Core; do not copy its source into application repositories.
- PhotoMania currently adapts `Panel`, `ToolsBase`, and `AppBase` to `PanelObject`, `ToolObject`, and `ApplicationObject`. Controllers, managers, DTOs, and pure processing functions are not forced into the hierarchy.
- In the combined ecosystem archive, PhotoMania resolves the package through a sibling `link:` dependency. For standalone repository releases, publish the package and replace the local link with its published semver version.

## Optional Third-Party Library Integration

- Keep browser vendor runtimes inside `libraries/` and expose thin adapters through package subpath exports.
- Do not initialize vendor modules as a side effect of importing `@nvts/shared-core` or `@nvts/shared-core/libraries`.
- Load ESM/WASM modules with lazy dynamic imports; load classic UMD/global bundles through the shared script loader.
- Keep external WASM files adjacent to their generated glue code. Rapier's generated ESM modules resolve their adjacent WASM assets through explicit URLs.
- Expose narrow adapters for OpenColorIO and OpenImageIO rather than making Emscripten internals part of consumer application code.
- OpenImageIO's imported glue bundle is patched to expose the current `HEAPU8` view. The patch is tracked under `libraries/imaging/openimageio/patches/`; PNG plugin support is not present in this build. Do not mark OpenImageIO production-ready until format coverage, memory growth, large images, and browser tests pass.
- Rapier 0.21.0 is the selected physics backend for both 2D and 3D. Do not add Cannon.js or Box2D as parallel physics backends; applications consume the appropriate Rapier 2D or Rapier 3D adapter.
- The registry under `libraries/registry/` records upstream version, runtime packaging, validation state, and intended consumers.
- Vendor license obligations remain separate from the root MIT license. Retain vendor headers and complete the exact-version license and transitive third-party notice audit before public redistribution. GSAP 3.15.1 is under the Standard "No Charge" GSAP License (Webflow), not MIT. Keep it for permitted application-interface animation; review any no-code visual animation-authoring workflow against the Webflow-competition restriction before use. The Shared Core integration stores the Core and 24 UMD plugins as standalone JavaScript files. Use loadGSAPPlugin(name) or loadGSAPPlugins(names) for lazy loading; dependencies for ScrollSmoother, CustomBounce, CustomWiggle, and MotionPathHelper are resolved automatically. Draggable can optionally use InertiaPlugin. PixiPlugin and EaselPlugin require their respective external runtimes. MotionPathHelper and GSDevTools are development-oriented tools.

## Library Validation

Run `pnpm test:libraries` from this repository to check the seven-library registry, Rapier 2D/3D WASM startup, OpenColorIO transforms, OpenImageIO format capabilities and PPM/TGA round-trip behavior, GSAP plugin loading, and PixiJS/Babylon.js adapter contracts. The prior temporary separate-canvas visual smoke tests for PixiJS and Babylon.js remain removed. PixiJS is feature-verified in all ten selected consumers: Deck, Designer, FigGUI, FusionFX, GameEngine (2D), Pixelize, ProtoType, SimulationEngine (2D), Symphony (2D), and Vectorize. PhotoMania, Docs, PDF, and Sheets are intentionally excluded from PixiJS. The other installed runtimes now have reusable Shared Core feature services and exact per-consumer lazy service maps; each consumer still requires its own browser/GPU, image/color, UI-motion, or physics validation before being marked feature-verified. Do not treat adapter, service, or domain unit tests as full application feature tests. OpenImageIO's format matrix is limited to the formats recorded in the registry and adapter.

### Bundled WebAssembly asset resolution

Rapier 2D and 3D receive their respective WASM URLs explicitly through `init()`, avoiding generated placeholder paths. The WebGPU/WebGL rendering engines remain JavaScript vendor bundles and are loaded through their Shared Core adapters.

The library smoke tests validate module initialization and representative API calls. They do not replace browser-level rendering, GPU, codec/plugin, or end-to-end application tests. OpenImageIO remains experimental: its current adapter requires the tracked `HEAPU8` memory-view patch and the tested build does not include PNG I/O.

## Template Domain Model

- `packages/templates` owns the immutable `Template` value object, public template definition contract, validation, inheritance resolution, and per-program `TemplateRegistry`.
- `Template` is metadata-compatible with `AppObject` through `id`, `name`, and `kind`, but does not extend `AppObject`: templates are reusable catalog definitions and do not require runtime initialization/disposal lifecycle semantics.
- Shared presets are assigned explicitly to all 25 product IDs through `PROGRAM_TEMPLATE_ASSIGNMENTS`. The common catalogs cover social media, screen/video sizes, A4 print, animation, storyboards, workflow-specific vertical canvases (1080 × 1920 and 2160 × 3840), and 2D/UV textures. Programs receive only the formats their product workflows need; audio-session, codec, engineering-sheet, and other domain-specific presets remain in their owning product until a genuinely reusable definition is identified.
- Product-specific presets remain in the owning application and are composed with assigned Shared Core presets through `createProgramTemplateRegistry`. PhotoMania currently keeps comic, manga, and manhwa page formats locally; its generic display, print, animation, storyboard, social, and texture presets are defined only in Shared Core.
- Do not duplicate a shared preset in an application package. Prefer adding a shared definition once and assigning its ID to the programs that require it.



## 11. Mathematical matrix capabilities

### Crate boundary

`crates/nvts-math` is a dependency-free Rust workspace crate for mathematical primitives shared by NVTS applications. The first implementation is intentionally narrow and must not be treated as a universal matrix abstraction.

### Initial Boolean matrix API

- `BooleanMatrix` stores values contiguously in row-major order in Rust's `Vec<bool>`.
- Construction validates dimension multiplication and row-major data length. Allocating constructors use fallible reservation and return a typed error when storage cannot be reserved.
- Checked `get` and `set` operations use zero-based `(row, column)` coordinates.
- Matrix operations include transpose, complement, element-wise union (`OR`), element-wise intersection (`AND`), Boolean product (`OR` across `AND` paths), and subset comparison.
- Relation analysis requires a square matrix and evaluates reflexivity, irreflexivity, symmetry, antisymmetry, asymmetry, and transitivity. Transitivity is checked using `R ⊙ R ⊆ R`.
- Dimension mismatch, invalid indexing, non-square relation analysis, element-count overflow, and allocation reservation failure are reported explicitly.

### Mathematical separation

Boolean relation matrices must not be confused with numeric matrices. The following are separate future capabilities and must have domain-appropriate APIs: numeric linear algebra; 2D/3D affine and homogeneous transformations; convolution kernels; 2D grids and image buffers; 3D voxel/volume storage; sparse matrices or adjacency structures; and routing/compatibility maps. A UI table or pixel buffer is not automatically a Boolean relation matrix.

### Storage and performance

Use dense Boolean storage only when matrix dimensions and access patterns justify it. Large sparse relations may require adjacency lists, sparse storage, or another compact representation. Do not materialize an `N × N` dense matrix solely for convenience when the relation is large and sparse. Add alternate representations only with identified consumers, correctness tests, and representative performance/memory measurements.

### Consumers and bindings

The Rust crate is available to Rust workspace consumers through the `nvts-math` crate. It is not yet exposed through `@nvts/shared-core` JavaScript exports or WebAssembly bindings. TypeScript/Web consumers must not import an assumed API. A future binding must be designed, versioned, tested, and exported explicitly; do not add a third-party binding dependency without approval.

### Verification

- Run `cargo test -p nvts-math` for the crate's unit and integration tests.
- Run `cargo clippy -p nvts-math --all-targets -- -D warnings`.
- Run `cargo test --workspace` before publishing changes to shared crate contracts.
- Verify native consumers and WebAssembly bindings separately; Rust tests do not prove JavaScript or browser runtime availability.

## Global runtime distribution

Shared Core currently provisions seven runtime integrations and fifty-three library-to-program assignments. The manifest is the source of truth; consumer packages expose only the lazy loaders and feature services assigned to that program.

| Runtime | Version | Consumer count | Shared feature service |
|---|---:|---:|---|
| `opencolorio` | 2.6.0 | 10 | `imagePipeline` |
| `openimageio` | 3.2.2.0 | 10 | `imagePipeline` |
| `rapier-2d` | 0.21.0 | 3 | `rapier2DWorld` |
| `rapier-3d` | 0.21.0 | 3 | `rapier3DWorld` |
| `gsap` | 3.15.1 | 8 | `uiMotion` |
| `babylonjs` | 9.28.0 | 9 | `babylonWorkspace` |
| `pixijs` | 8.20.0 | 10 | `pixiWorkspace` |

### Service boundaries

- `pixiWorkspace`: 2D rendering workspace lifecycle and fitting helpers.
- `babylonWorkspace`: 3D engine, scene, camera, light, primitive creation, resize, and disposal helpers.
- `uiMotion`: lazy GSAP UI transitions with reduced-motion support; its disposal must never clear the application-global GSAP timeline.
- `imagePipeline`: verified-format OpenImageIO I/O combined with explicit OpenColorIO RGBA transforms. The entire pipeline is marked experimental while OpenImageIO is experimental.
- `rapier2DWorld` and `rapier3DWorld`: explicit physics-world lifecycle and rigid-body/collider helpers.

Consumers load a service through their own `packages/integrations/shared-core` package. These wrappers do not import vendor bundles statically. PhotoMania retains dedicated public-export wrappers for OpenImageIO, OpenColorIO, and the shared float-RGBA image pipeline; these are re-exported through `@nvts/image-processing` because its imaging modules predate the generic adapter package. The other repositories use program-specific lazy service maps.

### Validation policy

Shared Core tests validate runtime adapters, helper services, registry metadata, exact consumer assignments, loader paths, and lifecycle contracts. Each application must still run its own test suite, build, and browser/GPU workflow checks before a runtime is considered feature-verified in that consumer. A declared consumer does not imply that all higher-level product functions are complete.

OpenImageIO must remain marked experimental. Consumers must inspect `capabilities.readFormatsVerified` and `capabilities.writeFormatsVerified` and must not assume PNG or RAW support. GSAP assignments are limited to UI motion. Rapier remains the selected physics backend; Cannon and Box2D are not active backends.

### Rapier 2D world-state contract

The `rapier2DWorld` service maps stable application IDs to Rapier rigid bodies and colliders. Its typed options cover dynamic/fixed bodies, ball/box colliders, initial transforms and velocities, damping, fixed rotation, and collider material values. `getBodyState` and `setBodyState` exchange plain finite position/velocity/rotation fields rather than leaking application domain state into the solver. Fixed-step stepping, body removal, duplicate-ID rejection, malformed-state validation, and world disposal are contract-tested; a runtime smoke test verifies an actual Rapier 0.21.0 body settles against a fixed collider.

### Rapier 3D world-state contract

The `rapier3DWorld` service maps stable application IDs to Rapier rigid bodies and colliders. It supports dynamic/fixed bodies, ball/box/cylinder shapes, finite 3D positions, normalized quaternion rotations, three-axis linear/angular velocities, damping, fixed rotation, and validated collider material values. `getBodyState()` and `setBodyState()` exchange plain vectors/quaternions rather than leaking solver handles into application documents. State patches are validated before mutation; stepping, duplicate IDs, malformed vectors/quaternions/dimensions/materials, body removal, idempotent disposal, real sphere-floor contact, and cylinder creation are covered by automated tests against the Rapier 0.21.0 WASM runtime.
