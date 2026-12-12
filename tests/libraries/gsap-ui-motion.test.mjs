import test from "node:test";
import assert from "node:assert/strict";
import { createUIMotionService } from "../../libraries/animation/gsap/ui-motion.mjs";

function createFakeGSAP() {
    const calls = [];
    function createTween(kind, target) {
        return {
            kind,
            target,
            killed: false,
            kill() { this.killed = true; calls.push(["tween-kill", target]); },
        };
    }
    return {
        calls,
        fromTo(target, from, to) { calls.push(["fromTo", target, from, to]); return createTween("fromTo", target); },
        to(target, vars) { calls.push(["to", target, vars]); return createTween("to", target); },
        set(target, vars) { calls.push(["set", target, vars]); },
        killTweensOf(target) { calls.push(["kill", target]); },
        globalTimeline: { clear() { calls.push(["global-clear"]); } },
    };
}

test("UI motion service lazily loads GSAP and reveals an interface element", async () => {
    const gsap = createFakeGSAP();
    let loads = 0;
    const service = createUIMotionService({ loadRuntime: async () => { loads += 1; return gsap; } });
    assert.equal(loads, 0);
    await service.reveal({ id: "panel" });
    assert.equal(loads, 1);
    assert.equal(gsap.calls[0][0], "fromTo");
});

test("UI motion service respects reduced motion and applies final state immediately", async () => {
    const gsap = createFakeGSAP();
    const service = createUIMotionService({ loadRuntime: async () => gsap, prefersReducedMotion: () => true });
    await service.transition({ id: "panel" }, { autoAlpha: 1 });
    assert.equal(gsap.calls[0][0], "set");
});

test("UI motion service cancels target tweens and disposes only its own animations", async () => {
    const gsap = createFakeGSAP();
    const service = createUIMotionService({ loadRuntime: async () => gsap });
    const target = { id: "panel" };
    const tween = await service.reveal(target);
    await service.cancel(target);
    await service.dispose();
    assert.equal(tween.killed, true);
    assert.equal(gsap.calls.some((call) => call[0] === "global-clear"), false);
    await assert.rejects(() => service.reveal(target), /disposed/);
});


test("UI motion service does not create a tween when disposal races runtime loading", async () => {
    const gsap = createFakeGSAP();
    let resolveRuntime;
    const service = createUIMotionService({
        loadRuntime: () => new Promise((resolve) => { resolveRuntime = () => resolve(gsap); }),
    });
    const pendingReveal = service.reveal({ id: "late-panel" });
    const pendingDispose = service.dispose();
    resolveRuntime();
    await pendingDispose;
    await assert.rejects(pendingReveal, /disposed/);
    assert.equal(gsap.calls.length, 0);
});
