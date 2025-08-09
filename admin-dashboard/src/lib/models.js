import mongoose from 'mongoose'

// Check if models are already compiled to prevent OverwriteModelError
let SettingsModel
let UserModel

try {
  // Try to get existing models
  SettingsModel = mongoose.model('Settings')
} catch (error) {
  // Model doesn't exist, create it
  const settingsSchema = new mongoose.Schema({
    botConfig: {
      rateLimits: {
        verify: {
          window: { type: Number, default: 1800 },
          maxAttempts: { type: Number, default: 2 },
          waitTimes: {
            firstAttempt: { type: Number, default: 0 },
            secondAttempt: { type: Number, default: 300 },
            thirdAttempt: { type: Number, default: 3600 }
          }
        },
        engagement: {
          window: { type: Number, default: 3600 },
          maxAttempts: { type: Number, default: 1 }
        }
      },
      engagement: {
        pointsPerEngagement: { type: Number, default: 15 },
        engagementTypes: {
          likes: { type: Boolean, default: true },
          comments: { type: Boolean, default: true },
          retweets: { type: Boolean, default: true }
        },
        verificationRequired: { type: Boolean, default: true },
        individualSettings: {
          likes: {
            points: { type: Number, default: 15 },
            cooldown: { type: Number, default: 3600 },
            verification: { type: Boolean, default: true }
          },
          comments: {
            points: { type: Number, default: 20 },
            cooldown: { type: Number, default: 3600 },
            verification: { type: Boolean, default: true },
            minLength: { type: Number, default: 10 }
          },
          retweets: {
            points: { type: Number, default: 10 },
            cooldown: { type: Number, default: 3600 },
            verification: { type: Boolean, default: true }
          }
        }
      },
      cache: {
        enabled: { type: Boolean, default: true },
        ttl: {
          likes: { type: Number, default: 300 },
          retweets: { type: Number, default: 600 },
          comments: { type: Number, default: 900 }
        },
        maxSize: { type: Number, default: 1000 }
      },
      discord: {
        engagementChannelId: { type: String, default: '' },
        responseChannelId: { type: String, default: '' },
        adminRoleId: { type: String, default: '' },
        embedColor: { type: String, default: '#0099ff' },
        embedFooter: { type: String, default: 'Engagement Bot' }
      },
      twitter: {
        rapidApiKey: { type: String, default: '' },
        rapidApiHost: { type: String, default: 'twitter154.p.rapidapi.com' },
        maxRetries: { type: Number, default: 3 },
        timeout: { type: Number, default: 10000 }
      }
    },
    statistics: {
      users: {
        totalUsers: { type: Number, default: 0 },
        verifiedUsers: { type: Number, default: 0 },
        activeUsers: { type: Number, default: 0 }
      },
      engagement: {
        totalEngagements: { type: Number, default: 0 },
        successfulVerifications: { type: Number, default: 0 },
        failedVerifications: { type: Number, default: 0 },
        likesVerified: { type: Number, default: 0 },
        retweetsVerified: { type: Number, default: 0 },
        commentsVerified: { type: Number, default: 0 }
      },
      cache: {
        hitRate: { type: Number, default: 0 }
      }
    },
    users: [{
      discordId: { type: String, required: true },
      username: { type: String, required: true },
      twitterHandle: { type: String },
      twitterUserId: { type: String },
      isVerified: { type: Boolean, default: false },
      points: { type: Number, default: 0 },
      totalEngagements: { type: Number, default: 0 },
      lastEngagement: { type: Date },
      createdAt: { type: Date, default: Date.now },
      updatedAt: { type: Date, default: Date.now }
    }],
    metadata: {
      version: { type: String, default: '1.0.0' },
      lastBackup: { type: Date },
      maintenanceMode: { type: Boolean, default: false },
      createdAt: { type: Date, default: Date.now },
      updatedAt: { type: Date, default: Date.now }
    }
  }, {
    timestamps: true
  })

  // Indexes for better performance
  settingsSchema.index({ 'users.discordId': 1 })
  settingsSchema.index({ 'users.twitterHandle': 1 })
  settingsSchema.index({ 'metadata.updatedAt': 1 })

  SettingsModel = mongoose.model('Settings', settingsSchema)
}

try {
  // Try to get existing User model
  UserModel = mongoose.model('User')
} catch (error) {
  // Model doesn't exist, create it
  const userSchema = new mongoose.Schema({
    discordId: { type: String, required: true, unique: true },
    username: { type: String, required: true },
    twitterHandle: { type: String },
    twitterUserId: { type: String },
    isVerified: { type: Boolean, default: false },
    points: { type: Number, default: 0 },
    totalEngagements: { type: Number, default: 0 },
    lastEngagement: { type: Date },
    engagementHistory: [{
      type: { type: String, enum: ['like', 'retweet', 'comment'] },
      tweetId: { type: String },
      points: { type: Number },
      verified: { type: Boolean },
      timestamp: { type: Date, default: Date.now }
    }]
  }, {
    timestamps: true
  })

  // Indexes for better performance
  userSchema.index({ discordId: 1 })
  userSchema.index({ twitterHandle: 1 })
  userSchema.index({ isVerified: 1 })
  userSchema.index({ points: -1 })

  UserModel = mongoose.model('User', userSchema)
}

export { SettingsModel, UserModel }