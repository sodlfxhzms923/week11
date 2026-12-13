const { test } = require('node:test');
const assert = require('node:assert/strict');

const {
    isCanaryUser,
    getRolloutPercent
} = require('../src/canary');

test('Canary rollout distribution', () => {
    const users = Array.from(
        { length: 10000 },
        (_, i) => `user${i}`
    );

    for (const percent of [1, 10, 50, 100]) {
        const enabled = users.filter(
            id => isCanaryUser(id, percent)
        ).length;

        const actual = enabled / users.length * 100;

        console.log(
            `Target: ${percent}%, Actual: ${actual}%`
        );

        assert.ok(Math.abs(actual - percent) <= 2);
    }
});

test('Canary assignment is consistent', () => {
    const initial = isCanaryUser('user001', 10);

    for (let i = 0; i < 100; i++) {
        assert.equal(
            isCanaryUser('user001', 10),
            initial
        );
    }
});

test('Existing users remain included during rollout', () => {
    for (let i = 0; i < 10000; i++) {
        const id = `user${i}`;

        if (isCanaryUser(id, 1)) {
            assert.ok(isCanaryUser(id, 10));
        }

        if (isCanaryUser(id, 10)) {
            assert.ok(isCanaryUser(id, 50));
        }

        if (isCanaryUser(id, 50)) {
            assert.ok(isCanaryUser(id, 100));
        }
    }
});

test('Zero and full rollout', () => {
    assert.equal(isCanaryUser('user001', 0), false);
    assert.equal(isCanaryUser('user001', 100), true);
});

test('Invalid rollout is disabled', () => {
    assert.equal(
        getRolloutPercent({ CANARY_PERCENT: 'invalid' }),
        0
    );
});
