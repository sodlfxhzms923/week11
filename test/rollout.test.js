const { test } = require('node:test');
const assert = require('node:assert/strict');

const server = require('../server');

const {
    runRollout,
    checkHealth
} = require('../src/rollout');

const { isCanaryUser } = require('../src/canary');

test('Canary rollout and rollback scenarios', async (t) => {
    process.env.NODE_ENV = 'test';
    process.env.NEW_BUTTON = 'true';

    await new Promise(resolve => {
        server.listen(0, '127.0.0.1', resolve);
    });

    const baseUrl =
        `http://127.0.0.1:${server.address().port}`;

    t.after(async () => {
        await new Promise(resolve => server.close(resolve));
    });

    await t.test('Successful progressive rollout', async () => {
        process.env.CANARY_PERCENT = '0';
        delete process.env.CANARY_FAIL_AT;

        const result = await runRollout(baseUrl);

        assert.equal(result.success, true);
        assert.equal(result.rolledBack, false);
        assert.equal(result.finalPercent, 100);

        assert.deepEqual(
            result.history.map(stage => stage.percent),
            [1, 10, 50, 100]
        );

        assert.ok(
            result.history.every(stage => stage.healthy)
        );

        assert.equal(
            await checkHealth(baseUrl, 100),
            true
        );
    });

    await t.test('Automatic rollback after failure', async () => {
        process.env.CANARY_PERCENT = '0';
        process.env.CANARY_FAIL_AT = '50';

        const result = await runRollout(baseUrl);

        assert.equal(result.success, false);
        assert.equal(result.rolledBack, true);
        assert.equal(result.finalPercent, 10);

        assert.deepEqual(result.history, [
            { percent: 1, healthy: true },
            { percent: 10, healthy: true },
            { percent: 50, healthy: false }
        ]);

        assert.equal(process.env.CANARY_PERCENT, '10');

        assert.equal(
            await checkHealth(baseUrl, 10),
            true
        );

        const userId = Array.from(
            { length: 1000 },
            (_, i) => `user${i}`
        ).find(id =>
            isCanaryUser(id, 50) &&
            !isCanaryUser(id, 10)
        );

        assert.ok(userId);

        const response = await fetch(
            `${baseUrl}/api/features?userId=${userId}`
        );

        assert.equal(response.status, 200);

        const data = await response.json();

        assert.equal(data.rollout, 10);
        assert.equal(data.flags.NEW_BUTTON, false);

        delete process.env.CANARY_FAIL_AT;
    });
});
