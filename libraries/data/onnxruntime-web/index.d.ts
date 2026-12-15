export type ONNXRuntimeWebProvider = 'wasm' | 'webgpu';

export declare const ONNX_RUNTIME_WEB_VERSION: '1.31.1';
export declare const ONNX_RUNTIME_WEB_PROVIDERS: readonly ONNXRuntimeWebProvider[];

export interface ONNXRuntimeWebAssetUrls {
    readonly bundle: URL;
    readonly wasmMjs: URL;
    readonly wasm: URL;
}

export type ONNXTensorData =
    | Float32Array
    | Float64Array
    | Int8Array
    | Uint8Array
    | Uint8ClampedArray
    | Int16Array
    | Uint16Array
    | Int32Array
    | Uint32Array
    | BigInt64Array
    | BigUint64Array
    | readonly string[];

export interface ONNXTensor {
    readonly type: string;
    readonly data: ONNXTensorData;
    readonly dims: readonly number[];
}

export interface ONNXInferenceSession {
    run(
        feeds: Readonly<Record<string, ONNXTensor>>,
        options?: Record<string, unknown>
    ): Promise<Record<string, ONNXTensor>>;
    run(
        feeds: Readonly<Record<string, ONNXTensor>>,
        fetches: readonly string[] | Readonly<Record<string, ONNXTensor>>,
        options?: Record<string, unknown>
    ): Promise<Record<string, ONNXTensor>>;
    release(): Promise<void>;
}

export interface ONNXRuntimeWebModule {
    readonly env: {
        readonly wasm: {
            numThreads?: number;
            proxy?: boolean;
            wasmPaths?: {
                mjs?: URL | string;
                wasm?: URL | string;
            };
        };
    };
    readonly Tensor: new (
        type: string,
        data: ONNXTensorData,
        dims?: readonly number[]
    ) => ONNXTensor;
    readonly InferenceSession: {
        create(
            model: string | ArrayBuffer | Uint8Array,
            options?: Record<string, unknown>
        ): Promise<ONNXInferenceSession>;
    };
}

export declare function getONNXRuntimeAssetUrls(
    provider?: ONNXRuntimeWebProvider
): ONNXRuntimeWebAssetUrls;

export declare function loadONNXRuntime(
    provider?: ONNXRuntimeWebProvider
): Promise<ONNXRuntimeWebModule>;