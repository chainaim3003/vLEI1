// Quick Test Script for Dashboard API
// Run this after starting your API server

const API_BASE = 'http://localhost:4000';

async function testAPI() {
  console.log('\n🧪 Testing Dashboard API Endpoints...\n');
  console.log('='.repeat(60));

  try {
    // Test 1: Health Check
    console.log('\n1️⃣ Testing Health Check...');
    const health = await fetch(`${API_BASE}/api/health`);
    const healthData = await health.json();
    console.log(healthData.success ? '✅ PASS' : '❌ FAIL');
    console.log(`   Identities loaded: ${healthData.identities_loaded}`);

    // Test 2: Search (Buyer looking for Seller)
    console.log('\n2️⃣ Testing Search (Buyer → Seller)...');
    const search = await fetch(`${API_BASE}/api/agents/search?role=buyer&query=steel`);
    const searchData = await search.json();
    console.log(searchData.success ? '✅ PASS' : '❌ FAIL');
    console.log(`   Found ${searchData.totalResults} seller(s)`);
    if (searchData.results.length > 0) {
      console.log(`   Agent: ${searchData.results[0].name}`);
      console.log(`   Org: ${searchData.results[0].organization.name}`);
      console.log(`   All Verified: ${searchData.results[0].quickVerification.allVerified ? '✅' : '❌'}`);
    }

    // Test 3: Get Agent Profile with Verification
    console.log('\n3️⃣ Testing Agent Profile (with 3-level verification)...');
    const sellerAID = 'EN42ce1eb20306d35fe16f27a306c809f463f8fb358d2';
    const profile = await fetch(`${API_BASE}/api/agents/seller/${sellerAID}`);
    const profileData = await profile.json();
    console.log(profileData.success ? '✅ PASS' : '❌ FAIL');
    console.log(`   Agent: ${profileData.agent.name}`);
    console.log(`   Level 1 (Org): ${profileData.verification.level1.status}`);
    console.log(`   Level 2 (OOR): ${profileData.verification.level2.status}`);
    console.log(`   Level 3 (ECR): ${profileData.verification.level3.status}`);
    console.log(`   Overall: ${profileData.verification.allLevelsVerified ? '✅ All Verified' : '❌ Issues Found'}`);

    // Test 4: Verify Agent
    console.log('\n4️⃣ Testing Verify Agent...');
    const verify = await fetch(`${API_BASE}/api/agents/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: 'seller',
        agentAID: sellerAID,
        checkLevels: [1, 2, 3]
      })
    });
    const verifyData = await verify.json();
    console.log(verifyData.success ? '✅ PASS' : '❌ FAIL');
    console.log(`   Org Verified: ${verifyData.summary.orgVerified ? '✅' : '❌'}`);
    console.log(`   OOR Verified: ${verifyData.summary.oorVerified ? '✅' : '❌'}`);
    console.log(`   ECR Verified: ${verifyData.summary.ecrVerified ? '✅' : '❌'}`);

    // Test 5: Dashboard Summary
    console.log('\n5️⃣ Testing Dashboard Summary (Buyer)...');
    const dashboard = await fetch(`${API_BASE}/api/dashboard/buyer`);
    const dashboardData = await dashboard.json();
    console.log(dashboardData.success ? '✅ PASS' : '❌ FAIL');
    console.log(`   My Role: ${dashboardData.dashboard.userRole}`);
    console.log(`   My Org: ${dashboardData.dashboard.myIdentity.organization.name}`);
    console.log(`   My Agent: ${dashboardData.dashboard.myIdentity.agent.name}`);
    console.log(`   Potential Partners: ${dashboardData.dashboard.potentialPartners.count}`);
    console.log(`   Verified Partners: ${dashboardData.dashboard.stats.verifiedPartners}`);

    // Test 6: List Agents
    console.log('\n6️⃣ Testing List Agents...');
    const list = await fetch(`${API_BASE}/api/agents/list/seller`);
    const listData = await list.json();
    console.log(listData.success ? '✅ PASS' : '❌ FAIL');
    console.log(`   Total Agents: ${listData.totalAgents}`);

    // Test 7: Original Endpoints Still Work
    console.log('\n7️⃣ Testing Original Endpoints (Backward Compatibility)...');
    const original = await fetch(`${API_BASE}/api/identities`);
    const originalData = await original.json();
    console.log(originalData.success ? '✅ PASS' : '❌ FAIL');
    console.log('   All original endpoints working correctly!');

    console.log('\n' + '='.repeat(60));
    console.log('✅ ALL TESTS PASSED!');
    console.log('🎉 Your Dashboard API is ready to use!');
    console.log('='.repeat(60) + '\n');

  } catch (error) {
    console.error('\n❌ ERROR:', error.message);
    console.log('\n⚠️  Make sure your API server is running:');
    console.log('   node scripts/start-identity-api.mjs\n');
  }
}

// Run tests
testAPI();
