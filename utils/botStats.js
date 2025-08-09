import os from 'os';
import process from 'process';
import { performance } from 'perf_hooks';
import mongoose from 'mongoose';
import redisHealth from './redisHealth.js';
import Logger from './logger.js';

class BotStats {
  constructor() {
    this.startTime = Date.now();
    this.lastActivity = new Date();
    this.commandExecutions = 0;
    this.errors = [];
    this.performanceMetrics = [];
    this.maxErrors = 100; // Keep last 100 errors
    this.maxPerformanceMetrics = 50; // Keep last 50 performance metrics
  }

  // Get system information
  getSystemInfo() {
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const usedMem = totalMem - freeMem;
    const memUsage = (usedMem / totalMem) * 100;

    return {
      platform: os.platform(),
      arch: os.arch(),
      nodeVersion: process.version,
      uptime: process.uptime(),
      totalMemory: totalMem,
      freeMemory: freeMem,
      usedMemory: usedMem,
      memoryUsage: memUsage,
      cpuUsage: process.cpuUsage(),
      loadAverage: os.loadavg(),
      cpuCount: os.cpus().length
    };
  }

  // Get process information
  getProcessInfo() {
    return {
      pid: process.pid,
      memoryUsage: process.memoryUsage(),
      cpuUsage: process.cpuUsage(),
      uptime: process.uptime(),
      startTime: this.startTime,
      lastActivity: this.lastActivity
    };
  }

  // Get Discord connection status
  getDiscordStatus(client) {
    if (!client) {
      return {
        connected: false,
        status: 'disconnected',
        latency: null,
        guilds: 0,
        users: 0,
        channels: 0
      };
    }

    return {
      connected: client.isReady(),
      status: client.ws?.connection?.status || 'unknown',
      latency: client.ws?.ping || null,
      guilds: client.guilds?.cache?.size || 0,
      users: client.users?.cache?.size || 0,
      channels: client.channels?.cache?.size || 0,
      readyAt: client.readyAt
    };
  }

  // Get MongoDB connection status
  async getMongoStatus() {
    try {
      const state = mongoose.connection.readyState;
      const states = {
        0: 'disconnected',
        1: 'connected',
        2: 'connecting',
        3: 'disconnecting'
      };

      return {
        connected: state === 1,
        status: states[state] || 'unknown',
        readyState: state,
        host: mongoose.connection.host,
        port: mongoose.connection.port,
        name: mongoose.connection.name
      };
    } catch (error) {
      Logger.error('[BOT_STATS] Error getting MongoDB status:', error);
      return {
        connected: false,
        status: 'error',
        error: error.message
      };
    }
  }

  // Get Redis connection status
  async getRedisStatus() {
    try {
      const health = await redisHealth.checkHealth();
      return {
        connected: health.connected,
        status: health.status,
        latency: health.latency,
        lastPing: health.lastPing,
        connectionErrors: health.connectionErrors
      };
    } catch (error) {
      Logger.error('[BOT_STATS] Error getting Redis status:', error);
      return {
        connected: false,
        status: 'error',
        error: error.message
      };
    }
  }

  // Record command execution
  recordCommand(commandName, executionTime) {
    this.commandExecutions++;
    this.lastActivity = new Date();
    
    this.performanceMetrics.push({
      timestamp: new Date(),
      type: 'command',
      name: commandName,
      executionTime,
      memoryUsage: process.memoryUsage()
    });

    // Keep only last N metrics
    if (this.performanceMetrics.length > this.maxPerformanceMetrics) {
      this.performanceMetrics = this.performanceMetrics.slice(-this.maxPerformanceMetrics);
    }
  }

  // Record error
  recordError(error, context = '') {
    this.errors.push({
      timestamp: new Date(),
      message: error.message,
      stack: error.stack,
      context
    });

    // Keep only last N errors
    if (this.errors.length > this.maxErrors) {
      this.errors = this.errors.slice(-this.maxErrors);
    }
  }

  // Get performance metrics
  getPerformanceMetrics() {
    const recentMetrics = this.performanceMetrics.slice(-10);
    const avgExecutionTime = recentMetrics.length > 0 
      ? recentMetrics.reduce((sum, m) => sum + m.executionTime, 0) / recentMetrics.length 
      : 0;

    return {
      totalExecutions: this.commandExecutions,
      recentMetrics,
      averageExecutionTime: avgExecutionTime,
      lastActivity: this.lastActivity
    };
  }

  // Get error statistics
  getErrorStats() {
    const recentErrors = this.errors.slice(-10);
    const errorCounts = {};
    
    recentErrors.forEach(error => {
      const type = error.context || 'unknown';
      errorCounts[type] = (errorCounts[type] || 0) + 1;
    });

    return {
      totalErrors: this.errors.length,
      recentErrors,
      errorCounts,
      lastError: this.errors.length > 0 ? this.errors[this.errors.length - 1] : null
    };
  }

  // Get comprehensive bot status
  async getBotStatus(client) {
    try {
      const [mongoStatus, redisStatus] = await Promise.all([
        this.getMongoStatus(),
        this.getRedisStatus()
      ]);

      const systemInfo = this.getSystemInfo();
      const processInfo = this.getProcessInfo();
      const discordStatus = this.getDiscordStatus(client);
      const performanceMetrics = this.getPerformanceMetrics();
      const errorStats = this.getErrorStats();

      // Calculate overall health
      const healthChecks = [
        discordStatus.connected,
        mongoStatus.connected,
        redisStatus.connected,
        systemInfo.memoryUsage < 90, // Memory usage under 90%
        systemInfo.loadAverage[0] < 5 // Load average under 5
      ];

      const healthyChecks = healthChecks.filter(Boolean).length;
      const overallHealth = (healthyChecks / healthChecks.length) * 100;

      return {
        timestamp: new Date(),
        overallHealth,
        system: systemInfo,
        process: processInfo,
        discord: discordStatus,
        mongo: mongoStatus,
        redis: redisStatus,
        performance: performanceMetrics,
        errors: errorStats
      };
    } catch (error) {
      Logger.error('[BOT_STATS] Error getting bot status:', error);
      return {
        timestamp: new Date(),
        overallHealth: 0,
        error: error.message
      };
    }
  }

  // Get uptime in human readable format
  getUptime() {
    const uptime = Date.now() - this.startTime;
    const days = Math.floor(uptime / (1000 * 60 * 60 * 24));
    const hours = Math.floor((uptime % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((uptime % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((uptime % (1000 * 60)) / 1000);

    return {
      total: uptime,
      formatted: `${days}d ${hours}h ${minutes}m ${seconds}s`,
      days,
      hours,
      minutes,
      seconds,
      startTime: this.startTime
    };
  }

  // Get engagement data for overview page
  async getEngagementData() {
    try {
      // For now, return mock data since we don't have actual engagement tracking
      // In a real implementation, this would query the database for actual engagement metrics
      const today = new Date();
      const engagementData = [];
      
      // Generate mock data for the last 7 days
      for (let i = 6; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        
        engagementData.push({
          date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          engagements: Math.floor(Math.random() * 50) + 10,
          verifications: Math.floor(Math.random() * 20) + 5,
          newUsers: Math.floor(Math.random() * 10) + 1
        });
      }

      // Calculate summary statistics
      const totalEngagements = engagementData.reduce((sum, day) => sum + day.engagements, 0);
      const totalVerifications = engagementData.reduce((sum, day) => sum + day.verifications, 0);
      const totalNewUsers = engagementData.reduce((sum, day) => sum + day.newUsers, 0);
      const averageEngagements = Math.round(totalEngagements / 7);

      return {
        dailyData: engagementData,
        summary: {
          totalEngagements,
          totalVerifications,
          totalNewUsers,
          averageEngagements,
          verifiedUsers: totalVerifications, // Mock verified users count
          cacheHitRate: Math.floor(Math.random() * 20) + 80 // Mock cache hit rate (80-100%)
        }
      };
    } catch (error) {
      Logger.error('[BOT_STATS] Error getting engagement data:', error);
      return {
        dailyData: [],
        summary: {
          totalEngagements: 0,
          totalVerifications: 0,
          totalNewUsers: 0,
          averageEngagements: 0,
          verifiedUsers: 0,
          cacheHitRate: 0
        }
      };
    }
  }

  // Get recent activity for overview page
  async getRecentActivity() {
    try {
      // For now, return mock activity data
      // In a real implementation, this would query the database for actual activity logs
      const activities = [
        {
          id: 1,
          action: 'User verified engagement',
          user: 'user123',
          timestamp: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
          type: 'verification'
        },
        {
          id: 2,
          action: 'New user registered',
          user: 'newuser456',
          timestamp: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
          type: 'registration'
        },
        {
          id: 3,
          action: 'Engagement verified successfully',
          user: 'user789',
          timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
          type: 'verification'
        },
        {
          id: 4,
          action: 'Rate limit exceeded',
          user: 'user101',
          timestamp: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
          type: 'rate_limit'
        },
        {
          id: 5,
          action: 'Cache hit',
          user: 'system',
          timestamp: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
          type: 'cache'
        },
        {
          id: 6,
          action: 'Bot status updated',
          user: 'admin',
          timestamp: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
          type: 'system'
        },
        {
          id: 7,
          action: 'Database connection restored',
          user: 'system',
          timestamp: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
          type: 'system'
        }
      ];

      return activities;
    } catch (error) {
      Logger.error('[BOT_STATS] Error getting recent activity:', error);
      return [];
    }
  }
}

export default new BotStats(); 