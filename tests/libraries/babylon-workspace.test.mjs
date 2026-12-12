import test from "node:test";
import assert from "node:assert/strict";
import { createBabylonWorkspace } from "../../libraries/rendering/babylonjs/workspace.mjs";

class Vector3 {
    constructor(x = 0, y = 0, z = 0) { this.set(x, y, z); }
    set(x, y, z) { this.x = x; this.y = y; this.z = z; }
    static Zero() { return new Vector3(); }
}
class Mesh {
    constructor(name) { this.name = name; this.position = new Vector3(); this.rotation = new Vector3(); this.scaling = new Vector3(1, 1, 1); this.disposeCount = 0; }
    dispose() { this.disposeCount += 1; }
}
class FakeScene {
    constructor(engine) { this.engine = engine; this.disposed = false; }
    render() { this.renderCount = (this.renderCount ?? 0) + 1; }
    dispose() { this.disposed = true; }
}
function createRuntime() {
    const engine = {
        runRenderLoop(callback) { this.render = callback; },
        stopRenderLoop(callback) { this.stopped = callback; },
        resize() { this.resizeCount = (this.resizeCount ?? 0) + 1; },
        dispose() { this.disposed = true; },
    };
    const BABYLON = {
        Scene: FakeScene,
        Vector3,
        ArcRotateCamera: class { constructor(...args) { this.args = args; } attachControl() {} },
        HemisphericLight: class {},
        MeshBuilder: {
            CreateGround(name, _options, scene) { const mesh = new Mesh(name); scene.ground = mesh; return mesh; },
            CreateBox: (name) => new Mesh(name),
            CreateSphere: (name) => new Mesh(name),
            CreateCylinder: (name) => new Mesh(name),
        },
    };
    return { BABYLON, engine, createBabylonEngine: () => engine };
}

test("Babylon workspace creates a scene, camera, light and default ground", async () => {
    const runtime = createRuntime();
    const controller = await createBabylonWorkspace({ canvas: { getContext() {}, parentElement: {} }, loadRuntime: async () => runtime, ResizeObserverClass: null });
    assert.ok(controller.scene instanceof FakeScene);
    assert.ok(controller.camera);
    assert.ok(controller.scene.ground);
    controller.dispose();
});

test("Babylon workspace adds and removes supported primitives with unique identities", async () => {
    const runtime = createRuntime();
    const controller = await createBabylonWorkspace({ canvas: { getContext() {} }, loadRuntime: async () => runtime, ground: false, ResizeObserverClass: null });
    const box = controller.addPrimitive("box", { id: "beam", position: { x: 2, y: 1, z: 0 } });
    assert.equal(box.position.x, 2);
    assert.throws(() => controller.addPrimitive("box", { id: "beam" }), /already exists/);
    assert.equal(controller.removePrimitive("beam"), true);
    assert.equal(controller.removePrimitive("beam"), false);
    assert.throws(() => controller.addPrimitive("unknown"), /Unsupported/);
    controller.dispose();
});

test("Babylon workspace stops rendering and releases the engine on dispose", async () => {
    const runtime = createRuntime();
    const controller = await createBabylonWorkspace({ canvas: { getContext() {} }, loadRuntime: async () => runtime, ResizeObserverClass: null });
    controller.engine.render();
    assert.equal(controller.scene.renderCount, 1);
    controller.dispose();
    assert.equal(runtime.engine.disposed, true);
    assert.equal(runtime.engine.stopped, runtime.engine.render);
});

test("Babylon workspace rejects a missing canvas before loading the runtime", async () => {
    let loads = 0;
    await assert.rejects(() => createBabylonWorkspace({ loadRuntime: async () => { loads += 1; return createRuntime(); } }), /canvas/);
    assert.equal(loads, 0);
});
