import type * as Yjs from "./vendor/yjs/src/index";

export type YDocument = Yjs.Doc;
export type YDocumentOptions = ConstructorParameters<typeof Yjs.Doc>[0];
export interface YDocumentUpdateEvent {
    update: Uint8Array;
    origin: unknown;
    document: Yjs.Doc;
    transaction: unknown;
}

export declare const YJS_VERSION: string;
export declare function loadYjs(): Promise<typeof Yjs & { version: string }>;
export declare function createYDocument(options?: YDocumentOptions): Promise<Yjs.Doc>;
export declare function encodeYDocumentState(document: Yjs.Doc, encodedTarget?: Uint8Array): Promise<Uint8Array>;
export declare function applyYDocumentUpdate(document: Yjs.Doc, update: Uint8Array, origin?: unknown): Promise<void>;
export declare function observeYDocumentUpdates(document: Yjs.Doc, callback: (event: YDocumentUpdateEvent) => void): () => void;
export declare function destroyYDocument(document: Yjs.Doc): void;