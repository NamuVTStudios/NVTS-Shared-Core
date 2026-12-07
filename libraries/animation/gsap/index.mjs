import { loadClassicScript } from "../../runtime/load-classic-script.mjs";

const pluginDefinitions = Object.freeze({
    cssRule: { file: "CSSRulePlugin.js", globalName: "CSSRulePlugin", registryKey: "cssRule" },
    customEase: { file: "CustomEase.js", globalName: "CustomEase" },
    customBounce: { file: "CustomBounce.js", globalName: "CustomBounce", dependencies: ["customEase"] },
    customWiggle: { file: "CustomWiggle.js", globalName: "CustomWiggle", dependencies: ["customEase"] },
    easePack: { file: "EasePack.js", globalName: "EasePack" },
    inertia: { file: "InertiaPlugin.js", globalName: "InertiaPlugin", registryKey: "inertia" },
    draggable: { file: "Draggable.js", globalName: "Draggable", optionalPlugins: ["inertia"] },
    scrollTrigger: { file: "ScrollTrigger.js", globalName: "ScrollTrigger" },
    scrollSmoother: { file: "ScrollSmoother.js", globalName: "ScrollSmoother", dependencies: ["scrollTrigger"] },
    scrollTo: { file: "ScrollToPlugin.js", globalName: "ScrollToPlugin", registryKey: "scrollTo" },
    splitText: { file: "SplitText.js", globalName: "SplitText" },
    scrambleText: { file: "ScrambleTextPlugin.js", globalName: "ScrambleTextPlugin", registryKey: "scrambleText" },
    text: { file: "TextPlugin.js", globalName: "TextPlugin", registryKey: "text" },
    drawSVG: { file: "DrawSVGPlugin.js", globalName: "DrawSVGPlugin", registryKey: "drawSVG" },
    morphSVG: { file: "MorphSVGPlugin.js", globalName: "MorphSVGPlugin", registryKey: "morphSVG" },
    motionPath: { file: "MotionPathPlugin.js", globalName: "MotionPathPlugin", registryKey: "motionPath" },
    motionPathHelper: { file: "MotionPathHelper.js", globalName: "MotionPathHelper", dependencies: ["motionPath"], developmentOnly: true },
    flip: { file: "Flip.js", globalName: "Flip" },
    observer: { file: "Observer.js", globalName: "Observer" },
    physics2D: { file: "Physics2DPlugin.js", globalName: "Physics2DPlugin", registryKey: "physics2D" },
    physicsProps: { file: "PhysicsPropsPlugin.js", globalName: "PhysicsPropsPlugin", registryKey: "physicsProps" },
    pixi: { file: "PixiPlugin.js", globalName: "PixiPlugin", registryKey: "pixi", externalRuntime: "PixiJS" },
    easel: { file: "EaselPlugin.js", globalName: "EaselPlugin", registryKey: "easel", externalRuntime: "EaselJS/createjs" },
    gsDevTools: { file: "GSDevTools.js", globalName: "GSDevTools", developmentOnly: true }
});

const pluginPromises = new Map();
let gsapPromise;

/** Load the shared GSAP Core once and return its browser-global namespace. */
export function loadGSAP() {
    if (!gsapPromise) {
        gsapPromise = loadClassicScript({
            src: new URL("./vendor/gsap.js", import.meta.url),
            globalName: "gsap"
        }).then((gsap) => {
            if (gsap.version !== "3.15.1") {
                throw new Error(`Expected GSAP 3.15.1 but found ${gsap.version ?? "unknown"}.`);
            }
            return gsap;
        }).catch((error) => {
            gsapPromise = undefined;
            throw error;
        });
    }
    return gsapPromise;
}

function getPluginDefinition(name) {
    if (typeof name !== "string" || !Object.prototype.hasOwnProperty.call(pluginDefinitions, name)) {
        const available = Object.keys(pluginDefinitions).join(", ");
        throw new RangeError(`Unknown GSAP plugin '${name}'. Available plugins: ${available}.`);
    }
    return pluginDefinitions[name];
}

async function loadPluginInternal(name) {
    const definition = getPluginDefinition(name);
    if (pluginPromises.has(name)) {
        return pluginPromises.get(name);
    }

    const pending = (async () => {
        const gsap = await loadGSAP();
        const dependencies = definition.dependencies ?? [];
        for (const dependency of dependencies) {
            await loadPluginInternal(dependency);
        }

        const plugin = await loadClassicScript({
            src: new URL(`./vendor/plugins/${definition.file}`, import.meta.url),
            globalName: definition.globalName
        });

        if (definition.registryKey && !gsap.plugins?.[definition.registryKey]) {
            gsap.registerPlugin(plugin);
        }
        if (definition.registryKey && !gsap.plugins?.[definition.registryKey]) {
            throw new Error(`GSAP plugin '${name}' loaded but did not register as '${definition.registryKey}'.`);
        }

        return plugin;
    })();

    pluginPromises.set(name, pending);
    try {
        return await pending;
    } catch (error) {
        pluginPromises.delete(name);
        throw error;
    }
}

/** Load one UMD plugin after the Core and its declared dependencies. */
export function loadGSAPPlugin(name) {
    return loadPluginInternal(name);
}

/** Load multiple plugins on demand and return them indexed by their public names. */
export async function loadGSAPPlugins(names) {
    if (!Array.isArray(names)) {
        throw new TypeError("loadGSAPPlugins expects an array of plugin names.");
    }

    const entries = await Promise.all(names.map(async (name) => [name, await loadGSAPPlugin(name)]));
    return Object.fromEntries(entries);
}

/** Return the supported plugin catalog without loading any plugin file. */
export function getGSAPPluginCatalog() {
    return Object.freeze(Object.entries(pluginDefinitions).map(([name, definition]) => Object.freeze({
        name,
        file: definition.file,
        globalName: definition.globalName,
        dependencies: Object.freeze([...(definition.dependencies ?? [])]),
        optionalPlugins: Object.freeze([...(definition.optionalPlugins ?? [])]),
        developmentOnly: Boolean(definition.developmentOnly),
        externalRuntime: definition.externalRuntime ?? null
    })));
}