const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { getRolloutPercent } = require('./src/canary');

const { getFeatureFlags } = require('./src/featureFlags');
const { getVariant } = require('./src/experiment');
const {
    trackEvent,
    getStatistics
} = require('./src/analytics');

const PORT = process.env.PORT || 3000;

function json(res, data, status = 200) {
    res.writeHead(status, {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store'
    });

    res.end(JSON.stringify(data));
}

const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');

    if (url.pathname === '/api/health') {
        return json(res, {
            status: 'healthy',
            version: '1.0.0'
        });
    }

    if (url.pathname === '/api/features') {
        const user = {
            id: url.searchParams.get('userId') || 'guest',
            group: url.searchParams.get('group') || 'normal'
        };

        return json(res, {
            user,
            flags: getFeatureFlags(user),
            variant: getVariant(user.id),
            rollout: getRolloutPercent()
        });
    }

    if (
        url.pathname === '/api/events' &&
        req.method === 'POST'
    ) {
        try {
            let body = '';

            for await (const chunk of req) {
                body += chunk;

                if (Buffer.byteLength(body) > 4096) {
                    return json(res, {
                        error: 'Payload too large'
                    }, 413);
                }
            }

            const { userId, eventType } = JSON.parse(body);

            if (
                typeof userId !== 'string' ||
                !userId.trim() ||
                userId.length > 100
            ) {
                return json(res, {
                    error: 'Invalid user ID'
                }, 400);
            }

            const event = trackEvent(userId, eventType);

            return json(res, {
                success: true,
                event
            }, 201);

        } catch {
            return json(res, {
                error: 'Invalid event'
            }, 400);
        }
    }

    if (url.pathname === '/api/statistics') {
        return json(res, getStatistics());
    }

    if (url.pathname === '/') {
        res.writeHead(200, {
            'Content-Type': 'text/html; charset=utf-8'
        });

        return res.end(fs.readFileSync(
            path.join(__dirname, 'public', 'index.html')
        ));
    }

    res.writeHead(404);
    res.end('Not Found');
});

if (require.main === module) {
    server.listen(PORT, '0.0.0.0', () => {
        console.log(`Server running on port ${PORT}`);
    });
}

module.exports = server;
