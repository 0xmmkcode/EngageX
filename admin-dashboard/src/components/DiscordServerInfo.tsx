'use client'

import { useState, useEffect } from 'react'
import { RefreshCw, AlertCircle, CheckCircle, Server, Hash, Shield } from 'lucide-react'

interface DiscordChannel {
  id: string
  name: string
  type: number
  position: number
  parentId?: string
}

interface DiscordRole {
  id: string
  name: string
  color: number
  position: number
  permissions: string[]
  mentionable: boolean
  hoist: boolean
}

interface DiscordGuild {
  id: string
  name: string
  memberCount: number
  ownerId: string
  createdAt: string
  channels: DiscordChannel[]
  roles: DiscordRole[]
  members: any[]
}

interface DiscordServerInfo {
  totalGuilds: number
  totalUsers: number
  totalChannels: number
  totalRoles: number
  guilds: DiscordGuild[]
}

interface DiscordServerInfoProps {
  onChannelSelect: (channelId: string, channelName: string, type: 'engagement' | 'response') => void
  onRoleSelect: (roleId: string, roleName: string) => void
  selectedEngagementChannel?: string
  selectedResponseChannel?: string
  selectedAdminRole?: string
}

export default function DiscordServerInfo({
  onChannelSelect,
  onRoleSelect,
  selectedEngagementChannel,
  selectedResponseChannel,
  selectedAdminRole
}: DiscordServerInfoProps) {
  const [serverInfo, setServerInfo] = useState<DiscordServerInfo | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedGuild, setSelectedGuild] = useState<string>('')
  const [isUpdating, setIsUpdating] = useState(false)

  const fetchServerInfo = async () => {
    setIsLoading(true)
    setError(null)
    
    try {
      const response = await fetch('/api/discord-server-info')
      if (!response.ok) {
        throw new Error('Failed to fetch server information')
      }
      
      const data = await response.json()
      setServerInfo(data)
      
      // Auto-select first guild if available
      if (data.guilds && data.guilds.length > 0 && !selectedGuild) {
        setSelectedGuild(data.guilds[0].id)
      }
    } catch (error) {
      console.error('Error fetching server info:', error)
      setError('Failed to fetch Discord server information. Make sure the bot is running and connected.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchServerInfo()
  }, [])

  const currentGuild = serverInfo?.guilds?.find(g => g.id === selectedGuild)
  const textChannels = currentGuild?.channels?.filter(c => c.type === 0) || [] // 0 = text channel
  const roles = currentGuild?.roles?.filter(r => r.name !== '@everyone') || []

  const getChannelDisplayName = (channel: DiscordChannel) => {
    return `#${channel.name}`
  }

  const getRoleDisplayName = (role: DiscordRole) => {
    return `${role.name}`
  }

  const getSelectedChannelName = (channelId: string) => {
    const channel = textChannels.find(c => c.id === channelId)
    return channel ? getChannelDisplayName(channel) : 'Unknown Channel'
  }

  const getSelectedRoleName = (roleId: string) => {
    const role = roles.find(r => r.id === roleId)
    return role ? getRoleDisplayName(role) : 'Unknown Role'
  }

  if (isLoading && !serverInfo) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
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
          <span className="font-medium">Error Loading Server Information</span>
        </div>
        <p className="text-gray-600 mb-4">{error}</p>
        <button
          onClick={fetchServerInfo}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Retry</span>
        </button>
      </div>
    )
  }

  if (!serverInfo || serverInfo.guilds.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center space-x-2 text-yellow-600 mb-4">
          <AlertCircle className="w-5 h-5" />
          <span className="font-medium">No Servers Found</span>
        </div>
        <p className="text-gray-600 mb-4">
          The bot is not connected to any Discord servers or doesn't have the necessary permissions.
        </p>
        <button
          onClick={fetchServerInfo}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Refresh</span>
        </button>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-2">
          <Server className="w-5 h-5 text-blue-600" />
          <h3 className="text-lg font-semibold text-gray-900">Discord Server Information</h3>
        </div>
        <button
          onClick={fetchServerInfo}
          disabled={isLoading}
          className="flex items-center space-x-2 px-3 py-1 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          <span className="text-sm">Refresh</span>
        </button>
      </div>

      {/* Server Selection */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Select Server
        </label>
        <select
          value={selectedGuild}
          onChange={(e) => setSelectedGuild(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          {serverInfo.guilds.map((guild) => (
            <option key={guild.id} value={guild.id}>
              {guild.name} ({guild.memberCount} members)
            </option>
          ))}
        </select>
      </div>

      {currentGuild && (
        <div className="space-y-6">
          {/* Server Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-blue-50 p-3 rounded-lg">
              <div className="text-sm text-blue-600 font-medium">Channels</div>
              <div className="text-2xl font-bold text-blue-700">{textChannels.length}</div>
            </div>
            <div className="bg-green-50 p-3 rounded-lg">
              <div className="text-sm text-green-600 font-medium">Roles</div>
              <div className="text-2xl font-bold text-green-700">{roles.length}</div>
            </div>
            <div className="bg-purple-50 p-3 rounded-lg">
              <div className="text-sm text-purple-600 font-medium">Members</div>
              <div className="text-2xl font-bold text-purple-700">{currentGuild.memberCount}</div>
            </div>
            <div className="bg-orange-50 p-3 rounded-lg">
              <div className="text-sm text-orange-600 font-medium">Owner</div>
              <div className="text-sm font-bold text-orange-700 truncate">
                {currentGuild.ownerId}
              </div>
            </div>
          </div>

          {/* Channel Selection */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Engagement Channel */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Hash className="w-4 h-4 inline mr-1" />
                Engagement Channel
              </label>
                             <select
                value={selectedEngagementChannel || ''}
                onChange={async (e) => {
                  const selectedValue = e.target.value
                  console.log('Engagement channel selection changed:', selectedValue)
                  setIsUpdating(true)
                  try {
                    if (selectedValue === '') {
                      // Clear selection
                      onChannelSelect('', '', 'engagement')
                    } else {
                      const channel = textChannels.find(c => c.id === selectedValue)
                      if (channel) {
                        onChannelSelect(channel.id, channel.name, 'engagement')
                      }
                    }
                  } finally {
                    setTimeout(() => setIsUpdating(false), 500)
                  }
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Select a channel...</option>
                {textChannels.map((channel) => (
                  <option key={channel.id} value={channel.id}>
                    {getChannelDisplayName(channel)}
                  </option>
                ))}
              </select>
              {selectedEngagementChannel && (
                <p className="text-xs text-gray-500 mt-1">
                  Selected: {getSelectedChannelName(selectedEngagementChannel)}
                </p>
              )}
              {isUpdating && (
                <p className="text-xs text-blue-500 mt-1">
                  Updating...
                </p>
              )}
            </div>

            {/* Response Channel */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Hash className="w-4 h-4 inline mr-1" />
                Response Channel
              </label>
                             <select
                value={selectedResponseChannel || ''}
                onChange={async (e) => {
                  const selectedValue = e.target.value
                  console.log('Response channel selection changed:', selectedValue)
                  setIsUpdating(true)
                  try {
                    if (selectedValue === '') {
                      // Clear selection
                      onChannelSelect('', '', 'response')
                    } else {
                      const channel = textChannels.find(c => c.id === selectedValue)
                      if (channel) {
                        onChannelSelect(channel.id, channel.name, 'response')
                      }
                    }
                  } finally {
                    setTimeout(() => setIsUpdating(false), 500)
                  }
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Select a channel (or leave empty for any channel)...</option>
                {textChannels.map((channel) => (
                  <option key={channel.id} value={channel.id}>
                    {getChannelDisplayName(channel)}
                  </option>
                ))}
              </select>
              {selectedResponseChannel && (
                <p className="text-xs text-gray-500 mt-1">
                  Selected: {getSelectedChannelName(selectedResponseChannel)}
                </p>
              )}
              {isUpdating && (
                <p className="text-xs text-blue-500 mt-1">
                  Updating...
                </p>
              )}
            </div>
          </div>

          {/* Admin Role Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Shield className="w-4 h-4 inline mr-1" />
              Admin Role
            </label>
            <select
              value={selectedAdminRole || ''}
              onChange={async (e) => {
                const selectedValue = e.target.value
                console.log('Admin role selection changed:', selectedValue)
                setIsUpdating(true)
                try {
                  if (selectedValue === '') {
                    // Clear selection
                    onRoleSelect('', '')
                  } else {
                    const role = roles.find(r => r.id === selectedValue)
                    if (role) {
                      onRoleSelect(role.id, role.name)
                    }
                  }
                } finally {
                  setTimeout(() => setIsUpdating(false), 500)
                }
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Select a role (or leave empty for no restriction)...</option>
              {roles.map((role) => (
                <option key={role.id} value={role.id}>
                  {getRoleDisplayName(role)}
                </option>
              ))}
            </select>
            {selectedAdminRole && (
              <p className="text-xs text-gray-500 mt-1">
                Selected: {getSelectedRoleName(selectedAdminRole)}
              </p>
            )}
            {isUpdating && (
              <p className="text-xs text-blue-500 mt-1">
                Updating...
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  )
} 