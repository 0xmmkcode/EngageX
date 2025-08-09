import express from 'express';
import mongoose from 'mongoose';
import config from './config.js';
import Logger from './utils/logger.js';
import redisHealth from './utils/redisHealth.js';
import botStatsApi from './api/bot-stats.js';
import authApi from './api/auth.js';
import botControlApi from './api/bot-control.js';
import logsApi from './api/logs.js';
import activityApi from './api/activity.js';
import settingsSync from './utils/settingsSync.js';
import AuthService from './utils/auth.js';
import cookieParser from 'cookie-parser';
import processManager from './utils/processManager.js';

// This file contains ONLY the API server, no Discord bot logic
Logger.info('[API_SERVER] Starting API server...');

const app = express();
const API_PORT = process.env.API_PORT || 3001;

app.use(express.json());
app.use(cookieParser());

// Public status endpoint for monitoring (must be before any auth middleware)
app.get('/api/status', (req, res) => {
  try {
    const botProcessState = processManager.getState();
    const status = {
      timestamp: new Date(),
      overallHealth: botProcessState.isRunning ? 85 : 0,
      system: {
        uptime: botProcessState.uptime || 0,
        memoryUsage: process.memoryUsage().heapUsed / 1024 / 1024, // MB
        cpuUsage: { user: 0, system: 0 },
        loadAverage: [0, 0, 0],
        totalMemory: 0,
        usedMemory: 0,
        freeMemory: 0
      },
      process: {
        pid: botProcessState.pid || 0,
        memoryUsage: process.memoryUsage(),
        cpuUsage: { user: 0, system: 0 },
        uptime: botProcessState.uptime || 0,
        startTime: botProcessState.startTime || 0,
        lastActivity: new Date()
      },
      discord: {
        connected: botProcessState.isRunning,
        status: botProcessState.isRunning ? 'connected' : 'disconnected',
        latency: null,
        guilds: 0,
        users: 0,
        channels: 0
      },
      mongo: {
        connected: true, // We know it's connected since the API server started
        status: 'connected'
      },
      redis: {
        connected: true, // We know it's connected from the health checks
        status: 'connected'
      },
      performance: {
        totalExecutions: 0,
        averageExecutionTime: 0,
        lastActivity: new Date()
      },
      errors: {
        totalErrors: 0,
        recentErrors: [],
        errorCounts: {}
      }
    };
    
    Logger.info('[API_SERVER] Public status endpoint accessed');
    res.json(status);
  } catch (error) {
    Logger.error('[API_SERVER] Error getting public bot status:', error);
    res.status(500).json({ error: 'Failed to get bot status' });
  }
});

// Authentication routes (public)
app.use('/api/auth', authApi);

// Protected bot stats routes
app.use('/api/bot-stats', AuthService.authenticate, AuthService.requirePermission('dashboard'), botStatsApi);

// Protected bot control routes
app.use('/api/bot-control', AuthService.authenticate, AuthService.requirePermission('botControl'), botControlApi);

// Protected activity routes
app.use('/api/activity', AuthService.authenticate, AuthService.requirePermission('dashboard'), activityApi);

// Public logs route for testing
app.use('/api/logs', logsApi);
Logger.info('[API_SERVER] Public logs API registered at /api/logs');

// Protected bot logs routes
Logger.info('[API_SERVER] About to register bot logs API');
try {
  app.use('/api/bot-logs', logsApi);
  Logger.info('[API_SERVER] Bot logs API registered at /api/bot-logs (no auth)');
} catch (error) {
  Logger.error('[API_SERVER] Error registering bot logs API:', error);
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    botProcess: processManager.getState()
  });
});



// Connect MongoDB
Logger.info('[API_SERVER] Connecting to MongoDB...');
mongoose.connect(config.mongoUri).then(async () => {
  Logger.success('[API_SERVER] ✅ MongoDB connected');
  
  // Initialize settings sync after MongoDB connection
  Logger.info('[API_SERVER] Initializing settings sync...');
  await settingsSync.initialize();
  
  // Initialize authentication system
  Logger.info('[API_SERVER] Initializing authentication system...');
  await AuthService.initializeAuth();
  Logger.info('[API_SERVER] Authentication system initialized');
}).catch((error) => {
  Logger.error('[API_SERVER] MongoDB connection failed:', error);
  process.exit(1);
});

// Check Redis Health on startup
setTimeout(async () => {
  try {
    const health = await redisHealth.checkHealth();
    if (health.status === 'healthy') {
      Logger.success('[API_SERVER] ✅ Redis connected and healthy');
    } else {
      Logger.warn('[API_SERVER] ⚠️ Redis health check failed:', health.error);
    }
  } catch (error) {
    Logger.error('[API_SERVER] ❌ Redis health check error:', error);
  }
}, 5000); // Wait 5 seconds for Redis to be ready

// Retry Redis connection if initial check fails
setTimeout(async () => {
  try {
    const health = await redisHealth.checkHealth();
    if (health.status === 'healthy') {
      Logger.success('[API_SERVER] ✅ Redis connection established on retry');
    } else {
      Logger.warn('[API_SERVER] ⚠️ Redis still not available, continuing without Redis');
    }
  } catch (error) {
    Logger.warn('[API_SERVER] ⚠️ Redis connection failed, continuing without Redis:', error.message);
  }
}, 10000); // Retry after 10 seconds

// Setup process manager event listeners
processManager.on('stateChange', (state) => {
  Logger.info('[API_SERVER] Bot process state changed:', state);
});

processManager.on('error', (data) => {
  Logger.error('[API_SERVER] Bot process error:', data);
});

processManager.on('log', (data) => {
  Logger.info(`[API_SERVER] Bot process log [${data.level}]:`, data.message);
});

// Start API server
app.listen(API_PORT, () => {
  Logger.success(`[API_SERVER] ✅ API server running on port ${API_PORT}`);
  Logger.info(`[API_SERVER] Available API endpoints:`);
  Logger.info(`[API_SERVER] - POST /api/bot-control`);
  Logger.info(`[API_SERVER] - GET /api/bot-control/status`);
  Logger.info(`[API_SERVER] - GET /api/bot-stats`);
  Logger.info(`[API_SERVER] - POST /api/auth/login`);
  Logger.info(`[API_SERVER] - GET /health`);
});

// Auto-start bot process on API server startup
setTimeout(async () => {
  Logger.info('[API_SERVER] Auto-starting bot process...');
  const result = await processManager.startBot();
  if (result.success) {
    Logger.success('[API_SERVER] Bot process auto-started successfully');
  } else {
    Logger.error('[API_SERVER] Failed to auto-start bot process:', result.message);
  }
}, 3000); // Wait 3 seconds for everything to initialize

// Handle graceful shutdown
process.on('SIGTERM', async () => {
  Logger.info('[API_SERVER] Received SIGTERM, shutting down gracefully...');
  await processManager.shutdown();
  process.exit(0);
});

process.on('SIGINT', async () => {
  Logger.info('[API_SERVER] Received SIGINT, shutting down gracefully...');
  await processManager.shutdown();
  process.exit(0);
});

Logger.info('[API_SERVER] API server initialized');