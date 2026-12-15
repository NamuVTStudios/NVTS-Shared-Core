import type { Table } from '../apache-arrow/runtime/Arrow.dom.js';

export declare const DUCKDB_WASM_VERSION: '1.32.0';
export declare const DUCKDB_PRIVATE_ARROW_VERSION: '17.0.0';

export type DuckDBWasmBundleName = 'mvp' | 'eh';

export interface DuckDBWasmBundle {
    mainModule: string;
    mainWorker: string;
}

export interface DuckDBWasmBundles {
    mvp: DuckDBWasmBundle;
    eh: DuckDBWasmBundle;
}

export interface DuckDBOptions {
    openOptions?: Record<string, unknown>;
    logger?: unknown;
}

export interface DuckDBClient {
    readonly version: typeof DUCKDB_WASM_VERSION;
    readonly privateArrowVersion: typeof DUCKDB_PRIVATE_ARROW_VERSION;
    readonly bundle: DuckDBWasmBundleName;
    query(sql: string): Promise<Table>;
    insertArrowTable(table: Table, tableName: string): Promise<void>;
    close(): Promise<void>;
}

export declare function getDuckDBWasmBundles(): DuckDBWasmBundles;
export declare function createDuckDB(options?: DuckDBOptions): Promise<DuckDBClient>;