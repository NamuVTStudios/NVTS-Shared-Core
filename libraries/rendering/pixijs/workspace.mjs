import { getPixiGlobal, createPixiApplication } from './adapters/index.mjs';
import { loadPixiJS } from './integration/index.mjs';

const DEFAULT_PREFERENCE = ['webgpu', 'webgl'];

function resolveBrowserScope(host, options) {
    const documentRef = options.documentRef ?? host.ownerDocument ?? globalThis.document;
    const scope = options.scope ?? documentRef?.defaultView ?? globalThis;
    return { documentRef, scope };
}

function destroyApplication(application, canvas) {
    try {
        application?.destroy({ removeView: true }, { children: true });
    } finally {
        if (canvas?.parentNode) {
            canvas.parentNode.removeChild(canvas);
        }
    }
}

/**
 * Creates a PixiJS application attached to an application-owned viewport.
 * Domain models and editor controls remain in the consuming program.
 */
export async function createPixiWorkspace(host, options = {}) {
    if (!host || typeof host.appendChild !== 'function') {
        throw new TypeError('A DOM viewport element is required to create a PixiJS workspace.');
    }

    const { documentRef, scope } = resolveBrowserScope(host, options);
    if (!documentRef?.createElement) {
        throw new Error('A browser document is required to initialize PixiJS.');
    }

    await loadPixiJS({
        scope,
        documentRef,
        nonce: options.nonce,
        crossOrigin: options.crossOrigin,
    });

    const pixi = getPixiGlobal(scope);
    const application = createPixiApplication({}, scope);
    let canvas;

    try {
        await application.init({
            resizeTo: host,
            preference: options.preference ?? DEFAULT_PREFERENCE,
            backgroundColor: options.backgroundColor ?? 0x252c36,
            antialias: options.antialias ?? true,
            autoDensity: true,
            resolution: options.resolution ?? Math.min(scope.devicePixelRatio || 1, 2),
        });

        canvas = application.canvas;
        canvas.setAttribute('aria-label', options.canvasLabel ?? 'PixiJS interactive workspace');
        canvas.style.display = 'block';
        canvas.style.width = '100%';
        canvas.style.height = '100%';
        host.appendChild(canvas);
    } catch (error) {
        destroyApplication(application, canvas);
        throw error;
    }

    let destroyed = false;

    return {
        pixi,
        application,
        stage: application.stage,
        canvas,
        destroy() {
            if (destroyed) return;
            destroyed = true;
            destroyApplication(application, canvas);
        },
    };
}

/** Fits a virtual PixiJS scene into a DOM viewport and returns its transform. */
export function fitPixiScene(world, viewport, width, height, options = {}) {
    if (!world?.position?.set || !world?.scale?.set || !viewport) {
        throw new TypeError('A PixiJS container and a viewport are required.');
    }

    const padding = Math.max(0, Number(options.padding ?? 48));
    const zoom = Math.max(0.05, Number(options.zoom ?? 1));
    const sceneWidth = Math.max(1, Number(width));
    const sceneHeight = Math.max(1, Number(height));
    const availableWidth = Math.max(1, viewport.clientWidth - padding * 2);
    const availableHeight = Math.max(1, viewport.clientHeight - padding * 2);
    const scale = Math.min(availableWidth / sceneWidth, availableHeight / sceneHeight) * zoom;
    const x = (viewport.clientWidth - sceneWidth * scale) / 2;
    const y = (viewport.clientHeight - sceneHeight * scale) / 2;

    world.position.set(x, y);
    world.scale.set(scale, scale);
    return Object.freeze({ scale, x, y, width: sceneWidth, height: sceneHeight });
}

export function clearPixiContainer(container) {
    if (!container?.removeChildren) return;
    const children = container.removeChildren();
    for (const child of children) {
        child.destroy?.({ children: true });
    }
}
