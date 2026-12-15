import test from 'node:test';
import assert from 'node:assert/strict';
import { listLibraries } from '../../libraries/registry/index.mjs';

test('ONNX Runtime Web 1.31.1 is vendored and awaits post-integration browser validation', () => {
    const onnx = listLibraries().find(({ id }) => id === 'onnxruntime-web');

    assert.ok(onnx, 'ONNX Runtime Web must be registered');
    assert.equal(onnx.version, '1.31.1');
    assert.equal(onnx.status, 'vendored-pending-browser-validation');
    assert.deepEqual(onnx.consumers, []);
});