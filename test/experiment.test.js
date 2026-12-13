const { test } = require('node:test');
const assert = require('node:assert/strict');

const { getVariant } = require('../src/experiment');
const {
    trackEvent,
    getStatistics
} = require('../src/analytics');

test('User assignment remains consistent', () => {
    const variant = getVariant('user001');

    for (let i = 0; i < 100; i++) {
        assert.equal(getVariant('user001'), variant);
    }
});

test('Both variants receive users', () => {
    const count = { A: 0, B: 0 };

    for (let i = 0; i < 1000; i++) {
        count[getVariant(`user${i}`)]++;
    }

    console.log('Variant distribution:', count);

    assert.ok(count.A >= 400 && count.A <= 600);
    assert.ok(count.B >= 400 && count.B <= 600);
});

test('Exposure and click events are tracked', () => {
    const userId = 'test-user';
    const variant = getVariant(userId);

    trackEvent(userId, 'exposure');
    trackEvent(userId, 'click');
    trackEvent(userId, 'click');

    const stats = getStatistics();

    assert.equal(stats[variant].exposures, 1);
    assert.equal(stats[variant].clicks, 1);
    assert.equal(stats[variant].ctr, 100);
});

test('Invalid events are rejected', () => {
    assert.throws(() => {
        trackEvent('test-user', 'invalid');
    });
});
