export function createUIMotionService(options = {}) {
    const loadRuntime = options.loadRuntime ?? (async () => {
        const adapter = await import("./index.mjs");
        return adapter.loadGSAP();
    });
    const prefersReducedMotion = options.prefersReducedMotion ?? (() => false);
    const activeTweens = new Map();
    let runtimePromise;
    let disposed = false;

    function assertActive() {
        if (disposed) throw new Error("The UI motion service has been disposed.");
    }

    function getRuntime() {
        assertActive();
        runtimePromise ??= loadRuntime();
        return runtimePromise;
    }

    function trackTween(target, createTween, onComplete) {
        let tween;
        const targets = Array.isArray(target) ? target : [target];
        const complete = function (...args) {
            if (tween) activeTweens.delete(tween);
            onComplete?.apply(this, args);
        };
        tween = createTween(complete);
        if (tween && typeof tween.kill === "function") {
            activeTweens.set(tween, targets);
        }
        return tween;
    }

    async function reveal(target, revealOptions = {}) {
        const gsap = await getRuntime();
        assertActive();
        if (prefersReducedMotion()) {
            gsap.set(target, { autoAlpha: 1, y: 0 });
            return null;
        }
        const to = revealOptions.to ?? {};
        return trackTween(target, (onComplete) => gsap.fromTo(
            target,
            { autoAlpha: 0, y: revealOptions.offsetY ?? 8 },
            {
                autoAlpha: 1,
                y: 0,
                ...to,
                duration: revealOptions.duration ?? 0.22,
                ease: revealOptions.ease ?? "power2.out",
                onComplete,
            },
        ), to.onComplete);
    }

    async function transition(target, properties, transitionOptions = {}) {
        const gsap = await getRuntime();
        assertActive();
        if (prefersReducedMotion()) {
            gsap.set(target, properties);
            return null;
        }
        const gsapOptions = transitionOptions.gsapOptions ?? {};
        return trackTween(target, (onComplete) => gsap.to(target, {
            ...properties,
            ...gsapOptions,
            duration: transitionOptions.duration ?? 0.2,
            ease: transitionOptions.ease ?? "power2.out",
            onComplete,
        }), gsapOptions.onComplete);
    }

    async function stagger(targets, properties, staggerOptions = {}) {
        const gsap = await getRuntime();
        assertActive();
        if (prefersReducedMotion()) {
            gsap.set(targets, properties);
            return null;
        }
        const gsapOptions = staggerOptions.gsapOptions ?? {};
        return trackTween(targets, (onComplete) => gsap.to(targets, {
            ...properties,
            ...gsapOptions,
            duration: staggerOptions.duration ?? 0.2,
            stagger: staggerOptions.stagger ?? 0.035,
            ease: staggerOptions.ease ?? "power2.out",
            onComplete,
        }), gsapOptions.onComplete);
    }

    async function cancel(target) {
        await getRuntime();
        assertActive();
        const targets = new Set(Array.isArray(target) ? target : [target]);
        for (const [tween, tweenTargets] of activeTweens) {
            if (!tweenTargets.some((item) => targets.has(item))) continue;
            tween.kill();
            activeTweens.delete(tween);
        }
    }

    async function dispose() {
        if (disposed) return;
        disposed = true;
        await runtimePromise?.catch(() => undefined);
        for (const tween of activeTweens.keys()) tween.kill();
        activeTweens.clear();
    }

    return Object.freeze({ reveal, transition, stagger, cancel, dispose });
}
