export type GSAPPluginName =
    | "cssRule"
    | "customEase"
    | "customBounce"
    | "customWiggle"
    | "easePack"
    | "inertia"
    | "draggable"
    | "scrollTrigger"
    | "scrollSmoother"
    | "scrollTo"
    | "splitText"
    | "scrambleText"
    | "text"
    | "drawSVG"
    | "morphSVG"
    | "motionPath"
    | "motionPathHelper"
    | "flip"
    | "observer"
    | "physics2D"
    | "physicsProps"
    | "pixi"
    | "easel"
    | "gsDevTools";

export interface GSAPPluginCatalogItem {
    name: GSAPPluginName;
    file: string;
    globalName: string;
    dependencies: readonly GSAPPluginName[];
    optionalPlugins: readonly GSAPPluginName[];
    developmentOnly: boolean;
    externalRuntime: string | null;
}

export type GSAPPluginSet = Partial<Record<GSAPPluginName, unknown>>;

export interface GSAPNamespace {
    readonly version: string;
    to(target: object, vars: Record<string, unknown>): any;
    from(target: object, vars: Record<string, unknown>): any;
    fromTo(target: object, fromVars: Record<string, unknown>, toVars: Record<string, unknown>): any;
    set(target: object, vars: Record<string, unknown>): any;
    timeline(vars?: Record<string, unknown>): any;
    registerPlugin(...plugins: unknown[]): void;
    readonly plugins: Record<string, unknown>;
    [key: string]: any;
}

export function loadGSAP(): Promise<GSAPNamespace>;
export function loadGSAPPlugin(name: GSAPPluginName): Promise<unknown>;
export function loadGSAPPlugins(names: readonly GSAPPluginName[]): Promise<GSAPPluginSet>;
export function getGSAPPluginCatalog(): readonly GSAPPluginCatalogItem[];