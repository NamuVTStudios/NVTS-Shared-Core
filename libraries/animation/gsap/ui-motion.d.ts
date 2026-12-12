export interface UIMotionOptions {
    duration?: number;
    ease?: string;
    offsetY?: number;
    stagger?: number;
    to?: Record<string, unknown> & { onComplete?: (...args: unknown[]) => void };
    gsapOptions?: Record<string, unknown> & { onComplete?: (...args: unknown[]) => void };
}
export interface UIMotionService {
    reveal(target: Element | Element[], options?: UIMotionOptions): Promise<unknown>;
    transition(target: Element | Element[], properties: Record<string, unknown>, options?: UIMotionOptions): Promise<unknown>;
    stagger(targets: Element[], properties: Record<string, unknown>, options?: UIMotionOptions): Promise<unknown>;
    cancel(target: Element | Element[]): Promise<void>;
    dispose(): Promise<void>;
}
export declare function createUIMotionService(options?: { loadRuntime?: () => Promise<any>; prefersReducedMotion?: () => boolean }): UIMotionService;
