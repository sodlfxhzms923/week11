const { test } = require('node:test');
const assert = require('node:assert/strict');
const { getFeatureFlags } = require('../src/featureFlags');

test('All flags are disabled by default', () => {
    const flags = getFeatureFlags({}, {});

    assert.deepEqual(flags, {
        DARK_MODE: false,
        NEW_DASHBOARD: false,
        BETA_FEATURE: false,
        NEW_BUTTON: false
    });
});

test('Environment variables control feature flags', () => {
    const flags = getFeatureFlags({}, {
        DARK_MODE: 'true',
        NEW_DASHBOARD: 'true',
        NEW_BUTTON: 'true'
    });

    assert.equal(flags.DARK_MODE, true);
    assert.equal(flags.NEW_DASHBOARD, true);
    assert.equal(flags.NEW_BUTTON, true);
});

test('Beta group receives beta feature', () => {
    const flags = getFeatureFlags(
        { id: 'user003', group: 'beta' },
        { BETA_FEATURE: 'true' }
    );

    assert.equal(flags.BETA_FEATURE, true);
});

test('Target user receives beta feature', () => {
    const flags = getFeatureFlags(
        { id: 'user001', group: 'normal' },
        {
            BETA_FEATURE: 'true',
            BETA_USERS: 'user001,user002'
        }
    );

    assert.equal(flags.BETA_FEATURE, true);
});

test('Normal user cannot receive beta feature', () => {
    const flags = getFeatureFlags(
        { id: 'user999', group: 'normal' },
        {
            BETA_FEATURE: 'true',
            BETA_USERS: 'user001,user002'
        }
    );

    assert.equal(flags.BETA_FEATURE, false);
});

test('Disabled flag overrides beta membership', () => {
    const flags = getFeatureFlags(
        { id: 'user001', group: 'beta' },
        { BETA_FEATURE: 'false' }
    );

    assert.equal(flags.BETA_FEATURE, false);
});
