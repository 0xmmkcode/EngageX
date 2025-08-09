import { useState, useEffect, useCallback } from 'react'

interface DiscordSettings {
  engagementChannelId: string
  adminRoleId: string
  embedColor: string
  embedFooter: string
}

interface TwitterSettings {
  rapidApiKey: string
  rapidApiHost: string
  maxRetries: number
  timeout: number
}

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
  discord: DiscordSettings
  twitter: TwitterSettings
}

const BOT_API_URL = process.env.NEXT_PUBLIC_BOT_API_URL || 'http://localhost:3001'

export function useSettingsSync() {
  const [settings, setSettings] = useState<BotSettings | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastSync, setLastSync] = useState<Date | null>(null)

  // Fetch settings from admin dashboard API
  const fetchSettings = useCallback(async () => {
    try {
      setIsLoading(true)
      setError(null)
      
      const token = localStorage.getItem('token')
      const response = await fetch('/api/settings', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        credentials: 'include',
      })
      
      if (!response.ok) {
        throw new Error(`Settings API responded with status: ${response.status}`)
      }
      
      const data = await response.json()
      const validatedSettings = ensureSettingsStructure(data)
      setSettings(validatedSettings)
      setLastSync(new Date())
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch settings'
      setError(errorMessage)
      console.error('Error fetching settings:', err)
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Update a specific setting
  const updateSetting = useCallback(async (path: string, value: any) => {
    try {
      setIsSaving(true)
      setError(null)
      
      const token = localStorage.getItem('token')
      const response = await fetch('/api/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        credentials: 'include',
        body: JSON.stringify({ path, value }),
      })
      
      if (!response.ok) {
        throw new Error(`Settings API responded with status: ${response.status}`)
      }
      
      const result = await response.json()
      
      if (result.success) {
        // Update local state
        setSettings(prev => {
          if (!prev) return prev
          
          const newSettings = { ...prev }
          const keys = path.split('.')
          let current: any = newSettings
          
          // Navigate to the parent object, creating missing objects along the way
          for (let i = 0; i < keys.length - 1; i++) {
            if (!current[keys[i]]) {
              current[keys[i]] = {}
            }
            current = current[keys[i]]
          }
          
          current[keys[keys.length - 1]] = value
          return newSettings
        })
        
        setLastSync(new Date())
        return true
      } else {
        throw new Error(result.error || 'Failed to update setting')
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update setting'
      setError(errorMessage)
      console.error('Error updating setting:', err)
      return false
    } finally {
      setIsSaving(false)
    }
  }, [])

  // Update Discord settings
  const updateDiscordSettings = useCallback(async (discordSettings: DiscordSettings) => {
    try {
      setIsSaving(true)
      setError(null)
      
      const token = localStorage.getItem('token')
      const response = await fetch('/api/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        credentials: 'include',
        body: JSON.stringify({ discord: discordSettings }),
      })
      
      if (!response.ok) {
        throw new Error(`Settings API responded with status: ${response.status}`)
      }
      
      const result = await response.json()
      
      if (result.success) {
        // Update local state
        setSettings(prev => {
          if (!prev) return prev
          return {
            ...prev,
            discord: discordSettings
          }
        })
        
        setLastSync(new Date())
        return true
      } else {
        throw new Error(result.error || 'Failed to update Discord settings')
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update Discord settings'
      setError(errorMessage)
      console.error('Error updating Discord settings:', err)
      return false
    } finally {
      setIsSaving(false)
    }
  }, [])

  // Update Twitter settings
  const updateTwitterSettings = useCallback(async (twitterSettings: TwitterSettings) => {
    try {
      setIsSaving(true)
      setError(null)
      
      const token = localStorage.getItem('token')
      const response = await fetch('/api/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        credentials: 'include',
        body: JSON.stringify({ twitter: twitterSettings }),
      })
      
      if (!response.ok) {
        throw new Error(`Settings API responded with status: ${response.status}`)
      }
      
      const result = await response.json()
      
      if (result.success) {
        // Update local state
        setSettings(prev => {
          if (!prev) return prev
          return {
            ...prev,
            twitter: twitterSettings
          }
        })
        
        setLastSync(new Date())
        return true
      } else {
        throw new Error(result.error || 'Failed to update Twitter settings')
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update Twitter settings'
      setError(errorMessage)
      console.error('Error updating Twitter settings:', err)
      return false
    } finally {
      setIsSaving(false)
    }
  }, [])

  // Get setting value with safe access
  const getSetting = useCallback((path: string, defaultValue: any = null) => {
    if (!settings) return defaultValue
    
    try {
      const keys = path.split('.')
      let current: any = settings
      
      for (const key of keys) {
        if (current && typeof current === 'object' && key in current) {
          current = current[key]
        } else {
          return defaultValue
        }
      }
      
      return current !== undefined ? current : defaultValue
    } catch (error) {
      console.error('Error getting setting:', error)
      return defaultValue
    }
  }, [settings])

  // Auto-refresh settings every 30 seconds
  useEffect(() => {
    fetchSettings()
    
    const interval = setInterval(fetchSettings, 30000)
    return () => clearInterval(interval)
  }, [fetchSettings])

  // Ensure settings structure is properly initialized
  const ensureSettingsStructure = useCallback((settings: BotSettings | null) => {
    if (!settings) return settings
    
    // Ensure engagement structure exists
    if (!settings.engagement) {
      settings.engagement = {
        pointsPerEngagement: 15,
        engagementTypes: { likes: true, comments: true, retweets: true },
        verificationRequired: true,
        individualSettings: {
          likes: { enabled: true, pointsPerEngagement: 15, verificationRequired: true, cooldownMinutes: 60 },
          comments: { enabled: true, pointsPerEngagement: 20, verificationRequired: true, cooldownMinutes: 120, minLength: 10 },
          retweets: { enabled: true, pointsPerEngagement: 25, verificationRequired: true, cooldownMinutes: 180 }
        }
      }
    }
    
    // Ensure individual settings exist
    if (!settings.engagement.individualSettings) {
      settings.engagement.individualSettings = {
        likes: { enabled: true, pointsPerEngagement: 15, verificationRequired: true, cooldownMinutes: 60 },
        comments: { enabled: true, pointsPerEngagement: 20, verificationRequired: true, cooldownMinutes: 120, minLength: 10 },
        retweets: { enabled: true, pointsPerEngagement: 25, verificationRequired: true, cooldownMinutes: 180 }
      }
    }
    
    return settings
  }, [])

  return {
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
    ensureSettingsStructure,
  }
} 