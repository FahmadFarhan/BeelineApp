const http = require('http');
const { processPoolLifecycles } = require('./src/workers/poolLifecycleWorker');
const { readStore, writeStore, generateId } = require('./src/utils/storage');

function request(method, path, data = null, token = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 5000,
      path: `/api${path}`,
      method: method,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body);
          resolve({ status: res.statusCode, data: parsed, headers: res.headers });
        } catch (e) {
          resolve({ status: res.statusCode, raw: body, headers: res.headers });
        }
      });
    });

    req.on('error', (err) => reject(err));
    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
}

async function runWorkerAndSecurityTests() {
  console.log('=== TESTING WORKER LIFECYCLE & SECURITY RATE LIMITERS ===\n');

  // Test 1: Rate Limiter on /api/auth/login (Max 15 requests per 15 min)
  console.log('1. Testing In-Memory Auth Rate Limiter (Max 15 attempts)...');
  let rejected = false;
  let attempts = 0;
  for (let i = 0; i < 18; i++) {
    const res = await request('POST', '/auth/login', {
      email: 'nonexistent@bmsce.ac.in',
      password: 'wrongpassword'
    });
    attempts++;
    if (res.status === 429) {
      rejected = true;
      console.log(`   🔒 Rate limit triggered at attempt #${attempts} with HTTP 429!`);
      console.log(`   ⏱️ Retry-After header: ${res.headers['retry-after']} seconds`);
      break;
    }
  }
  if (!rejected) throw new Error('Auth rate limiter failed to trigger 429 on excessive attempts!');

  // Test 2: Background Lifecycle Worker (Auto-Depart & Auto-Expire)
  console.log('\n2. Testing Background Lifecycle Worker transitions...');
  const store = readStore();
  const testPoolId1 = generateId(); // Should depart (2 riders, departure <= now)
  const testPoolId2 = generateId(); // Should expire (1 rider, departure <= now - 15 mins)

  const now = new Date();
  store.pools.push({
    _id: testPoolId1,
    routeId: '672100000000000000000001',
    creatorId: '672000000000000000000002',
    participants: [
      { userId: '672000000000000000000002', name: 'Aisha' },
      { userId: '672000000000000000000003', name: 'Sneha' }
    ],
    pickupLocation: 'Test Pickup Hub 1',
    departureTime: new Date(now.getTime() - 1 * 60 * 1000).toISOString(),
    capacity: 4,
    status: 'open'
  });

  store.pools.push({
    _id: testPoolId2,
    routeId: '672100000000000000000001',
    creatorId: '672000000000000000000004',
    participants: [
      { userId: '672000000000000000000004', name: 'Rahul', findMe: { meetingLocation: 'Pillar 10' } }
    ],
    pickupLocation: 'Test Pickup Hub 2',
    departureTime: new Date(now.getTime() - 15 * 60 * 1000).toISOString(),
    capacity: 4,
    status: 'open'
  });

  writeStore(store);

  // Trigger worker pass manually
  await processPoolLifecycles(null);

  const updatedStore = readStore();
  const pool1 = updatedStore.pools.find(p => String(p._id) === String(testPoolId1));
  const pool2 = updatedStore.pools.find(p => String(p._id) === String(testPoolId2));

  if (!pool1 || pool1.status !== 'departed') {
    throw new Error(`Worker Auto-Depart failed! Status is: ${pool1?.status}`);
  }
  console.log(`   ✓ Auto-Depart verified: 2-rider pool transitioned from 'open' -> 'departed'.`);

  if (!pool2 || pool2.status !== 'expired') {
    throw new Error(`Worker Auto-Expire failed! Status is: ${pool2?.status}`);
  }
  console.log(`   ✓ Auto-Expire verified: Unmatched solo pool transitioned from 'open' -> 'expired'.`);
  if (pool2.participants[0].findMe && pool2.participants[0].findMe.meetingLocation !== null) {
    throw new Error('Privacy failure: findMe details were not cleared on pool expiration!');
  }
  console.log(`   🔒 Privacy verified: Sensitive findMe details purged on expired pool.`);

  // Clean up test pools from store
  updatedStore.pools = updatedStore.pools.filter(p => String(p._id) !== String(testPoolId1) && String(p._id) !== String(testPoolId2));
  writeStore(updatedStore);

  console.log('\n=====================================================');
  console.log('  ✓ ALL WORKER & SECURITY TESTS PASSED 100%!        ');
  console.log('=====================================================\n');
}

runWorkerAndSecurityTests().then(() => process.exit(0)).catch(err => {
  console.error('❌ Test failed:', err.message);
  process.exit(1);
});
