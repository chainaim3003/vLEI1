'use client'

import { useState } from 'react'
import Link from 'next/link'
import { KERIVerificationPage } from '@/components/KERIVerificationPage'

export default function Home() {
    return (
        <main className="min-h-screen bg-gray-50 dark:bg-gray-900">
            <div className="container mx-auto px-4 py-8">
                <div className="text-center mb-8">
                    <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
                        KERI Identity Verification & Dashboard System
                    </h1>

                    <p className="text-lg text-gray-700 dark:text-gray-300 mb-2">
                        🔐 Verify Identities • 👥 Search Partners • ✅ 3-Level Verification
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                        Real-time verification • Buyer & Seller dashboards • Identity management
                    </p>
                </div>

                {/* Navigation Tabs */}
                <div className="mb-8">
                    <div className="flex justify-center gap-4 flex-wrap">
                        <button className="px-6 py-3 rounded-lg font-medium transition-all bg-purple-600 text-white shadow-lg">
                            🔐 KERI Verification
                        </button>
                        <Link href="/buyer-dashboard">
                            <button className="px-6 py-3 rounded-lg font-medium transition-all bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:shadow">
                                🛒 Buyer Dashboard
                            </button>
                        </Link>
                        <Link href="/seller-dashboard">
                            <button className="px-6 py-3 rounded-lg font-medium transition-all bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:shadow">
                                💼 Seller Dashboard
                            </button>
                        </Link>
                    </div>
                </div>

                {/* KERI Verification Content */}
                <KERIVerificationPage />
            </div>
        </main>
    )
}
