export interface BabylonVector3Like { x?: number; y?: number; z?: number; }
export interface BabylonPrimitiveOptions {
    id?: string;
    size?: number;
    diameter?: number;
    height?: number;
    segments?: number;
    tessellation?: number;
    position?: BabylonVector3Like;
    rotation?: BabylonVector3Like;
    scaling?: BabylonVector3Like;
    color?: string;
}
export interface BabylonWorkspace {
    readonly BABYLON: any;
    readonly engine: any;
    readonly scene: any;
    readonly camera: any;
    addPrimitive(type: "box" | "sphere" | "cylinder", options?: BabylonPrimitiveOptions): any;
    removePrimitive(id: string): boolean;
    resize(): void;
    dispose(): void;
}
export declare function createBabylonWorkspace(options: { canvas: HTMLCanvasElement; camera?: { alpha?: number; beta?: number; radius?: number }; ground?: boolean; groundSize?: number; engineOptions?: Record<string, unknown>; loadRuntime?: () => Promise<{ BABYLON: any; createBabylonEngine: Function }>; ResizeObserverClass?: typeof ResizeObserver }): Promise<BabylonWorkspace>;
