# ONNX Runtime Web Ã¢â‚¬â€ NVTS Shared Core

- Upstream package: `onnxruntime-web`
- Pinned version: `1.31.1`
- License: MIT
- Shared Core service: `onnxInference`
- Consumers: none assigned yet (`consumers: []`)
- Integration status: `runtime-browser-validated` (Chrome post-integration validation passed on 2026-12-15)

## Included browser providers

| Provider | Entry bundle | WASM glue | WASM binary |
| --- | --- | --- | --- |
| CPU | `vendor/wasm/ort.wasm.bundle.min.mjs` | `ort-wasm-simd-threaded.mjs` | `ort-wasm-simd-threaded.wasm` |
| WebGPU | `vendor/webgpu/ort.webgpu.bundle.min.mjs` | `ort-wasm-simd-threaded.asyncify.mjs` | `ort-wasm-simd-threaded.asyncify.wasm` |

Both provider bundles are loaded lazily. Their matching WASM glue and binary URLs are configured locally by the public adapter. The runtime uses `numThreads = 1` and `proxy = false`; it does not require cross-origin isolation for this configuration.

WebGPU uses the Native WebGPU EP build with Asyncify. The JSEP, JSPI, WebGL and all-provider bundles are intentionally not included in this first integration.

## Usage

```js
import { loadONNXRuntime } from '@nvts/shared-core/libraries/onnxruntime-web';

const ort = await loadONNXRuntime('wasm');
const session = await ort.InferenceSession.create(modelBytes, {
    executionProviders: ['wasm']
});

const gpuOrt = await loadONNXRuntime('webgpu');
const gpuSession = await gpuOrt.InferenceSession.create(modelBytes, {
    executionProviders: ['webgpu']
});
```

Choose one provider explicitly for each session. The adapter does not silently switch providers or add a fallback policy. Applications can decide whether and when to fall back from WebGPU to WASM.

## Legal files

`licenses/ONNX-RUNTIME-WEB-MIT-LICENSE.txt` contains the upstream MIT license. `licenses/THIRD-PARTY-NOTICES.txt` preserves the upstream third-party notices for dependencies incorporated into the browser bundles.

## Validation

Post-integration Chrome 158 validation passed on 2026-12-15 using the vendored Shared Core files. CPU WASM and Native WebGPU EP both completed Sigmoid(0)=0.5 inference, all six local runtime resources loaded, and no JavaScript, MJS or WASM runtime requests failed.