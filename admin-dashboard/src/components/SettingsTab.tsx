'use client'

import { useState, useEffect } from 'react'
import { Save, RefreshCw, AlertCircle, CheckCircle } from 'lucide-react'
import { useSettingsSync } from '@/hooks/useSettingsSync'
import DiscordServerInfo from './DiscordServerInfo'

interface IndividualEngagementSettings {
  enabled: boolean
  pointsPerEngagement: number
  verificationRequired: boolean
  cooldownMinutes: number
  minLength?: number
}

interface BotSettings {
  rateLimits: {
    verify: {
      window: number
      maxAttempts: number
      waitTimes: {
        firstAttempt: number
        secondAttempt: number
        thirdAttempt: number
      }
    }
    engagement: {
      window: number
      maxAttempts: number
    }
  }
  engagement: {
    pointsPerEngagement: number
    engagementTypes: {
      likes: boolean
      comments: boolean
      retweets: boolean
    }
    verificationRequired: boolean
    individualSettings: {
      likes: IndividualEngagementSettings
      comments: IndividualEngagementSettings
      retweets: IndividualEngagementSettings
    }
  }
  cache: {
    enabled: boolean
    ttl: {
      likes: number
      retweets: number
      comments: number
    }
    maxSize: number
  }
  discord: {
    engagementChannelId: string
    responseChannelId: string
    adminRoleId: string
    embedColor: string
    embedFooter: string
  }
  twitter: {
    rapidApiKey: string
    rapidApiHost: string
    maxRetries: number
    timeout: number
  }
}

export default function SettingsTab() {
  const {
    settings,
    isLoading,
    isSaving,
    error,
    lastSync,
    fetchSettings,
    updateSetting,
    updateDiscordSettings,
    updateTwitterSettings,
    getSetting,
  } = useSettingsSync()

  const [saveStatus, setSaveStatus] = useState<'idle' | 'success' | 'error'>('idle')

  const handleChannelSelect = (channelId: string, channelName: string, type: 'engagement' | 'response') => {
    if (type === 'engagement') {
      updateSetting('discord.engagementChannelId', channelId)
      console.log(`Engagement channel set to: ${channelName || 'None'} (${channelId || 'cleared'})`)
    } else if (type === 'response') {
      updateSetting('discord.responseChannelId', channelId)
      console.log(`Response channel set to: ${channelName || 'None'} (${channelId || 'cleared'})`)
    }
  }

  const handleRoleSelect = (roleId: string, roleName: string) => {
    updateSetting('discord.adminRoleId', roleId)
    console.log(`Admin role set to: ${roleName || 'None'} (${roleId || 'cleared'})`)
  }

  const handleSaveSettings = async () => {
    if (!settings) return
    
    setSaveStatus('idle')
    
    try {
      // Save all settings by updating them one by one
      const success = await updateSetting('rateLimits', settings.rateLimits)
      
      if (success) {
        setSaveStatus('success')
        setTimeout(() => setSaveStatus('idle'), 3000)
      } else {
        setSaveStatus('error')
      }
    } catch (error) {
      console.error('Error saving settings:', error)
      setSaveStatus('error')
    }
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
        <div>
          <h2 className="text-xl font-semibold text-gray-900">Bot Settings</h2>
          {lastSync && (
            <p className="text-sm text-gray-500 mt-1">
              Last synced: {lastSync.toLocaleTimeString()}
            </p>
          )}
          {error && (
            <p className="text-sm text-red-600 mt-1">
              Error: {error}
            </p>
          )}
        </div>
        <div className="flex items-center space-x-4">
          {saveStatus === 'success' && (
            <div className="flex items-center space-x-2 text-green-600">
              <CheckCircle className="w-4 h-4" />
              <span className="text-sm">Settings saved!</span>
            </div>
          )}
          {saveStatus === 'error' && (
            <div className="flex items-center space-x-2 text-red-600">
              <AlertCircle className="w-4 h-4" />
              <span className="text-sm">Error saving settings</span>
            </div>
          )}
          <button
            onClick={fetchSettings}
            disabled={isLoading}
            className="flex items-center space-x-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            <span>{isLoading ? 'Refreshing...' : 'Refresh'}</span>
          </button>
          <button
            onClick={handleSaveSettings}
            disabled={isSaving || !settings}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? 'Saving...' : 'Save Settings'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Rate Limits */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Rate Limits</h3>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Verify Window (seconds)
              </label>
              <input
                type="number"
                value={getSetting('rateLimits.verify.window', 1800)}
                onChange={(e) => updateSetting('rateLimits.verify.window', parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Max Verify Attempts
              </label>
              <input
                type="number"
                value={getSetting('rateLimits.verify.maxAttempts', 2)}
                onChange={(e) => updateSetting('rateLimits.verify.maxAttempts', parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  First Wait (min)
                </label>
                <input
                  type="number"
                  value={getSetting('rateLimits.verify.waitTimes.firstAttempt', 0)}
                  onChange={(e) => updateSetting('rateLimits.verify.waitTimes.firstAttempt', parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Second Wait (min)
                </label>
                <input
                  type="number"
                  value={getSetting('rateLimits.verify.waitTimes.secondAttempt', 300)}
                  onChange={(e) => updateSetting('rateLimits.verify.waitTimes.secondAttempt', parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Third Wait (min)
                </label>
                <input
                  type="number"
                  value={getSetting('rateLimits.verify.waitTimes.thirdAttempt', 3600)}
                  onChange={(e) => updateSetting('rateLimits.verify.waitTimes.thirdAttempt', parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Engagement Settings */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Engagement Settings</h3>
          
          <div className="space-y-6">
            {/* Global Settings */}
            <div className="border-b border-gray-200 pb-4">
              <h4 className="text-md font-medium text-gray-900 mb-3">Global Settings</h4>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Default Points per Engagement
                  </label>
                  <input
                    type="number"
                    value={getSetting('engagement.pointsPerEngagement', 15)}
                    onChange={(e) => updateSetting('engagement.pointsPerEngagement', parseInt(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={getSetting('engagement.verificationRequired', true)}
                      onChange={(e) => updateSetting('engagement.verificationRequired', e.target.checked)}
                      className="mr-2"
                    />
                    <span className="text-sm text-gray-700">Default Verification Required</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Individual Engagement Types */}
            <div className="space-y-6">
              {/* Likes Settings */}
              <div className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-md font-medium text-gray-900">Likes</h4>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={getSetting('engagement.individualSettings.likes.enabled', true)}
                      onChange={(e) => updateSetting('engagement.individualSettings.likes.enabled', e.target.checked)}
                      className="mr-2"
                    />
                    <span className="text-sm text-gray-700">Enabled</span>
                  </label>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Points per Like
                    </label>
                    <input
                      type="number"
                      value={getSetting('engagement.individualSettings.likes.pointsPerEngagement', 15)}
                      onChange={(e) => updateSetting('engagement.individualSettings.likes.pointsPerEngagement', parseInt(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Cooldown (minutes)
                    </label>
                    <input
                      type="number"
                      value={getSetting('engagement.individualSettings.likes.cooldownMinutes', 60)}
                      onChange={(e) => updateSetting('engagement.individualSettings.likes.cooldownMinutes', parseInt(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <div className="flex items-center">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={getSetting('engagement.individualSettings.likes.verificationRequired', true)}
                        onChange={(e) => updateSetting('engagement.individualSettings.likes.verificationRequired', e.target.checked)}
                        className="mr-2"
                      />
                      <span className="text-sm text-gray-700">Verification Required</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Comments Settings */}
              <div className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-md font-medium text-gray-900">Comments</h4>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={getSetting('engagement.individualSettings.comments.enabled', true)}
                      onChange={(e) => updateSetting('engagement.individualSettings.comments.enabled', e.target.checked)}
                      className="mr-2"
                    />
                    <span className="text-sm text-gray-700">Enabled</span>
                  </label>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Points per Comment
                    </label>
                    <input
                      type="number"
                      value={getSetting('engagement.individualSettings.comments.pointsPerEngagement', 20)}
                      onChange={(e) => updateSetting('engagement.individualSettings.comments.pointsPerEngagement', parseInt(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Cooldown (minutes)
                    </label>
                    <input
                      type="number"
                      value={getSetting('engagement.individualSettings.comments.cooldownMinutes', 120)}
                      onChange={(e) => updateSetting('engagement.individualSettings.comments.cooldownMinutes', parseInt(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Min Length
                    </label>
                    <input
                      type="number"
                      value={getSetting('engagement.individualSettings.comments.minLength', 10)}
                      onChange={(e) => updateSetting('engagement.individualSettings.comments.minLength', parseInt(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <div className="flex items-center">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={getSetting('engagement.individualSettings.comments.verificationRequired', true)}
                        onChange={(e) => updateSetting('engagement.individualSettings.comments.verificationRequired', e.target.checked)}
                        className="mr-2"
                      />
                      <span className="text-sm text-gray-700">Verification Required</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Retweets Settings */}
              <div className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-md font-medium text-gray-900">Retweets</h4>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={getSetting('engagement.individualSettings.retweets.enabled', true)}
                      onChange={(e) => updateSetting('engagement.individualSettings.retweets.enabled', e.target.checked)}
                      className="mr-2"
                    />
                    <span className="text-sm text-gray-700">Enabled</span>
                  </label>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Points per Retweet
                    </label>
                    <input
                      type="number"
                      value={getSetting('engagement.individualSettings.retweets.pointsPerEngagement', 25)}
                      onChange={(e) => updateSetting('engagement.individualSettings.retweets.pointsPerEngagement', parseInt(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Cooldown (minutes)
                    </label>
                    <input
                      type="number"
                      value={getSetting('engagement.individualSettings.retweets.cooldownMinutes', 180)}
                      onChange={(e) => updateSetting('engagement.individualSettings.retweets.cooldownMinutes', parseInt(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <div className="flex items-center">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={getSetting('engagement.individualSettings.retweets.verificationRequired', true)}
                        onChange={(e) => updateSetting('engagement.individualSettings.retweets.verificationRequired', e.target.checked)}
                        className="mr-2"
                      />
                      <span className="text-sm text-gray-700">Verification Required</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Cache Settings */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Cache Settings</h3>
          
          <div className="space-y-4">
            <div>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={getSetting('cache.enabled', true)}
                  onChange={(e) => updateSetting('cache.enabled', e.target.checked)}
                  className="mr-2"
                />
                <span className="text-sm text-gray-700">Enable Cache</span>
              </label>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Likes TTL (sec)
                </label>
                <input
                  type="number"
                  value={getSetting('cache.ttl.likes', 300)}
                  onChange={(e) => updateSetting('cache.ttl.likes', parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Retweets TTL (sec)
                </label>
                <input
                  type="number"
                  value={getSetting('cache.ttl.retweets', 600)}
                  onChange={(e) => updateSetting('cache.ttl.retweets', parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Comments TTL (sec)
                </label>
                <input
                  type="number"
                  value={getSetting('cache.ttl.comments', 900)}
                  onChange={(e) => updateSetting('cache.ttl.comments', parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Max Cache Size
              </label>
              <input
                type="number"
                value={getSetting('cache.maxSize', 1000)}
                onChange={(e) => updateSetting('cache.maxSize', parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>

        {/* Discord Settings */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Discord Settings</h3>
          
          {/* Discord Server Info Component */}
          <DiscordServerInfo
            onChannelSelect={handleChannelSelect}
            onRoleSelect={handleRoleSelect}
            selectedEngagementChannel={getSetting('discord.engagementChannelId', '')}
            selectedResponseChannel={getSetting('discord.responseChannelId', '')}
            selectedAdminRole={getSetting('discord.adminRoleId', '')}
          />

          {/* Embed Settings */}
          <div className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Embed Color
              </label>
              <input
                type="color"
                value={getSetting('discord.embedColor', '#0099ff')}
                onChange={(e) => updateSetting('discord.embedColor', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Embed Footer
              </label>
              <input
                type="text"
                value={getSetting('discord.embedFooter', 'Engagement Bot')}
                onChange={(e) => updateSetting('discord.embedFooter', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
} 