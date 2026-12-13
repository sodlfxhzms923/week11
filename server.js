const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const { getFeatureFlags } = require('./src/featureFlags');

const PORT = process.env.PORT || 3000;

const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');

    if (url.pathname === '/api/health') {
        res.writeHead(200, {
            'Content-Type': 'application/json'
        });

        return res.end(JSON.stringify({
            status: 'healthy',
            version: '1.0.0'
        }));
    }

    if (url.pathname === '/api/features') {
        const user = {
            id: url.searchParams.get('userId') || 'guest',
            group: url.searchParams.get('group') || 'normal'
        };

        res.writeHead(200, {
            'Content-Type': 'application/json',
            'Cache-Control': 'no-store'
        });

        return res.end(JSON.stringify({
            user,
            flags: getFeatureFlags(user)
        }));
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
