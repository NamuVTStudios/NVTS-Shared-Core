export * from './runtime/Arrow.dom.js';

export declare const APACHE_ARROW_VERSION: '21.2.0';
export declare function loadApacheArrow(): Promise<typeof import('./runtime/Arrow.dom.js')>;