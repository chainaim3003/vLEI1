'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

interface Agent {
  aid: string
  name: string
  role: string
  email: string
  organization: {
    aid: string
    name: string
    lei: string
    verified: boolean
  }
  quickVerification: {
    orgVerified: boolean
    oorVerified: boolean
    ecrVerified: boolean
    allVerified: boolean
  }
}

interface AgentProfile {
  agent: {
    aid: string
    name: string
    role: string
    email: string
    phone: string
    organization: {
      aid: string
      name: string
    }
  }
  verification: {
    level1: any
    level2: any
    level3: any
    allLevelsVerified: boolean
  }
}

export default function BuyerDashboard() {
  const router = useRouter()
  const [sellers, setSellers] = useState<Agent[]>([])
  const [selectedSeller, setSelectedSeller] = useState<Agent | null>(null)
  const [verificationResult, setVerificationResult] = useState<AgentProfile | null>(null)
  const [loading, setLoading] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  // Load sellers on mount
  useEffect(() => {
    searchSellers()
  }, [])

  const searchSellers = async () => {
    setLoading(true)
    try {
      const response = await fetch(
        `http://localhost:4000/api/agents/search?role=buyer&query=${searchQuery}`
      )
      const data = await response.json()
      if (data.success) {
        setSellers(data.results)
      }
    } catch (error) {
      console.error('Error searching sellers:', error)
    } finally {
      setLoading(false)
    }
  }

  const selectSeller = (seller: Agent) => {
    setSelectedSeller(seller)
    setVerificationResult(null) // Clear previous verification
  }

  const verifySeller = async () => {
    if (!selectedSeller) return
    
    setVerifying(true)
    try {
      const response = await fetch(
        `http://localhost:4000/api/agents/seller/${selectedSeller.aid}`
      )
      const data = await response.json()
      if (data.success) {
        setVerificationResult(data)
      }
    } catch (error) {
      console.error('Error verifying seller:', error)
    } finally {
      setVerifying(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        {/* Navigation Tabs */}
        <div className="mb-8">
          <div className="flex justify-center gap-4 flex-wrap">
            <Link href="/">
              <button className="px-6 py-3 rounded-lg font-medium transition-all bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:shadow">
                🔐 KERI Verification
              </button>
            </Link>
            <button className="px-6 py-3 rounded-lg font-medium transition-all bg-blue-600 text-white shadow-lg">
              🛒 Buyer Dashboard
            </button>
            <Link href="/seller-dashboard">
              <button className="px-6 py-3 rounded-lg font-medium transition-all bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:shadow">
                💼 Seller Dashboard
              </button>
            </Link>
          </div>
        </div>

        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
            🛒 Buyer Dashboard
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Search and verify sellers before doing business
          </p>
        </div>

        {/* Search Bar */}
        <div className="mb-8 bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex gap-4">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && searchSellers()}
              placeholder="Search for sellers (e.g., manufacturing, steel, equipment)"
              className="flex-1 px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            />
            <button
              onClick={searchSellers}
              disabled={loading}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 font-medium"
            >
              {loading ? 'Searching...' : '🔍 Search'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Seller List */}
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              Available Sellers
            </h2>

            {loading && sellers.length === 0 ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
              </div>
            ) : sellers.length === 0 ? (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-8 text-center">
                <p className="text-gray-600 dark:text-gray-400">
                  No sellers found. Try searching!
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {sellers.map((seller) => (
                  <div
                    key={seller.aid}
                    className={`bg-white dark:bg-gray-800 rounded-lg shadow p-6 cursor-pointer hover:shadow-lg transition-shadow ${
                      selectedSeller?.aid === seller.aid ? 'ring-2 ring-blue-500' : ''
                    }`}
                    onClick={() => selectSeller(seller)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">
                          {seller.organization.name}
                        </h3>
                        <p className="text-gray-600 dark:text-gray-400 mb-3">
                          {seller.name} - {seller.role}
                        </p>
                        <p className="text-sm text-gray-500 dark:text-gray-500 mb-3">
                          📧 {seller.email}
                        </p>

                        {/* Quick Verification Badges */}
                        <div className="flex gap-2 flex-wrap">
                          <span
                            className={`px-3 py-1 text-xs font-medium rounded-full ${
                              seller.quickVerification.orgVerified
                                ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                                : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                            }`}
                          >
                            {seller.quickVerification.orgVerified ? '✅' : '❌'} Org
                          </span>
                          <span
                            className={`px-3 py-1 text-xs font-medium rounded-full ${
                              seller.quickVerification.oorVerified
                                ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                                : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                            }`}
                          >
                            {seller.quickVerification.oorVerified ? '✅' : '❌'} Role
                          </span>
                          <span
                            className={`px-3 py-1 text-xs font-medium rounded-full ${
                              seller.quickVerification.ecrVerified
                                ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                                : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                            }`}
                          >
                            {seller.quickVerification.ecrVerified ? '✅' : '❌'} Auth
                          </span>
                        </div>
                      </div>

                      {selectedSeller?.aid === seller.aid && (
                        <div className="ml-4 px-3 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 text-sm rounded-full">
                          Selected
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Seller Verification Panel */}
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              Seller Verification
            </h2>

            {!selectedSeller ? (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-8 text-center">
                <p className="text-gray-600 dark:text-gray-400">
                  👈 Select a seller to verify
                </p>
              </div>
            ) : !verificationResult ? (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 space-y-6">
                <div>
                  <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                    {selectedSeller.name}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400 mb-1">
                    {selectedSeller.role}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-500 mb-3">
                    🏢 {selectedSeller.organization.name}
                  </p>
                </div>

                <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
                  <p className="text-gray-600 dark:text-gray-400 mb-4 text-center">
                    Click the button below to perform 3-level verification
                  </p>
                  
                  <button
                    onClick={verifySeller}
                    disabled={verifying}
                    className="w-full px-6 py-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 font-medium text-lg"
                  >
                    {verifying ? '🔄 Verifying...' : '✅ Verify Seller (3 Levels)'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 space-y-6">
                {/* Agent Info */}
                <div>
                  <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                    {verificationResult.agent.name}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400 mb-1">
                    {verificationResult.agent.role}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-500 mb-1">
                    📧 {verificationResult.agent.email}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-500 mb-1">
                    📞 {verificationResult.agent.phone}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-500">
                    🏢 {verificationResult.agent.organization.name}
                  </p>
                </div>

                <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
                  <h4 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
                    🔐 Verification Results
                  </h4>

                  {/* Level 1: Organization */}
                  <div className="mb-4 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                    <div className="flex items-start gap-3">
                      <span className="text-2xl">✅</span>
                      <div className="flex-1">
                        <h5 className="font-bold text-gray-900 dark:text-white mb-2">
                          Level 1: Organization Verified
                        </h5>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                          <strong>Company:</strong> {verificationResult.verification.level1.details.name}
                        </p>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                          <strong>LEI:</strong> {verificationResult.verification.level1.details.lei}
                        </p>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                          <strong>Country:</strong> {verificationResult.verification.level1.details.registeredCountry}
                        </p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          <strong>Legal Form:</strong> {verificationResult.verification.level1.details.legalForm}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Level 2: OOR */}
                  <div className="mb-4 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                    <div className="flex items-start gap-3">
                      <span className="text-2xl">✅</span>
                      <div className="flex-1">
                        <h5 className="font-bold text-gray-900 dark:text-white mb-2">
                          Level 2: Official Role Verified
                        </h5>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                          <strong>Person:</strong> {verificationResult.verification.level2.details.personName}
                        </p>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                          <strong>Role:</strong> {verificationResult.verification.level2.details.role}
                        </p>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                          <strong>Organization:</strong> {verificationResult.verification.level2.details.organization}
                        </p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          <strong>Employed Since:</strong> {verificationResult.verification.level2.details.employedSince}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Level 3: ECR */}
                  <div className="mb-4 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                    <div className="flex items-start gap-3">
                      <span className="text-2xl">✅</span>
                      <div className="flex-1">
                        <h5 className="font-bold text-gray-900 dark:text-white mb-2">
                          Level 3: Authorization Verified
                        </h5>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                          <strong>Max Approval:</strong> {verificationResult.verification.level3.details.maxApprovalLimit}
                        </p>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                          <strong>Valid From:</strong> {verificationResult.verification.level3.details.validFrom}
                        </p>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                          <strong>Valid Until:</strong> {verificationResult.verification.level3.details.validUntil}
                        </p>
                        <div className="mt-2">
                          <p className="text-sm font-medium text-gray-900 dark:text-white mb-1">
                            Authorized Actions:
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {verificationResult.verification.level3.details.authorizations.map((auth: string) => (
                              <span
                                key={auth}
                                className="px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 text-xs rounded"
                              >
                                {auth}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-3 pt-4">
                    <button 
                      onClick={() => setVerificationResult(null)}
                      className="flex-1 px-4 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 font-medium"
                    >
                      ← Back
                    </button>
                    <button className="flex-1 px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium">
                      📧 Contact Seller
                    </button>
                    <button className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium">
                      📝 Request Quote
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
