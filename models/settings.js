import mongoose from 'mongoose';

/**
 * Bot Settings Schema
 * Stores all bot configuration, statistics, and user data
 */
const settingsSchema = new mongoose.Schema({
  // Bot Configuration
  botConfig: {
    // Rate Limiting Settings
    rateLimits: {
      verify: {
        window: { type: Number, default: 1800 }, // 30 minutes
        maxAttempts: { type: Number, default: 2 },
        waitTimes: {
          firstAttempt: { type: Number, default: 0 }, // 0 minutes
          secondAttempt: { type: Number, default: 300 }, // 5 minutes
          thirdAttempt: { type: Number, default: 3600 } // 1 hour
        }
      },
      engagement: {
        window: { type: Number, default: 3600 }, // 1 hour
        maxAttempts: { type: Number, default: 1 }
      }
    },
    
    // Engagement Settings
    engagement: {
      pointsPerEngagement: { type: Number, default: 15 },
      engagementTypes: {
        likes: { type: Boolean, default: true },
        comments: { type: Boolean, default: true }
      },
      verificationRequired: { type: Boolean, default: true }
    },
    
    // Cache Settings
    cache: {
      enabled: { type: Boolean, default: true },
      ttl: {
        likes: { type: Number, default: 300 }, // 5 minutes
        retweets: { type: Number, default: 600 }, // 10 minutes
        comments: { type: Number, default: 900 } // 15 minutes
      },
      maxSize: { type: Number, default: 1000 } // Maximum cached tweets
    },
    
    // Discord Settings
    discord: {
      engagementChannelId: { type: String, default: '1402992235603034133' },
      responseChannelId: { type: String, default: '' }, // Channel where bot responds to commands
      adminRoleId: { type: String, default: '' },
      embedColor: { type: String, default: '#0099ff' },
      embedFooter: { type: String, default: 'Engagement Bot' }
    },
    
    // Twitter API Settings
    twitter: {
      rapidApiKey: { type: String, default: '850e72f045msh60733e803e4d255p1e728ejsn14467f5228c1' },
      rapidApiHost: { type: String, default: 'twitter154.p.rapidapi.com' },
      maxRetries: { type: Number, default: 3 },
      timeout: { type: Number, default: 10000 }
    }
  },
  
  // Statistics
  statistics: {
    // Cache Statistics
    cache: {
      hits: { type: Number, default: 0 },
      misses: { type: Number, default: 0 },
      totalRequests: { type: Number, default: 0 },
      hitRate: { type: Number, default: 0 },
      lastUpdated: { type: Date, default: Date.now }
    },
    
    // API Statistics
    api: {
      totalCalls: { type: Number, default: 0 },
      successfulCalls: { type: Number, default: 0 },
      failedCalls: { type: Number, default: 0 },
      averageResponseTime: { type: Number, default: 0 },
      lastUpdated: { type: Date, default: Date.now }
    },
    
    // Engagement Statistics
    engagement: {
      totalEngagements: { type: Number, default: 0 },
      successfulVerifications: { type: Number, default: 0 },
      failedVerifications: { type: Number, default: 0 },
      likesVerified: { type: Number, default: 0 },
      commentsVerified: { type: Number, default: 0 },
      lastUpdated: { type: Date, default: Date.now }
    },
    
    // User Statistics
    users: {
      totalUsers: { type: Number, default: 0 },
      verifiedUsers: { type: Number, default: 0 },
      activeUsers: { type: Number, default: 0 },
      totalPointsAwarded: { type: Number, default: 0 },
      lastUpdated: { type: Date, default: Date.now }
    }
  },
  
  // User Data
  users: [{
    discordId: { type: String, required: true, unique: true },
    username: { type: String, required: true },
    twitterHandle: { type: String },
    twitterUserId: { type: String },
    verificationCode: { type: String },
    isVerified: { type: Boolean, default: false },
    points: { type: Number, default: 0 },
    totalEngagements: { type: Number, default: 0 },
    lastEngagement: { type: Date },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
  }],
  
  // System Metadata
  metadata: {
    version: { type: String, default: '1.0.0' },
    lastBackup: { type: Date },
    maintenanceMode: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
  }
}, {
  timestamps: true
});

// Indexes for better performance
settingsSchema.index({ 'users.discordId': 1 });
settingsSchema.index({ 'users.twitterHandle': 1 });
settingsSchema.index({ 'metadata.updatedAt': 1 });

// Methods for easy access to settings
settingsSchema.methods.getBotConfig = function() {
  return this.botConfig;
};

settingsSchema.methods.getStatistics = function() {
  return this.statistics;
};

settingsSchema.methods.getUser = function(discordId) {
  return this.users.find(user => user.discordId === discordId);
};

settingsSchema.methods.updateStatistics = function(type, data) {
  if (this.statistics[type]) {
    this.statistics[type] = { ...this.statistics[type], ...data, lastUpdated: new Date() };
  }
};

settingsSchema.methods.updateUser = function(discordId, data) {
  const userIndex = this.users.findIndex(user => user.discordId === discordId);
  if (userIndex !== -1) {
    this.users[userIndex] = { ...this.users[userIndex], ...data, updatedAt: new Date() };
  } else {
    this.users.push({ discordId, ...data, createdAt: new Date(), updatedAt: new Date() });
  }
};

// Static methods for global settings
settingsSchema.statics.getGlobalSettings = async function() {
  let settings = await this.findOne();
  if (!settings) {
    settings = new this();
    await settings.save();
  }
  return settings;
};

settingsSchema.statics.updateBotConfig = async function(config) {
  const settings = await this.getGlobalSettings();
  settings.botConfig = { ...settings.botConfig, ...config };
  settings.metadata.updatedAt = new Date();
  return await settings.save();
};

settingsSchema.statics.updateStatistics = async function(type, data) {
  const settings = await this.getGlobalSettings();
  settings.updateStatistics(type, data);
  return await settings.save();
};

settingsSchema.statics.updateUser = async function(discordId, data) {
  const settings = await this.getGlobalSettings();
  settings.updateUser(discordId, data);
  return await settings.save();
};

settingsSchema.statics.getUser = async function(discordId) {
  const settings = await this.getGlobalSettings();
  return settings.getUser(discordId);
};

settingsSchema.statics.getAllUsers = async function() {
  const settings = await this.getGlobalSettings();
  return settings.users;
};

export default mongoose.model('Settings', settingsSchema); 