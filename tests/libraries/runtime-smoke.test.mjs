import assert from "node:assert/strict";
import test from "node:test";

import { loadRapier2D } from "../../libraries/physics/rapier-2d/index.mjs";
import { createRapier2DWorld } from "../../libraries/physics/rapier-2d/world.mjs";
import { loadRapier3D } from "../../libraries/physics/rapier-3d/index.mjs";
import { createOpenColorIO } from "../../libraries/imaging/opencolorio/index.mjs";

test("Rapier 2D initializes its WASM and creates a world", async () => {
    const rapier = await loadRapier2D();
    const world = new rapier.World({ x: 0, y: -9.81 });
    assert.equal(typeof rapier.version, "function");
    assert.equal(typeof world.step, "function");
    world.free?.();
});

test("Rapier 2D service resolves body state after real collision simulation", async () => {
    const world = await createRapier2DWorld({ gravity: { x: 0, y: 9.81 } });
    world.createBody({
        id: "floor",
        type: "fixed",
        shape: "box",
        x: 0,
        y: 4.5,
        halfWidth: 10,
        halfHeight: 0.25,
        friction: 0.8,
    });
    world.createBody({
        id: "falling-ball",
        type: "dynamic",
        shape: "ball",
        x: 0,
        y: 0,
        radius: 0.5,
        restitution: 0.05,
        linearVelocity: { x: 0, y: 0 },
    });

    for (let index = 0; index < 360; index += 1) world.step(1 / 60);
    const state = world.getBodyState("falling-ball");
    assert.ok(state.y > 3.5 && state.y < 4.0, `expected ball to rest on floor, got y=${state.y}`);
    assert.ok(Math.abs(state.vy) < 0.1, `expected vertical velocity to settle, got vy=${state.vy}`);

    assert.equal(world.setBodyState("falling-ball", { x: 2, y: 2, vx: 1, vy: 0 }), true);
    const updated = world.getBodyState("falling-ball");
    assert.ok(Math.abs(updated.x - 2) < 1e-5);
    assert.ok(Math.abs(updated.y - 2) < 1e-5);
    assert.ok(Math.abs(updated.vx - 1) < 1e-5);
    world.dispose();
});

test("Rapier 3D initializes its WASM and creates a world", async () => {
    const rapier = await loadRapier3D();
    const world = new rapier.World({ x: 0, y: -9.81, z: 0 });
    assert.equal(typeof rapier.version, "function");
    assert.equal(typeof world.step, "function");
    world.free?.();
});

test("OpenColorIO loads its embedded WASM and transforms one RGBA pixel", async () => {
    const ocio = await createOpenColorIO();
    assert.equal(ocio.getVersion(), "2.6.0");
    const colorSpaces = ocio.getColorSpaces();
    assert.ok(colorSpaces.includes("Linear Rec.709 (sRGB)"));
    assert.ok(colorSpaces.includes("sRGB Encoded Rec.709 (sRGB)"));
    const result = ocio.transformRGBA(new Float32Array([0.18, 0.18, 0.18, 1]), {
        width: 1,
        height: 1,
        inputColorSpace: "Linear Rec.709 (sRGB)",
        outputColorSpace: "sRGB Encoded Rec.709 (sRGB)",
    });
    assert.equal(result.length, 4);
    assert.ok(result[0] > 0.4 && result[0] < 0.5);
    assert.equal(result[3], 1);
});
