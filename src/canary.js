const crypto = require('node:crypto');

function getRolloutPercent(env = process.env) {
    const percent = Number(env.CANARY_PERCENT ?? 100);

    if (!Number.isFinite(percent) ||
        percent < 0 || percent > 100) {
        return 0;
    }

    return percent;
}

function isCanaryUser(userId, percent) {
    const hash = crypto
        .createHash('sha256')
        .update(`canary:${userId}`)
        .digest('hex');

    const bucket =
        parseInt(hash.slice(0, 8), 16) % 10000;

    return bucket < percent * 100;
}

module.exports = {
    getRolloutPercent,
    isCanaryUser
};
