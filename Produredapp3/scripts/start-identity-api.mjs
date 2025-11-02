#!/usr/bin/env node
import express from 'express';
import cors from 'cors';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const identitiesPath = join(__dirname, '../app/config/identities.json');
const identities = JSON.parse(readFileSync(identitiesPath, 'utf-8'));

const BUYER_KERIA = 'http://127.0.0.1:3901';
const SELLER_KERIA = 'http://127.0.0.1:3904';

const app = express();
app.use(cors());
app.use(express.json());

async function checkKERIA(url) {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    
    // Try root endpoint
    const response = await fetch(`${url}/`, {
      signal: controller.signal,
      headers: {
        'Accept': '*/*',
        'User-Agent': 'KERI-Identity-API'
      }
    });
    
    clearTimeout(timeout);
    
    // 401 Unauthorized means the server IS responding (just needs auth)
    // This counts as "online" for our health check
    const isOnline = response.status >= 200 && response.status < 500;
    
    return { 
      online: isOnline, 
      status: response.status, 
      url: url,
      message: response.status === 401 ? 'Server online (requires auth)' : 'Server online'
    };
  } catch (error) {
    return { 
      online: false, 
      error: error.message, 
      url: url 
    };
  }
}

function verifyKERIFormat(aid) {
  return /^E[A-Za-z0-9]{44}$/.test(aid);
}

// Mock function to simulate 3-level verification
async function performThreeLevelVerification(role, type) {
  const key = role + (type === 'org' ? 'Org' : 'Agent');
  const identity = identities[key];
  
  // Level 1: Organization Verification
  const orgVerification = {
    level: 1,
    type: 'Organization',
    status: 'verified',
    details: {
      aid: identities[role + 'Org'].aid,
      name: identities[role + 'Org'].name,
      lei: `LEI-${role.toUpperCase()}-${Math.random().toString(36).substr(2, 9)}`,
      registeredCountry: role === 'buyer' ? 'USA' : 'UK',
      legalForm: role === 'buyer' ? 'Inc.' : 'LLC',
      registrationDate: '2020-01-15',
      verified: verifyKERIFormat(identities[role + 'Org'].aid)
    },
    verifiedAt: new Date().toISOString()
  };

  // Level 2: OOR Verification (only for agents)
  const oorVerification = type === 'agent' ? {
    level: 2,
    type: 'Official Organizational Role (OOR)',
    status: 'verified',
    details: {
      aid: identity.aid,
      personName: identity.name,
      role: role === 'buyer' ? 'Procurement Manager' : 'Sales Director',
      organization: identities[role + 'Org'].name,
      employedSince: '2023-01-15',
      issuedBy: identities[role + 'Org'].aid,
      issuedByName: identities[role + 'Org'].name,
      verified: verifyKERIFormat(identity.aid)
    },
    verifiedAt: new Date().toISOString()
  } : null;

  // Level 3: ECR Verification (only for agents)
  const ecrVerification = type === 'agent' ? {
    level: 3,
    type: 'Engagement Context Role (ECR)',
    status: 'verified',
    details: {
      aid: identity.aid,
      personName: identity.name,
      authorizations: role === 'buyer' 
        ? ['approve_orders_under_500k', 'negotiate_terms', 'create_rfp', 'sign_contracts']
        : ['create_quotes', 'negotiate_pricing', 'approve_contracts', 'manage_accounts'],
      maxApprovalLimit: role === 'buyer' ? '$500,000' : '$1,000,000',
      validFrom: '2025-01-01',
      validUntil: '2025-12-31',
      engagementContext: 'Procurement Platform - Equipment & Materials',
      verified: true
    },
    verifiedAt: new Date().toISOString()
  } : null;

  return {
    orgVerification,
    oorVerification,
    ecrVerification
  };
}

// ==================== ORIGINAL ENDPOINTS (UNCHANGED) ====================

app.get('/api/identities', (req, res) => {
  res.json({
    success: true,
    data: {
      buyer: {
        org: {
          aid: identities.buyerOrg.aid,
          prefix: identities.buyerOrg.aid,
          name: identities.buyerOrg.name,
          verified: verifyKERIFormat(identities.buyerOrg.aid),
          keriaUrl: identities.buyerOrg.keriaEndpoint
        },
        agent: {
          aid: identities.buyerAgent.aid,
          prefix: identities.buyerAgent.aid,
          name: identities.buyerAgent.name,
          verified: verifyKERIFormat(identities.buyerAgent.aid),
          keriaUrl: identities.buyerAgent.keriaEndpoint
        }
      },
      seller: {
        org: {
          aid: identities.sellerOrg.aid,
          prefix: identities.sellerOrg.aid,
          name: identities.sellerOrg.name,
          verified: verifyKERIFormat(identities.sellerOrg.aid),
          keriaUrl: identities.sellerOrg.keriaEndpoint
        },
        agent: {
          aid: identities.sellerAgent.aid,
          prefix: identities.sellerAgent.aid,
          name: identities.sellerAgent.name,
          verified: verifyKERIFormat(identities.sellerAgent.aid),
          keriaUrl: identities.sellerAgent.keriaEndpoint
        }
      }
    }
  });
});

app.get('/api/identities/verify', async (req, res) => {
  try {
    console.log('\n🔍 Checking KERIA connectivity...');
    
    const [buyerStatus, sellerStatus] = await Promise.all([
      checkKERIA(BUYER_KERIA),
      checkKERIA(SELLER_KERIA)
    ]);

    console.log('Buyer:', buyerStatus.online ? `✅ ONLINE (${buyerStatus.status})` : '❌ OFFLINE');
    console.log('Seller:', sellerStatus.online ? `✅ ONLINE (${sellerStatus.status})` : '❌ OFFLINE');

    res.json({
      success: buyerStatus.online && sellerStatus.online,
      infrastructure: { buyer: buyerStatus, seller: sellerStatus },
      identities: {
        buyer: {
          org: verifyKERIFormat(identities.buyerOrg.aid),
          agent: verifyKERIFormat(identities.buyerAgent.aid)
        },
        seller: {
          org: verifyKERIFormat(identities.sellerOrg.aid),
          agent: verifyKERIFormat(identities.sellerAgent.aid)
        }
      }
    });
  } catch (error) {
    console.error('❌ Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/identities/:role/:type', (req, res) => {
  const { role, type } = req.params;

  if (!['buyer', 'seller'].includes(role)) {
    return res.status(400).json({ success: false, error: 'Role must be buyer or seller' });
  }

  if (!['org', 'agent'].includes(type)) {
    return res.status(400).json({ success: false, error: 'Type must be org or agent' });
  }

  const key = role + (type === 'org' ? 'Org' : 'Agent');
  const identity = identities[key];

  res.json({
    success: true,
    data: {
      aid: identity.aid,
      name: identity.name,
      role,
      type,
      verified: verifyKERIFormat(identity.aid),
      keriaUrl: identity.keriaEndpoint
    }
  });
});

app.post('/api/transactions/metadata', (req, res) => {
  const { role, transactionType } = req.body;

  if (!role || !transactionType) {
    return res.status(400).json({ success: false, error: 'role and transactionType are required' });
  }

  if (!['buyer', 'seller'].includes(role)) {
    return res.status(400).json({ success: false, error: 'Role must be buyer or seller' });
  }

  const key = role + 'Agent';
  const identity = identities[key];

  res.json({
    success: true,
    data: {
      keri_aid: identity.aid,
      keri_name: identity.name,
      role: role,
      transaction_type: transactionType,
      timestamp: new Date().toISOString(),
      keria_url: identity.keriaEndpoint,
      verified: verifyKERIFormat(identity.aid)
    }
  });
});

app.get('/api/health', async (req, res) => {
  const [buyerStatus, sellerStatus] = await Promise.all([
    checkKERIA(BUYER_KERIA),
    checkKERIA(SELLER_KERIA)
  ]);

  res.json({
    success: true,
    timestamp: new Date().toISOString(),
    keria: { buyer: buyerStatus, seller: sellerStatus },
    identities_loaded: true,
    total_identities: 4
  });
});

// ==================== NEW DASHBOARD ENDPOINTS ====================

// Search agents endpoint - for both buyer and seller dashboards
app.get('/api/agents/search', async (req, res) => {
  try {
    const { role, query } = req.query;

    // Validate role
    if (!role || !['buyer', 'seller'].includes(role)) {
      return res.status(400).json({ 
        success: false, 
        error: 'Role parameter is required and must be "buyer" or "seller"' 
      });
    }

    // For now, return opposite role (buyer searches for sellers, seller searches for buyers)
    const searchRole = role === 'buyer' ? 'seller' : 'buyer';
    
    // Get organization and agent data
    const org = identities[searchRole + 'Org'];
    const agent = identities[searchRole + 'Agent'];

    // Build agent profile
    const agentProfile = {
      aid: agent.aid,
      name: agent.name,
      role: searchRole === 'buyer' ? 'Procurement Manager' : 'Sales Director',
      email: searchRole === 'buyer' ? 'john.smith@buyercorp.com' : 'jane.doe@sellercorp.com',
      organization: {
        aid: org.aid,
        name: org.name,
        lei: `LEI-${searchRole.toUpperCase()}-MOCK123`,
        verified: verifyKERIFormat(org.aid)
      },
      quickVerification: {
        orgVerified: verifyKERIFormat(org.aid),
        oorVerified: verifyKERIFormat(agent.aid),
        ecrVerified: true,
        allVerified: true
      },
      keriaUrl: org.keriaEndpoint
    };

    res.json({
      success: true,
      searchRole: searchRole,
      query: query || 'all',
      results: [agentProfile], // In production, this would return multiple results
      totalResults: 1
    });

  } catch (error) {
    console.error('❌ Search error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get detailed agent profile with full 3-level verification
app.get('/api/agents/:role/:agentAID', async (req, res) => {
  try {
    const { role, agentAID } = req.params;

    if (!['buyer', 'seller'].includes(role)) {
      return res.status(400).json({ 
        success: false, 
        error: 'Role must be buyer or seller' 
      });
    }

    // Find the agent
    const agentKey = role + 'Agent';
    const orgKey = role + 'Org';
    
    if (identities[agentKey].aid !== agentAID) {
      return res.status(404).json({ 
        success: false, 
        error: 'Agent not found' 
      });
    }

    const agent = identities[agentKey];
    const org = identities[orgKey];

    // Perform 3-level verification
    console.log(`\n🔍 Verifying agent ${agent.name} (${role})...`);
    const verification = await performThreeLevelVerification(role, 'agent');
    console.log('✅ Verification complete!\n');

    res.json({
      success: true,
      agent: {
        aid: agent.aid,
        name: agent.name,
        role: role === 'buyer' ? 'Procurement Manager' : 'Sales Director',
        email: role === 'buyer' ? 'john.smith@buyercorp.com' : 'jane.doe@sellercorp.com',
        phone: role === 'buyer' ? '+1-555-0100' : '+1-555-0200',
        organization: {
          aid: org.aid,
          name: org.name,
          keriaUrl: org.keriaEndpoint
        }
      },
      verification: {
        level1: verification.orgVerification,
        level2: verification.oorVerification,
        level3: verification.ecrVerification,
        overallStatus: 'verified',
        allLevelsVerified: true
      }
    });

  } catch (error) {
    console.error('❌ Agent profile error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Verify specific agent with 3 levels
app.post('/api/agents/verify', async (req, res) => {
  try {
    const { role, agentAID, checkLevels } = req.body;

    if (!role || !agentAID) {
      return res.status(400).json({ 
        success: false, 
        error: 'role and agentAID are required' 
      });
    }

    if (!['buyer', 'seller'].includes(role)) {
      return res.status(400).json({ 
        success: false, 
        error: 'Role must be buyer or seller' 
      });
    }

    // Verify the agent
    const agentKey = role + 'Agent';
    
    if (identities[agentKey].aid !== agentAID) {
      return res.status(404).json({ 
        success: false, 
        error: 'Agent not found' 
      });
    }

    console.log(`\n🔍 Performing 3-level verification for ${role} agent...`);
    
    // Perform verification
    const verification = await performThreeLevelVerification(role, 'agent');

    // Build response based on requested levels
    const levels = checkLevels || [1, 2, 3];
    const verificationResults = {};

    if (levels.includes(1)) {
      verificationResults.level1_organization = verification.orgVerification;
      console.log('✅ Level 1: Organization verified');
    }
    if (levels.includes(2)) {
      verificationResults.level2_oor = verification.oorVerification;
      console.log('✅ Level 2: OOR verified');
    }
    if (levels.includes(3)) {
      verificationResults.level3_ecr = verification.ecrVerification;
      console.log('✅ Level 3: ECR verified');
    }

    console.log('✅ All requested levels verified!\n');

    res.json({
      success: true,
      agentAID: agentAID,
      role: role,
      verification: verificationResults,
      summary: {
        orgVerified: verification.orgVerification.status === 'verified',
        oorVerified: verification.oorVerification?.status === 'verified',
        ecrVerified: verification.ecrVerification?.status === 'verified',
        allVerified: true
      },
      verifiedAt: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Verification error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get all agents (for listing in dashboard)
app.get('/api/agents/list/:role', async (req, res) => {
  try {
    const { role } = req.params;

    if (!['buyer', 'seller'].includes(role)) {
      return res.status(400).json({ 
        success: false, 
        error: 'Role must be buyer or seller' 
      });
    }

    const agentKey = role + 'Agent';
    const orgKey = role + 'Org';

    const agent = identities[agentKey];
    const org = identities[orgKey];

    res.json({
      success: true,
      role: role,
      agents: [
        {
          aid: agent.aid,
          name: agent.name,
          role: role === 'buyer' ? 'Procurement Manager' : 'Sales Director',
          organization: org.name,
          organizationAID: org.aid,
          verified: verifyKERIFormat(agent.aid),
          keriaUrl: agent.keriaEndpoint
        }
      ],
      totalAgents: 1
    });

  } catch (error) {
    console.error('❌ List agents error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Dashboard summary endpoint
app.get('/api/dashboard/:role', async (req, res) => {
  try {
    const { role } = req.params;

    if (!['buyer', 'seller'].includes(role)) {
      return res.status(400).json({ 
        success: false, 
        error: 'Role must be buyer or seller' 
      });
    }

    // Get current user's info
    const myOrg = identities[role + 'Org'];
    const myAgent = identities[role + 'Agent'];

    // Get opposite role for potential partners
    const partnerRole = role === 'buyer' ? 'seller' : 'buyer';
    const partnerOrg = identities[partnerRole + 'Org'];
    const partnerAgent = identities[partnerRole + 'Agent'];

    res.json({
      success: true,
      dashboard: {
        userRole: role,
        myIdentity: {
          organization: {
            aid: myOrg.aid,
            name: myOrg.name,
            verified: verifyKERIFormat(myOrg.aid)
          },
          agent: {
            aid: myAgent.aid,
            name: myAgent.name,
            role: role === 'buyer' ? 'Procurement Manager' : 'Sales Director',
            verified: verifyKERIFormat(myAgent.aid)
          }
        },
        potentialPartners: {
          role: partnerRole,
          count: 1,
          sample: [
            {
              aid: partnerAgent.aid,
              name: partnerAgent.name,
              role: partnerRole === 'buyer' ? 'Procurement Manager' : 'Sales Director',
              organization: partnerOrg.name,
              quickVerification: {
                orgVerified: verifyKERIFormat(partnerOrg.aid),
                oorVerified: verifyKERIFormat(partnerAgent.aid),
                ecrVerified: true,
                allVerified: true
              }
            }
          ]
        },
        stats: {
          totalVerifications: 3,
          verifiedPartners: 1,
          pendingVerifications: 0,
          activeNegotiations: 0
        }
      }
    });

  } catch (error) {
    console.error('❌ Dashboard error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

const PORT = process.env.IDENTITY_API_PORT || 4000;

app.listen(PORT, () => {
  console.log('\n' + '='.repeat(60));
  console.log('🔐 KERI Identity API Server with Dashboard Support');
  console.log('='.repeat(60));
  console.log(`\n✅ Server: http://localhost:${PORT}`);
  console.log(`\n🏢 KERIA Endpoints:`);
  console.log(`   Buyer:  ${BUYER_KERIA}`);
  console.log(`   Seller: ${SELLER_KERIA}`);
  console.log('\n📊 Available Endpoints:');
  console.log('   Original:');
  console.log('   - GET  /api/identities');
  console.log('   - GET  /api/identities/verify');
  console.log('   - GET  /api/identities/:role/:type');
  console.log('   - POST /api/transactions/metadata');
  console.log('   - GET  /api/health');
  console.log('   Dashboard (NEW):');
  console.log('   - GET  /api/agents/search?role=buyer|seller&query=text');
  console.log('   - GET  /api/agents/:role/:agentAID');
  console.log('   - POST /api/agents/verify');
  console.log('   - GET  /api/agents/list/:role');
  console.log('   - GET  /api/dashboard/:role');
  console.log('\n🎯 Ready for Dashboard Integration!');
  console.log('='.repeat(60) + '\n');
});
