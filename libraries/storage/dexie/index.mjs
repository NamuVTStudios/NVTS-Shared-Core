const DEXIE_RELEASE_VERSION = "4.4.7";
let dexieModulePromise = null;

function isRecord(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
}

function validateDatabaseName(name) {
    if (typeof name !== "string" || name.trim().length === 0) {
        throw new TypeError("Dexie database name must be a non-empty string.");
    }
    return name.trim();
}

function validateDatabaseConfig(config) {
    if (!isRecord(config)) {
        throw new TypeError("Dexie database configuration must be an object.");
    }
    const name = validateDatabaseName(config.name);
    if (!Number.isSafeInteger(config.version) || config.version < 1) {
        throw new TypeError("Dexie database version must be a positive safe integer.");
    }
    if (!isRecord(config.stores) || Object.keys(config.stores).length === 0) {
        throw new TypeError("Dexie stores must be a non-empty object.");
    }
    for (const [storeName, schema] of Object.entries(config.stores)) {
        if (storeName.trim().length === 0 || typeof schema !== "string" || schema.trim().length === 0) {
            throw new TypeError("Every Dexie store must have a non-empty name and schema string.");
        }
    }
    if (config.options !== undefined && !isRecord(config.options)) {
        throw new TypeError("Dexie options must be an object when provided.");
    }
    return { name, version: config.version, stores: { ...config.stores }, options: config.options };
}

function resolveDexieConstructor(module) {
    if (typeof module.Dexie === "function") return module.Dexie;
    if (typeof module.default === "function") return module.default;
    if (typeof module.default?.Dexie === "function") return module.default.Dexie;
    throw new TypeError("The vendored Dexie module does not expose a constructor.");
}

function assertIndexedDBAvailable() {
    if (!isIndexedDBAvailable()) {
        throw new Error("Dexie requires IndexedDB. Use this runtime in a browser or an IndexedDB-compatible host.");
    }
}

export const DEXIE_VERSION = DEXIE_RELEASE_VERSION;

export function isIndexedDBAvailable() {
    return typeof globalThis.indexedDB !== "undefined" && typeof globalThis.indexedDB.open === "function";
}

export async function loadDexie() {
    if (!dexieModulePromise) {
        dexieModulePromise = import("./vendor/dexie.mjs")
            .then((module) => ({ Dexie: resolveDexieConstructor(module), version: DEXIE_RELEASE_VERSION }))
            .catch((error) => {
                dexieModulePromise = null;
                throw error;
            });
    }
    return dexieModulePromise;
}

export async function createDexieDatabase(config) {
    const normalized = validateDatabaseConfig(config);
    assertIndexedDBAvailable();
    const { Dexie } = await loadDexie();
    const database = new Dexie(normalized.name, normalized.options);
    database.version(normalized.version).stores(normalized.stores);
    return database;
}

export async function deleteDexieDatabase(name) {
    const databaseName = validateDatabaseName(name);
    assertIndexedDBAvailable();
    const { Dexie } = await loadDexie();
    await Dexie.delete(databaseName);
}