'use client'

import { useState, useEffect } from 'react'
import { Play, Pause, RotateCcw, Square, AlertTriangle, CheckCircle, Clock, Activity } from 'lucide-react'
import BotLogsViewer from './BotLogsViewer'

interface BotState {
  status: 'running' | 'stopped' | 'paused'
  lastAction: string | null
  lastActionTime: string | null
  uptime: number
  currentUptime: number
  uptimeFormatted: string
}

export default function BotControlTab() {
  const [botState, setBotState] = useState<BotState | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isActioning, setIsActioning] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const fetchBotStatus = async () => {
    try {
      setIsLoading(true)
      setError(null)
      
      const token = localStorage.getItem('token')
      const response = await fetch('/api/bot-control', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        credentials: 'include',
      })

      if (!response.ok) {
        throw new Error(`Failed to fetch bot status: ${response.status}`)
      }

      const data = await response.json()
      if (data.success) {
        setBotState(data.botState)
      } else {
        throw new Error(data.message || 'Failed to fetch bot status')
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch bot status'
      setError(errorMessage)
      console.error('Error fetching bot status:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const controlBot = async (action: string) => {
    try {
      setIsActioning(true)
      setError(null)
      setSuccess(null)
      
      const token = localStorage.getItem('token')
      const response = await fetch('/api/bot-control', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        credentials: 'include',
        body: JSON.stringify({ action }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Failed to control bot' }))
        throw new Error(errorData.message || 'Failed to control bot')
      }

      const data = await response.json()
      if (data.success) {
        setSuccess(data.message)
        setBotState(data.botState)
        // Refresh status after a short delay
        setTimeout(fetchBotStatus, 1000)
      } else {
        throw new Error(data.message || 'Failed to control bot')
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to control bot'
      setError(errorMessage)
      console.error('Error controlling bot:', err)
    } finally {
      setIsActioning(false)
    }
  }

  useEffect(() => {
    fetchBotStatus()
    
    // Refresh status every 30 seconds
    const interval = setInterval(fetchBotStatus, 30000)
    return () => clearInterval(interval)
  }, [])

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'running':
        return 'text-green-600 bg-green-100'
      case 'stopped':
        return 'text-red-600 bg-red-100'
      case 'paused':
        return 'text-yellow-600 bg-yellow-100'
      default:
        return 'text-gray-600 bg-gray-100'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'running':
        return <Activity className="w-5 h-5" />
      case 'stopped':
        return <Square className="w-5 h-5" />
      case 'paused':
        return <Pause className="w-5 h-5" />
      default:
        return <AlertTriangle className="w-5 h-5" />
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-3 text-gray-600">Loading bot status...</span>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-gray-900">Bot Control</h2>
        <button
          onClick={fetchBotStatus}
          disabled={isLoading}
          className="flex items-center space-x-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
        >
          <RotateCcw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Status Messages */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-center">
            <AlertTriangle className="h-5 w-5 text-red-500 mr-2" />
            <span className="text-red-700">{error}</span>
          </div>
        </div>
      )}

      {success && (
        <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
          <div className="flex items-center">
            <CheckCircle className="h-5 w-5 text-green-500 mr-2" />
            <span className="text-green-700">{success}</span>
          </div>
        </div>
      )}

      {/* Bot Status Card */}
      {botState && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">Bot Status</h3>
            <div className={`flex items-center space-x-2 px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(botState.status)}`}>
              {getStatusIcon(botState.status)}
              <span className="capitalize">{botState.status}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div className="flex items-center space-x-3">
              <Clock className="w-5 h-5 text-gray-400" />
              <div>
                <p className="text-sm text-gray-500">Uptime</p>
                <p className="text-lg font-medium text-gray-900">{botState.uptimeFormatted}</p>
              </div>
            </div>

            {botState.lastAction && (
              <div className="flex items-center space-x-3">
                <Activity className="w-5 h-5 text-gray-400" />
                <div>
                  <p className="text-sm text-gray-500">Last Action</p>
                  <p className="text-lg font-medium text-gray-900 capitalize">{botState.lastAction}</p>
                  {botState.lastActionTime && (
                    <p className="text-xs text-gray-500">
                      {new Date(botState.lastActionTime).toLocaleString()}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Control Buttons */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <button
              onClick={() => controlBot('stop')}
              disabled={isActioning || botState.status === 'stopped'}
              className="flex items-center justify-center space-x-2 px-4 py-3 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Square className="w-4 h-4" />
              <span>Stop</span>
            </button>

            <button
              onClick={() => controlBot('restart')}
              disabled={isActioning}
              className="flex items-center justify-center space-x-2 px-4 py-3 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Restart</span>
            </button>

            <button
              onClick={() => controlBot('pause')}
              disabled={isActioning || botState.status === 'paused' || botState.status === 'stopped'}
              className="flex items-center justify-center space-x-2 px-4 py-3 text-sm font-medium text-white bg-yellow-600 rounded-lg hover:bg-yellow-700 focus:outline-none focus:ring-2 focus:ring-yellow-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Pause className="w-4 h-4" />
              <span>Pause</span>
            </button>

            <button
              onClick={() => controlBot('resume')}
              disabled={isActioning || botState.status === 'running' || botState.status === 'stopped'}
              className="flex items-center justify-center space-x-2 px-4 py-3 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Play className="w-4 h-4" />
              <span>Resume</span>
            </button>
          </div>

          {isActioning && (
            <div className="mt-4 flex items-center justify-center">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
              <span className="ml-3 text-gray-600">Processing...</span>
            </div>
          )}
        </div>
      )}

      {/* Bot Logs Viewer */}
      <BotLogsViewer />

      {/* Information Card */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-start">
          <AlertTriangle className="h-5 w-5 text-blue-500 mr-3 mt-0.5" />
          <div>
            <h4 className="text-sm font-medium text-blue-900">Important Notes</h4>
            <ul className="mt-2 text-sm text-blue-700 space-y-1">
              <li>• <strong>Stop:</strong> Completely stops the bot (requires manual restart)</li>
              <li>• <strong>Restart:</strong> Restarts the bot with fresh state</li>
              <li>• <strong>Pause:</strong> Temporarily pauses bot operations</li>
              <li>• <strong>Resume:</strong> Resumes bot operations after pause</li>
              <li>• <strong>Logs:</strong> View real-time bot container logs below</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
} 