const http = require('http');

const startTime = Date.now();

const uptime = () => {
  const s = Math.floor((Date.now() - startTime) / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  return `${m}m ${s % 60}s`;
};

const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Sample App — Brimble</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, system-ui, sans-serif; background: #0a0a0a; color: #e5e5e5; min-height: 100vh; display: flex; align-items: center; justify-content: center; }
    .container { max-width: 480px; width: 100%; padding: 2rem; }
    h1 { font-size: 1.5rem; margin-bottom: 0.25rem; }
    .subtitle { color: #888; font-size: 0.875rem; margin-bottom: 2rem; }
    .section { margin-bottom: 1.5rem; }
    .section-title { font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; color: #666; margin-bottom: 0.75rem; }
    .btn-group { display: flex; gap: 0.5rem; flex-wrap: wrap; }
    button { background: #1a1a1a; border: 1px solid #333; color: #e5e5e5; padding: 0.5rem 1rem; border-radius: 6px; font-size: 0.875rem; cursor: pointer; transition: all 0.15s; }
    button:hover { background: #252525; border-color: #555; }
    button:active { background: #333; }
    button.primary { background: #2563eb; border-color: #2563eb; color: white; }
    button.primary:hover { background: #1d4ed8; }
    button.danger { border-color: #7f1d1d; color: #f87171; }
    button.danger:hover { background: #1c1010; }
    #output { background: #111; border: 1px solid #222; border-radius: 8px; padding: 1rem; font-family: 'SF Mono', 'Fira Code', monospace; font-size: 0.8rem; line-height: 1.6; max-height: 300px; overflow-y: auto; white-space: pre-wrap; word-break: break-all; color: #999; }
    #output:empty::before { content: 'Hit an endpoint to see the response...'; color: #444; }
    .log-entry { margin-bottom: 0.25rem; }
    .log-method { color: #22c55e; }
    .log-url { color: #60a5fa; }
    .log-status { color: #facc15; }
    .log-body { color: #d1d5db; }
    .log-error { color: #f87171; }
    .log-time { color: #555; }
  </style>
</head>
<body>
  <div class="container">
    <h1>Brimble Sample App</h1>
    <p class="subtitle">Hit the endpoints below — watch the App logs in your dashboard</p>

    <div class="section">
      <div class="section-title">Endpoints</div>
      <div class="btn-group">
        <button class="primary" onclick="hit('/')">GET /</button>
        <button onclick="hit('/health')">GET /health</button>
        <button onclick="hit('/api/info')">GET /api/info</button>
        <button onclick="hit('/api/echo', 'POST', {message: 'hello'})">POST /api/echo</button>
        <button class="danger" onclick="hit('/not-found')">GET /not-found</button>
      </div>
    </div>

    <div class="section">
      <div class="section-title">Load test</div>
      <div class="btn-group">
        <button onclick="burst(5)">5 requests</button>
        <button onclick="burst(20)">20 requests</button>
      </div>
    </div>

    <div class="section">
      <div class="section-title">Response log</div>
      <div id="output"></div>
    </div>
  </div>

  <script>
    const output = document.getElementById('output');

    function log(html) {
      const div = document.createElement('div');
      div.className = 'log-entry';
      div.innerHTML = html;
      output.appendChild(div);
      output.scrollTop = output.scrollHeight;
    }

    async function hit(path, method = 'GET', body = null) {
      const t0 = performance.now();
      const time = new Date().toLocaleTimeString();
      try {
        const opts = { method };
        if (body) {
          opts.headers = { 'Content-Type': 'application/json' };
          opts.body = JSON.stringify(body);
        }
        const res = await fetch(path, opts);
        const text = await res.text();
        const ms = Math.round(performance.now() - t0);
        let display = text;
        try { display = JSON.stringify(JSON.parse(text), null, 2); } catch {}
        if (display.length > 200) display = display.slice(0, 200) + '...';
        log('<span class="log-time">' + time + '</span> <span class="log-method">' + method + '</span> <span class="log-url">' + path + '</span> <span class="log-status">' + res.status + '</span> <span class="log-time">' + ms + 'ms</span>\\n<span class="log-body">' + display.replace(/</g, '&lt;') + '</span>');
      } catch (err) {
        log('<span class="log-time">' + time + '</span> <span class="log-method">' + method + '</span> <span class="log-url">' + path + '</span> <span class="log-error">ERR ' + err.message + '</span>');
      }
    }

    async function burst(n) {
      const paths = ['/health', '/api/info', '/api/echo'];
      const promises = [];
      for (let i = 0; i < n; i++) {
        const p = paths[i % paths.length];
        if (p === '/api/echo') {
          promises.push(hit(p, 'POST', { i }));
        } else {
          promises.push(hit(p));
        }
      }
      await Promise.all(promises);
    }
  </script>
</body>
</html>`;

const routes = {
  'GET /': (_req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(html);
  },

  'GET /health': (_req, res) => {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', uptime: uptime() }));
  },

  'GET /api/info': (_req, res) => {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      app: 'sample-app',
      version: '1.0.0',
      node: process.version,
      platform: process.platform,
      memory: `${Math.round(process.memoryUsage().rss / 1024 / 1024)}MB`,
      uptime: uptime(),
    }));
  },

  'POST /api/echo': (req, res) => {
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ echo: body ? JSON.parse(body) : null, timestamp: new Date().toISOString() }));
    });
  },
};

const server = http.createServer((req, res) => {
  const key = `${req.method} ${req.url}`;
  const handler = routes[key];

  if (handler) {
    handler(req, res);
  } else {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Not found', path: req.url }));
  }

  res.on('finish', () => {
    console.log(`${req.method} ${req.url} ${res.statusCode}`);
  });
});

const port = process.env.PORT || 3000;

server.listen(port, () => {
  console.log(`sample-app v1.0.0 starting...`);
  console.log(`listening on port ${port}`);
  console.log(`environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`node ${process.version} on ${process.platform}`);
  console.log(`routes: GET / GET /health GET /api/info POST /api/echo`);
  console.log(`ready to accept connections`);
});

// Periodic stats every 60s
setInterval(() => {
  const mem = process.memoryUsage();
  console.log(`[stats] rss=${Math.round(mem.rss / 1024 / 1024)}MB heap=${Math.round(mem.heapUsed / 1024 / 1024)}/${Math.round(mem.heapTotal / 1024 / 1024)}MB uptime=${uptime()}`);
}, 60000);

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('received SIGTERM, shutting down gracefully...');
  server.close(() => {
    console.log('server closed');
    process.exit(0);
  });
});
