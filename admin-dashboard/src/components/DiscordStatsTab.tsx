'use client'

import { useState, useEffect } from 'react'
import { Users, Hash, Shield, Server, Crown, Calendar, Eye, Copy, Check, Search, RefreshCw, Circle, Bot, UserCheck } from 'lucide-react'

interface DiscordStats {
  totalGuilds: number
  totalUsers: number
  totalChannels: number
  totalRoles: number
  guilds: Array<{
    id: string
    name: string
    memberCount: number
    ownerId: string
    createdAt: string
    channels: Array<{
      id: string
      name: string
      type: number
      position: number
      parentId?: string
    }>
    roles: Array<{
      id: string
      name: string
      color: number
      position: number
      permissions: string[]
      mentionable: boolean
      hoist: boolean
    }>
    members: Array<{
      id: string
      username: string
      displayName: string
      joinedAt: string
      roles: Array<{
        id: string
        name: string
        color: number
        position: number
      }>
      avatar?: string
      status: 'online' | 'idle' | 'dnd' | 'offline'
      activities?: Array<{
        name: string
        type: number
        state?: string
        details?: string
      }>
      isBot: boolean
      premiumSince?: string
      nickname?: string
    }>
  }>
  error?: string
}

export default function DiscordStatsTab() {
  const [discordStats, setDiscordStats] = useState<DiscordStats | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [memberSearchTerm, setMemberSearchTerm] = useState('')
  const [memberStatusFilter, setMemberStatusFilter] = useState('all')
  const [showBotsFilter, setShowBotsFilter] = useState('all')
  const [selectedGuild, setSelectedGuild] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const fetchDiscordStats = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setIsRefreshing(true)
      }
      
      const token = localStorage.getItem('token')
      const response = await fetch('/api/discord-stats', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        credentials: 'include',
      })
      
      if (response.ok) {
        const data = await response.json()
        setDiscordStats(data)
        setError(null)
      } else {
        throw new Error('Failed to fetch Discord statistics')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }

  const handleRefresh = async () => {
    await fetchDiscordStats(true)
  }

  useEffect(() => {
    fetchDiscordStats()
    const interval = setInterval(fetchDiscordStats, 30000) // Update every 30 seconds
    return () => clearInterval(interval)
  }, [])

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedId(text)
      setTimeout(() => setCopiedId(null), 2000)
    } catch (error) {
      console.error('Failed to copy to clipboard:', error)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online':
        return 'text-green-500'
      case 'idle':
        return 'text-yellow-500'
      case 'dnd':
        return 'text-red-500'
      case 'offline':
      default:
        return 'text-gray-400'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'online':
        return 'Online'
      case 'idle':
        return 'Idle'
      case 'dnd':
        return 'Do Not Disturb'
      case 'offline':
      default:
        return 'Offline'
    }
  }

  const filterMembers = (members: any[]) => {
    if (!members || !Array.isArray(members)) {
      return []
    }
    
    return members.filter(member => {
      // Ensure member has required properties
      if (!member || !member.username || !member.displayName) {
        return false
      }
      
      // Search filter
      const searchMatch = memberSearchTerm === '' || 
        member.username.toLowerCase().includes(memberSearchTerm.toLowerCase()) ||
        member.displayName.toLowerCase().includes(memberSearchTerm.toLowerCase()) ||
        member.id.includes(memberSearchTerm) ||
        (member.nickname && member.nickname.toLowerCase().includes(memberSearchTerm.toLowerCase()))

      // Status filter
      const statusMatch = memberStatusFilter === 'all' || member.status === memberStatusFilter

      // Bot filter
      const botMatch = showBotsFilter === 'all' || 
        (showBotsFilter === 'bots' && member.isBot) ||
        (showBotsFilter === 'users' && !member.isBot)

      return searchMatch && statusMatch && botMatch
    })
  }

  const getChannelTypeName = (type: number) => {
    const types = {
      0: 'Text',
      1: 'DM',
      2: 'Voice',
      3: 'Group DM',
      4: 'Category',
      5: 'News',
      6: 'Stage',
      13: 'Stage',
      15: 'Forum',
      16: 'Media'
    }
    return types[type as keyof typeof types] || 'Unknown'
  }

  const formatColor = (color: number) => {
    return `#${color.toString(16).padStart(6, '0')}`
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

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center space-x-2 text-red-600 mb-4">
          <Server className="w-5 h-5" />
          <span className="font-medium">Error loading Discord statistics</span>
        </div>
        <p className="text-gray-600">{error}</p>
        <button
          onClick={() => fetchDiscordStats()}
          className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          Retry
        </button>
      </div>
    )
  }

  if (!discordStats || discordStats.error) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="text-center text-gray-500">
          <Server className="w-12 h-12 mx-auto mb-4 text-gray-400" />
          <p>Discord statistics unavailable</p>
        </div>
      </div>
    )
  }

  const currentGuild = selectedGuild 
    ? discordStats.guilds.find(g => g.id === selectedGuild)
    : discordStats.guilds[0]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-gray-900">Discord Statistics</h2>
        <button
          onClick={() => handleRefresh()}
          disabled={isRefreshing}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
        </button>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center space-x-3">
            <Server className="w-8 h-8 text-blue-500" />
            <div>
              <div className="text-2xl font-bold text-gray-900">{discordStats.totalGuilds}</div>
              <div className="text-sm text-gray-500">Guilds</div>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center space-x-3">
            <Users className="w-8 h-8 text-green-500" />
            <div>
              <div className="text-2xl font-bold text-gray-900">{discordStats.totalUsers}</div>
              <div className="text-sm text-gray-500">Users</div>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center space-x-3">
            <Hash className="w-8 h-8 text-purple-500" />
            <div>
              <div className="text-2xl font-bold text-gray-900">{discordStats.totalChannels}</div>
              <div className="text-sm text-gray-500">Channels</div>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center space-x-3">
            <Shield className="w-8 h-8 text-orange-500" />
            <div>
              <div className="text-2xl font-bold text-gray-900">{discordStats.totalRoles}</div>
              <div className="text-sm text-gray-500">Roles</div>
            </div>
          </div>
        </div>
      </div>

      {/* Guild Selector */}
      {discordStats.guilds.length > 1 && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Select Guild</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {discordStats.guilds.map((guild) => (
              <button
                key={guild.id}
                onClick={() => setSelectedGuild(guild.id)}
                className={`p-4 border rounded-lg text-left transition-colors ${
                  selectedGuild === guild.id || (!selectedGuild && guild.id === discordStats.guilds[0].id)
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="font-medium text-gray-900">{guild.name}</div>
                <div className="text-sm text-gray-500">{guild.memberCount} members</div>
                <div className="text-xs text-gray-400">ID: {guild.id}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {currentGuild && (
        <>
          {/* Guild Info */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900">{currentGuild.name}</h3>
              <div className="flex items-center space-x-2">
                <Crown className="w-4 h-4 text-yellow-500" />
                <span className="text-sm text-gray-500">Owner ID: {currentGuild.ownerId}</span>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div>
                <span className="text-gray-500">Guild ID:</span>
                <div className="flex items-center space-x-2 mt-1">
                  <code className="bg-gray-100 px-2 py-1 rounded text-xs">{currentGuild.id}</code>
                  <button
                    onClick={() => copyToClipboard(currentGuild.id)}
                    className="text-blue-600 hover:text-blue-800"
                  >
                    {copiedId === currentGuild.id ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div>
                <span className="text-gray-500">Created:</span>
                <div className="mt-1">
                  {new Date(currentGuild.createdAt).toLocaleDateString()}
                </div>
              </div>
              <div>
                <span className="text-gray-500">Members:</span>
                <div className="mt-1">{currentGuild.memberCount}</div>
              </div>
            </div>
          </div>

          {/* Channels */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Channels</h3>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Channel
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Type
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Position
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      ID
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {currentGuild.channels.map((channel) => (
                    <tr key={channel.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center space-x-2">
                          <Hash className="w-4 h-4 text-gray-400" />
                          <span className="text-sm font-medium text-gray-900">{channel.name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {getChannelTypeName(channel.type)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {channel.position}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center space-x-2">
                          <code className="bg-gray-100 px-2 py-1 rounded text-xs">{channel.id}</code>
                          <button
                            onClick={() => copyToClipboard(channel.id)}
                            className="text-blue-600 hover:text-blue-800"
                          >
                            {copiedId === channel.id ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Roles */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Roles</h3>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Role
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Color
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Position
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      ID
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {currentGuild.roles.map((role) => (
                    <tr key={role.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center space-x-2">
                          <div 
                            className="w-4 h-4 rounded-full border border-gray-300"
                            style={{ backgroundColor: formatColor(role.color) }}
                          ></div>
                          <span className="text-sm font-medium text-gray-900">{role.name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatColor(role.color)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {role.position}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center space-x-2">
                          <code className="bg-gray-100 px-2 py-1 rounded text-xs">{role.id}</code>
                          <button
                            onClick={() => copyToClipboard(role.id)}
                            className="text-blue-600 hover:text-blue-800"
                          >
                            {copiedId === role.id ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Members */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900">
                Members ({filterMembers(currentGuild.members || []).length} of {currentGuild.members?.length || 0})
              </h3>
              <button
                onClick={() => handleRefresh()}
                disabled={isRefreshing}
                className="flex items-center space-x-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
              </button>
            </div>
            
            {/* Filters */}
            <div className="mb-6 grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search members..."
                  value={memberSearchTerm}
                  onChange={(e) => setMemberSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              
              <select
                value={memberStatusFilter}
                onChange={(e) => setMemberStatusFilter(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Status</option>
                <option value="online">Online</option>
                <option value="idle">Idle</option>
                <option value="dnd">Do Not Disturb</option>
                <option value="offline">Offline</option>
              </select>
              
              <select
                value={showBotsFilter}
                onChange={(e) => setShowBotsFilter(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Members</option>
                <option value="users">Users Only</option>
                <option value="bots">Bots Only</option>
              </select>

              <div className="flex items-center space-x-4 text-sm text-gray-600">
                <div className="flex items-center space-x-1">
                  <Circle className="w-3 h-3 fill-green-500 text-green-500" />
                  <span>{currentGuild.members?.filter(m => m?.status === 'online').length || 0}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <Circle className="w-3 h-3 fill-yellow-500 text-yellow-500" />
                  <span>{currentGuild.members?.filter(m => m?.status === 'idle').length || 0}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <Circle className="w-3 h-3 fill-red-500 text-red-500" />
                  <span>{currentGuild.members?.filter(m => m?.status === 'dnd').length || 0}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <Circle className="w-3 h-3 fill-gray-400 text-gray-400" />
                  <span>{currentGuild.members?.filter(m => m?.status === 'offline').length || 0}</span>
                </div>
              </div>
            </div>
            
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Member
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Activity
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Joined
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      ID
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filterMembers(currentGuild.members).map((member) => (
                    <tr key={member.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center space-x-3">
                          <div className="flex-shrink-0">
                            {member.isBot ? (
                              <Bot className="w-5 h-5 text-blue-500" />
                            ) : (
                              <Users className="w-5 h-5 text-gray-400" />
                            )}
                          </div>
                          <div>
                            <div className="flex items-center space-x-2">
                              <span className="text-sm font-medium text-gray-900">
                                {member.displayName}
                              </span>
                              {member.premiumSince && (
                                <div title="Server Booster">
                                  <UserCheck className="w-4 h-4 text-purple-500" />
                                </div>
                              )}
                            </div>
                            <div className="text-xs text-gray-500">
                              @{member.username}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center space-x-2">
                          <Circle className={`w-3 h-3 fill-current ${getStatusColor(member.status)}`} />
                          <span className="text-sm text-gray-900">{getStatusText(member.status)}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {member.activities && member.activities.length > 0 ? (
                          <div className="space-y-1">
                            {member.activities.slice(0, 2).map((activity: any, idx: number) => (
                              <div key={idx} className="text-xs">
                                <span className="font-medium">{activity.name}</span>
                                {activity.details && (
                                  <div className="text-gray-400">{activity.details}</div>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span className="text-gray-400">No activity</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {member.joinedAt ? new Date(member.joinedAt).toLocaleDateString() : 'Unknown'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center space-x-2">
                          <code className="bg-gray-100 px-2 py-1 rounded text-xs">{member.id}</code>
                          <button
                            onClick={() => copyToClipboard(member.id)}
                            className="text-blue-600 hover:text-blue-800"
                          >
                            {copiedId === member.id ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="mt-4 text-center space-y-2">
                <div className="text-sm text-gray-500">
                  Showing {filterMembers(currentGuild.members || []).length} of {currentGuild.members?.length || 0} members
                </div>
                <div className="text-xs text-gray-400">
                  Total server members: {currentGuild.memberCount} • 
                  Online: {currentGuild.members?.filter(m => m?.status === 'online').length || 0} • 
                  Bots: {currentGuild.members?.filter(m => m?.isBot).length || 0}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
} 