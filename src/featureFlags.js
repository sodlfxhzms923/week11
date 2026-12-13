const {
    getRolloutPercent,
    isCanaryUser
} = require('./canary');

function isEnabled(value) {
    return String(value).toLowerCase() === 'true';
}

function getFeatureFlags(user = {}, env = process.env) {
    const betaUsers = (env.BETA_USERS || '')
        .split(',')
        .map(id => id.trim())
        .filter(Boolean);

    const isBetaUser =
        user.group === 'beta' ||
        betaUsers.includes(user.id);

    return {
        DARK_MODE: isEnabled(env.DARK_MODE),

        NEW_DASHBOARD: isEnabled(env.NEW_DASHBOARD),

        BETA_FEATURE:
            isEnabled(env.BETA_FEATURE) && isBetaUser,

        NEW_BUTTON:
            isEnabled(env.NEW_BUTTON) &&
            isCanaryUser(
                user.id || 'guest',
                getRolloutPercent(env)
            )
    };
}

module.exports = { getFeatureFlags };
