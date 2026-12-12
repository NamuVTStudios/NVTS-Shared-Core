function validatePositive(value, name) {
    if (!Number.isFinite(value) || value <= 0) {
        throw new RangeError(`${name} must be a positive finite number.`);
    }
}

function validateNonNegative(value, name) {
    if (!Number.isFinite(value) || value < 0) {
        throw new RangeError(`${name} must be a non-negative finite number.`);
    }
}

function validateUnitInterval(value, name) {
    if (!Number.isFinite(value) || value < 0 || value > 1) {
        throw new RangeError(`${name} must be between 0 and 1.`);
    }
}

function validateVector(vector, name) {
    if (!vector || !Number.isFinite(vector.x) || !Number.isFinite(vector.y)) {
        throw new TypeError(`${name} must contain finite x and y coordinates.`);
    }
}

function validateBodyConfig(config) {
    const type = config.type ?? 'dynamic';
    if (type !== 'dynamic' && type !== 'fixed') {
        throw new RangeError(`Unsupported Rapier 2D body type '${type}'.`);
    }

    const shape = config.shape ?? 'ball';
    if (shape === 'ball') {
        validatePositive(config.radius ?? 0.5, 'radius');
    } else if (shape === 'box') {
        validatePositive(config.halfWidth ?? 0.5, 'halfWidth');
        validatePositive(config.halfHeight ?? 0.5, 'halfHeight');
    } else {
        throw new RangeError(`Unsupported Rapier 2D collider '${shape}'.`);
    }

    const x = config.x ?? 0;
    const y = config.y ?? 0;
    const rotation = config.rotation ?? 0;
    const angularVelocity = config.angularVelocity ?? 0;
    if (![x, y, rotation, angularVelocity].every(Number.isFinite)) {
        throw new TypeError('Rapier 2D body position, rotation and angular velocity must be finite.');
    }

    const linearVelocity = config.linearVelocity ?? { x: 0, y: 0 };
    validateVector(linearVelocity, 'linearVelocity');

    if (config.linearDamping !== undefined) validateNonNegative(config.linearDamping, 'linearDamping');
    if (config.angularDamping !== undefined) validateNonNegative(config.angularDamping, 'angularDamping');
    if (config.friction !== undefined) validateUnitInterval(config.friction, 'friction');
    if (config.restitution !== undefined) validateUnitInterval(config.restitution, 'restitution');
    if (config.density !== undefined) validatePositive(config.density, 'density');
    if (config.fixedRotation !== undefined && typeof config.fixedRotation !== 'boolean') {
        throw new TypeError('fixedRotation must be a boolean.');
    }

    return { type, shape, x, y, rotation, linearVelocity, angularVelocity };
}

function validateBodyState(state) {
    const keys = ['x', 'y', 'vx', 'vy', 'rotation', 'angularVelocity'];
    for (const key of keys) {
        if (state[key] !== undefined && !Number.isFinite(state[key])) {
            throw new TypeError(`Rapier 2D body state '${key}' must be finite.`);
        }
    }
}

export async function createRapier2DWorld(options = {}) {
    const loadRuntime = options.loadRuntime ?? (async () => {
        const adapter = await import('./index.mjs');
        return adapter.loadRapier2D();
    });
    const RAPIER = await loadRuntime();
    const gravity = options.gravity ?? { x: 0, y: 9.81 };
    validateVector(gravity, 'gravity');

    const world = new RAPIER.World(gravity);
    const bodies = new Map();
    let nextId = 0;
    let disposed = false;

    function assertActive() {
        if (disposed) throw new Error('The Rapier 2D world has been disposed.');
    }

    function createBody(config = {}) {
        assertActive();
        const validated = validateBodyConfig(config);
        const id = config.id ?? `body-${++nextId}`;
        if (typeof id !== 'string' || id.trim().length === 0) {
            throw new TypeError('Body id must be a non-empty string.');
        }
        if (bodies.has(id)) {
            throw new Error(`A Rapier 2D body with id '${id}' already exists.`);
        }

        const descriptor = validated.type === 'fixed'
            ? RAPIER.RigidBodyDesc.fixed()
            : RAPIER.RigidBodyDesc.dynamic();

        descriptor.setTranslation(validated.x, validated.y);
        descriptor.setRotation(validated.rotation);
        descriptor.setLinvel(validated.linearVelocity.x, validated.linearVelocity.y);
        descriptor.setAngvel(validated.angularVelocity);
        if (config.linearDamping !== undefined) descriptor.setLinearDamping(config.linearDamping);
        if (config.angularDamping !== undefined) descriptor.setAngularDamping(config.angularDamping);
        if (config.fixedRotation) descriptor.lockRotations();

        const colliderDescriptor = validated.shape === 'ball'
            ? RAPIER.ColliderDesc.ball(config.radius ?? 0.5)
            : RAPIER.ColliderDesc.cuboid(config.halfWidth ?? 0.5, config.halfHeight ?? 0.5);
        if (config.friction !== undefined) colliderDescriptor.setFriction(config.friction);
        if (config.restitution !== undefined) colliderDescriptor.setRestitution(config.restitution);
        if (config.density !== undefined) colliderDescriptor.setDensity(config.density);

        const body = world.createRigidBody(descriptor);
        try {
            const collider = world.createCollider(colliderDescriptor, body);
            bodies.set(id, { body, collider });
            return Object.freeze({ id, body, collider });
        } catch (error) {
            world.removeRigidBody(body);
            throw error;
        }
    }

    function getBodyState(id) {
        assertActive();
        const entry = bodies.get(id);
        if (!entry) return null;

        const position = entry.body.translation();
        const velocity = entry.body.linvel();
        return Object.freeze({
            id,
            x: position.x,
            y: position.y,
            vx: velocity.x,
            vy: velocity.y,
            rotation: entry.body.rotation(),
            angularVelocity: entry.body.angvel(),
        });
    }

    function setBodyState(id, state = {}) {
        assertActive();
        const entry = bodies.get(id);
        if (!entry) return false;
        validateBodyState(state);

        if (state.x !== undefined || state.y !== undefined) {
            const position = entry.body.translation();
            entry.body.setTranslation({
                x: state.x ?? position.x,
                y: state.y ?? position.y,
            }, true);
        }

        if (state.vx !== undefined || state.vy !== undefined) {
            const velocity = entry.body.linvel();
            entry.body.setLinvel({
                x: state.vx ?? velocity.x,
                y: state.vy ?? velocity.y,
            }, true);
        }

        if (state.rotation !== undefined) entry.body.setRotation(state.rotation, true);
        if (state.angularVelocity !== undefined) entry.body.setAngvel(state.angularVelocity, true);
        return true;
    }

    function step(timeStep = 1 / 60) {
        assertActive();
        if (!Number.isFinite(timeStep) || timeStep <= 0) {
            throw new RangeError('timeStep must be positive and finite.');
        }
        world.timestep = timeStep;
        world.step();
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

    return Object.freeze({
        world,
        createBody,
        getBodyState,
        setBodyState,
        step,
        removeBody,
        dispose,
        get bodyCount() { return bodies.size; },
    });
}
