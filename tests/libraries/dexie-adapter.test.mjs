import test from "node:test";
import assert from "node:assert/strict";
import {
    DEXIE_VERSION,
    createDexieDatabase,
    isIndexedDBAvailable,
    loadDexie,
} from "../../libraries/storage/dexie/index.mjs";

test("Dexie runtime loads the pinned vendor distribution", async () => {
    const runtime = await loadDexie();
    assert.equal(DEXIE_VERSION, "4.4.7");
    assert.equal(runtime.version, DEXIE_VERSION);
    assert.equal(typeof runtime.Dexie, "function");
});

test("Dexie factory validates configuration before opening a database", async () => {
    await assert.rejects(createDexieDatabase({ name: "", version: 1, stores: { records: "++id" } }), /non-empty string/);
    await assert.rejects(createDexieDatabase({ name: "invalid-version", version: 0, stores: { records: "++id" } }), /positive safe integer/);
    await assert.rejects(createDexieDatabase({ name: "invalid-stores", version: 1, stores: {} }), /non-empty object/);
    await assert.rejects(createDexieDatabase({ name: "invalid-schema", version: 1, stores: { records: " " } }), /schema string/);
});

test("IndexedDB capability reflects the current runtime", () => {
    assert.equal(isIndexedDBAvailable(), typeof globalThis.indexedDB !== "undefined" && typeof globalThis.indexedDB.open === "function");
});

test("database factory reports unsupported hosts clearly", async (t) => {
    if (isIndexedDBAvailable()) {
        t.skip("The host exposes IndexedDB; browser persistence is verified separately.");
        return;
    }
    await assert.rejects(createDexieDatabase({ name: "unsupported-host", version: 1, stores: { records: "++id" } }), /requires IndexedDB/);
});