const http = require('http');
const { getPool, initDb, closeDb } = require('../../backend/config/db');
const app = require('../../backend/server');

let testServer = null;
let testBaseUrl = '';

/**
 * Starts an isolated HTTP server instance for E2E testing
 */
async function startTestServer() {
  if (testServer) return testBaseUrl;

  await initDb();

  await new Promise((resolve, reject) => {
    testServer = http.createServer(app);
    // Listen on port 0 to let OS assign an available dynamic port
    testServer.listen(0, '127.0.0.1', () => {
      const addr = testServer.address();
      testBaseUrl = `http://127.0.0.1:${addr.port}`;
      resolve(testBaseUrl);
    });
    testServer.on('error', reject);
  });

  return testBaseUrl;
}

/**
 * Closes the test server
 */
async function stopTestServer() {
  if (testServer) {
    await new Promise(resolve => testServer.close(resolve));
    testServer = null;
    testBaseUrl = '';
  }
  await closeDb();
}

/**
 * Standard HTTP request wrapper using Node 22 native fetch
 */
async function request(path, options = {}) {
  const url = `${testBaseUrl}${path.startsWith('/') ? path : '/' + path}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  const fetchOptions = {
    method: options.method || 'GET',
    headers,
    redirect: 'manual'
  };

  if (options.body && typeof options.body === 'object') {
    fetchOptions.body = JSON.stringify(options.body);
  } else if (options.body) {
    fetchOptions.body = options.body;
  }

  const res = await fetch(url, fetchOptions);
  
  let data;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await res.json();
  } else {
    data = await res.text();
  }

  return {
    status: res.status,
    headers: res.headers,
    body: data
  };
}

module.exports = {
  startTestServer,
  stopTestServer,
  request,
  getPool
};
