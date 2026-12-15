import test from "node:test";
import assert from "node:assert/strict";
import { listLibraries } from "../../libraries/registry/index.mjs";

test("DuckDB-Wasm 1.32.0 is browser-validated and has no consumer assignments", () => {
    const duckdb = listLibraries().find(({ id }) => id === "duckdb-wasm");

    assert.ok(duckdb, "DuckDB-Wasm must be registered");
    assert.equal(duckdb.version, "1.32.0");
    assert.equal(duckdb.status, "runtime-browser-validated");
    assert.deepEqual(duckdb.consumers, []);
});