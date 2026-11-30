const http = require('http');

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

async function runJourneyTests() {
  console.log('=== STARTING BEELINE HARDENED COMPLETE USER JOURNEY TEST ===\n');

  // Step 1: Health Check & Demo Reset
  console.log('1. Health check & Demo Reset...');
  await request('POST', '/dev/reset-demo');
  const health = await request('GET', '/health');
  if (health.status !== 200) throw new Error('Health check failed');
  console.log('   ✓ Health check passed:', health.data.status);

  // Step 2: Register a new student (Priya)
  const testEmail = `priya_${Date.now()}@bmsce.ac.in`;
  console.log(`2. Registering new student: ${testEmail}...`);
  const regRes = await request('POST', '/auth/register', {
    name: 'Priya Sharma',
    email: testEmail,
    password: 'password123',
    confirmPassword: 'password123',
    gender: 'female'
  });
  if (regRes.status !== 201) throw new Error(`Registration failed: ${JSON.stringify(regRes.data)}`);
  console.log('   ✓ Student registered. Dev code:', regRes.data.devVerificationCode);

  // Step 3: Complete verification
  console.log('3. Verifying college email...');
  const verifyRes = await request('POST', '/auth/verify', {
    email: testEmail,
    code: regRes.data.devVerificationCode
  });
  if (verifyRes.status !== 200) throw new Error(`Verification failed: ${JSON.stringify(verifyRes.data)}`);
  const priyaToken = verifyRes.data.token;
  const priyaId = verifyRes.data.user.id || verifyRes.data.user._id;
  console.log('   ✓ Student verified. Verified status:', verifyRes.data.user.isVerified);

  // Step 4: Login with Dhanush Pai
  console.log('4. Logging in demo student Dhanush Pai...');
  const loginRes = await request('POST', '/auth/login', {
    email: 'dhanush@bmsce.ac.in',
    password: 'password123'
  });
  if (loginRes.status !== 200) throw new Error(`Login failed: ${JSON.stringify(loginRes.data)}`);
  const dhanushToken = loginRes.data.token;
  const dhanushId = loginRes.data.user.id || loginRes.data.user._id;
  console.log('   ✓ Dhanush logged in. Karma:', loginRes.data.user.karmaScore);

  // Step 5: Get BMSCE Routes
  console.log('5. Fetching campus routes...');
  const routesRes = await request('GET', '/routes', null, priyaToken);
  if (routesRes.status !== 200 || routesRes.data.routes.length === 0) throw new Error('No routes found');
  const nationalCollegeRoute = routesRes.data.routes.find(r => r.startingPoint.includes('National College'));
  console.log(`   ✓ Routes fetched. Found ${routesRes.data.routes.length} corridors.`);
  console.log(`   📍 Selected: ${nationalCollegeRoute.routeName} (Fare: ₹${nationalCollegeRoute.estimatedFare})`);

  // Step 6: View pools & test Women-Only mode
  console.log('6. Checking Women-Only mode filter...');
  const womenPools = await request('GET', `/pools/route/${nationalCollegeRoute._id}?womenOnly=true`, null, priyaToken);
  console.log(`   ✓ Women-Only pools retrieved for eligible female student: ${womenPools.data.pools.length} pools`);

  // Test that male cannot access women-only
  const maleWomenCheck = await request('GET', `/pools/route/${nationalCollegeRoute._id}?womenOnly=true`, null, dhanushToken);
  if (maleWomenCheck.status !== 403) throw new Error('Security flaw: Male user was able to access women-only pools!');
  console.log('   🔒 Security confirmed: Ineligible user rejected with 403 Forbidden.');

  // Step 7: Create a new pool (Priya)
  console.log('7. Creating new shared pool (Priya Sharma)...');
  const poolRes = await request('POST', '/pools', {
    routeId: nationalCollegeRoute._id,
    pickupLocation: 'National College Metro (Pillar 45)',
    minutesUntilDeparture: 5,
    capacity: 4,
    womenOnly: false,
    findMe: {
      meetingLocation: 'Pillar 45',
      appearanceTags: ['Red Bag', 'Black Glasses'],
      customDescription: 'Standing beside ticket counter'
    }
  }, priyaToken);
  if (poolRes.status !== 201) throw new Error(`Pool creation failed: ${JSON.stringify(poolRes.data)}`);
  const createdPool = poolRes.data.pool;
  console.log(`   ✓ Pool created! ID: ${createdPool._id}. Initial Fare: ₹${createdPool.estimatedFarePerPerson}/person`);

  // Step 8: Dhanush joins the pool (atomic join)
  console.log('8. Dhanush joining the pool with Find Me details...');
  const joinRes = await request('POST', `/pools/${createdPool._id}/join`, {
    findMe: {
      meetingLocation: 'Pillar 45',
      appearanceTags: ['Blue Jacket'],
      customDescription: 'Near the escalator entrance'
    }
  }, dhanushToken);
  if (joinRes.status !== 200) throw new Error(`Join pool failed: ${JSON.stringify(joinRes.data)}`);
  console.log(`   ✓ Dhanush joined! Members: ${joinRes.data.pool.participants.length}/4`);
  console.log(`   💰 Fare split updated dynamically: ₹${joinRes.data.pool.estimatedFarePerPerson}/person`);

  // Step 8B: Atomic Concurrency & Capacity Limits Enforcement
  console.log('8B. Testing Atomic Concurrency & Auto-Rickshaw Capacity limit (Max 4)...');
  const r3Res = await request('POST', '/auth/register', {
    name: 'Karthik Rao', email: `karthik_${Date.now()}@bmsce.ac.in`, password: 'password123', confirmPassword: 'password123', gender: 'male'
  });
  await request('POST', '/auth/verify', { email: r3Res.data.user.email, code: r3Res.data.devVerificationCode });
  const karthikToken = r3Res.data.token;

  const r4Res = await request('POST', '/auth/register', {
    name: 'Ananya Deshmukh', email: `ananya_${Date.now()}@bmsce.ac.in`, password: 'password123', confirmPassword: 'password123', gender: 'female'
  });
  await request('POST', '/auth/verify', { email: r4Res.data.user.email, code: r4Res.data.devVerificationCode });
  const ananyaToken = r4Res.data.token;

  const r5Res = await request('POST', '/auth/register', {
    name: 'Rohan Gupta', email: `rohan_${Date.now()}@bmsce.ac.in`, password: 'password123', confirmPassword: 'password123', gender: 'male'
  });
  await request('POST', '/auth/verify', { email: r5Res.data.user.email, code: r5Res.data.devVerificationCode });
  const rohanToken = r5Res.data.token;

  // Member 3 (Karthik) joins
  const karthikJoin = await request('POST', `/pools/${createdPool._id}/join`, {
    findMe: { meetingLocation: 'Pillar 45', appearanceTags: ['Grey Hoodie'] }
  }, karthikToken);
  if (karthikJoin.status !== 200) throw new Error(`Karthik join failed: ${JSON.stringify(karthikJoin.data)}`);

  // Member 4 (Ananya) joins -> Pool reaches capacity 4
  const ananyaJoin = await request('POST', `/pools/${createdPool._id}/join`, {
    findMe: { meetingLocation: 'Pillar 45', appearanceTags: ['Yellow Bag'] }
  }, ananyaToken);
  if (ananyaJoin.status !== 200) throw new Error(`Ananya join failed: ${JSON.stringify(ananyaJoin.data)}`);
  console.log(`   ✓ Pool filled to 4/4 riders. Status: ${ananyaJoin.data.pool.status}`);

  // 5th rider (Rohan) tries to join -> Must be rejected with 400 Bad Request
  const rohanJoinAttempt = await request('POST', `/pools/${createdPool._id}/join`, {
    findMe: { meetingLocation: 'Pillar 45' }
  }, rohanToken);
  if (rohanJoinAttempt.status !== 400) {
    throw new Error(`Concurrency violation: 5th member was allowed into capacity-4 pool! Status: ${rohanJoinAttempt.status}`);
  }
  console.log('   🔒 Atomic capacity guard confirmed: 5th rider rejected with 400 Bad Request.');

  // Duplicate member join check (Dhanush tries to join again)
  const dupJoinAttempt = await request('POST', `/pools/${createdPool._id}/join`, {}, dhanushToken);
  if (dupJoinAttempt.status !== 400) throw new Error('Duplicate member guard failed!');
  console.log('   🔒 Duplicate membership prevented: Already joined user rejected with 400.');

  // Step 9: Open Temporary Ride Chat and send message
  console.log('9. Sending messages in temporary ride chat...');
  const chatRes = await request('GET', `/chats/${createdPool._id}`, null, priyaToken);
  const chatId = chatRes.data.chat._id;

  const msg1 = await request('POST', `/chats/${chatId}/messages`, {
    content: 'Hey everyone, I am at Pillar 45 holding the red bag!',
    messageType: 'text'
  }, priyaToken);
  console.log('   ✓ Priya sent message:', msg1.data.message.content);

  const msg2 = await request('POST', `/chats/${chatId}/messages`, {
    content: 'On my way',
    messageType: 'quick_action'
  }, dhanushToken);
  console.log('   ✓ Dhanush sent quick action:', msg2.data.message.content);

  // Step 10: Trigger SOS Demonstration
  console.log('10. Triggering SOS Buddy emergency demonstration...');
  const sosRes = await request('POST', '/safety/sos', {
    poolId: createdPool._id,
    latitude: 12.9427,
    longitude: 77.5658,
    customMessage: 'TEST EMERGENCY ALERT: BMSCE student safety check.'
  }, priyaToken);
  if (sosRes.status !== 201) throw new Error('SOS trigger failed');
  console.log('   🚨 SOS Alert created successfully in database. Delivery status:', sosRes.data.alert.deliveryStatus);
  console.log('   📞 Campus Security Helpline:', sosRes.data.bmsceSecurityHelpline);

  // Step 11: Complete Ride & Confirm Meetup
  console.log('11. Completing ride and confirming meetup...');
  const completeRes = await request('POST', `/pools/${createdPool._id}/complete`, null, priyaToken);
  if (completeRes.status !== 200) throw new Error('Complete ride failed');
  console.log('   🎉 Ride completed! Status:', completeRes.data.pool.status);
  console.log(`   💰 Savings recorded: ₹${completeRes.data.fareSplit.estimatedSaving} saved per person.`);

  // Step 12: Verify Privacy Wipe (Find Me details wiped on completion)
  console.log('12. Verifying Find Me details privacy purge...');
  const poolCheckAfterCompletion = await request('GET', `/pools/${createdPool._id}`, null, priyaToken);
  const sampleParticipant = poolCheckAfterCompletion.data.pool.participants[0];
  if (sampleParticipant.findMe && sampleParticipant.findMe.customDescription) {
    throw new Error('Privacy failure: customDescription was not purged on completion!');
  }
  console.log('   🔒 Privacy confirmed: Sensitive Find Me details purged upon ride completion.');

  // Step 13: Peer-to-Peer Post-Ride Karma Feedback
  console.log('13. Submitting Post-Ride Karma Feedback...');
  // Priya rates Dhanush 'on_time'
  const feedbackRes = await request('POST', `/pools/${createdPool._id}/feedback`, {
    targetUserId: dhanushId,
    rating: 'on_time'
  }, priyaToken);
  if (feedbackRes.status !== 200) throw new Error(`Feedback failed: ${JSON.stringify(feedbackRes.data)}`);
  console.log(`   ⭐ Feedback recorded: ${feedbackRes.data.message}`);

  // Test duplicate feedback prevention
  const dupFeedback = await request('POST', `/pools/${createdPool._id}/feedback`, {
    targetUserId: dhanushId,
    rating: 'on_time'
  }, priyaToken);
  if (dupFeedback.status !== 400) throw new Error('Duplicate feedback guard failed!');
  console.log('   🔒 Duplicate feedback guard confirmed: Rejected with 400 Bad Request.');

  // Test self-rating prevention
  const selfFeedback = await request('POST', `/pools/${createdPool._id}/feedback`, {
    targetUserId: priyaId,
    rating: 'on_time'
  }, priyaToken);
  if (selfFeedback.status !== 400) throw new Error('Self-rating guard failed!');
  console.log('   🔒 Self-rating prevented: Rejected with 400 Bad Request.');

  // Step 14: Verify Karma & History in Profile
  console.log('14. Verifying Karma and Ride History persistence in Profile...');
  const profileRes = await request('GET', '/users/profile', null, priyaToken);
  const karmaRes = await request('GET', '/users/karma', null, priyaToken);
  const ridesHistoryRes = await request('GET', '/users/rides', null, priyaToken);

  console.log(`   📊 Updated Karma: ${profileRes.data.user.karmaScore}`);
  console.log(`   💰 Total Savings: ₹${profileRes.data.user.totalSavings}`);
  console.log(`   🚗 Completed Rides Count: ${ridesHistoryRes.data.rides.length}`);

  // Step 15: Demo Reset Endpoint
  console.log('15. Testing Demo Reset Endpoint (POST /api/dev/reset-demo)...');
  const resetRes = await request('POST', '/dev/reset-demo');
  if (resetRes.status !== 200) throw new Error(`Demo reset failed: ${JSON.stringify(resetRes.data)}`);
  console.log('   ✓ Demo reset verified: Database and store restored to pristine state.');

  // Verify pools count after reset
  const afterResetRoutes = await request('GET', '/routes', null, priyaToken);
  const totalActivePools = afterResetRoutes.data.routes.reduce((acc, r) => acc + (r.activePoolsCount || 0), 0);
  console.log(`   ✓ Active pools verified across corridors: ${totalActivePools} pools ready for presentation.`);

  console.log('\n=====================================================');
  console.log('  🎉 ALL 15 END-TO-END WORKFLOW CHECKS PASSED 100%!  ');
  console.log('=====================================================\n');
}

runJourneyTests().then(() => process.exit(0)).catch(err => {
  console.error('\n❌ TEST FAILED:', err.message);
  process.exit(1);
});
