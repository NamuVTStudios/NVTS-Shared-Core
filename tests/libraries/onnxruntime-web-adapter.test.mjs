import test from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
    ONNX_RUNTIME_WEB_PROVIDERS,
    ONNX_RUNTIME_WEB_VERSION,
    getONNXRuntimeAssetUrls
} from '../../libraries/data/onnxruntime-web/index.mjs';

test('ONNX Runtime Web adapter exposes the pinned version and supported providers', () => {
    assert.equal(ONNX_RUNTIME_WEB_VERSION, '1.31.1');
    assert.deepEqual(ONNX_RUNTIME_WEB_PROVIDERS, ['wasm', 'webgpu']);
});

test('ONNX Runtime Web resolves the CPU provider to its local matching WASM files', () => {
    const assets = getONNXRuntimeAssetUrls('wasm');

    assert.equal(assets.bundle.protocol, 'file:');
    assert.match(assets.bundle.pathname, /ort\.wasm\.bundle\.min\.mjs$/);
    assert.match(assets.wasmMjs.pathname, /ort-wasm-simd-threaded\.mjs$/);
    assert.match(assets.wasm.pathname, /ort-wasm-simd-threaded\.wasm$/);

    for (const url of Object.values(assets)) {
        assert.ok(statSync(fileURLToPath(url)).size > 0);
    }
});

test('ONNX Runtime Web resolves the WebGPU provider to its matching Asyncify files', () => {
    const assets = getONNXRuntimeAssetUrls('webgpu');

    assert.equal(assets.bundle.protocol, 'file:');
    assert.match(assets.bundle.pathname, /ort\.webgpu\.bundle\.min\.mjs$/);
    assert.match(assets.wasmMjs.pathname, /ort-wasm-simd-threaded\.asyncify\.mjs$/);
    assert.match(assets.wasm.pathname, /ort-wasm-simd-threaded\.asyncify\.wasm$/);

    for (const url of Object.values(assets)) {
        assert.ok(statSync(fileURLToPath(url)).size > 0);
    }
});

test('ONNX Runtime Web rejects unsupported providers without importing a bundle', () => {
    assert.throws(() => getONNXRuntimeAssetUrls('webgl'), /Unsupported ONNX Runtime Web provider/);
});