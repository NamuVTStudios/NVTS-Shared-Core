import test from 'node:test';
import assert from 'node:assert/strict';
import * as duckdbAdapter from '../../libraries/data/duckdb-wasm/index.mjs';
const {
    DUCKDB_WASM_VERSION,
    DUCKDB_PRIVATE_ARROW_VERSION,
    createDuckDB,
    getDuckDBWasmBundles
} = duckdbAdapter;

test('DuckDB-Wasm adapter exposes the pinned browser runtime and isolated Arrow version', () => {
    assert.equal(DUCKDB_WASM_VERSION, '1.32.0');
    assert.equal(DUCKDB_PRIVATE_ARROW_VERSION, '17.0.0');
    assert.equal(typeof createDuckDB, 'function');
});

test('DuckDB-Wasm exposes only locally hosted single-threaded MVP and EH bundles', () => {
    const bundles = getDuckDBWasmBundles();
    assert.deepEqual(Object.keys(bundles).sort(), ['eh', 'mvp']);
    assert.match(bundles.mvp.mainModule, /vendor\/duckdb\/duckdb-mvp\.wasm$/);
    assert.match(bundles.mvp.mainWorker, /vendor\/duckdb\/duckdb-browser-mvp\.worker\.js$/);
    assert.match(bundles.eh.mainModule, /vendor\/duckdb\/duckdb-eh\.wasm$/);
    assert.match(bundles.eh.mainWorker, /vendor\/duckdb\/duckdb-browser-eh\.worker\.js$/);
    for (const bundle of Object.values(bundles)) {
        assert.doesNotMatch(bundle.mainModule, /jsdelivr|https?:\/\//i);
        assert.doesNotMatch(bundle.mainWorker, /jsdelivr|https?:\/\//i);
    }
});

test('DuckDB-Wasm public adapter exposes Arrow 21 IPC-safe operations without exposing Arrow 17 objects', () => {
    assert.equal(typeof createDuckDB, 'function');
    assert.deepEqual(Object.keys(duckdbAdapter).sort(), [
        'DUCKDB_PRIVATE_ARROW_VERSION',
        'DUCKDB_WASM_VERSION',
        'createDuckDB',
        'getDuckDBWasmBundles'
    ]);
});