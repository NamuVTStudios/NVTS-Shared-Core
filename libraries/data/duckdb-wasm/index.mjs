export const DUCKDB_WASM_VERSION = '1.32.0';
export const DUCKDB_PRIVATE_ARROW_VERSION = '17.0.0';

let duckDBRuntimePromise;
let privateArrowPromise;
let publicArrowPromise;

export function getDuckDBWasmBundles() {
    return {
        mvp: {
            mainModule: new URL('./vendor/duckdb/duckdb-mvp.wasm', import.meta.url).href,
            mainWorker: new URL('./vendor/duckdb/duckdb-browser-mvp.worker.js', import.meta.url).href
        },
        eh: {
            mainModule: new URL('./vendor/duckdb/duckdb-eh.wasm', import.meta.url).href,
            mainWorker: new URL('./vendor/duckdb/duckdb-browser-eh.worker.js', import.meta.url).href
        }
    };
}

function loadDuckDBRuntime() {
    if (!duckDBRuntimePromise) {
        duckDBRuntimePromise = import('./vendor/duckdb/duckdb-browser.mjs').catch((error) => {
            duckDBRuntimePromise = undefined;
            throw new Error(`[NVTS Shared Core] DuckDB-Wasm ${DUCKDB_WASM_VERSION} failed to load: ${error.message}`);
        });
    }
    return duckDBRuntimePromise;
}

function loadPrivateArrow() {
    if (!privateArrowPromise) {
        privateArrowPromise = import('./vendor/arrow17/Arrow.dom.mjs').catch((error) => {
            privateArrowPromise = undefined;
            throw new Error(`[NVTS Shared Core] Private Apache Arrow ${DUCKDB_PRIVATE_ARROW_VERSION} failed to load: ${error.message}`);
        });
    }
    return privateArrowPromise;
}

async function loadPublicArrow() {
    if (!publicArrowPromise) {
        publicArrowPromise = import('../apache-arrow/index.mjs')
            .then((adapter) => adapter.loadApacheArrow())
            .catch((error) => {
                publicArrowPromise = undefined;
                throw new Error(`[NVTS Shared Core] Public Apache Arrow 21.2.0 failed to load for DuckDB IPC: ${error.message}`);
            });
    }
    return publicArrowPromise;
}

export async function createDuckDB(options = {}) {
    if (typeof Worker !== 'function') {
        throw new Error('[NVTS Shared Core] DuckDB-Wasm requires a browser Web Worker environment.');
    }

    const duckdb = await loadDuckDBRuntime();
    const bundles = getDuckDBWasmBundles();
    const bundle = await duckdb.selectBundle(bundles);
    if (!bundle || !bundle.mainModule || !bundle.mainWorker) {
        throw new Error('[NVTS Shared Core] DuckDB-Wasm could not select a supported local MVP/EH bundle.');
    }

    const worker = new Worker(bundle.mainWorker, { name: 'nvts-duckdb-wasm' });
    const database = new duckdb.AsyncDuckDB(options.logger ?? new duckdb.VoidLogger(), worker);

    try {
        await database.instantiate(bundle.mainModule, bundle.pthreadWorker ?? null);
        if (options.openOptions != null) {
            await database.open(options.openOptions);
        }
        const connection = await database.connect();
        const selectedBundle = bundle.mainWorker === bundles.eh.mainWorker ? 'eh' : 'mvp';
        return createConnectionFacade({ connection, database, worker, selectedBundle });
    } catch (error) {
        try { await database.terminate(); } catch {}
        try { worker.terminate(); } catch {}
        throw new Error(`[NVTS Shared Core] DuckDB-Wasm ${DUCKDB_WASM_VERSION} initialization failed: ${error.message}`);
    }
}

function createConnectionFacade({ connection, database, worker, selectedBundle }) {
    let closed = false;

    function assertOpen() {
        if (closed) {
            throw new Error('[NVTS Shared Core] DuckDB connection is already closed.');
        }
    }

    async function query(sql) {
        assertOpen();
        if (typeof sql !== 'string' || sql.trim().length === 0) {
            throw new TypeError('DuckDB query requires a non-empty SQL string.');
        }
        const [privateArrow, publicArrow] = await Promise.all([loadPrivateArrow(), loadPublicArrow()]);
        const privateResult = await connection.query(sql);
        const ipcPayload = privateArrow.tableToIPC(privateResult, 'stream');
        return publicArrow.tableFromIPC(ipcPayload);
    }

    async function insertArrowTable(table, tableName) {
        assertOpen();
        if (!table || typeof table !== 'object') {
            throw new TypeError('insertArrowTable requires an Apache Arrow table.');
        }
        if (typeof tableName !== 'string' || tableName.trim().length === 0) {
            throw new TypeError('insertArrowTable requires a non-empty destination table name.');
        }
        const publicArrow = await loadPublicArrow();
        const ipcPayload = publicArrow.tableToIPC(table, 'stream');
        await connection.insertArrowFromIPCStream(ipcPayload, tableName);
    }

    async function close() {
        if (closed) return;
        closed = true;
        try {
            await connection.close();
        } finally {
            try {
                await database.terminate();
            } finally {
                worker.terminate();
            }
        }
    }

    return Object.freeze({
        version: DUCKDB_WASM_VERSION,
        privateArrowVersion: DUCKDB_PRIVATE_ARROW_VERSION,
        bundle: selectedBundle,
        query,
        insertArrowTable,
        close
    });
}