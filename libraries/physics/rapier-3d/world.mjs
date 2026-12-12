const MATERIAL_LIMITS = Object.freeze({ friction: { min: 0, max: 1 }, restitution: { min: 0, max: 1 }, density: { min: 0.0001, max: 100000 } });

function validatePositive(value, name) {
    if (!Number.isFinite(value) || value <= 0) throw new RangeError(`${name} must be a positive finite number.`);
}

function validateNonNegative(value, name) {
    if (!Number.isFinite(value) || value < 0) throw new RangeError(`${name} must be a non-negative finite number.`);
}

function validateVector3(value, name) {
    if (!value || !['x', 'y', 'z'].every((axis) => Number.isFinite(value[axis]))) {
        throw new TypeError(`${name} must contain finite x, y and z coordinates.`);
    }
}

function validateRotation(value, name = 'rotation') {
    const axes = ['x', 'y', 'z', 'w'];
    if (!value || !axes.every((axis) => Number.isFinite(value[axis]))) {
        throw new TypeError(`${name} must contain finite x, y, z and w components.`);
    }
    const magnitude = Math.hypot(value.x, value.y, value.z, value.w);
    if (magnitude < 1e-8) throw new RangeError(`${name} quaternion cannot be zero.`);
    return Object.fromEntries(axes.map((axis) => [axis, value[axis] / magnitude]));
}

function validateMaterial(config, name) {
    if (config[name] === undefined) return;
    const limit = MATERIAL_LIMITS[name];
    if (!Number.isFinite(config[name]) || config[name] < limit.min || config[name] > limit.max) {
        throw new RangeError(`${name} must be between ${limit.min} and ${limit.max}.`);
    }
}

function validateBodyConfig(config) {
    const type = config.type ?? 'dynamic';
    if (type !== 'dynamic' && type !== 'fixed') throw new RangeError(`Unsupported Rapier 3D body type '${type}'.`);

    const shape = config.shape ?? 'ball';
    if (shape === 'ball') {
        validatePositive(config.radius ?? 0.5, 'radius');
    } else if (shape === 'box') {
        const half = config.halfExtents ?? { x: 0.5, y: 0.5, z: 0.5 };
        validateVector3(half, 'halfExtents');
        if ([half.x, half.y, half.z].some((value) => value <= 0)) throw new RangeError('All halfExtents must be positive.');
    } else if (shape === 'cylinder') {
        validatePositive(config.halfHeight ?? 0.5, 'halfHeight');
        validatePositive(config.radius ?? 0.5, 'radius');
    } else {
        throw new RangeError(`Unsupported Rapier 3D collider '${shape}'.`);
    }

    for (const name of Object.keys(MATERIAL_LIMITS)) validateMaterial(config, name);
    if (config.linearDamping !== undefined) validateNonNegative(config.linearDamping, 'linearDamping');
    if (config.angularDamping !== undefined) validateNonNegative(config.angularDamping, 'angularDamping');
    if (config.linearVelocity !== undefined) validateVector3(config.linearVelocity, 'linearVelocity');
    if (config.angularVelocity !== undefined) validateVector3(config.angularVelocity, 'angularVelocity');

    const position = config.position ?? { x: 0, y: 0, z: 0 };
    validateVector3(position, 'position');
    const rotation = validateRotation(config.rotation ?? { x: 0, y: 0, z: 0, w: 1 });
    return { type, shape, position, rotation };
}

function createRigidBodyDescriptor(RAPIER, config, validated) {
    const descriptor = validated.type === 'fixed' ? RAPIER.RigidBodyDesc.fixed() : RAPIER.RigidBodyDesc.dynamic();
    descriptor.setTranslation(validated.position.x, validated.position.y, validated.position.z);
    descriptor.setRotation(validated.rotation);
    if (config.linearVelocity) descriptor.setLinvel(config.linearVelocity.x, config.linearVelocity.y, config.linearVelocity.z);
    if (config.angularVelocity) descriptor.setAngvel(config.angularVelocity);
    if (config.linearDamping !== undefined) descriptor.setLinearDamping(config.linearDamping);
    if (config.angularDamping !== undefined) descriptor.setAngularDamping(config.angularDamping);
    if (config.fixedRotation) descriptor.lockRotations();
    return descriptor;
}

function createColliderDescriptor(RAPIER, config, shape) {
    let descriptor;
    if (shape === 'ball') descriptor = RAPIER.ColliderDesc.ball(config.radius ?? 0.5);
    if (shape === 'box') {
        const half = config.halfExtents ?? { x: 0.5, y: 0.5, z: 0.5 };
        descriptor = RAPIER.ColliderDesc.cuboid(half.x, half.y, half.z);
    }
    if (shape === 'cylinder') descriptor = RAPIER.ColliderDesc.cylinder(config.halfHeight ?? 0.5, config.radius ?? 0.5);
    if (config.friction !== undefined) descriptor.setFriction(config.friction);
    if (config.restitution !== undefined) descriptor.setRestitution(config.restitution);
    if (config.density !== undefined) descriptor.setDensity(config.density);
    return descriptor;
}

function readBodyState(id, body) {
    const position = body.translation();
    const rotation = body.rotation();
    const linearVelocity = body.linvel();
    const angularVelocity = body.angvel();
    return {
        id,
        position: { x: position.x, y: position.y, z: position.z },
        rotation: { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w },
        linearVelocity: { x: linearVelocity.x, y: linearVelocity.y, z: linearVelocity.z },
        angularVelocity: { x: angularVelocity.x, y: angularVelocity.y, z: angularVelocity.z },
    };
}

function validateStatePatch(patch) {
    if (!patch || typeof patch !== 'object') throw new TypeError('Body state patch must be an object.');
    const next = {};
    if (patch.position !== undefined) {
        validateVector3(patch.position, 'position');
        next.position = { x: patch.position.x, y: patch.position.y, z: patch.position.z };
    }
    if (patch.rotation !== undefined) next.rotation = validateRotation(patch.rotation);
    if (patch.linearVelocity !== undefined) {
        validateVector3(patch.linearVelocity, 'linearVelocity');
        next.linearVelocity = { x: patch.linearVelocity.x, y: patch.linearVelocity.y, z: patch.linearVelocity.z };
    }
    if (patch.angularVelocity !== undefined) {
        validateVector3(patch.angularVelocity, 'angularVelocity');
        next.angularVelocity = { x: patch.angularVelocity.x, y: patch.angularVelocity.y, z: patch.angularVelocity.z };
    }
    return next;
}

export async function createRapier3DWorld(options = {}) {
    const loadRuntime = options.loadRuntime ?? (async () => {
        const adapter = await import('./index.mjs');
        return adapter.loadRapier3D();
    });
    const RAPIER = await loadRuntime();
    const gravity = options.gravity ?? { x: 0, y: -9.81, z: 0 };
    validateVector3(gravity, 'Rapier 3D gravity');

    const world = new RAPIER.World(gravity);
    const bodies = new Map();
    let nextId = 0;
    let disposed = false;

    function assertActive() {
        if (disposed) throw new Error('The Rapier 3D world has been disposed.');
    }

    function createBody(config = {}) {
        assertActive();
        const validated = validateBodyConfig(config);
        const id = config.id ?? `body-${++nextId}`;
        if (typeof id !== 'string' || id.trim().length === 0) throw new TypeError('Body id must be a non-empty string.');
        if (bodies.has(id)) throw new Error(`A Rapier 3D body with id '${id}' already exists.`);

        const descriptor = createRigidBodyDescriptor(RAPIER, config, validated);
        const colliderDescriptor = createColliderDescriptor(RAPIER, config, validated.shape);
        const body = world.createRigidBody(descriptor);
        try {
            const collider = world.createCollider(colliderDescriptor, body);
            bodies.set(id, { body, collider, type: validated.type, shape: validated.shape });
            return Object.freeze({ id, body, collider });
        } catch (error) {
            world.removeRigidBody(body);
            throw error;
        }
    }

    function step(timeStep = 1 / 60) {
        assertActive();
        if (!Number.isFinite(timeStep) || timeStep <= 0) throw new RangeError('timeStep must be positive and finite.');
        world.timestep = timeStep;
        world.step();
    }

    function getBodyState(id) {
        assertActive();
        const entry = bodies.get(id);
        return entry ? readBodyState(id, entry.body) : null;
    }

    function setBodyState(id, patch) {
        assertActive();
        const entry = bodies.get(id);
        if (!entry) return false;
        const next = validateStatePatch(patch);
        if (next.position) entry.body.setTranslation(next.position, true);
        if (next.rotation) entry.body.setRotation(next.rotation, true);
        if (next.linearVelocity) entry.body.setLinvel(next.linearVelocity, true);
        if (next.angularVelocity) entry.body.setAngvel(next.angularVelocity, true);
        return true;
    }

    function removeBody(id) {
        assertActive();
        const entry = bodies.get(id);
        if (!entry) return false;
        bodies.delete(id);
        world.removeRigidBody(entry.body);
        return true;
    }

    function dispose() {
        if (disposed) return;
        disposed = true;
        bodies.clear();
        world.free();
    }

    return Object.freeze({ world, createBody, step, getBodyState, setBodyState, removeBody, dispose, get bodyCount() { return bodies.size; } });
}
