import test from "node:test";
import assert from "node:assert/strict";
import { createImageProcessingPipeline, toRGBA } from "../../libraries/imaging/image-pipeline.mjs";

function createImageRuntime() {
    const calls = [];
    return {
        calls,
        capabilities: { readFormatsVerified: ["ppm", "jpg"], writeFormatsVerified: ["tga"], status: "experimental" },
        readImage(bytes, extension) {
            calls.push(["read", extension, bytes.byteLength]);
            return { width: 1, height: 1, channels: 3, pixels: new Float32Array([0.2, 0.4, 0.6]) };
        },
        encodeImage(pixels, options) {
            calls.push(["encode", options.extension, options.channels, pixels.length]);
            return new Uint8Array([1, 2, 3]);
        },
    };
}

function createColorRuntime() {
    const calls = [];
    return {
        calls,
        transformRGBA(pixels, options) {
            calls.push(options);
            return Float32Array.from(pixels, (value) => Math.min(1, value + 0.1));
        },
    };
}

test("image pipeline converts grayscale, grayscale-alpha, RGB and RGBA into RGBA", () => {
    assert.deepEqual([...toRGBA({ width: 1, height: 1, channels: 1, pixels: new Float32Array([0.25]) })], [0.25, 0.25, 0.25, 1]);
    assert.deepEqual([...toRGBA({ width: 1, height: 1, channels: 2, pixels: new Float32Array([0.25, 0.5]) })], [0.25, 0.25, 0.25, 0.5]);
    const rgb = toRGBA({ width: 1, height: 1, channels: 3, pixels: new Float32Array([0.1, 0.2, 0.3]) });
    const rgba = toRGBA({ width: 1, height: 1, channels: 4, pixels: new Float32Array([0.1, 0.2, 0.3, 0.4]) });
    assert.ok(Math.abs(rgb[0] - 0.1) < 1e-6 && Math.abs(rgb[1] - 0.2) < 1e-6 && Math.abs(rgb[2] - 0.3) < 1e-6);
    assert.equal(rgb[3], 1);
    assert.ok(Math.abs(rgba[0] - 0.1) < 1e-6 && Math.abs(rgba[1] - 0.2) < 1e-6 && Math.abs(rgba[2] - 0.3) < 1e-6 && Math.abs(rgba[3] - 0.4) < 1e-6);
});

test("image pipeline decodes, transforms color and encodes only verified formats", () => {
    const imageIO = createImageRuntime();
    const colorIO = createColorRuntime();
    const pipeline = createImageProcessingPipeline({ imageIO, colorIO });
    const decoded = pipeline.decode(new Uint8Array([8, 9]), ".ppm");
    const jpegDecoded = pipeline.decode(new Uint8Array([8]), ".JPEG");
    assert.equal(imageIO.calls[1][1], "jpg");
    assert.equal(jpegDecoded.width, 1);
    const transformed = pipeline.transform(decoded, { inputColorSpace: "scene_linear", outputColorSpace: "sRGB" });
    const encoded = pipeline.encode(transformed, "tga");
    assert.deepEqual([...encoded], [1, 2, 3]);
    assert.deepEqual(imageIO.calls.map((call) => call[0]), ["read", "read", "encode"]);
    assert.equal(colorIO.calls.length, 1);
    assert.equal(transformed.status, "experimental");
    assert.equal(pipeline.capabilities.status, "experimental");
});

test("image pipeline rejects formats that the experimental runtime has not verified", () => {
    const pipeline = createImageProcessingPipeline({ imageIO: createImageRuntime(), colorIO: createColorRuntime() });
    assert.throws(() => pipeline.decode(new Uint8Array([1]), "png"), /not verified/);
    assert.throws(() => pipeline.encode({ width: 1, height: 1, rgba: new Float32Array(4) }, "png"), /not verified/);
});

test("image pipeline rejects malformed decoded buffers before processing", () => {
    assert.throws(() => toRGBA({ width: 2, height: 1, channels: 3, pixels: new Float32Array(3) }), /pixel count/);
    assert.throws(() => toRGBA({ width: 1, height: 1, channels: 5, pixels: new Float32Array(5) }), /one to four/);
});

test("image pipeline combines the patched OpenImageIO and OpenColorIO runtimes end to end", async () => {
    const { readFile, writeFile, mkdtemp, rm } = await import("node:fs/promises");
    const { tmpdir } = await import("node:os");
    const { join } = await import("node:path");
    const { createRequire } = await import("node:module");
    const { createOpenColorIO } = await import("../../libraries/imaging/opencolorio/index.mjs");
    const { createOpenImageIOApi: createImageIO } = await import("../../libraries/imaging/openimageio/index.mjs");
    const { createImageProcessingPipeline: createPipeline } = await import("../../libraries/imaging/image-pipeline.mjs");
    const vendorUrl = new URL("../../libraries/imaging/openimageio/vendor/OpenImageIO.bundle.js", import.meta.url);
    const source = await readFile(vendorUrl);
    const directory = await mkdtemp(join(tmpdir(), "nvts-image-pipeline-"));
    const cjsPath = join(directory, "OpenImageIO.bundle.cjs");

    try {
        await writeFile(cjsPath, source);
        const require = createRequire(import.meta.url);
        const factoryModule = require(cjsPath);
        const factory = factoryModule.default || factoryModule;
        const imageIOModule = await factory();
        const imageIO = createImageIO(imageIOModule);
        const colorIO = await createOpenColorIO();
        const pipeline = createPipeline({ imageIO, colorIO });
        assert.equal(pipeline.capabilities.status, "experimental");
        assert.deepEqual(pipeline.capabilities.readFormatsVerified, ["jpg", "tif", "bmp", "tga", "ppm"]);
        assert.deepEqual(pipeline.capabilities.writeFormatsVerified, ["jpg", "tif", "bmp", "tga"]);
        assert.deepEqual(pipeline.capabilities.unsupportedVerified, ["png"]);
        const header = new TextEncoder().encode("P6\n1 1\n255\n");
        const ppm = new Uint8Array(header.length + 3);
        ppm.set(header);
        ppm.set([128, 64, 32], header.length);

        const decoded = pipeline.decode(ppm, "ppm");
        const colorSpaces = colorIO.getColorSpaces();
        const transformed = pipeline.transform(decoded, {
            inputColorSpace: "Linear Rec.709 (sRGB)",
            outputColorSpace: "sRGB Encoded Rec.709 (sRGB)",
        });
        const tga = pipeline.encode(transformed, "tga");
        assert.deepEqual([decoded.width, decoded.height], [1, 1]);
        assert.equal(transformed.status, "experimental");
        assert.ok(colorSpaces.includes("sRGB Encoded Rec.709 (sRGB)"));
        assert.ok(tga.byteLength > 18);
        assert.deepEqual([...tga.slice(0, 3)], [0, 0, 2]);
        const tgaDecoded = pipeline.decode(tga, "tga");
        assert.deepEqual([tgaDecoded.width, tgaDecoded.height, tgaDecoded.channels], [1, 1, 4]);
        assert.equal(tgaDecoded.rgba.length, 4);
    } finally {
        await rm(directory, { recursive: true, force: true });
    }
});
