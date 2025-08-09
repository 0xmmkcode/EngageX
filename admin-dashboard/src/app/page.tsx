'use client'

import { useState, useEffect } from 'react'
import Sidebar from '@/components/Sidebar'
import DashboardOverview from '@/components/DashboardOverview'
import UsersTab from '@/components/UsersTab'
import SettingsTab from '@/components/SettingsTab'
import RateLimitsTab from '@/components/RateLimitsTab'
import BotStatusTab from '@/components/BotStatusTab'
import BotControlTab from '@/components/BotControlTab'
import ActivityTab from '@/components/ActivityTab'
import DiscordStatsTab from '@/components/DiscordStatsTab'
import ProtectedRoute from '@/components/ProtectedRoute'
import { useAuth } from '@/hooks/useAuth'
import { Bot, Users, Settings, BarChart3, Activity, Shield, Hash, LogOut, Power } from 'lucide-react'

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState('overview')
  const [botStatus, setBotStatus] = useState('online')
  const [botHealth, setBotHealth] = useState(100)
  const { user, logout, hasPermission } = useAuth()
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalServerMembers: 0,
    verifiedUsers: 0,
    totalEngagements: 0,
    cacheHitRate: 0
  })

  useEffect(() => {
    // Fetch initial stats
    fetchStats()
    fetchBotStatus()
    
    // Set up interval to fetch bot status
    const interval = setInterval(fetchBotStatus, 10000) // Update every 10 seconds
    return () => clearInterval(interval)
  }, [])

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('token')
      console.log('Fetching stats with token:', token ? 'Token exists' : 'No token')
      const response = await fetch('/api/stats', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        credentials: 'include',
      })
      
      if (response.ok) {
        const data = await response.json()
        console.log('Stats response:', data)
        setStats(data)
      } else if (response.status >= 500 && response.status < 600) {
        // Server error - likely bot restarting
        console.log('Bot service may be restarting, keeping existing stats')
        // Keep existing stats instead of clearing them
      } else {
        const data = await response.json()
        setStats(data)
      }
    } catch (error) {
      console.error('Error fetching stats:', error)
      // Don't reset stats on error to avoid flickering during restarts
    }
  }

  const fetchBotStatus = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch('/api/bot-status', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        credentials: 'include',
      })
      
      if (response.ok) {
        const data = await response.json()
        
        // Update bot status based on health and connections
        if (data.overallHealth > 0 && data.discord.connected) {
          setBotStatus('online')
          setBotHealth(data.overallHealth)
        } else {
          setBotStatus('offline')
          setBotHealth(0)
        }
      } else if (response.status >= 500 && response.status < 600) {
        // Server error - likely bot restarting
        setBotStatus('restarting')
        setBotHealth(0)
      } else {
        setBotStatus('offline')
        setBotHealth(0)
      }
    } catch (error) {
      console.error('Error fetching bot status:', error)
      setBotStatus('offline')
      setBotHealth(0)
    }
  }

  const tabs = [
    { id: 'overview', name: 'Overview', icon: BarChart3, permission: 'dashboard' },
    { id: 'users', name: 'Users', icon: Users, permission: 'users' },
    { id: 'discord-stats', name: 'Discord Stats', icon: Hash, permission: 'dashboard' },
    { id: 'rate-limits', name: 'Rate Limits', icon: Shield, permission: 'dashboard' },
    { id: 'settings', name: 'Settings', icon: Settings, permission: 'settings' },
    { id: 'activity', name: 'Activity Log', icon: Activity, permission: 'dashboard' },
    { id: 'bot-status', name: 'Bot Status', icon: Bot, permission: 'botControl' },
    { id: 'bot-control', name: 'Bot Control', icon: Power, permission: 'botControl' }
  ].filter(tab => hasPermission(tab.permission))

  return (
    <ProtectedRoute permission="dashboard">
      <div className="flex h-screen bg-gray-50">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} tabs={tabs} />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-white shadow-sm border-b border-gray-200">
          <div className="px-6 py-4">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold text-gray-900">
                EngageX Admin
              </h1>
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <div className={`w-3 h-3 rounded-full ${
                    botStatus === 'online' ? 'bg-green-500' : 
                    botStatus === 'restarting' ? 'bg-orange-500 animate-pulse' : 'bg-red-500'
                  }`} />
                  <span className="text-sm text-gray-600">
                    Bot Status: {botStatus === 'restarting' ? 'Restarting...' : botStatus}
                  </span>
                  {botStatus === 'online' && (
                    <span className="text-xs text-gray-500">
                      ({botHealth}% health)
                    </span>
                  )}
                  {botStatus === 'restarting' && (
                    <span className="text-xs text-orange-500">
                      Please wait...
                    </span>
                  )}
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-600">
                    Welcome, {user?.username}
                  </span>
                  <button
                    onClick={logout}
                    className="flex items-center space-x-1 px-3 py-1 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
                    title="Logout"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Logout</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6">
          {activeTab === 'overview' && <DashboardOverview stats={stats} />}
          {activeTab === 'users' && (
            <ProtectedRoute permission="users">
              <UsersTab />
            </ProtectedRoute>
          )}
          {activeTab === 'discord-stats' && <DiscordStatsTab />}
          {activeTab === 'rate-limits' && <RateLimitsTab />}
          {activeTab === 'settings' && (
            <ProtectedRoute permission="settings">
              <SettingsTab />
            </ProtectedRoute>
          )}
          {activeTab === 'activity' && <ActivityTab />}
          {activeTab === 'bot-status' && (
            <ProtectedRoute permission="botControl">
              <BotStatusTab />
            </ProtectedRoute>
          )}
          {activeTab === 'bot-control' && (
            <ProtectedRoute permission="botControl">
              <BotControlTab />
            </ProtectedRoute>
          )}
        </main>
      </div>
    </div>
    </ProtectedRoute>
  )
}
