import test from 'node:test';
import assert from 'node:assert/strict';
import { APACHE_ARROW_VERSION, loadApacheArrow } from '../../libraries/data/apache-arrow/index.mjs';

test('Apache Arrow adapter exposes the pinned version and lazy loader', async () => {
    assert.equal(APACHE_ARROW_VERSION, '21.2.0');
    const first = await loadApacheArrow();
    const second = await loadApacheArrow();
    assert.equal(first, second);
    assert.equal(typeof first.tableFromArrays, 'function');
    assert.equal(typeof first.tableToIPC, 'function');
    assert.equal(typeof first.tableFromIPC, 'function');
});

test('Apache Arrow builds a typed in-memory table', async () => {
    const arrow = await loadApacheArrow();
    const table = arrow.tableFromArrays({
        id: new Int32Array([10, 20, 30]),
        label: ['alpha', 'beta', 'gamma']
    });

    assert.equal(table.numRows, 3);
    assert.deepEqual(Array.from(table.getChild('id').toArray()), [10, 20, 30]);
    assert.deepEqual(Array.from(table.getChild('label').toArray()), ['alpha', 'beta', 'gamma']);
});

test('Apache Arrow writes and reads an IPC file payload', async () => {
    const arrow = await loadApacheArrow();
    const original = arrow.tableFromArrays({
        id: new Int32Array([1, 2]),
        amount: new Float64Array([12.5, 27.75])
    });
    const payload = arrow.tableToIPC(original, 'file');
    const restored = arrow.tableFromIPC(payload);

    assert.equal(restored.numRows, 2);
    assert.deepEqual(Array.from(restored.getChild('id').toArray()), [1, 2]);
    assert.deepEqual(Array.from(restored.getChild('amount').toArray()), [12.5, 27.75]);
});