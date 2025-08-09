import Settings from '../models/settings.js';
import Logger from './logger.js';

/**
 * Settings Manager
 * Provides easy access to all bot settings, statistics, and user data
 */
class SettingsManager {
  constructor() {
    this.cache = new Map();
    this.cacheTimeout = 30000; // 30 seconds cache
  }

  /**
   * Get bot configuration
   * @returns {Promise<Object>} Bot configuration
   */
  async getBotConfig() {
    try {
      const settings = await Settings.getGlobalSettings();
      return settings.getBotConfig();
    } catch (error) {
      Logger.error('[SETTINGS] Error getting bot config:', error);
      return this.getDefaultConfig();
    }
  }

  /**
   * Update bot configuration
   * @param {Object} config - New configuration
   * @returns {Promise<Object>} Updated settings
   */
  async updateBotConfig(config) {
    try {
      Logger.info('[SETTINGS] Updating bot config:', config);
      const settings = await Settings.updateBotConfig(config);
      this.clearCache();
      return settings.getBotConfig();
    } catch (error) {
      Logger.error('[SETTINGS] Error updating bot config:', error);
      throw error;
    }
  }

  /**
   * Get all statistics
   * @returns {Promise<Object>} All statistics
   */
  async getStatistics() {
    try {
      const settings = await Settings.getGlobalSettings();
      return settings.getStatistics();
    } catch (error) {
      Logger.error('[SETTINGS] Error getting statistics:', error);
      return this.getDefaultStatistics();
    }
  }

  /**
   * Update specific statistics
   * @param {string} type - Statistics type (cache, api, engagement, users)
   * @param {Object} data - Statistics data
   * @returns {Promise<Object>} Updated statistics
   */
  async updateStatistics(type, data) {
    try {
      Logger.info(`[SETTINGS] Updating ${type} statistics:`, data);
      const settings = await Settings.updateStatistics(type, data);
      this.clearCache();
      return settings.getStatistics()[type];
    } catch (error) {
      Logger.error(`[SETTINGS] Error updating ${type} statistics:`, error);
      throw error;
    }
  }

  /**
   * Get user by Discord ID
   * @param {string} discordId - Discord user ID
   * @returns {Promise<Object|null>} User data
   */
  async getUser(discordId) {
    try {
      return await Settings.getUser(discordId);
    } catch (error) {
      Logger.error(`[SETTINGS] Error getting user ${discordId}:`, error);
      return null;
    }
  }

  /**
   * Update user data
   * @param {string} discordId - Discord user ID
   * @param {Object} data - User data to update
   * @returns {Promise<Object>} Updated user data
   */
  async updateUser(discordId, data) {
    try {
      Logger.info(`[SETTINGS] Updating user ${discordId}:`, data);
      const settings = await Settings.updateUser(discordId, data);
      this.clearCache();
      return settings.getUser(discordId);
    } catch (error) {
      Logger.error(`[SETTINGS] Error updating user ${discordId}:`, error);
      throw error;
    }
  }

  /**
   * Get all users
   * @returns {Promise<Array>} All users
   */
  async getAllUsers() {
    try {
      return await Settings.getAllUsers();
    } catch (error) {
      Logger.error('[SETTINGS] Error getting all users:', error);
      return [];
    }
  }

  /**
   * Add points to user
   * @param {string} discordId - Discord user ID
   * @param {number} points - Points to add
   * @returns {Promise<Object>} Updated user data
   */
  async addUserPoints(discordId, points) {
    try {
      const user = await this.getUser(discordId);
      if (!user) {
        throw new Error(`User ${discordId} not found`);
      }
      
      const newPoints = (user.points || 0) + points;
      const newTotalEngagements = (user.totalEngagements || 0) + 1;
      
      return await this.updateUser(discordId, {
        points: newPoints,
        totalEngagements: newTotalEngagements,
        lastEngagement: new Date()
      });
    } catch (error) {
      Logger.error(`[SETTINGS] Error adding points to user ${discordId}:`, error);
      throw error;
    }
  }

  /**
   * Get rate limit configuration
   * @returns {Promise<Object>} Rate limit settings
   */
  async getRateLimits() {
    const config = await this.getBotConfig();
    return config.rateLimits;
  }

  /**
   * Get cache configuration
   * @returns {Promise<Object>} Cache settings
   */
  async getCacheConfig() {
    const config = await this.getBotConfig();
    return config.cache;
  }

  /**
   * Get engagement configuration
   * @returns {Promise<Object>} Engagement settings
   */
  async getEngagementConfig() {
    const config = await this.getBotConfig();
    return config.engagement;
  }

  /**
   * Get Discord configuration
   * @returns {Promise<Object>} Discord settings
   */
  async getDiscordConfig() {
    const config = await this.getBotConfig();
    return config.discord;
  }

  /**
   * Get Twitter API configuration
   * @returns {Promise<Object>} Twitter API settings
   */
  async getTwitterConfig() {
    const config = await this.getBotConfig();
    return config.twitter;
  }

  /**
   * Update cache statistics
   * @param {boolean} isHit - Whether it was a cache hit
   * @returns {Promise<void>}
   */
  async updateCacheStats(isHit) {
    try {
      const stats = await this.getStatistics();
      const cacheStats = stats.cache;
      
      cacheStats.totalRequests++;
      if (isHit) {
        cacheStats.hits++;
      } else {
        cacheStats.misses++;
      }
      
      cacheStats.hitRate = (cacheStats.hits / cacheStats.totalRequests) * 100;
      
      await this.updateStatistics('cache', cacheStats);
    } catch (error) {
      Logger.error('[SETTINGS] Error updating cache stats:', error);
    }
  }

  /**
   * Update API statistics
   * @param {boolean} isSuccess - Whether API call was successful
   * @param {number} responseTime - Response time in milliseconds
   * @returns {Promise<void>}
   */
  async updateApiStats(isSuccess, responseTime = 0) {
    try {
      const stats = await this.getStatistics();
      const apiStats = stats.api;
      
      apiStats.totalCalls++;
      if (isSuccess) {
        apiStats.successfulCalls++;
      } else {
        apiStats.failedCalls++;
      }
      
      // Update average response time
      const totalTime = (apiStats.averageResponseTime * (apiStats.successfulCalls - 1)) + responseTime;
      apiStats.averageResponseTime = totalTime / apiStats.successfulCalls;
      
      await this.updateStatistics('api', apiStats);
    } catch (error) {
      Logger.error('[SETTINGS] Error updating API stats:', error);
    }
  }

  /**
   * Update engagement statistics
   * @param {boolean} isSuccess - Whether verification was successful
   * @param {string} engagementType - Type of engagement (likes, comments)
   * @returns {Promise<void>}
   */
  async updateEngagementStats(isSuccess, engagementType = null) {
    try {
      const stats = await this.getStatistics();
      const engagementStats = stats.engagement;
      
      engagementStats.totalEngagements++;
      if (isSuccess) {
        engagementStats.successfulVerifications++;
        if (engagementType) {
          engagementStats[`${engagementType}Verified`]++;
        }
      } else {
        engagementStats.failedVerifications++;
      }
      
      await this.updateStatistics('engagement', engagementStats);
    } catch (error) {
      Logger.error('[SETTINGS] Error updating engagement stats:', error);
    }
  }

  /**
   * Update user statistics
   * @returns {Promise<void>}
   */
  async updateUserStats() {
    try {
      const users = await this.getAllUsers();
      const stats = await this.getStatistics();
      const userStats = stats.users;
      
      userStats.totalUsers = users.length;
      userStats.verifiedUsers = users.filter(u => u.isVerified).length;
      userStats.activeUsers = users.filter(u => u.lastEngagement && 
        (new Date() - new Date(u.lastEngagement)) < 7 * 24 * 60 * 60 * 1000).length;
      userStats.totalPointsAwarded = users.reduce((sum, u) => sum + (u.points || 0), 0);
      
      await this.updateStatistics('users', userStats);
    } catch (error) {
      Logger.error('[SETTINGS] Error updating user stats:', error);
    }
  }

  /**
   * Clear cache
   */
  clearCache() {
    this.cache.clear();
  }

  /**
   * Get default configuration
   * @returns {Object} Default configuration
   */
  getDefaultConfig() {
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
          comments: true
        },
        verificationRequired: true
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
        engagementChannelId: '1402992235603034133',
        responseChannelId: '',
        adminRoleId: '',
        embedColor: '#0099ff',
        embedFooter: 'Engagement Bot'
      },
      twitter: {
        rapidApiKey: '850e72f045msh60733e803e4d255p1e728ejsn14467f5228c1',
        rapidApiHost: 'twitter154.p.rapidapi.com',
        maxRetries: 3,
        timeout: 10000
      }
    };
  }

  /**
   * Get default statistics
   * @returns {Object} Default statistics
   */
  getDefaultStatistics() {
    return {
      cache: {
        hits: 0,
        misses: 0,
        totalRequests: 0,
        hitRate: 0,
        lastUpdated: new Date()
      },
      api: {
        totalCalls: 0,
        successfulCalls: 0,
        failedCalls: 0,
        averageResponseTime: 0,
        lastUpdated: new Date()
      },
      engagement: {
        totalEngagements: 0,
        successfulVerifications: 0,
        failedVerifications: 0,
        likesVerified: 0,
        commentsVerified: 0,
        lastUpdated: new Date()
      },
      users: {
        totalUsers: 0,
        verifiedUsers: 0,
        activeUsers: 0,
        totalPointsAwarded: 0,
        lastUpdated: new Date()
      }
    };
  }
}

// Create singleton instance
const settingsManager = new SettingsManager();
export default settingsManager; 