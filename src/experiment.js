const crypto = require('node:crypto');

function getVariant(userId) {
    const hash = crypto
        .createHash('sha256')
        .update(`button-experiment:${userId}`)
        .digest('hex');

    const bucket = parseInt(hash.slice(0, 8), 16) % 100;

    return bucket < 50 ? 'A' : 'B';
}

module.exports = { getVariant };
