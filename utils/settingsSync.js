import mongoose from 'mongoose'
import Logger from './logger.js'

class SettingsSync {
  constructor() {
    this.settings = null
    this.listeners = new Set()
    this.isInitialized = false
  }

  // Initialize settings sync
  async initialize() {
    try {
      await this.loadSettings()
      this.isInitialized = true
      Logger.success('✅ Settings sync initialized')
    } catch (error) {
      Logger.error('❌ Failed to initialize settings sync:', error)
    }
  }

  // Load settings from database
  async loadSettings() {
    try {
      const Settings = mongoose.model('Settings')
      const settingsDoc = await Settings.findOne()
      
      if (settingsDoc && settingsDoc.botConfig) {
        this.settings = settingsDoc.botConfig
        
        // Migrate existing settings to new structure if needed
        if (!this.settings.engagement.individualSettings) {
          Logger.info('🔄 Migrating settings to new structure...')
          this.settings.engagement.individualSettings = {
            likes: {
              enabled: this.settings.engagement.engagementTypes?.likes ?? true,
              pointsPerEngagement: this.settings.engagement.pointsPerEngagement || 15,
              verificationRequired: this.settings.engagement.verificationRequired ?? true,
              cooldownMinutes: 60
            },
            comments: {
              enabled: this.settings.engagement.engagementTypes?.comments ?? true,
              pointsPerEngagement: (this.settings.engagement.pointsPerEngagement || 15) + 5,
              verificationRequired: this.settings.engagement.verificationRequired ?? true,
              cooldownMinutes: 120,
              minLength: 10
            },
            retweets: {
              enabled: this.settings.engagement.engagementTypes?.retweets ?? true,
              pointsPerEngagement: (this.settings.engagement.pointsPerEngagement || 15) + 10,
              verificationRequired: this.settings.engagement.verificationRequired ?? true,
              cooldownMinutes: 180
            }
          }
          
          // Add retweets to engagement types if not present
          if (!this.settings.engagement.engagementTypes) {
            this.settings.engagement.engagementTypes = {}
          }
          if (!this.settings.engagement.engagementTypes.retweets) {
            this.settings.engagement.engagementTypes.retweets = true
          }
          
          await this.saveSettings()
          Logger.info('✅ Settings migration completed')
        }
        
        Logger.info('📋 Settings loaded from database')
      } else {
        // Create default settings if none exist
        this.settings = this.getDefaultSettings()
        await this.saveSettings()
        Logger.info('📋 Default settings created')
      }
    } catch (error) {
      Logger.error('❌ Error loading settings:', error)
      this.settings = this.getDefaultSettings()
    }
  }

  // Get default settings
  getDefaultSettings() {
    return {
      rateLimits: {
        verify: {
          window: 1800,
          maxAttempts: 2,
          waitTimes: {
            firstAttempt: 0,
            secondAttempt: 300,
            thirdAttempt: 3600
          }
        },
        engagement: {
          window: 3600,
          maxAttempts: 1
        }
      },
      engagement: {
        pointsPerEngagement: 15,
        engagementTypes: {
          likes: true,
          comments: true,
          retweets: true
        },
        verificationRequired: true,
        individualSettings: {
          likes: {
            enabled: true,
            pointsPerEngagement: 15,
            verificationRequired: true,
            cooldownMinutes: 60
          },
          comments: {
            enabled: true,
            pointsPerEngagement: 20,
            verificationRequired: true,
            cooldownMinutes: 120,
            minLength: 10
          },
          retweets: {
            enabled: true,
            pointsPerEngagement: 25,
            verificationRequired: true,
            cooldownMinutes: 180
          }
        }
      },
      cache: {
        enabled: true,
        ttl: {
          likes: 300,
          retweets: 600,
          comments: 900
        },
        maxSize: 1000
      },
      discord: {
        engagementChannelId: '',
        adminRoleId: '',
        embedColor: '#0099ff',
        embedFooter: 'Engagement Bot'
      },
      twitter: {
        rapidApiKey: '',
        rapidApiHost: 'twitter154.p.rapidapi.com',
        maxRetries: 3,
        timeout: 10000
      }
    }
  }

  // Save settings to database
  async saveSettings() {
    try {
      const Settings = mongoose.model('Settings')
      let settingsDoc = await Settings.findOne()
      
      if (!settingsDoc) {
        settingsDoc = new Settings()
      }
      
      settingsDoc.botConfig = this.settings
      settingsDoc.metadata = {
        ...settingsDoc.metadata,
        updatedAt: new Date()
      }
      
      await settingsDoc.save()
      Logger.info('💾 Settings saved to database')
      
      // Notify listeners
      this.notifyListeners()
    } catch (error) {
      Logger.error('❌ Error saving settings:', error)
    }
  }

  // Update specific setting
  async updateSetting(path, value) {
    try {
      const keys = path.split('.')
      let current = this.settings
      
      // Navigate to the parent object
      for (let i = 0; i < keys.length - 1; i++) {
        if (!current[keys[i]]) {
          current[keys[i]] = {}
        }
        current = current[keys[i]]
      }
      
      // Set the value
      current[keys[keys.length - 1]] = value
      
      // Save to database
      await this.saveSettings()
      
      Logger.info(`⚙️ Setting updated: ${path} = ${value}`)
      return true
    } catch (error) {
      Logger.error('❌ Error updating setting:', error)
      return false
    }
  }

  // Update multiple settings at once
  async updateSettings(updates) {
    try {
      for (const [path, value] of Object.entries(updates)) {
        await this.updateSetting(path, value)
      }
      return true
    } catch (error) {
      Logger.error('❌ Error updating settings:', error)
      return false
    }
  }

  // Get setting value
  getSetting(path, defaultValue = null) {
    try {
      const keys = path.split('.')
      let current = this.settings
      
      for (const key of keys) {
        if (current && typeof current === 'object' && key in current) {
          current = current[key]
        } else {
          return defaultValue
        }
      }
      
      return current !== undefined ? current : defaultValue
    } catch (error) {
      Logger.error('❌ Error getting setting:', error)
      return defaultValue
    }
  }

  // Get all settings
  getAllSettings() {
    return { ...this.settings }
  }

  // Add listener for settings changes
  addListener(callback) {
    this.listeners.add(callback)
    return () => this.listeners.delete(callback)
  }

  // Notify all listeners
  notifyListeners() {
    this.listeners.forEach(callback => {
      try {
        callback(this.settings)
      } catch (error) {
        Logger.error('❌ Error in settings listener:', error)
      }
    })
  }

  // Get Discord settings
  getDiscordSettings() {
    return this.getSetting('discord', {})
  }

  // Get Twitter settings
  getTwitterSettings() {
    return this.getSetting('twitter', {})
  }

  // Update Discord settings
  async updateDiscordSettings(settings) {
    return await this.updateSettings({
      'discord.engagementChannelId': settings.engagementChannelId || '',
      'discord.adminRoleId': settings.adminRoleId || '',
      'discord.embedColor': settings.embedColor || '#0099ff',
      'discord.embedFooter': settings.embedFooter || 'Engagement Bot'
    })
  }

  // Update Twitter settings
  async updateTwitterSettings(settings) {
    return await this.updateSettings({
      'twitter.rapidApiKey': settings.rapidApiKey || '',
      'twitter.rapidApiHost': settings.rapidApiHost || 'twitter154.p.rapidapi.com',
      'twitter.maxRetries': settings.maxRetries || 3,
      'twitter.timeout': settings.timeout || 10000
    })
  }

  // Check if settings are initialized
  isReady() {
    return this.isInitialized && this.settings !== null
  }
}

// Create singleton instance
const settingsSync = new SettingsSync()

export default settingsSync 