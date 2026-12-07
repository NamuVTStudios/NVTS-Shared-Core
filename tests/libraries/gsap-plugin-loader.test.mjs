import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import test from "node:test";

test("GSAP 3.15.1 plugin adapter loads UMD plugins lazily with dependencies", async () => {
    const moduleUrl = new URL("../../libraries/animation/gsap/index.mjs", import.meta.url).href;
    const script = `
        import fs from "node:fs";
        import vm from "node:vm";
        import { fileURLToPath } from "node:url";
        globalThis.window = globalThis;
        globalThis.self = globalThis;
        globalThis.requestAnimationFrame = () => 1;
        globalThis.cancelAnimationFrame = () => {};
        globalThis.document = {
            baseURI: new URL("./", import.meta.url).href,
            createElement() { return { dataset: {}, style: {}, setAttribute() {}, getAttribute() { return null; } }; },
            head: { appendChild(element) {
                const file = fileURLToPath(element.src);
                vm.runInThisContext(fs.readFileSync(file, "utf8"), { filename: file });
                element.onload();
            } }
        };
        const adapter = await import(${JSON.stringify(moduleUrl)});
        const gsap = await adapter.loadGSAP();
        if (gsap.version !== "3.15.1") throw new Error("Unexpected GSAP Core version");
        const catalog = adapter.getGSAPPluginCatalog();
        if (catalog.length !== 24) throw new Error("Expected 24 separately loaded plugins");
        const bounce = await adapter.loadGSAPPlugin("customBounce");
        if (typeof globalThis.CustomEase?.create !== "function") throw new Error("CustomEase dependency missing");
        if (typeof bounce?.create !== "function") throw new Error("CustomBounce global missing");
        const wiggle = await adapter.loadGSAPPlugin("customWiggle");
        if (typeof wiggle?.create !== "function") throw new Error("CustomWiggle global missing");
        const plugins = await adapter.loadGSAPPlugins(["text", "drawSVG", "morphSVG", "motionPath"]);
        if (typeof plugins.text !== "object" && typeof plugins.text !== "function") throw new Error("TextPlugin missing");
        if (!gsap.plugins.drawSVG || !gsap.plugins.morphSVG || !gsap.plugins.motionPath || !gsap.plugins.text) {
            throw new Error("One or more GSAP property plugins were not registered");
        }
        const repeated = await adapter.loadGSAPPlugin("customEase");
        if (repeated !== globalThis.CustomEase) throw new Error("Repeated plugin load did not reuse the global instance");
        let unknownRejected = false;
        try {
            await adapter.loadGSAPPlugin("not-a-real-plugin");
        } catch (error) {
            unknownRejected = error instanceof RangeError;
        }
        if (!unknownRejected) throw new Error("Unknown plugin names must be rejected");
        console.log("GSAP_PLUGIN_ADAPTER_OK");
    `;
    const output = execFileSync(process.execPath, ["--input-type=module", "-e", script], { encoding: "utf8" });
    assert.match(output, /GSAP_PLUGIN_ADAPTER_OK/);
});