const YJS_RELEASE_VERSION = "13.6.33";
let yjsModulePromise = null;

function assertDocument(document) {
    if (!document || typeof document.getMap !== "function" || typeof document.destroy !== "function") {
        throw new TypeError("Expected a valid Yjs document.");
    }
}

function assertUpdate(update) {
    if (!(update instanceof Uint8Array)) {
        throw new TypeError("Yjs updates must be provided as Uint8Array values.");
    }
}

export const YJS_VERSION = YJS_RELEASE_VERSION;

export async function loadYjs() {
    if (!yjsModulePromise) {
        yjsModulePromise = import("./vendor/yjs/yjs.mjs")
            .then((module) => Object.freeze({ ...module, version: YJS_RELEASE_VERSION }))
            .catch((error) => {
                yjsModulePromise = null;
                throw error;
            });
    }
    return yjsModulePromise;
}

export async function createYDocument(options = {}) {
    if (options === null || typeof options !== "object" || Array.isArray(options)) {
        throw new TypeError("Yjs document options must be an object.");
    }
    const runtime = await loadYjs();
    return new runtime.Doc(options);
}

export async function encodeYDocumentState(document, encodedTarget) {
    assertDocument(document);
    if (encodedTarget !== undefined) assertUpdate(encodedTarget);
    const runtime = await loadYjs();
    return runtime.encodeStateAsUpdate(document, encodedTarget);
}

export async function applyYDocumentUpdate(document, update, origin = null) {
    assertDocument(document);
    assertUpdate(update);
    const runtime = await loadYjs();
    runtime.applyUpdate(document, update, origin);
}

export function observeYDocumentUpdates(document, callback) {
    assertDocument(document);
    if (typeof callback !== "function") {
        throw new TypeError("Yjs update observer callback must be a function.");
    }
    const listener = (update, origin, currentDocument, transaction) => {
        callback({ update: new Uint8Array(update), origin, document: currentDocument, transaction });
    };
    document.on("update", listener);
    return () => document.off("update", listener);
}

export function destroyYDocument(document) {
    assertDocument(document);
    document.destroy();
}