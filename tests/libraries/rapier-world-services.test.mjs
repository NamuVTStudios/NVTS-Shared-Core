import test from 'node:test';
import assert from 'node:assert/strict';
import { createRapier2DWorld } from '../../libraries/physics/rapier-2d/world.mjs';
import { createRapier3DWorld } from '../../libraries/physics/rapier-3d/world.mjs';

function createFakeRapier() {
    const calls = [];
    const descriptor = (kind) => ({
        kind,
        setTranslation(...position) { this.position = position.length === 2 ? { x: position[0], y: position[1] } : { x: position[0], y: position[1], z: position[2] }; return this; },
        setRotation(value) { this.rotation = typeof value === 'number' ? value : { ...value }; return this; },
        setLinvel(x, y, z) { this.linearVelocity = z === undefined ? { x, y } : { x, y, z }; return this; },
        setAngvel(value) { this.angularVelocity = typeof value === 'number' ? value : { ...value }; return this; },
        setLinearDamping(value) { this.linearDamping = value; return this; },
        setAngularDamping(value) { this.angularDamping = value; return this; },
        lockRotations() { this.fixedRotation = true; return this; },
    });
    const collider = (shape, dimensions) => ({
        shape,
        ...dimensions,
        setFriction(value) { this.friction = value; return this; },
        setRestitution(value) { this.restitution = value; return this; },
        setDensity(value) { this.density = value; return this; },
    });

    return {
        calls,
        World: class {
            constructor(gravity) { this.gravity = gravity; this.bodies = new Set(); }
            createRigidBody(config) {
                const body = {
                    descriptor: config,
                    removed: false,
                    position: { ...(config.position ?? { x: 0, y: 0, z: 0 }) },
                    rotationValue: typeof config.rotation === 'number' ? config.rotation : { ...(config.rotation ?? { x: 0, y: 0, z: 0, w: 1 }) },
                    velocity: { ...(config.linearVelocity ?? { x: 0, y: 0, z: 0 }) },
                    angularVelocity: typeof config.angularVelocity === 'number' ? config.angularVelocity : { ...(config.angularVelocity ?? { x: 0, y: 0, z: 0 }) },
                    translation() { return { ...this.position }; },
                    rotation() { return typeof this.rotationValue === 'number' ? this.rotationValue : { ...this.rotationValue }; },
                    linvel() { return { ...this.velocity }; },
                    angvel() { return typeof this.angularVelocity === 'number' ? this.angularVelocity : { ...this.angularVelocity }; },
                    setTranslation(value) { this.position = { ...value }; },
                    setRotation(value) { this.rotationValue = typeof value === 'number' ? value : { ...value }; },
                    setLinvel(value) { this.velocity = { ...value }; },
                    setAngvel(value) { this.angularVelocity = typeof value === 'number' ? value : { ...value }; },
                };
                this.bodies.add(body);
                calls.push(['body', body]);
                return body;
            }
            createCollider(config, body) {
                const result = { descriptor: config, body };
                calls.push(['collider', result]);
                return result;
            }
            removeRigidBody(body) { body.removed = true; calls.push(['remove', body]); }
            step() { calls.push(['step']); }
            free() { calls.push(['free']); }
        },
        RigidBodyDesc: { dynamic: () => descriptor('dynamic'), fixed: () => descriptor('fixed') },
        ColliderDesc: {
            ball: (radius) => collider('ball', { radius }),
            cuboid: (...halfExtents) => collider('box', { halfExtents }),
            cylinder: (halfHeight, radius) => collider('cylinder', { halfHeight, radius }),
        },
    };
}

test('Rapier 2D world creates bodies, steps, removes bodies and disposes', async () => {
    const rapier = createFakeRapier();
    const world = await createRapier2DWorld({ loadRuntime: async () => rapier });
    const body = world.createBody({ id: 'player', x: 2, y: 3, radius: 0.75 });
    assert.equal(body.id, 'player');
    assert.equal(world.bodyCount, 1);
    world.step(1 / 30);
    assert.equal(world.removeBody('player'), true);
    assert.equal(world.bodyCount, 0);
    world.dispose();
    assert.ok(rapier.calls.some((call) => call[0] === 'step'));
    assert.ok(rapier.calls.some((call) => call[0] === 'free'));
});

test('Rapier 2D configures velocity, rotation, damping and collider material', async () => {
    const rapier = createFakeRapier();
    const world = await createRapier2DWorld({ loadRuntime: async () => rapier });
    const result = world.createBody({
        id: 'moving-box', shape: 'box', halfWidth: 1, halfHeight: 0.5,
        linearVelocity: { x: 2, y: -1 }, angularVelocity: 0.25, rotation: 0.5,
        linearDamping: 0.1, angularDamping: 0.2, fixedRotation: true,
        friction: 0.6, restitution: 0.8, density: 2,
    });
    assert.deepEqual(result.body.descriptor.linearVelocity, { x: 2, y: -1 });
    assert.equal(result.body.descriptor.fixedRotation, true);
    assert.equal(result.collider.descriptor.friction, 0.6);
    assert.equal(result.collider.descriptor.restitution, 0.8);
    assert.equal(result.collider.descriptor.density, 2);
    world.dispose();
});

test('Rapier 2D reads and updates stable body states', async () => {
    const rapier = createFakeRapier();
    const world = await createRapier2DWorld({ loadRuntime: async () => rapier });
    world.createBody({ id: 'player', x: 2, y: 3, linearVelocity: { x: 4, y: 5 } });
    assert.deepEqual(world.getBodyState('player'), { id: 'player', x: 2, y: 3, vx: 4, vy: 5, rotation: 0, angularVelocity: 0 });
    assert.equal(world.setBodyState('player', { x: 9, vy: -2 }), true);
    assert.deepEqual(world.getBodyState('player'), { id: 'player', x: 9, y: 3, vx: 4, vy: -2, rotation: 0, angularVelocity: 0 });
    assert.equal(world.getBodyState('missing'), null);
    assert.equal(world.setBodyState('missing', { x: 1 }), false);
    world.dispose();
});

test('Rapier 2D validates collider dimensions, material values, state and time steps', async () => {
    const rapier = createFakeRapier();
    const world = await createRapier2DWorld({ loadRuntime: async () => rapier });
    assert.throws(() => world.createBody({ shape: 'ball', radius: 0 }), /radius/);
    assert.throws(() => world.createBody({ shape: 'box', halfWidth: 1, halfHeight: 0 }), /halfHeight/);
    assert.throws(() => world.createBody({ friction: 2 }), /friction/);
    assert.throws(() => world.createBody({ linearVelocity: { x: 0, y: Number.NaN } }), /linearVelocity/);
    assert.throws(() => world.step(0), /timeStep/);
    assert.equal(rapier.calls.filter((call) => call[0] === 'body').length, 0);
    world.dispose();
});

test('Rapier 3D world creates box and cylinder bodies, steps, removes and disposes', async () => {
    const rapier = createFakeRapier();
    const world = await createRapier3DWorld({ loadRuntime: async () => rapier });
    const box = world.createBody({ id: 'part', shape: 'box', position: { x: 1, y: 2, z: 3 }, halfExtents: { x: 1, y: 2, z: 3 } });
    const cylinder = world.createBody({ id: 'shaft', shape: 'cylinder', halfHeight: 2, radius: 0.25 });
    assert.equal(box.id, 'part');
    assert.equal(cylinder.collider.descriptor.shape, 'cylinder');
    assert.equal(world.bodyCount, 2);
    world.step();
    assert.equal(world.removeBody('part'), true);
    assert.equal(world.bodyCount, 1);
    world.dispose();
    assert.ok(rapier.calls.some((call) => call[0] === 'free'));
});

test('Rapier 3D configures initial velocities, normalized rotation, damping and material', async () => {
    const rapier = createFakeRapier();
    const world = await createRapier3DWorld({ loadRuntime: async () => rapier });
    const result = world.createBody({
        id: 'moving-body', shape: 'box', halfExtents: { x: 1, y: 2, z: 3 },
        position: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0.5, z: 0, w: 0.5 },
        linearVelocity: { x: 4, y: 5, z: 6 }, angularVelocity: { x: 1, y: 2, z: 3 },
        linearDamping: 0.1, angularDamping: 0.2, friction: 0.6, restitution: 0.8, density: 2, fixedRotation: true,
    });
    assert.deepEqual(result.body.descriptor.linearVelocity, { x: 4, y: 5, z: 6 });
    assert.deepEqual(result.body.descriptor.angularVelocity, { x: 1, y: 2, z: 3 });
    assert.ok(Math.abs(Math.hypot(result.body.descriptor.rotation.x, result.body.descriptor.rotation.y, result.body.descriptor.rotation.z, result.body.descriptor.rotation.w) - 1) < 1e-10);
    assert.equal(result.body.descriptor.fixedRotation, true);
    assert.equal(result.collider.descriptor.friction, 0.6);
    assert.equal(result.collider.descriptor.restitution, 0.8);
    assert.equal(result.collider.descriptor.density, 2);
    world.dispose();
});

test('Rapier 3D reads and atomically updates position, rotation and three-dimensional velocities', async () => {
    const rapier = createFakeRapier();
    const world = await createRapier3DWorld({ loadRuntime: async () => rapier });
    world.createBody({ id: 'body', position: { x: 1, y: 2, z: 3 }, linearVelocity: { x: 4, y: 5, z: 6 } });
    assert.deepEqual(world.getBodyState('body'), {
        id: 'body', position: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
        linearVelocity: { x: 4, y: 5, z: 6 }, angularVelocity: { x: 0, y: 0, z: 0 },
    });
    assert.equal(world.setBodyState('body', { position: { x: 7, y: 8, z: 9 }, linearVelocity: { x: -1, y: -2, z: -3 } }), true);
    const updated = world.getBodyState('body');
    assert.deepEqual(updated.position, { x: 7, y: 8, z: 9 });
    assert.deepEqual(updated.linearVelocity, { x: -1, y: -2, z: -3 });
    assert.deepEqual(updated.rotation, { x: 0, y: 0, z: 0, w: 1 });
    assert.equal(world.getBodyState('missing'), null);
    assert.equal(world.setBodyState('missing', { position: { x: 0, y: 0, z: 0 } }), false);
    assert.throws(() => world.setBodyState('body', { position: { x: 1, y: Number.NaN, z: 3 } }), /position/);
    assert.deepEqual(world.getBodyState('body').position, { x: 7, y: 8, z: 9 });
    world.dispose();
});

test('Rapier 3D rejects malformed vectors, rotations, collider dimensions and material without orphan bodies', async () => {
    const rapier = createFakeRapier();
    const world = await createRapier3DWorld({ loadRuntime: async () => rapier });
    assert.throws(() => world.createBody({ position: { x: Number.NaN, y: 0, z: 0 } }), /position/);
    assert.throws(() => world.createBody({ rotation: { x: 0, y: 0, z: 0, w: 0 } }), /cannot be zero/);
    assert.throws(() => world.createBody({ shape: 'box', halfExtents: { x: 1, y: 0, z: 1 } }), /positive/);
    assert.throws(() => world.createBody({ shape: 'cylinder', halfHeight: 0, radius: 1 }), /halfHeight/);
    assert.throws(() => world.createBody({ restitution: 1.5 }), /restitution/);
    assert.throws(() => world.createBody({ angularVelocity: { x: 0, y: 0, z: Number.NaN } }), /angularVelocity/);
    assert.equal(rapier.calls.filter((call) => call[0] === 'body').length, 0);
    world.dispose();
});

test('Rapier 3D resolves a real sphere-floor contact and exposes settled state', async () => {
    const world = await createRapier3DWorld();
    world.createBody({
        id: 'floor', type: 'fixed', shape: 'box',
        position: { x: 0, y: -0.5, z: 0 },
        halfExtents: { x: 5, y: 0.5, z: 5 }, friction: 0.8,
    });
    world.createBody({
        id: 'falling-ball', type: 'dynamic', shape: 'ball', radius: 0.5,
        position: { x: 0, y: 3, z: 0 }, restitution: 0.02,
        linearVelocity: { x: 0, y: 0, z: 0 },
    });
    for (let index = 0; index < 300; index += 1) world.step(1 / 60);
    const settled = world.getBodyState('falling-ball');
    assert.ok(settled.position.y > 0.45 && settled.position.y < 0.58, `expected a floor contact near y=0.5, got ${settled.position.y}`);
    assert.ok(Math.abs(settled.linearVelocity.y) < 0.15, `expected a settled velocity, got ${settled.linearVelocity.y}`);
    assert.equal(world.setBodyState('falling-ball', {
        position: { x: 1, y: 2, z: 3 },
        linearVelocity: { x: 2, y: 1, z: -1 },
    }), true);
    const moved = world.getBodyState('falling-ball');
    assert.ok(Math.abs(moved.position.x - 1) < 1e-5);
    assert.ok(Math.abs(moved.position.y - 2) < 1e-5);
    assert.ok(Math.abs(moved.position.z - 3) < 1e-5);
    assert.ok(Math.abs(moved.linearVelocity.x - 2) < 1e-5);
    world.dispose();
});

test('Rapier 3D creates real cylinder colliders and validates the world lifecycle', async () => {
    const world = await createRapier3DWorld({ gravity: { x: 0, y: 0, z: 0 } });
    const cylinder = world.createBody({ id: 'shaft', shape: 'cylinder', halfHeight: 1.5, radius: 0.35, position: { x: 1, y: 2, z: 3 } });
    assert.equal(cylinder.id, 'shaft');
    assert.equal(world.bodyCount, 1);
    assert.equal(world.removeBody('shaft'), true);
    assert.equal(world.bodyCount, 0);
    world.dispose();
    assert.throws(() => world.step(), /disposed/);
});
