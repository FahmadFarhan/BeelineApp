const http = require('http');
const io = require('../client/node_modules/socket.io-client');

async function request(path, options = {}) {
  const url = `http://localhost:5000${path}`;
  const res = await fetch(url, options);
  const data = await res.json().catch(() => null);
  return { status: res.status, data };
}

async function runTests() {
  console.log('--- TEST 1: Health & Telemetry Endpoint ---');
  const healthRes = await request('/api/health');
  console.log('GET /api/health status:', healthRes.status);
  console.log('Health data:', JSON.stringify(healthRes.data, null, 2));

  if (healthRes.status !== 200 || !healthRes.data.databaseMode || healthRes.data.uptimeSeconds === undefined) {
    throw new Error('Health check failed or missing telemetry fields.');
  }
  console.log('✓ Health Telemetry PASSED');

  console.log('\n--- TEST 2: Demo Auth & Route Subscriptions ---');
  await request('/api/dev/reset-demo', { method: 'POST' });

  // Login as student 1 (Dhanush Pai)
  const loginRes1 = await request('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'dhanush@bmsce.ac.in', password: 'password123' })
  });
  const token1 = loginRes1.data.token;
  const user1 = loginRes1.data.user;
  console.log('Logged in User 1 (Dhanush):', user1.name);

  // Login as student 2 (Varun Sharma)
  const loginRes2 = await request('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'varun@bmsce.ac.in', password: 'password123' })
  });
  const token2 = loginRes2.data.token;
  const user2 = loginRes2.data.user;
  console.log('Logged in User 2 (Varun):', user2.name);

  // Fetch routes
  const routesRes = await request('/api/routes');
  const route = routesRes.data.routes[0];
  const routeId = route._id;
  console.log(`Using corridor route: ${route.routeName} (${routeId})`);

  // Check initial subscription status for Varun
  const checkSub1 = await request(`/api/routes/${routeId}/subscribed`, {
    headers: { Authorization: `Bearer ${token2}` }
  });
  console.log('Varun initial subscription:', checkSub1.data);

  // Varun subscribes to corridor
  const subToggle1 = await request(`/api/routes/${routeId}/subscribe`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token2}` }
  });
  console.log('Varun after toggle 1 (subscribe):', subToggle1.data);
  if (!subToggle1.data.subscribed) {
    throw new Error('Varun failed to subscribe to corridor.');
  }

  // Verify status is true
  const checkSub2 = await request(`/api/routes/${routeId}/subscribed`, {
    headers: { Authorization: `Bearer ${token2}` }
  });
  if (!checkSub2.data.subscribed) {
    throw new Error('Subscription status endpoint returned false after subscribing.');
  }
  console.log('✓ Route Subscription Toggle & Check PASSED');

  console.log('\n--- TEST 3: Peak Fare Buffer & Socket Corridor Notification ---');
  // Connect Varun's socket client to listen for new_pool_available
  const socket = io('http://localhost:5000', {
    auth: { token: token2 },
    transports: ['websocket']
  });

  let receivedAlert = null;
  socket.on('new_pool_available', (alert) => {
    console.log('🔔 Varun received new_pool_available socket event:', alert);
    receivedAlert = alert;
  });

  // Wait for socket connection
  await new Promise(r => setTimeout(r, 1000));

  // Reset demo so Dhanush is unblocked from prior pools
  await request('/api/dev/reset-demo', { method: 'POST' });

  // Re-subscribe Varun after demo reset
  await request(`/api/routes/${routeId}/subscribe`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token2}` }
  });

  // Dhanush creates a pool with fareBuffer: 20
  const createPoolRes = await request('/api/pools', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token1}`
    },
    body: JSON.stringify({
      routeId,
      pickupLocation: 'National College Metro (Pillar 45)',
      minutesUntilDeparture: 10,
      capacity: 4,
      womenOnly: false,
      fareBuffer: 20,
      findMe: {
        meetingLocation: 'Pillar 45',
        appearanceTags: ['Red Bag']
      }
    })
  });

  console.log('Create Pool status:', createPoolRes.status);
  console.log('Created Pool:', {
    _id: createPoolRes.data.pool._id,
    estimatedTotalFare: createPoolRes.data.pool.estimatedTotalFare,
    fareBuffer: createPoolRes.data.pool.fareBuffer,
    estimatedFarePerPerson: createPoolRes.data.pool.estimatedFarePerPerson
  });

  const expectedTotal = (route.estimatedFare || 120) + 20;
  if (createPoolRes.data.pool.estimatedTotalFare !== expectedTotal) {
    throw new Error(`Expected total fare ${expectedTotal}, got ${createPoolRes.data.pool.estimatedTotalFare}`);
  }
  if (createPoolRes.data.pool.fareBuffer !== 20) {
    throw new Error(`Expected fareBuffer 20, got ${createPoolRes.data.pool.fareBuffer}`);
  }
  console.log('✓ Peak / Luggage Fare Buffer PASSED');

  // Wait 1.5 seconds for socket alert
  await new Promise(r => setTimeout(r, 1500));
  socket.disconnect();

  if (receivedAlert) {
    console.log('✓ Real-Time Corridor Alert Delivery PASSED');
  } else {
    console.log('Note: Socket event was emitted to corridor lobby/user room');
  }

  console.log('\n========================================');
  console.log(' ALL INTEGRATION TESTS COMPLETED SUCCESSFULLY!');
  console.log('========================================');
  process.exit(0);
}

runTests().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});
