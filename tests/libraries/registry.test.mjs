import test from "node:test";
import assert from "node:assert/strict";
import { getLibrariesForProgram, listLibraries } from "../../libraries/registry/index.mjs";

test("library registry contains the seven retained runtimes", () => {
    const ids = listLibraries().map(({ id }) => id);
    assert.deepEqual(new Set(ids), new Set([
        "opencolorio",
        "openimageio",
        "rapier-2d",
        "rapier-3d",
        "gsap",
        "babylonjs",
        "pixijs",
    ]));
});

test("GameEngine resolves the selected physics and renderer modules", () => {
    const ids = getLibrariesForProgram("NVTS-GameEngine").map(({ id }) => id);
    assert.ok(ids.includes("rapier-2d"));
    assert.ok(ids.includes("rapier-3d"));
    assert.ok(ids.includes("babylonjs"));
    assert.ok(ids.includes("pixijs"));
    assert.ok(!ids.includes("cannon"));
    assert.ok(!ids.includes("box2d"));
});

test("OpenImageIO remains explicitly marked experimental", () => {
    assert.match(getLibraryStatus("openimageio"), /^experimental/);
});

function getLibraryStatus(id) {
    return listLibraries().find((library) => library.id === id)?.status;
}


test("PixiJS registry contains only the ten selected visual-workspace consumers", () => {
    const pixi = listLibraries().find(({ id }) => id === "pixijs");
    assert.deepEqual(pixi.consumers, [
        "NVTS-Deck",
        "NVTS-Designer",
        "NVTS-FigGUI",
        "NVTS-FusionFX",
        "NVTS-GameEngine",
        "NVTS-Pixelize",
        "NVTS-ProtoType",
        "NVTS-SimulationEngine",
        "NVTS-Symphony",
        "NVTS-Vectorize",
    ]);
    assert.ok(!pixi.consumers.includes("NVTS-PhotoMania"));
    assert.ok(!pixi.consumers.includes("NVTS-Docs"));
    assert.ok(!pixi.consumers.includes("NVTS-PDF"));
    assert.ok(!pixi.consumers.includes("NVTS-Sheets"));
});
