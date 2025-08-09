'use client'

import { useState, useEffect } from 'react'
import { Search, RefreshCw, AlertTriangle, CheckCircle, Clock, User, Shield, Trash2, UserCheck, Twitter, Award, Calendar } from 'lucide-react'

interface RateLimitEntry {
  userId: string
  username: string
  displayName: string
  avatar?: string
  twitterHandle?: string
  isVerified: boolean
  points: number
  joinedAt?: string
  action: string
  attempts: number
  maxAttempts: number
  remaining: number
  resetTime: string
  firstAttemptTime: string
  lastAttemptTime: string
  isLimited: boolean
  isExpired: boolean
}

export default function RateLimitsTab() {
  const [rateLimits, setRateLimits] = useState<RateLimitEntry[]>([])
  const [filteredLimits, setFilteredLimits] = useState<RateLimitEntry[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [filter, setFilter] = useState('all')
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)

  useEffect(() => {
    fetchRateLimits()
  }, [])

  useEffect(() => {
    filterRateLimits()
  }, [rateLimits, searchTerm, filter])

  const fetchRateLimits = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setIsRefreshing(true)
      }
      
      const token = localStorage.getItem('token')
      const response = await fetch('/api/rate-limits', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        credentials: 'include',
      })
      const data = await response.json()
      setRateLimits(data)
    } catch (error) {
      console.error('Error fetching rate limits:', error)
      setRateLimits([])
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }

  const handleRefresh = async () => {
    await fetchRateLimits(true)
  }

  const filterRateLimits = () => {
    let filtered = rateLimits

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(limit =>
        limit.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
        limit.displayName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        limit.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
        limit.twitterHandle?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        limit.userId.includes(searchTerm)
      )
    }

    // Apply status filter
    if (filter === 'limited') {
      filtered = filtered.filter(limit => limit.isLimited && !limit.isExpired)
    } else if (filter === 'active') {
      filtered = filtered.filter(limit => !limit.isLimited || limit.isExpired)
    } else if (filter === 'expired') {
      filtered = filtered.filter(limit => limit.isExpired)
    } else if (filter === 'verify') {
      filtered = filtered.filter(limit => limit.action === 'verify')
    } else if (filter === 'general') {
      filtered = filtered.filter(limit => limit.action === 'general')
    } else if (filter === 'api') {
      filtered = filtered.filter(limit => limit.action === 'api')
    }

    setFilteredLimits(filtered)
  }

  const resetRateLimit = async (userId: string, action: string) => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch('/api/rate-limits/reset', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        credentials: 'include',
        body: JSON.stringify({ userId, action }),
      })

      if (response.ok) {
        // Refresh the list
        await fetchRateLimits()
      } else {
        console.error('Failed to reset rate limit')
      }
    } catch (error) {
      console.error('Error resetting rate limit:', error)
    }
  }

  const clearAllExpired = async () => {
    try {
      const expiredLimits = rateLimits.filter(limit => limit.isExpired)
      
      for (const limit of expiredLimits) {
        await resetRateLimit(limit.userId, limit.action)
      }
      
      // Refresh the list after clearing all expired
      await fetchRateLimits()
    } catch (error) {
      console.error('Error clearing expired rate limits:', error)
    }
  }

  const getTimeUntilReset = (resetTime: string) => {
    const now = new Date()
    const reset = new Date(resetTime)
    const diff = reset.getTime() - now.getTime()
    
    if (diff <= 0) return 'Expired'
    
    const minutes = Math.floor(diff / (1000 * 60))
    const seconds = Math.floor((diff % (1000 * 60)) / 1000)
    
    return `${minutes}m ${seconds}s`
  }

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-12 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-gray-900">Rate Limits Management</h2>
        <div className="flex items-center space-x-3">
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>
          {rateLimits.some(limit => limit.isExpired) && (
            <button
              onClick={clearAllExpired}
              className="flex items-center space-x-2 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700"
            >
              <Trash2 className="w-4 h-4" />
              <span>Clear Expired</span>
            </button>
          )}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 bg-red-100 rounded-lg">
              <AlertTriangle className="w-6 h-6 text-red-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Currently Limited</p>
              <p className="text-2xl font-bold text-gray-900">
                {rateLimits.filter(r => r.isLimited && !r.isExpired).length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 bg-green-100 rounded-lg">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Active Users</p>
              <p className="text-2xl font-bold text-gray-900">
                {rateLimits.filter(r => !r.isLimited || r.isExpired).length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 bg-orange-100 rounded-lg">
              <Clock className="w-6 h-6 text-orange-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Expired Limits</p>
              <p className="text-2xl font-bold text-gray-900">
                {rateLimits.filter(r => r.isExpired).length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 bg-blue-100 rounded-lg">
              <Shield className="w-6 h-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Entries</p>
              <p className="text-2xl font-bold text-gray-900">{rateLimits.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search users or actions..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="all">All Entries</option>
            <option value="limited">Currently Limited</option>
            <option value="active">Active Users</option>
            <option value="expired">Expired Limits</option>
            <option value="verify">Verify Actions</option>
            <option value="general">General Actions</option>
            <option value="api">API Actions</option>
          </select>
        </div>
      </div>

      {/* Rate Limits Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">
            Rate Limit Entries ({filteredLimits.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  User
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Action
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Progress
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Timeline
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Reset Time
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredLimits.map((limit, index) => (
                <tr key={index} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 h-10 w-10">
                        <div className="h-10 w-10 rounded-full bg-gray-300 flex items-center justify-center">
                          <User className="w-5 h-5 text-gray-600" />
                        </div>
                      </div>
                      <div className="ml-4">
                        <div className="flex items-center space-x-2">
                          <div className="text-sm font-medium text-gray-900">
                            {limit.displayName}
                          </div>
                          {limit.isVerified && (
                            <UserCheck className="w-4 h-4 text-green-500" title="Verified" />
                          )}
                          {limit.twitterHandle && (
                            <Twitter className="w-4 h-4 text-blue-500" title={limit.twitterHandle} />
                          )}
                        </div>
                        <div className="text-xs text-gray-500">
                          @{limit.username} • {limit.points} points
                        </div>
                        <div className="text-xs text-gray-400">
                          ID: {limit.userId.slice(-8)}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      limit.action === 'verify' 
                        ? 'bg-purple-100 text-purple-800'
                        : limit.action === 'general'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-orange-100 text-orange-800'
                    }`}>
                      {limit.action}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      limit.isExpired
                        ? 'bg-gray-100 text-gray-800'
                        : limit.isLimited
                        ? 'bg-red-100 text-red-800'
                        : 'bg-green-100 text-green-800'
                    }`}>
                      {limit.isExpired ? 'Expired' : limit.isLimited ? 'Limited' : 'Active'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center space-x-2">
                      <div className="flex-1 bg-gray-200 rounded-full h-2">
                        <div 
                          className={`h-2 rounded-full ${
                            limit.isLimited ? 'bg-red-500' : 'bg-green-500'
                          }`}
                          style={{ width: `${(limit.attempts / limit.maxAttempts) * 100}%` }}
                        ></div>
                      </div>
                      <span className="text-xs text-gray-500">
                        {limit.attempts}/{limit.maxAttempts}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-xs text-gray-500">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-1">
                        <Calendar className="w-3 h-3" />
                        <span>First: {new Date(limit.firstAttemptTime).toLocaleTimeString()}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Clock className="w-3 h-3" />
                        <span>Last: {new Date(limit.lastAttemptTime).toLocaleTimeString()}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <div className="flex items-center space-x-1">
                      <Clock className="w-4 h-4" />
                      <span className={limit.isExpired ? 'text-gray-400' : 'text-gray-900'}>
                        {getTimeUntilReset(limit.resetTime)}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => resetRateLimit(limit.userId, limit.action)}
                        className="text-blue-600 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 px-3 py-1 rounded-md text-sm"
                      >
                        Reset
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
} 