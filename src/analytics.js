const { getVariant } = require('./experiment');

const events = [];

function trackEvent(userId, eventType) {
    if (!userId || !['exposure', 'click'].includes(eventType)) {
        throw new Error('Invalid event');
    }

    const event = {
        userId,
        experiment: 'button-experiment',
        variant: getVariant(userId),
        eventType,
        timestamp: new Date().toISOString()
    };

    events.push(event);
    console.log(JSON.stringify(event));

    return event;
}

function getStatistics() {
    const result = {};

    for (const variant of ['A', 'B']) {
        const filtered = events.filter(
            event => event.variant === variant
        );

        const exposedUsers = new Set(
            filtered
                .filter(e => e.eventType === 'exposure')
                .map(e => e.userId)
        );

        const clickedUsers = new Set(
            filtered
                .filter(e =>
                    e.eventType === 'click' &&
                    exposedUsers.has(e.userId)
                )
                .map(e => e.userId)
        );

        result[variant] = {
            exposures: exposedUsers.size,
            clicks: clickedUsers.size,
            ctr: exposedUsers.size === 0
                ? 0
                : Number(
                    (clickedUsers.size /
                    exposedUsers.size * 100).toFixed(2)
                )
        };
    }

    return result;
}

module.exports = { trackEvent, getStatistics };
