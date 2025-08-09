import Redis from 'ioredis';
import Logger from './logger.js';

// Redis connection
const redis = new Redis({
  host: process.env.REDIS_HOST || 'redis',
  port: process.env.REDIS_PORT || 6379,
  password: process.env.REDIS_PASSWORD || 'redis_password',
  retryDelayOnFailover: 100,
  maxRetriesPerRequest: 3,
});

/**
 * Engagement Cache Manager
 * 
 * This module provides caching functionality for Twitter engagement data to:
 * - Reduce API costs by avoiding redundant calls
 * - Improve response times for engagement checks
 * - Cache engagement data with configurable TTL
 * 
 * Cache Structure:
 * - Key: engagement:{tweetId}:{engagementType}
 * - Value: JSON string of engagement data
 * - TTL: Configurable per engagement type
 * 
 * Supported Engagement Types:
 * - likes: Cached favoriters list
 * - retweets: Cached retweeters list  
 * - comments: Cached replies list
 */

// Cache configuration
const CACHE_CONFIG = {
  likes: {
    ttl: 300, // 5 minutes - likes change frequently
    keyPrefix: 'engagement:likes:'
  },
  comments: {
    ttl: 900, // 15 minutes - comments change less frequently
    keyPrefix: 'engagement:comments:'
  }
};

/**
 * Generate cache key for engagement data
 * @param {string} tweetId - The tweet ID
 * @param {string} engagementType - Type of engagement (likes, retweets, comments)
 * @returns {string} Cache key
 */
function generateCacheKey(tweetId, engagementType) {
  const config = CACHE_CONFIG[engagementType];
  if (!config) {
    throw new Error(`Invalid engagement type: ${engagementType}`);
  }
  return `${config.keyPrefix}${tweetId}`;
}

/**
 * Get cached engagement data
 * @param {string} tweetId - The tweet ID
 * @param {string} engagementType - Type of engagement (likes, retweets, comments)
 * @returns {Promise<Object|null>} Cached data or null if not found
 */
async function getCachedEngagement(tweetId, engagementType) {
  try {
    const key = generateCacheKey(tweetId, engagementType);
    const cachedData = await redis.get(key);
    
    if (cachedData) {
      const parsed = JSON.parse(cachedData);
      Logger.info(`[CACHE] Hit for ${engagementType} on tweet ${tweetId}`);
      return parsed;
    }
    
    Logger.info(`[CACHE] Miss for ${engagementType} on tweet ${tweetId}`);
    return null;
  } catch (error) {
    Logger.error(`[CACHE] Error getting cached ${engagementType} for tweet ${tweetId}:`, error);
    return null;
  }
}

/**
 * Set engagement data in cache
 * @param {string} tweetId - The tweet ID
 * @param {string} engagementType - Type of engagement (likes, retweets, comments)
 * @param {Object} data - Engagement data to cache
 * @returns {Promise<void>}
 */
async function setCachedEngagement(tweetId, engagementType, data) {
  try {
    const key = generateCacheKey(tweetId, engagementType);
    const config = CACHE_CONFIG[engagementType];
    const ttl = config.ttl;
    
    await redis.setex(key, ttl, JSON.stringify(data));
    Logger.info(`[CACHE] Set ${engagementType} for tweet ${tweetId} with TTL ${ttl}s`);
  } catch (error) {
    Logger.error(`[CACHE] Error setting cached ${engagementType} for tweet ${tweetId}:`, error);
  }
}

/**
 * Check if user is in cached engagement data
 * @param {string} username - Twitter username to check
 * @param {string} tweetId - Tweet ID
 * @param {string} engagementType - Type of engagement (likes, retweets, comments)
 * @returns {Promise<boolean>} True if user found in cached data
 */
async function checkUserInCachedEngagement(username, tweetId, engagementType) {
  try {
    const cachedData = await getCachedEngagement(tweetId, engagementType);
    
    if (!cachedData) {
      return false;
    }
    
    let userFound = false;
    
    switch (engagementType) {
      case 'likes':
        // Check in favoriters array
        userFound = cachedData.favoriters && Array.isArray(cachedData.favoriters) &&
          cachedData.favoriters.some(user => 
            user.username && user.username.toLowerCase() === username.toLowerCase()
          );
        break;
        
      case 'comments':
        // Check in replies array
        userFound = cachedData.replies && Array.isArray(cachedData.replies) &&
          cachedData.replies.some(reply => 
            reply.user && reply.user.username && 
            reply.user.username.toLowerCase() === username.toLowerCase()
          );
        break;
        
      default:
        Logger.warn(`[CACHE] Unknown engagement type: ${engagementType}`);
        return false;
    }
    
    Logger.info(`[CACHE] User ${username} ${engagementType} check result: ${userFound ? 'FOUND' : 'NOT FOUND'}`);
    return userFound;
    
  } catch (error) {
    Logger.error(`[CACHE] Error checking user ${username} in cached ${engagementType}:`, error);
    return false;
  }
}

/**
 * Invalidate cache for a specific tweet and engagement type
 * @param {string} tweetId - The tweet ID
 * @param {string} engagementType - Type of engagement (likes, retweets, comments)
 * @returns {Promise<void>}
 */
async function invalidateEngagementCache(tweetId, engagementType) {
  try {
    const key = generateCacheKey(tweetId, engagementType);
    await redis.del(key);
    Logger.info(`[CACHE] Invalidated ${engagementType} cache for tweet ${tweetId}`);
  } catch (error) {
    Logger.error(`[CACHE] Error invalidating ${engagementType} cache for tweet ${tweetId}:`, error);
  }
}

/**
 * Get cache statistics
 * @returns {Promise<Object>} Cache statistics
 */
async function getCacheStats() {
  try {
    const stats = {};
    
    for (const [type, config] of Object.entries(CACHE_CONFIG)) {
      const pattern = `${config.keyPrefix}*`;
      const keys = await redis.keys(pattern);
      stats[type] = {
        cachedTweets: keys.length,
        ttl: config.ttl
      };
    }
    
    return stats;
  } catch (error) {
    Logger.error(`[CACHE] Error getting cache stats:`, error);
    return {};
  }
}

/**
 * Clear all engagement cache
 * @returns {Promise<void>}
 */
async function clearAllEngagementCache() {
  try {
    for (const [type, config] of Object.entries(CACHE_CONFIG)) {
      const pattern = `${config.keyPrefix}*`;
      const keys = await redis.keys(pattern);
      if (keys.length > 0) {
        await redis.del(...keys);
        Logger.info(`[CACHE] Cleared ${keys.length} ${type} cache entries`);
      }
    }
  } catch (error) {
    Logger.error(`[CACHE] Error clearing all engagement cache:`, error);
  }
}

export {
  getCachedEngagement,
  setCachedEngagement,
  checkUserInCachedEngagement,
  invalidateEngagementCache,
  getCacheStats,
  clearAllEngagementCache,
  CACHE_CONFIG
}; 