import test from "node:test";
import assert from "node:assert/strict";
import { getLibrariesForProgram, listLibraries } from "../../libraries/registry/index.mjs";

test("library registry contains the twelve registered runtimes", () => {
    const ids = listLibraries().map(({ id }) => id);
    assert.deepEqual(new Set(ids), new Set([
        "opencolorio",
        "openimageio",
        "rapier-2d",
        "rapier-3d",
        "gsap",
        "babylonjs",
        "pixijs",
        "dexie",
        "yjs",
        "apache-arrow",
        "duckdb-wasm",
        "onnxruntime-web",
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


test("Dexie is registered as local IndexedDB storage and has no consumer assignments yet", () => {
    const dexie = listLibraries().find(({ id }) => id === "dexie");
    assert.ok(dexie);
    assert.equal(dexie.version, "4.4.7");
    assert.equal(dexie.kind, "local-database");
    assert.equal(dexie.runtime, "javascript-browser-indexeddb");
    assert.equal(dexie.service, "localDatabase");
    assert.deepEqual(dexie.consumers, []);
});

test("Yjs is registered as CRDT collaboration and has no consumer assignments yet", () => {
    const yjs = listLibraries().find(({ id }) => id === "yjs");
    assert.ok(yjs);
    assert.equal(yjs.version, "13.6.33");
    assert.equal(yjs.kind, "crdt-collaboration");
    assert.equal(yjs.runtime, "javascript-esm-crdt");
    assert.equal(yjs.service, "collaborationDocuments");
    assert.deepEqual(yjs.consumers, []);
});
test("Apache Arrow JS is browser-validated columnar data and has no consumer assignments", () => {
    const arrow = listLibraries().find(({ id }) => id === "apache-arrow");
    assert.ok(arrow);
    assert.equal(arrow.version, "21.2.0");
    assert.equal(arrow.status, "runtime-browser-validated");
    assert.equal(arrow.service, "columnar-data");
    assert.deepEqual(arrow.consumers, []);
});
test("DuckDB-Wasm is browser SQL analytics with private Arrow 17 and no consumer assignments", () => {
    const duckdb = listLibraries().find(({ id }) => id === "duckdb-wasm");
    assert.ok(duckdb);
    assert.equal(duckdb.version, "1.32.0");
    assert.equal(duckdb.kind, "analytical-database");
    assert.equal(duckdb.runtime, "javascript-webassembly-browser-sql");
    assert.equal(duckdb.service, "duckdbWasm");
    assert.equal(duckdb.status, "runtime-browser-validated");
    assert.deepEqual(duckdb.consumers, []);
});

test("ONNX Runtime Web is registered as browser inference and has no consumer assignments yet", () => {
    const onnx = listLibraries().find(({ id }) => id === "onnxruntime-web");
    assert.ok(onnx);
    assert.equal(onnx.version, "1.31.1");
    assert.equal(onnx.kind, "machine-learning-inference");
    assert.equal(onnx.runtime, "javascript-webassembly-browser-onnx-inference");
    assert.equal(onnx.service, "onnxInference");
    assert.equal(onnx.status, "vendored-pending-browser-validation");
    assert.deepEqual(onnx.consumers, []);
});