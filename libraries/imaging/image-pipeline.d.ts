export interface DecodedImage {
    width: number;
    height: number;
    channels: number;
    pixels: Float32Array;
    rgba: Float32Array;
    status: "experimental";
}

export interface ImageProcessingPipeline {
    decode(input: Uint8Array | ArrayBuffer, extension: string): DecodedImage;
    transform(image: DecodedImage, options: { inputColorSpace: string; outputColorSpace: string }): DecodedImage;
    encode(image: DecodedImage, extension: string, compression?: string): Uint8Array;
    process(input: Uint8Array | ArrayBuffer, inputExtension: string, outputExtension: string, colorSpaces?: { inputColorSpace: string; outputColorSpace: string }): Uint8Array;
    readonly capabilities: Readonly<Record<string, unknown>>;
}

export declare function toRGBA(image: { width: number; height: number; channels: number; pixels: Float32Array }): Float32Array;
export declare function createImageProcessingPipeline(options: { imageIO: unknown; colorIO: unknown }): ImageProcessingPipeline;
export declare function loadImageProcessingPipeline(options?: { loadImageIO?: () => Promise<unknown>; loadColorIO?: () => Promise<unknown>; imageIOOptions?: Record<string, unknown> }): Promise<ImageProcessingPipeline>;
