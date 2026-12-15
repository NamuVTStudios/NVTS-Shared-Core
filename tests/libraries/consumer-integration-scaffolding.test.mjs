import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "NVTS-Shared-Core/libraries/registry/manifest.json"), "utf8"));
const serviceByLibrary = Object.freeze({
    pixijs: "pixiWorkspace",
    babylonjs: "babylonWorkspace",
    gsap: "uiMotion",
    opencolorio: "imagePipeline",
    openimageio: "imagePipeline",
    "rapier-2d": "rapier2DWorld",
    "rapier-3d": "rapier3DWorld",
});

function expectedServices(libraries) {
    return [...new Set(libraries.map((library) => serviceByLibrary[library.id]))].sort();
}

function readImportMap(source, exportName) {
    const marker = `export const ${exportName} = {`;
    const start = source.indexOf(marker);
    assert.notEqual(start, -1, `Missing ${exportName}.`);
    const blockStart = start + marker.length;
    const blockEnd = source.indexOf("} as const;", blockStart);
    assert.notEqual(blockEnd, -1, `Unterminated ${exportName}.`);
    const block = source.slice(blockStart, blockEnd);
    const matches = [...block.matchAll(/^\s*([A-Za-z0-9_]+):\s*\(\)\s*=>\s*import\(['\"]([^'\"]+)['\"]\),?\s*$/gm)];
    return Object.fromEntries(matches.map((match) => [match[1], match[2]]));
}

function assertConsumerIntegration(consumer, libraries) {
    const appRoot = path.join(root, consumer);
    const packageJson = JSON.parse(fs.readFileSync(path.join(appRoot, "package.json"), "utf8"));
    assert.equal(packageJson.dependencies?.["@nvts/shared-core"], "link:../NVTS-Shared-Core", `${consumer} must link Shared Core`);
    const integrationPath = path.join(appRoot, "packages/integrations/shared-core");
    const integrationPackage = JSON.parse(fs.readFileSync(path.join(integrationPath, "package.json"), "utf8"));
    assert.equal(packageJson.dependencies?.[integrationPackage.name], "link:packages/integrations/shared-core", `${consumer} root must expose its adapter package`);
    assert.equal(integrationPackage.dependencies?.["@nvts/shared-core"], "link:../../../../NVTS-Shared-Core", `${consumer} adapter must resolve Shared Core`);
    const webPackage = JSON.parse(fs.readFileSync(path.join(appRoot, "apps/web/package.json"), "utf8"));
    assert.equal(webPackage.dependencies?.[integrationPackage.name], "link:../../packages/integrations/shared-core", `${consumer} web app must link its adapter package`);
    assert.equal(webPackage.dependencies?.["@nvts/shared-core"], "link:../../../NVTS-Shared-Core", `${consumer} web app must link Shared Core`);
    assert.equal(webPackage.dependencies?.["@nvts/shared-ui"], "link:../../../NVTS-Shared-UI", `${consumer} web app must link Shared UI`);

    const source = fs.readFileSync(path.join(integrationPath, "src/index.ts"), "utf8");
    const expectedLibraries = Object.fromEntries(libraries.map(({ id }) => [
        id.replaceAll("-", "_"),
        `@nvts/shared-core/libraries/${id}`,
    ]));
    assert.deepEqual(readImportMap(source, "sharedCoreLibraryLoaders"), expectedLibraries, `${consumer} library loaders must match the registry`);

    const servicePaths = {
        pixiWorkspace: "@nvts/shared-core/libraries/pixijs",
        babylonWorkspace: "@nvts/shared-core/libraries/babylonjs/workspace",
        uiMotion: "@nvts/shared-core/libraries/gsap/ui-motion",
        imagePipeline: "@nvts/shared-core/libraries/image-pipeline",
        rapier2DWorld: "@nvts/shared-core/libraries/rapier-2d/world",
        rapier3DWorld: "@nvts/shared-core/libraries/rapier-3d/world",
    };
    const services = expectedServices(libraries);
    const expectedServiceMap = Object.fromEntries(services.map((name) => [name, servicePaths[name]]));
    assert.deepEqual(readImportMap(source, "sharedCoreServiceLoaders"), expectedServiceMap, `${consumer} feature service loaders must match the registry`);

    if (services.includes("imagePipeline")) {
        assert.match(source, /export async function loadSharedImageProcessingPipeline\s*\(/, `${consumer} must expose the combined image pipeline lazily.`);
        assert.match(source, /loadSharedCoreService\('imagePipeline'\)/, `${consumer} must resolve the pipeline through its registered service loader.`);
        assert.match(source, /service\.loadImageProcessingPipeline\(\)/, `${consumer} must delegate construction to Shared Core.`);
    }
}

test("registered Shared Core consumers expose only their assigned lazy library and feature-service entrypoints", async (t) => {
    const consumers = new Map();
    for (const library of manifest.libraries) {
        for (const consumer of library.consumers ?? []) {
            if (consumer === "NVTS-PhotoMania") continue;
            const assigned = consumers.get(consumer) ?? [];
            assigned.push(library);
            consumers.set(consumer, assigned);
        }
    }

    for (const [consumer, libraries] of consumers) {
        await t.test(consumer, () => assertConsumerIntegration(consumer, libraries));
    }
    assert.equal(consumers.size, 22);
});

test("PhotoMania exposes only the dedicated Shared Core imaging runtime wrappers", () => {
    const photoRoot = path.join(root, "NVTS-PhotoMania");
    const assigned = manifest.libraries.filter((library) => library.consumers.includes("NVTS-PhotoMania")).map(({ id }) => id).sort();
    assert.deepEqual(assigned, ["opencolorio", "openimageio"]);
    const imageIOPath = path.join(photoRoot, "packages/image-processing/src/shared-core/SharedCoreImageIO.ts");
    const colorPath = path.join(photoRoot, "packages/image-processing/src/shared-core/SharedCoreColorManagement.ts");
    assert.match(fs.readFileSync(imageIOPath, "utf8"), /@nvts\/shared-core\/libraries\/openimageio/);
    assert.match(fs.readFileSync(colorPath, "utf8"), /@nvts\/shared-core\/libraries\/opencolorio/);
});
