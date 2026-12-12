import test from 'node:test';
import assert from 'node:assert/strict';
import { clearPixiContainer, createPixiWorkspace, fitPixiScene } from '../../libraries/rendering/pixijs/workspace.mjs';

function createFakeBrowser() {
    const canvas = {
        style: {},
        attributes: {},
        parentNode: null,
        setAttribute(name, value) { this.attributes[name] = value; },
    };
    const host = {
        ownerDocument: null,
        children: [],
        clientWidth: 900,
        clientHeight: 600,
        appendChild(child) {
            child.parentNode = this;
            this.children.push(child);
            return child;
        },
        removeChild(child) {
            this.children = this.children.filter((item) => item !== child);
            child.parentNode = null;
            return child;
        },
    };
    const documentRef = { createElement() {}, defaultView: null };
    host.ownerDocument = documentRef;
    const calls = { init: null, destroy: 0 };
    class Application {
        constructor() {
            this.canvas = canvas;
            this.stage = {};
        }
        async init(options) { calls.init = options; }
        destroy() { calls.destroy += 1; }
    }
    const scope = { PIXI: { Application }, devicePixelRatio: 2 };
    documentRef.defaultView = scope;
    return { canvas, host, scope, documentRef, calls };
}

test('createPixiWorkspace initializes the Shared Core adapter and attaches one canvas', async () => {
    const browser = createFakeBrowser();
    const workspace = await createPixiWorkspace(browser.host, {
        scope: browser.scope,
        documentRef: browser.documentRef,
    });

    assert.equal(browser.host.children.length, 1);
    assert.equal(browser.host.children[0], browser.canvas);
    assert.equal(browser.canvas.attributes['aria-label'], 'PixiJS interactive workspace');
    assert.equal(browser.calls.init.resizeTo, browser.host);
    assert.deepEqual(browser.calls.init.preference, ['webgpu', 'webgl']);
    assert.equal(browser.calls.init.resolution, 2);
    assert.equal(workspace.stage, workspace.application.stage);

    workspace.destroy();
    workspace.destroy();
    assert.equal(browser.host.children.length, 0);
    assert.equal(browser.calls.destroy, 1);
});

test('createPixiWorkspace rejects a missing viewport', async () => {
    await assert.rejects(() => createPixiWorkspace(null), /DOM viewport element is required/);
});

test('fitPixiScene preserves aspect ratio and centers the scene', () => {
    const world = {
        position: { value: null, set(x, y) { this.value = [x, y]; } },
        scale: { value: null, set(x, y) { this.value = [x, y]; } },
    };
    const transform = fitPixiScene(world, { clientWidth: 1000, clientHeight: 700 }, 1600, 900, { padding: 50 });

    assert.equal(transform.scale, 0.5625);
    assert.deepEqual(world.scale.value, [transform.scale, transform.scale]);
    assert.deepEqual(world.position.value, [50, 96.875]);
});

test('clearPixiContainer destroys removed display objects', () => {
    const destroyed = [];
    const container = {
        removeChildren() {
            return [
                { destroy: () => destroyed.push('first') },
                { destroy: () => destroyed.push('second') },
            ];
        },
    };

    clearPixiContainer(container);
    assert.deepEqual(destroyed, ['first', 'second']);
    assert.doesNotThrow(() => clearPixiContainer(null));
});
