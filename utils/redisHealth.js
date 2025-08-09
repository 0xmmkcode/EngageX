import Redis from 'ioredis';
import Logger from './logger.js';

class RedisHealth {
  constructor() {
    this.redis = new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: process.env.REDIS_PORT || 6379,
      password: process.env.REDIS_PASSWORD || 'redis_password',
      retryDelayOnFailover: 100,
      maxRetriesPerRequest: 3,
      lazyConnect: true,
      retryDelayOnClusterDown: 300,
      enableReadyCheck: true,
      maxLoadingTimeout: 10000,
      connectTimeout: 10000,
      commandTimeout: 5000,
      retryDelayOnFailover: 1000,
      maxRetriesPerRequest: 5,
    });

    this.isConnected = false;
    this.lastPing = null;
    this.connectionErrors = 0;

    this.setupEventListeners();
  }

  setupEventListeners() {
    this.redis.on('connect', () => {
      Logger.info('[REDIS_HEALTH] Connected to Redis');
      this.isConnected = true;
      this.connectionErrors = 0;
    });

    this.redis.on('ready', () => {
      Logger.info('[REDIS_HEALTH] Redis is ready');
      this.isConnected = true;
    });

    this.redis.on('error', (error) => {
      Logger.error('[REDIS_HEALTH] Redis connection error:', error);
      this.isConnected = false;
      this.connectionErrors++;
    });

    this.redis.on('close', () => {
      Logger.warn('[REDIS_HEALTH] Redis connection closed');
      this.isConnected = false;
    });

    this.redis.on('reconnecting', () => {
      Logger.info('[REDIS_HEALTH] Redis reconnecting...');
    });
  }

  async checkHealth() {
    try {
      const startTime = Date.now();
      const pong = await this.redis.ping();
      const latency = Date.now() - startTime;
      
      this.lastPing = {
        timestamp: new Date(),
        latency,
        response: pong
      };

      Logger.info(`[REDIS_HEALTH] Ping successful - Latency: ${latency}ms`);
      
      return {
        status: 'healthy',
        connected: this.isConnected,
        latency,
        lastPing: this.lastPing,
        connectionErrors: this.connectionErrors
      };
    } catch (error) {
      Logger.error('[REDIS_HEALTH] Health check failed:', error);
      return {
        status: 'unhealthy',
        connected: false,
        error: error.message,
        connectionErrors: this.connectionErrors
      };
    }
  }

  async getStats() {
    try {
      const info = await this.redis.info();
      const memory = await this.redis.memory('USAGE');
      const dbsize = await this.redis.dbsize();
      
      return {
        info: info.split('\r\n').reduce((acc, line) => {
          const [key, value] = line.split(':');
          if (key && value) acc[key] = value;
          return acc;
        }, {}),
        memory: parseInt(memory),
        dbsize,
        connected: this.isConnected,
        lastPing: this.lastPing
      };
    } catch (error) {
      Logger.error('[REDIS_HEALTH] Failed to get Redis stats:', error);
      return {
        error: error.message,
        connected: this.isConnected
      };
    }
  }

  async getRateLimitStats() {
    try {
      const keys = await this.redis.keys('*rate_limit*');
      const verifiedTweets = await this.redis.keys('verified_tweets:*');
      
      const stats = {
        totalRateLimitKeys: keys.length,
        totalVerifiedTweets: verifiedTweets.length,
        rateLimitKeysByType: {},
        verifiedTweetsByUser: {}
      };

      // Count keys by type
      for (const key of keys) {
        const parts = key.split(':');
        const type = parts[0];
        stats.rateLimitKeysByType[type] = (stats.rateLimitKeysByType[type] || 0) + 1;
      }

      // Count verified tweets by user
      for (const key of verifiedTweets) {
        const userId = key.split(':')[1];
        stats.verifiedTweetsByUser[userId] = await this.redis.scard(key);
      }

      return stats;
    } catch (error) {
      Logger.error('[REDIS_HEALTH] Failed to get rate limit stats:', error);
      return { error: error.message };
    }
  }

  async close() {
    try {
      await this.redis.quit();
      Logger.info('[REDIS_HEALTH] Redis health checker closed');
    } catch (error) {
      Logger.error('[REDIS_HEALTH] Error closing Redis health checker:', error);
    }
  }
}

// Create singleton instance
const redisHealth = new RedisHealth();

export default redisHealth; 