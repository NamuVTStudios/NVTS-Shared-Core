import type { Dexie as DexieInstance } from "./vendor/dexie";

export interface DexieDatabaseConfig {
    name: string;
    version: number;
    stores: Record<string, string>;
    options?: Record<string, unknown>;
}

export interface DexieRuntime {
    Dexie: typeof import("./vendor/dexie").Dexie;
    version: string;
}

export declare const DEXIE_VERSION: string;
export declare function isIndexedDBAvailable(): boolean;
export declare function loadDexie(): Promise<DexieRuntime>;
export declare function createDexieDatabase(config: DexieDatabaseConfig): Promise<DexieInstance>;
export declare function deleteDexieDatabase(name: string): Promise<void>;