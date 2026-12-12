const SUPPORTED_CHANNELS = new Set([1, 2, 3, 4]);

function normalizeExtension(extension) {
    if (typeof extension !== "string" || !extension.trim()) {
        throw new TypeError("An image extension is required.");
    }
    const normalized = extension.trim().replace(/^\./, "").toLowerCase();
    const aliases = { jpeg: "jpg", tiff: "tif" };
    return aliases[normalized] ?? normalized;
}

function assertImageRuntime(imageIO) {
    if (!imageIO || typeof imageIO.readImage !== "function" || typeof imageIO.encodeImage !== "function") {
        throw new TypeError("A valid OpenImageIO runtime is required.");
    }
}

function assertColorRuntime(colorIO) {
    if (!colorIO || typeof colorIO.transformRGBA !== "function") {
        throw new TypeError("A valid OpenColorIO runtime is required.");
    }
}

export function toRGBA(image) {
    const { width, height, channels, pixels } = image ?? {};
    if (!Number.isInteger(width) || width <= 0 || !Number.isInteger(height) || height <= 0) {
        throw new RangeError("Decoded image dimensions must be positive integers.");
    }
    if (!SUPPORTED_CHANNELS.has(channels) || !(pixels instanceof Float32Array)) {
        throw new TypeError("Decoded pixels must use one to four Float32 channels.");
    }
    if (pixels.length !== width * height * channels) {
        throw new RangeError("Decoded pixel count does not match dimensions and channels.");
    }

    const rgba = new Float32Array(width * height * 4);
    const pixelCount = width * height;

    for (let index = 0; index < pixelCount; index += 1) {
        const source = index * channels;
        const target = index * 4;
        if (channels === 1) {
            const gray = pixels[source];
            rgba[target] = gray;
            rgba[target + 1] = gray;
            rgba[target + 2] = gray;
            rgba[target + 3] = 1;
            continue;
        }
        if (channels === 2) {
            const gray = pixels[source];
            rgba[target] = gray;
            rgba[target + 1] = gray;
            rgba[target + 2] = gray;
            rgba[target + 3] = pixels[source + 1];
            continue;
        }
        rgba[target] = pixels[source];
        rgba[target + 1] = pixels[source + 1];
        rgba[target + 2] = pixels[source + 2];
        rgba[target + 3] = channels === 4 ? pixels[source + 3] : 1;
    }

    return rgba;
}

export function createImageProcessingPipeline({ imageIO, colorIO }) {
    assertImageRuntime(imageIO);
    assertColorRuntime(colorIO);

    const capabilities = imageIO.capabilities ?? {};
    const readFormats = new Set((capabilities.readFormatsVerified ?? []).map(normalizeExtension));
    const writeFormats = new Set((capabilities.writeFormatsVerified ?? []).map(normalizeExtension));

    function assertFormat(extension, formats, direction) {
        const normalized = normalizeExtension(extension);
        if (!formats.has(normalized)) {
            throw new RangeError(`OpenImageIO ${direction} format '${normalized}' is not verified by this runtime.`);
        }
        return normalized;
    }

    function decode(input, extension) {
        const normalized = assertFormat(extension, readFormats, "read");
        const decoded = imageIO.readImage(input, normalized);
        return Object.freeze({
            width: decoded.width,
            height: decoded.height,
            channels: decoded.channels,
            pixels: decoded.pixels,
            rgba: toRGBA(decoded),
            status: "experimental",
        });
    }

    function transform(image, { inputColorSpace, outputColorSpace } = {}) {
        if (!inputColorSpace || !outputColorSpace) {
            throw new TypeError("Both inputColorSpace and outputColorSpace are required.");
        }
        const pixels = colorIO.transformRGBA(image.rgba, {
            width: image.width,
            height: image.height,
            inputColorSpace,
            outputColorSpace,
        });
        return Object.freeze({
            width: image.width,
            height: image.height,
            channels: 4,
            pixels,
            rgba: pixels,
            status: "experimental",
        });
    }

    function encode(image, extension, compression = "") {
        const normalized = assertFormat(extension, writeFormats, "write");
        const rgba = image.rgba ?? toRGBA(image);
        return imageIO.encodeImage(rgba, {
            width: image.width,
            height: image.height,
            channels: 4,
            extension: normalized,
            compression,
        });
    }

    function process(input, inputExtension, outputExtension, colorSpaces) {
        const decoded = decode(input, inputExtension);
        const processed = colorSpaces ? transform(decoded, colorSpaces) : decoded;
        return encode(processed, outputExtension);
    }

    return Object.freeze({
        decode,
        transform,
        encode,
        process,
        capabilities: Object.freeze({
            ...capabilities,
            status: "experimental",
            readFormatsVerified: Object.freeze([...readFormats]),
            writeFormatsVerified: Object.freeze([...writeFormats]),
        }),
    });
}

export async function loadImageProcessingPipeline(options = {}) {
    const loadImageIO = options.loadImageIO ?? (async () => {
        const runtime = await import("./openimageio/index.mjs");
        return runtime.loadOpenImageIO(options.imageIOOptions);
    });
    const loadColorIO = options.loadColorIO ?? (async () => {
        const runtime = await import("./opencolorio/index.mjs");
        return runtime.loadOpenColorIO();
    });
    const [imageIO, colorIO] = await Promise.all([loadImageIO(), loadColorIO()]);
    return createImageProcessingPipeline({ imageIO, colorIO });
}
