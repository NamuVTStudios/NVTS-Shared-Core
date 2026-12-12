export interface Rapier2DVector { x: number; y: number; }
export interface Rapier2DBodyOptions {
    id?: string;
    type?: 'dynamic' | 'fixed';
    shape?: 'ball' | 'box';
    x?: number;
    y?: number;
    radius?: number;
    halfWidth?: number;
    halfHeight?: number;
    rotation?: number;
    linearVelocity?: Rapier2DVector;
    angularVelocity?: number;
    linearDamping?: number;
    angularDamping?: number;
    friction?: number;
    restitution?: number;
    density?: number;
    fixedRotation?: boolean;
}
export interface Rapier2DBodyState {
    id: string;
    x: number;
    y: number;
    vx: number;
    vy: number;
    rotation: number;
    angularVelocity: number;
}
export interface Rapier2DWorld {
    readonly world: any;
    readonly bodyCount: number;
    createBody(options?: Rapier2DBodyOptions): { id: string; body: any; collider: any };
    getBodyState(id: string): Rapier2DBodyState | null;
    setBodyState(id: string, state?: Partial<Omit<Rapier2DBodyState, 'id'>>): boolean;
    step(timeStep?: number): void;
    removeBody(id: string): boolean;
    dispose(): void;
}
export declare function createRapier2DWorld(options?: {
    gravity?: Rapier2DVector;
    loadRuntime?: () => Promise<any>;
}): Promise<Rapier2DWorld>;
