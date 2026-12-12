export interface PixiApplicationOptions {
    width?: number;
    height?: number;
    background?: number | string;
    antialias?: boolean;
    resolution?: number;
    autoDensity?: boolean;
    [key: string]: unknown;
}

export interface PixiApplication {
    init(options?: PixiApplicationOptions): Promise<void>;
    destroy(options?: unknown, options2?: unknown): void;
    canvas: HTMLCanvasElement;
    renderer: unknown;
    stage: unknown;
}

export interface PixiNamespace {
    Application: new (options?: PixiApplicationOptions) => PixiApplication;
    [key: string]: unknown;
}

export function getPixiGlobal(scope?: typeof globalThis): PixiNamespace;
export function createPixiApplication(options?: PixiApplicationOptions, scope?: typeof globalThis): PixiApplication;
export function loadPixiJS(options?: { src?: string; scope?: typeof globalThis; documentRef?: Document; nonce?: string; crossOrigin?: string }): Promise<PixiNamespace>;


export interface PixiWorkspaceOptions {
    backgroundColor?: number;
    antialias?: boolean;
    resolution?: number;
    preference?: string[];
    canvasLabel?: string;
    nonce?: string;
    crossOrigin?: string;
    documentRef?: Document;
    scope?: typeof globalThis;
}

export interface PixiWorkspace {
    pixi: PixiNamespace;
    application: PixiApplication;
    stage: PixiContainer;
    canvas: HTMLCanvasElement;
    destroy(): void;
}

export interface PixiContainer {
    addChild(child: unknown): unknown;
    removeChild(child: unknown): unknown;
    removeChildren(): unknown[];
    position: { set(x: number, y: number): void };
    scale: { set(x: number, y: number): void };
}

export interface PixiViewportTransform {
    scale: number;
    x: number;
    y: number;
    width: number;
    height: number;
}

export function createPixiWorkspace(host: HTMLElement, options?: PixiWorkspaceOptions): Promise<PixiWorkspace>;
export function fitPixiScene(world: PixiContainer, viewport: HTMLElement, width: number, height: number, options?: { padding?: number; zoom?: number }): PixiViewportTransform;
export function clearPixiContainer(container: PixiContainer): void;
