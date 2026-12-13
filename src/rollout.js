const { getRolloutPercent } = require('./canary');

async function checkHealth(baseUrl, expectedPercent) {
    try {
        const response = await fetch(
            `${baseUrl}/api/health`,
            { signal: AbortSignal.timeout(5000) }
        );

        const data = await response.json();

        return response.ok &&
            data.status === 'healthy' &&
            data.rollout === expectedPercent;

    } catch {
        return false;
    }
}

async function runRollout(baseUrl) {
    const stages = [1, 10, 50, 100];
    const history = [];

    let lastHealthy = getRolloutPercent();

    if (!await checkHealth(baseUrl, lastHealthy)) {
        throw new Error('Initial health check failed');
    }

    for (const percent of stages) {
        process.env.CANARY_PERCENT = String(percent);

        console.log(`Deploying canary: ${percent}%`);

        const healthy = await checkHealth(
            baseUrl, percent
        );

        history.push({ percent, healthy });

        if (!healthy) {
            console.log(
                `Health check failed at ${percent}%`
            );

            process.env.CANARY_PERCENT =
                String(lastHealthy);

            console.log(
                `Rolling back to ${lastHealthy}%`
            );

            const rollbackHealthy = await checkHealth(
                baseUrl, lastHealthy
            );

            if (!rollbackHealthy) {
                throw new Error('Rollback health check failed');
            }

            console.log('Rollback successful');

            return {
                success: false,
                rolledBack: true,
                finalPercent: lastHealthy,
                history
            };
        }

        lastHealthy = percent;

        console.log(
            `Health check passed at ${percent}%`
        );
    }

    return {
        success: true,
        rolledBack: false,
        finalPercent: lastHealthy,
        history
    };
}

module.exports = {
    checkHealth,
    runRollout
};
