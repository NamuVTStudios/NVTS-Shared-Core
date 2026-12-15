export const APACHE_ARROW_VERSION = '21.2.0';

let arrowModulePromise;

export function loadApacheArrow() {
    if (arrowModulePromise) {
        return arrowModulePromise;
    }

    arrowModulePromise = import('./runtime/Arrow.dom.js').catch((error) => {
        arrowModulePromise = undefined;
        throw new Error(`[NVTS Shared Core] Apache Arrow ${APACHE_ARROW_VERSION} failed to load: ${error.message}`);
    });

    return arrowModulePromise;
}