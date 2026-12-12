export interface Rapier3DVector { x: number; y: number; z: number; }
export interface Rapier3DQuaternion { x: number; y: number; z: number; w: number; }
export interface Rapier3DBodyOptions {
    id?: string;
    type?: 'dynamic' | 'fixed';
    shape?: 'ball' | 'box' | 'cylinder';
    position?: Rapier3DVector;
    rotation?: Rapier3DQuaternion;
    linearVelocity?: Rapier3DVector;
    angularVelocity?: Rapier3DVector;
    radius?: number;
    halfHeight?: number;
    halfExtents?: Rapier3DVector;
    friction?: number;
    restitution?: number;
    density?: number;
    linearDamping?: number;
    angularDamping?: number;
    fixedRotation?: boolean;
}
export interface Rapier3DBodyState {
    id: string;
    position: Rapier3DVector;
    rotation: Rapier3DQuaternion;
    linearVelocity: Rapier3DVector;
    angularVelocity: Rapier3DVector;
}
export interface Rapier3DWorld {
    readonly world: any;
    readonly bodyCount: number;
    createBody(options?: Rapier3DBodyOptions): { id: string; body: any; collider: any };
    step(timeStep?: number): void;
    getBodyState(id: string): Rapier3DBodyState | null;
    setBodyState(id: string, patch: Partial<Omit<Rapier3DBodyState, 'id'>>): boolean;
    removeBody(id: string): boolean;
    dispose(): void;
}
export declare function createRapier3DWorld(options?: { gravity?: Rapier3DVector; loadRuntime?: () => Promise<any> }): Promise<Rapier3DWorld>;
