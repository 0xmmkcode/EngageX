'use client'

import { useState, useEffect } from 'react'
import { Activity, Server, Database, Globe, Wifi, AlertTriangle, CheckCircle, XCircle, Clock, Cpu, HardDrive, Users, MessageSquare, Zap, TrendingUp, AlertCircle } from 'lucide-react'

interface BotStatus {
  timestamp: string
  overallHealth: number
  system: {
    uptime: number
    memoryUsage: number
    cpuUsage: { user: number; system: number }
    loadAverage: number[]
    totalMemory: number
    usedMemory: number
    freeMemory: number
  }
  process: {
    pid: number
    memoryUsage: { heapUsed: number; heapTotal: number; external: number; rss: number }
    cpuUsage: { user: number; system: number }
    uptime: number
  }
  discord: {
    connected: boolean
    status: string
    latency: number | null
    guilds: number
    users: number
    channels: number
  }
  mongo: {
    connected: boolean
    status: string
    host?: string
    port?: number
  }
  redis: {
    connected: boolean
    status: string
    latency?: number
    lastPing?: { timestamp: string; latency: number }
  }
  performance: {
    totalExecutions: number
    averageExecutionTime: number
    lastActivity: string
  }
  errors: {
    totalErrors: number
    recentErrors: Array<{
      timestamp: string
      message: string
      context: string
    }>
    errorCounts: Record<string, number>
  }
}

export default function BotStatusTab() {
  const [botStatus, setBotStatus] = useState<BotStatus | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null)

  const fetchBotStatus = async () => {
    try {
      const response = await fetch('/api/bot-status')
      if (response.ok) {
        const data = await response.json()
        setBotStatus(data)
        setLastUpdate(new Date())
        setError(null)
      } else {
        throw new Error('Failed to fetch bot status')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchBotStatus()
    const interval = setInterval(fetchBotStatus, 10000) // Update every 10 seconds
    return () => clearInterval(interval)
  }, [])

  const getHealthColor = (health: number) => {
    if (health >= 80) return 'text-green-600'
    if (health >= 60) return 'text-yellow-600'
    return 'text-red-600'
  }

  const getStatusIcon = (connected: boolean) => {
    return connected ? (
      <CheckCircle className="w-5 h-5 text-green-500" />
    ) : (
      <XCircle className="w-5 h-5 text-red-500" />
    )
  }

  const formatBytes = (bytes: number) => {
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    if (bytes === 0) return '0 Bytes'
    const i = Math.floor(Math.log(bytes) / Math.log(1024))
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i]
  }

  const formatUptime = (seconds: number) => {
    const days = Math.floor(seconds / 86400)
    const hours = Math.floor((seconds % 86400) / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    return `${days}d ${hours}h ${minutes}m`
  }

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="space-y-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-12 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center space-x-2 text-red-600 mb-4">
          <AlertCircle className="w-5 h-5" />
          <span className="font-medium">Error loading bot status</span>
        </div>
        <p className="text-gray-600">{error}</p>
        <button
          onClick={fetchBotStatus}
          className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          Retry
        </button>
      </div>
    )
  }

  if (!botStatus) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="text-center text-gray-500">
          <Server className="w-12 h-12 mx-auto mb-4 text-gray-400" />
          <p>No bot status available</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-gray-900">Bot Status</h2>
        <div className="flex items-center space-x-2 text-sm text-gray-500">
          <Clock className="w-4 h-4" />
          <span>
            Last updated: {lastUpdate?.toLocaleTimeString() || 'Never'}
          </span>
        </div>
      </div>

      {/* Overall Health */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900">Overall Health</h3>
          <div className={`text-2xl font-bold ${getHealthColor(botStatus.overallHealth)}`}>
            {botStatus.overallHealth}%
          </div>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className={`h-2 rounded-full ${
              botStatus.overallHealth >= 80 ? 'bg-green-500' :
              botStatus.overallHealth >= 60 ? 'bg-yellow-500' : 'bg-red-500'
            }`}
            style={{ width: `${botStatus.overallHealth}%` }}
          ></div>
        </div>
      </div>

      {/* System Resources */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Memory Usage */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center space-x-2 mb-4">
            <HardDrive className="w-5 h-5 text-blue-500" />
            <h3 className="font-medium text-gray-900">Memory Usage</h3>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Used:</span>
              <span className="text-sm font-medium">
                {formatBytes(botStatus.system.usedMemory)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Total:</span>
              <span className="text-sm font-medium">
                {formatBytes(botStatus.system.totalMemory)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Usage:</span>
              <span className="text-sm font-medium">
                {botStatus.system.memoryUsage.toFixed(1)}%
              </span>
            </div>
          </div>
        </div>

        {/* CPU Usage */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center space-x-2 mb-4">
            <Cpu className="w-5 h-5 text-green-500" />
            <h3 className="font-medium text-gray-900">CPU Usage</h3>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">User:</span>
              <span className="text-sm font-medium">
                {botStatus.system.cpuUsage.user.toFixed(1)}%
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">System:</span>
              <span className="text-sm font-medium">
                {botStatus.system.cpuUsage.system.toFixed(1)}%
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Load Avg:</span>
              <span className="text-sm font-medium">
                {botStatus.system.loadAverage[0].toFixed(2)}
              </span>
            </div>
          </div>
        </div>

        {/* Uptime */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center space-x-2 mb-4">
            <Clock className="w-5 h-5 text-purple-500" />
            <h3 className="font-medium text-gray-900">Uptime</h3>
          </div>
          <div className="text-2xl font-bold text-gray-900">
            {formatUptime(botStatus.system.uptime)}
          </div>
        </div>
      </div>

      {/* Connection Status */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Connection Status</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Discord */}
          <div className="flex items-center space-x-3 p-3 border rounded-lg">
            {getStatusIcon(botStatus.discord.connected)}
            <div>
              <div className="font-medium">Discord</div>
              <div className="text-sm text-gray-500">
                {botStatus.discord.connected ? 'Connected' : 'Disconnected'}
                {botStatus.discord.latency && ` (${botStatus.discord.latency}ms)`}
              </div>
            </div>
          </div>

          {/* MongoDB */}
          <div className="flex items-center space-x-3 p-3 border rounded-lg">
            {getStatusIcon(botStatus.mongo.connected)}
            <div>
              <div className="font-medium">MongoDB</div>
              <div className="text-sm text-gray-500">
                {botStatus.mongo.status}
                {botStatus.mongo.host && ` (${botStatus.mongo.host}:${botStatus.mongo.port})`}
              </div>
            </div>
          </div>

          {/* Redis */}
          <div className="flex items-center space-x-3 p-3 border rounded-lg">
            {getStatusIcon(botStatus.redis.connected)}
            <div>
              <div className="font-medium">Redis</div>
              <div className="text-sm text-gray-500">
                {botStatus.redis.status}
                {botStatus.redis.latency && ` (${botStatus.redis.latency}ms)`}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Discord Stats */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Discord Statistics</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="text-center p-4 border rounded-lg">
            <Users className="w-8 h-8 mx-auto mb-2 text-blue-500" />
            <div className="text-2xl font-bold text-gray-900">{botStatus.discord.users}</div>
            <div className="text-sm text-gray-500">Users</div>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <Server className="w-8 h-8 mx-auto mb-2 text-green-500" />
            <div className="text-2xl font-bold text-gray-900">{botStatus.discord.guilds}</div>
            <div className="text-sm text-gray-500">Guilds</div>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <MessageSquare className="w-8 h-8 mx-auto mb-2 text-purple-500" />
            <div className="text-2xl font-bold text-gray-900">{botStatus.discord.channels}</div>
            <div className="text-sm text-gray-500">Channels</div>
          </div>
        </div>
      </div>

      {/* Performance Metrics */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Performance Metrics</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 border rounded-lg">
            <div className="flex items-center space-x-2 mb-2">
              <Zap className="w-5 h-5 text-yellow-500" />
              <span className="font-medium">Command Executions</span>
            </div>
            <div className="text-2xl font-bold text-gray-900">
              {botStatus.performance.totalExecutions.toLocaleString()}
            </div>
          </div>
          <div className="p-4 border rounded-lg">
            <div className="flex items-center space-x-2 mb-2">
              <TrendingUp className="w-5 h-5 text-green-500" />
              <span className="font-medium">Avg Execution Time</span>
            </div>
            <div className="text-2xl font-bold text-gray-900">
              {botStatus.performance.averageExecutionTime.toFixed(2)}ms
            </div>
          </div>
        </div>
      </div>

      {/* Recent Errors */}
      {botStatus.errors.recentErrors.length > 0 && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Recent Errors</h3>
          <div className="space-y-3">
            {botStatus.errors.recentErrors.slice(0, 5).map((error, index) => (
              <div key={index} className="flex items-start space-x-3 p-3 border rounded-lg">
                <AlertTriangle className="w-5 h-5 text-red-500 mt-0.5" />
                <div className="flex-1">
                  <div className="font-medium text-gray-900">{error.message}</div>
                  <div className="text-sm text-gray-500">
                    {error.context} • {new Date(error.timestamp).toLocaleString()}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
} 