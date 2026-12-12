const DEFAULT_CAMERA = Object.freeze({ alpha: -Math.PI / 2, beta: Math.PI / 3, radius: 12 });

function assertCanvas(canvas) {
    if (!canvas || typeof canvas.getContext !== "function") {
        throw new TypeError("A Babylon.js workspace requires an HTML canvas.");
    }
}

function createDefaultRuntime() {
    return import("./index.mjs").then(async (adapter) => ({
        BABYLON: await adapter.loadBabylonJS(),
        createBabylonEngine: adapter.createBabylonEngine,
    }));
}

export async function createBabylonWorkspace(options = {}) {
    const canvas = options.canvas;
    assertCanvas(canvas);
    const runtime = await (options.loadRuntime ?? createDefaultRuntime)();
    const { BABYLON, createBabylonEngine } = runtime;
    if (!BABYLON?.Scene || !BABYLON?.ArcRotateCamera || typeof createBabylonEngine !== "function") {
        throw new TypeError("The Babylon.js runtime is missing required scene APIs.");
    }

    const engine = createBabylonEngine(canvas, {
        stencil: true,
        preserveDrawingBuffer: false,
        adaptToDeviceRatio: true,
        powerPreference: "high-performance",
        ...(options.engineOptions ?? {}),
    });
    const scene = new BABYLON.Scene(engine);
    const target = BABYLON.Vector3.Zero();
    const camera = new BABYLON.ArcRotateCamera(
        "nvts-shared-camera",
        options.camera?.alpha ?? DEFAULT_CAMERA.alpha,
        options.camera?.beta ?? DEFAULT_CAMERA.beta,
        options.camera?.radius ?? DEFAULT_CAMERA.radius,
        target,
        scene,
    );
    camera.attachControl(canvas, true);
    new BABYLON.HemisphericLight("nvts-shared-ambient", new BABYLON.Vector3(0, 1, 0), scene);

    if (options.ground !== false && BABYLON.MeshBuilder?.CreateGround) {
        const ground = BABYLON.MeshBuilder.CreateGround("nvts-shared-ground", {
            width: options.groundSize ?? 24,
            height: options.groundSize ?? 24,
        }, scene);
        ground.isPickable = false;
    }

    const meshes = new Map();
    let nextId = 0;
    let destroyed = false;
    const render = () => {
        if (!destroyed) scene.render();
    };
    engine.runRenderLoop(render);

    function addPrimitive(type, config = {}) {
        if (destroyed) throw new Error("The Babylon.js workspace has been destroyed.");
        const id = config.id ?? `${type}-${++nextId}`;
        if (typeof id !== "string" || id.trim().length === 0) throw new TypeError("Babylon.js object id must be a non-empty string.");
        if (meshes.has(id)) throw new Error(`A Babylon.js object with id '${id}' already exists.`);
        const builders = {
            box: () => BABYLON.MeshBuilder.CreateBox(id, { size: config.size ?? 1.5 }, scene),
            sphere: () => BABYLON.MeshBuilder.CreateSphere(id, { diameter: config.diameter ?? 1.5, segments: config.segments ?? 24 }, scene),
            cylinder: () => BABYLON.MeshBuilder.CreateCylinder(id, { height: config.height ?? 1.6, diameter: config.diameter ?? 1.2, tessellation: config.tessellation ?? 24 }, scene),
        };
        const builder = builders[type];
        if (!builder) throw new RangeError(`Unsupported Babylon.js primitive '${type}'.`);
        const mesh = builder();
        mesh.metadata = { ...(mesh.metadata ?? {}), nvtsObjectId: id, nvtsPrimitiveType: type };
        if (config.position) mesh.position.set(config.position.x ?? 0, config.position.y ?? 0, config.position.z ?? 0);
        if (config.rotation) mesh.rotation.set(config.rotation.x ?? 0, config.rotation.y ?? 0, config.rotation.z ?? 0);
        if (config.scaling) mesh.scaling.set(config.scaling.x ?? 1, config.scaling.y ?? 1, config.scaling.z ?? 1);
        if (config.color && BABYLON.StandardMaterial && BABYLON.Color3) {
            const material = new BABYLON.StandardMaterial(`${id}-material`, scene);
            material.diffuseColor = BABYLON.Color3.FromHexString
                ? BABYLON.Color3.FromHexString(config.color)
                : new BABYLON.Color3(0.5, 0.7, 0.9);
            mesh.material = material;
        }
        meshes.set(id, mesh);
        return mesh;
    }

    function removePrimitive(id) {
        const mesh = meshes.get(id);
        if (!mesh) return false;
        meshes.delete(id);
        mesh.dispose(false, true);
        return true;
    }

    function resize() {
        if (!destroyed) engine.resize();
    }

    const ResizeObserverClass = options.ResizeObserverClass ?? globalThis.ResizeObserver;
    const resizeObserver = typeof ResizeObserverClass === "function"
        ? new ResizeObserverClass(resize)
        : null;
    resizeObserver?.observe(canvas.parentElement ?? canvas);

    function dispose() {
        if (destroyed) return;
        destroyed = true;
        resizeObserver?.disconnect();
        engine.stopRenderLoop(render);
        meshes.clear();
        scene.dispose();
        engine.dispose();
    }

    return Object.freeze({ BABYLON, engine, scene, camera, addPrimitive, removePrimitive, resize, dispose });
}
