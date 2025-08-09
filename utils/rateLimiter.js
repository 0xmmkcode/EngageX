import Redis from 'ioredis';
import Logger from './logger.js';
import settingsManager from './settingsManager.js';

class RateLimiter {
  constructor() {
    this.redis = new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: process.env.REDIS_PORT || 6379,
      password: process.env.REDIS_PASSWORD || 'redis_password',
      retryDelayOnFailover: 1000,
      maxRetriesPerRequest: 5,
      lazyConnect: true,
      retryDelayOnClusterDown: 300,
      enableReadyCheck: true,
      maxLoadingTimeout: 10000,
      connectTimeout: 10000,
      commandTimeout: 5000,
    });

    this.redis.on('error', (error) => {
      Logger.error('[RATE_LIMITER] Redis connection error:', error);
    });

    this.redis.on('connect', () => {
      Logger.info('[RATE_LIMITER] Connected to Redis');
    });

    // Default rate limiting configurations (will be overridden by database settings)
    this.limits = {
      verify: {
        window: 1800, // 30 minutes in seconds
        maxAttempts: 2, // 2 verify attempts per 30 minutes per user
        keyPrefix: 'verify_rate_limit'
      },
      general: {
        window: 60, // 1 minute in seconds
        maxAttempts: 5, // 5 general commands per minute per user
        keyPrefix: 'general_rate_limit'
      },
      api: {
        window: 300, // 5 minutes in seconds
        maxAttempts: 10, // 10 API calls per 5 minutes per user
        keyPrefix: 'api_rate_limit'
      }
    };
  }

  /**
   * Get rate limits from database settings
   * @returns {Promise<Object>} Rate limit configuration
   */
  async getRateLimits() {
    try {
      const rateLimits = await settingsManager.getRateLimits();
      return {
        verify: {
          window: rateLimits.verify.window,
          maxAttempts: rateLimits.verify.maxAttempts,
          waitTimes: rateLimits.verify.waitTimes,
          keyPrefix: 'verify_rate_limit'
        },
        general: {
          window: 60,
          maxAttempts: 5,
          keyPrefix: 'general_rate_limit'
        },
        api: {
          window: 300,
          maxAttempts: 10,
          keyPrefix: 'api_rate_limit'
        }
      };
    } catch (error) {
      Logger.error('[RATE_LIMITER] Error getting rate limits from database:', error);
      return this.limits; // Fallback to default limits
    }
  }

  /**
   * Generate a unique key for rate limiting
   * @param {string} userId - Discord user ID
   * @param {string} action - Action being rate limited
   * @param {string} identifier - Additional identifier (e.g., tweet URL)
   * @returns {string} Redis key
   */
  generateKey(userId, action, identifier = '') {
    const prefix = this.limits[action]?.keyPrefix || 'rate_limit';
    const cleanIdentifier = identifier.replace(/[^a-zA-Z0-9]/g, '_');
    return `${prefix}:${userId}:${cleanIdentifier}`;
  }

  /**
   * Check if user is rate limited for a specific action
   * @param {string} userId - Discord user ID
   * @param {string} action - Action to check
   * @param {string} identifier - Additional identifier
   * @returns {Promise<{limited: boolean, remaining: number, resetTime: number}>}
   */
  async isRateLimited(userId, action, identifier = '') {
    try {
      // Get rate limits from database
      const limits = await this.getRateLimits();
      const config = limits[action];
      
      if (!config) {
        Logger.warn(`[RATE_LIMITER] No rate limit config found for action: ${action}`);
        return { limited: false, remaining: 0, resetTime: 0 };
      }

      const key = this.generateKey(userId, action, identifier);
      const now = Math.floor(Date.now() / 1000);

      Logger.info(`[RATE_LIMITER] Checking rate limit for user ${userId}, action: ${action}, key: ${key}`);

      // Get all attempts with timestamps
      const attemptsWithScores = await this.redis.zrange(key, 0, -1, 'WITHSCORES');
      const currentAttempts = attemptsWithScores.length / 2; // WITHSCORES returns [member1, score1, member2, score2, ...]

      Logger.info(`[RATE_LIMITER] User ${userId} has ${currentAttempts} attempts for ${action}`);

      // Special logic for verify action
      if (action === 'verify') {
        if (currentAttempts === 0) {
          // First attempt - no restrictions
          return {
            limited: false,
            remaining: config.maxAttempts,
            resetTime: now + config.window
          };
        } else if (currentAttempts === 1) {
          // Second attempt - check if wait time has passed since first attempt
          const firstAttemptTime = parseInt(attemptsWithScores[1]); // Score of first attempt
          const timeSinceFirstAttempt = now - firstAttemptTime;
          const waitTime = config.waitTimes.secondAttempt; // Get from database settings

          if (timeSinceFirstAttempt < waitTime) {
            // Need to wait more time
            const remainingTime = waitTime - timeSinceFirstAttempt;
            const resetTime = firstAttemptTime + waitTime;
            
            Logger.warn(`[RATE_LIMITER] User ${userId} needs to wait ${remainingTime} seconds before second attempt`);
            
            return {
              limited: true,
              remaining: 0,
              resetTime: resetTime,
              retryAfter: remainingTime
            };
          } else {
            // Can proceed with second attempt
            return {
              limited: false,
              remaining: 1,
              resetTime: now + config.window
            };
          }
        } else if (currentAttempts >= 2) {
          // After second attempt - check if final wait time has passed since first attempt
          const firstAttemptTime = parseInt(attemptsWithScores[1]); // Score of first attempt
          const timeSinceFirstAttempt = now - firstAttemptTime;
          const finalWaitTime = config.waitTimes.thirdAttempt; // Get from database settings

          if (timeSinceFirstAttempt < finalWaitTime) {
            // Need to wait more time
            const remainingTime = finalWaitTime - timeSinceFirstAttempt;
            const resetTime = firstAttemptTime + finalWaitTime;
            
            Logger.warn(`[RATE_LIMITER] User ${userId} is rate limited for ${action}. Reset at: ${new Date(resetTime * 1000)}, retry after: ${remainingTime} seconds`);
            
            return {
              limited: true,
              remaining: 0,
              resetTime: resetTime,
              retryAfter: remainingTime
            };
          } else {
            // Reset after final wait time - can start fresh
            await this.redis.del(key);
            return {
              limited: false,
              remaining: config.maxAttempts,
              resetTime: now + config.window
            };
          }
        }
      }

      // Default logic for other actions
      const windowStart = now - config.window;
      const attemptsInWindow = await this.redis.zrangebyscore(key, windowStart, '+inf');
      const attemptsInCurrentWindow = attemptsInWindow.length;

      if (attemptsInCurrentWindow >= config.maxAttempts) {
        // Get the oldest attempt to calculate reset time
        const oldestAttempts = await this.redis.zrange(key, 0, 0, 'WITHSCORES');
        let resetTime;
        
        if (oldestAttempts.length >= 2) {
          const oldestScore = parseInt(oldestAttempts[1]);
          resetTime = oldestScore + config.window;
        } else {
          resetTime = now + config.window;
        }
        
        const retryAfter = Math.max(0, resetTime - now);
        
        Logger.warn(`[RATE_LIMITER] User ${userId} is rate limited for ${action}. Reset at: ${new Date(resetTime * 1000)}, retry after: ${retryAfter} seconds`);
        
        return {
          limited: true,
          remaining: 0,
          resetTime: resetTime,
          retryAfter: retryAfter
        };
      }

      return {
        limited: false,
        remaining: config.maxAttempts - attemptsInCurrentWindow,
        resetTime: now + config.window
      };

    } catch (error) {
      Logger.error(`[RATE_LIMITER] Error checking rate limit for user ${userId}:`, error);
      // Fail open - allow the request if Redis is down
      return { limited: false, remaining: 1, resetTime: 0 };
    }
  }

  /**
   * Record an attempt for rate limiting
   * @param {string} userId - Discord user ID
   * @param {string} action - Action being recorded
   * @param {string} identifier - Additional identifier
   * @returns {Promise<void>}
   */
  async recordAttempt(userId, action, identifier = '') {
    try {
      const key = this.generateKey(userId, action, identifier);
      const now = Math.floor(Date.now() / 1000);
      const config = this.limits[action];

      if (!config) {
        Logger.warn(`[RATE_LIMITER] No rate limit config found for action: ${action}`);
        return;
      }

      // Add the attempt with current timestamp
      await this.redis.zadd(key, now, `${now}_${Math.random()}`);
      
      // Set expiration to clean up old data
      await this.redis.expire(key, config.window * 2);

      Logger.info(`[RATE_LIMITER] Recorded attempt for user ${userId}, action: ${action}, key: ${key}`);

    } catch (error) {
      Logger.error(`[RATE_LIMITER] Error recording attempt for user ${userId}:`, error);
    }
  }

  /**
   * Check if user has already verified a specific tweet
   * @param {string} userId - Discord user ID
   * @param {string} tweetUrl - Tweet URL
   * @returns {Promise<boolean>}
   */
  async hasVerifiedTweet(userId, tweetUrl) {
    try {
      const key = `verified_tweets:${userId}`;
      const hasVerified = await this.redis.sismember(key, tweetUrl);
      
      Logger.info(`[RATE_LIMITER] User ${userId} has verified tweet ${tweetUrl}: ${hasVerified}`);
      
      return hasVerified;
    } catch (error) {
      Logger.error(`[RATE_LIMITER] Error checking verified tweets for user ${userId}:`, error);
      return false;
    }
  }

  /**
   * Mark a tweet as verified by a user
   * @param {string} userId - Discord user ID
   * @param {string} tweetUrl - Tweet URL
   * @returns {Promise<void>}
   */
  async markTweetVerified(userId, tweetUrl) {
    try {
      const key = `verified_tweets:${userId}`;
      await this.redis.sadd(key, tweetUrl);
      
      // Set expiration for verified tweets (30 days)
      await this.redis.expire(key, 30 * 24 * 3600);
      
      Logger.info(`[RATE_LIMITER] Marked tweet ${tweetUrl} as verified by user ${userId}`);
    } catch (error) {
      Logger.error(`[RATE_LIMITER] Error marking tweet as verified for user ${userId}:`, error);
    }
  }

  /**
   * Get rate limit info for a user
   * @param {string} userId - Discord user ID
   * @param {string} action - Action to check
   * @param {string} identifier - Additional identifier
   * @returns {Promise<{limited: boolean, remaining: number, resetTime: number, retryAfter?: number}>}
   */
  async getRateLimitInfo(userId, action, identifier = '') {
    return await this.isRateLimited(userId, action, identifier);
  }

  /**
   * Reset rate limits for a user (admin function)
   * @param {string} userId - Discord user ID
   * @param {string} action - Action to reset
   * @returns {Promise<boolean>}
   */
  async resetRateLimit(userId, action) {
    try {
      const key = this.generateKey(userId, action);
      await this.redis.del(key);
      
      Logger.info(`[RATE_LIMITER] Reset rate limit for user ${userId}, action: ${action}`);
      return true;
    } catch (error) {
      Logger.error(`[RATE_LIMITER] Error resetting rate limit for user ${userId}:`, error);
      return false;
    }
  }

  /**
   * Get all rate limit keys for a user (admin function)
   * @param {string} userId - Discord user ID
   * @returns {Promise<string[]>}
   */
  async getUserRateLimitKeys(userId) {
    try {
      const pattern = `*:${userId}:*`;
      const keys = await this.redis.keys(pattern);
      return keys;
    } catch (error) {
      Logger.error(`[RATE_LIMITER] Error getting rate limit keys for user ${userId}:`, error);
      return [];
    }
  }

  /**
   * Close Redis connection
   */
  async close() {
    try {
      await this.redis.quit();
      Logger.info('[RATE_LIMITER] Redis connection closed');
    } catch (error) {
      Logger.error('[RATE_LIMITER] Error closing Redis connection:', error);
    }
  }
}

// Create singleton instance
const rateLimiter = new RateLimiter();

export default rateLimiter; 