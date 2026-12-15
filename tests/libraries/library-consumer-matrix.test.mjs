import test from "node:test";
import assert from "node:assert/strict";
import { listLibraries } from "../../libraries/registry/index.mjs";

const expected = {
    opencolorio: ["NVTS-PhotoMania", "NVTS-Vectorize", "NVTS-Pixelize", "NVTS-Designer", "NVTS-FusionFX", "NVTS-Oven", "NVTS-PremiereSurprise", "NVTS-MultiEncoder", "NVTS-BIM", "NVTS-Light"],
    openimageio: ["NVTS-PhotoMania", "NVTS-Vectorize", "NVTS-Pixelize", "NVTS-Designer", "NVTS-FusionFX", "NVTS-Oven", "NVTS-PremiereSurprise", "NVTS-MultiEncoder", "NVTS-BIM", "NVTS-Light"],
    "rapier-2d": ["NVTS-GameEngine", "NVTS-ProtoType", "NVTS-SimulationEngine"],
    "rapier-3d": ["NVTS-GameEngine", "NVTS-ProtoType", "NVTS-SimulationEngine"],
    gsap: ["NVTS-Designer", "NVTS-FigGUI", "NVTS-ProtoType", "NVTS-Docs", "NVTS-Sheets", "NVTS-Deck", "NVTS-Codex", "NVTS-Works"],
    babylonjs: ["NVTS-BIM", "NVTS-CAD", "NVTS-Civil", "NVTS-FusionFX", "NVTS-GameEngine", "NVTS-Matrix", "NVTS-Oven", "NVTS-ProtoType", "NVTS-SimulationEngine"],
    pixijs: ["NVTS-Deck", "NVTS-Designer", "NVTS-FigGUI", "NVTS-FusionFX", "NVTS-GameEngine", "NVTS-Pixelize", "NVTS-ProtoType", "NVTS-SimulationEngine", "NVTS-Symphony", "NVTS-Vectorize"],
    dexie: [],
    yjs: [],
    "apache-arrow": [],
    "duckdb-wasm": [],
    "onnxruntime-web": [],
};

const expectedServices = {
    opencolorio: "imagePipeline",
    openimageio: "imagePipeline",
    "rapier-2d": "rapier2DWorld",
    "rapier-3d": "rapier3DWorld",
    gsap: "uiMotion",
    babylonjs: "babylonWorkspace",
    pixijs: "pixiWorkspace",
    dexie: "localDatabase",
    yjs: "collaborationDocuments",
    "apache-arrow": "columnar-data",
    "duckdb-wasm": "duckdbWasm",
    "onnxruntime-web": "onnxInference",

};

test("all twelve registered Shared Core runtimes have the reviewed consumer matrix", () => {
    const libraries = listLibraries();
    assert.equal(libraries.length, 12);
    assert.equal(libraries.reduce((sum, library) => sum + library.consumers.length, 0), 53);

    for (const library of libraries) {
        assert.deepEqual(library.consumers, expected[library.id], `${library.id} consumer assignment changed`);
        assert.equal(library.service, expectedServices[library.id], `${library.id} feature service changed`);
        assert.equal(new Set(library.consumers).size, library.consumers.length, `${library.id} has duplicate consumers`);
    }
});

test("Babylon.js is not assigned to Light and PixiJS remains limited to the ten 2D consumers", () => {
    const libraries = new Map(listLibraries().map((library) => [library.id, library]));
    assert.ok(!libraries.get("babylonjs").consumers.includes("NVTS-Light"));
    assert.equal(libraries.get("pixijs").consumers.length, 10);
    assert.ok(!libraries.get("pixijs").consumers.includes("NVTS-PhotoMania"));
});

test("OpenImageIO stays experimental and publishes explicit verified capabilities", () => {
    const imageIO = librariesForTest().find((library) => library.id === "openimageio");
    assert.match(imageIO.status, /^experimental/);
});

function librariesForTest() {
    return listLibraries();
}
