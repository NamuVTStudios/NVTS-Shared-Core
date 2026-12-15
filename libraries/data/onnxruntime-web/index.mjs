export const ONNX_RUNTIME_WEB_VERSION = '1.31.1';
export const ONNX_RUNTIME_WEB_PROVIDERS = Object.freeze(['wasm', 'webgpu']);

const providerConfigurations = Object.freeze({
    wasm: Object.freeze({
        bundle: './vendor/wasm/ort.wasm.bundle.min.mjs',
        mjs: './vendor/wasm/ort-wasm-simd-threaded.mjs',
        wasm: './vendor/wasm/ort-wasm-simd-threaded.wasm',
        load: () => import('./vendor/wasm/ort.wasm.bundle.min.mjs')
    }),
    webgpu: Object.freeze({
        bundle: './vendor/webgpu/ort.webgpu.bundle.min.mjs',
        mjs: './vendor/webgpu/ort-wasm-simd-threaded.asyncify.mjs',
        wasm: './vendor/webgpu/ort-wasm-simd-threaded.asyncify.wasm',
        load: () => import('./vendor/webgpu/ort.webgpu.bundle.min.mjs')
    })
});

const runtimePromises = new Map();

function getProviderConfiguration(provider) {
    if (!Object.prototype.hasOwnProperty.call(providerConfigurations, provider)) {
        throw new TypeError(
            `[NVTS Shared Core] Unsupported ONNX Runtime Web provider: ${String(provider)}. ` +
            'Supported providers: wasm, webgpu.'
        );
    }

    return providerConfigurations[provider];
}

export function getONNXRuntimeAssetUrls(provider = 'wasm') {
    const configuration = getProviderConfiguration(provider);

    return Object.freeze({
        bundle: new URL(configuration.bundle, import.meta.url),
        wasmMjs: new URL(configuration.mjs, import.meta.url),
        wasm: new URL(configuration.wasm, import.meta.url)
    });
}

function configureRuntime(runtime, provider) {
    if (!runtime || !runtime.env || !runtime.env.wasm || !runtime.InferenceSession) {
        throw new Error('The selected ONNX Runtime Web bundle does not expose the expected browser API.');
    }

    const assets = getONNXRuntimeAssetUrls(provider);

    runtime.env.wasm.numThreads = 1;
    runtime.env.wasm.proxy = false;
    runtime.env.wasm.wasmPaths = {
        mjs: assets.wasmMjs,
        wasm: assets.wasm
    };

    return runtime;
}

export function loadONNXRuntime(provider = 'wasm') {
    const configuration = getProviderConfiguration(provider);
    const cachedPromise = runtimePromises.get(provider);

    if (cachedPromise) {
        return cachedPromise;
    }

    const pendingPromise = configuration.load()
        .then((runtime) => configureRuntime(runtime, provider))
        .catch((error) => {
            runtimePromises.delete(provider);
            const message = error && error.message ? error.message : String(error);
            throw new Error(
                `[NVTS Shared Core] ONNX Runtime Web ${ONNX_RUNTIME_WEB_VERSION} (${provider}) failed to load: ${message}`
            );
        });

    runtimePromises.set(provider, pendingPromise);
    return pendingPromise;
}