import test from "node:test";
import assert from "node:assert/strict";
import {
    YJS_VERSION,
    applyYDocumentUpdate,
    createYDocument,
    destroyYDocument,
    encodeYDocumentState,
    loadYjs,
    observeYDocumentUpdates,
} from "../../libraries/collaboration/yjs/index.mjs";

test("Yjs adapter loads the pinned official ESM runtime", async () => {
    const runtime = await loadYjs();
    assert.equal(YJS_VERSION, "13.6.33");
    assert.equal(runtime.version, "13.6.33");
    assert.equal(typeof runtime.Doc, "function");
    assert.equal(typeof runtime.applyUpdate, "function");
});

test("Yjs documents create shared types and encode document state", async () => {
    const document = await createYDocument();
    const settings = document.getMap("settings");
    settings.set("theme", "dark");
    settings.set("language", "es");
    const update = await encodeYDocumentState(document);
    assert.ok(update instanceof Uint8Array);
    assert.ok(update.byteLength > 0);
    destroyYDocument(document);
});

test("Yjs merges concurrent document updates without losing independent fields", async () => {
    const left = await createYDocument();
    const right = await createYDocument();
    try {
        left.getMap("settings").set("theme", "dark");
        right.getMap("settings").set("language", "es");
        await applyYDocumentUpdate(right, await encodeYDocumentState(left));
        await applyYDocumentUpdate(left, await encodeYDocumentState(right));
        assert.deepEqual(left.getMap("settings").toJSON(), right.getMap("settings").toJSON());
        assert.equal(left.getMap("settings").get("theme"), "dark");
        assert.equal(left.getMap("settings").get("language"), "es");
    } finally {
        destroyYDocument(left);
        destroyYDocument(right);
    }
});

test("Yjs update observer can be unsubscribed and updates are idempotent", async () => {
    const source = await createYDocument();
    const target = await createYDocument();
    let eventCount = 0;
    const unsubscribe = observeYDocumentUpdates(source, ({ update }) => {
        assert.ok(update instanceof Uint8Array);
        eventCount += 1;
    });
    source.getArray("items").push(["first"]);
    unsubscribe();
    source.getArray("items").push(["second"]);
    const update = await encodeYDocumentState(source);
    await applyYDocumentUpdate(target, update);
    await applyYDocumentUpdate(target, update);
    assert.equal(eventCount, 1);
    assert.deepEqual(target.getArray("items").toArray(), ["first", "second"]);
    destroyYDocument(source);
    destroyYDocument(target);
});

test("Yjs adapter validates documents, updates and observer callbacks", async () => {
    const document = await createYDocument();
    await assert.rejects(() => applyYDocumentUpdate(document, "not-an-update"), /Uint8Array/);
    assert.throws(() => observeYDocumentUpdates(document, null), /callback/);
    assert.throws(() => destroyYDocument(null), /valid Yjs document/);
    destroyYDocument(document);
});