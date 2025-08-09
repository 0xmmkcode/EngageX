import express from 'express';
import cors from 'cors';
import botStats from '../utils/botStats.js';
import settingsSync from '../utils/settingsSync.js';
import Logger from '../utils/logger.js';

const router = express.Router();

// Enable CORS for admin dashboard
router.use(cors({
  origin: process.env.ADMIN_DASHBOARD_URL || 'http://localhost:3000',
  credentials: true
}));

// Middleware to get Discord client
let discordClient = null;
export const setDiscordClient = (client) => {
  discordClient = client;
};

// Test route to verify API is working
router.get('/test', (req, res) => {
  Logger.info('[BOT_STATS_API] Test route called');
  res.json({ message: 'Bot stats API is working', timestamp: new Date().toISOString() });
});

// Get engagement data for overview (moved to top)
router.get('/engagement-data', async (req, res) => {
  try {
    Logger.info('[BOT_STATS_API] GET engagement-data request received');
    
    // Get engagement statistics from bot stats
    const engagementData = await botStats.getEngagementData();
    
    Logger.info('[BOT_STATS_API] Engagement data retrieved successfully');
    res.json(engagementData);
  } catch (error) {
    Logger.error('[API] Error getting engagement data:', error);
    res.status(500).json({ error: 'Failed to get engagement data' });
  }
});

// Get recent activity for overview (moved to top)
router.get('/activity', async (req, res) => {
  try {
    Logger.info('[BOT_STATS_API] GET activity request received');
    
    // Get recent activity from bot stats
    const activityData = await botStats.getRecentActivity();
    
    Logger.info('[BOT_STATS_API] Activity data retrieved successfully');
    res.json(activityData);
  } catch (error) {
    Logger.error('[API] Error getting activity data:', error);
    res.status(500).json({ error: 'Failed to get activity data' });
  }
});

// Debug logging for route registration
Logger.info('[BOT_STATS_API] Registering test route');
Logger.info('[BOT_STATS_API] Registering engagement-data route');
Logger.info('[BOT_STATS_API] Registering activity route');

// Get comprehensive bot status
router.get('/status', async (req, res) => {
  try {
    const status = await botStats.getBotStatus(discordClient);
    res.json(status);
  } catch (error) {
    Logger.error('[API] Error getting bot status:', error);
    res.status(500).json({ error: 'Failed to get bot status' });
  }
});

// Get system information
router.get('/system', (req, res) => {
  try {
    const systemInfo = botStats.getSystemInfo();
    res.json(systemInfo);
  } catch (error) {
    Logger.error('[API] Error getting system info:', error);
    res.status(500).json({ error: 'Failed to get system info' });
  }
});

// Get process information
router.get('/process', (req, res) => {
  try {
    const processInfo = botStats.getProcessInfo();
    res.json(processInfo);
  } catch (error) {
    Logger.error('[API] Error getting process info:', error);
    res.status(500).json({ error: 'Failed to get process info' });
  }
});

// Get Discord status
router.get('/discord', (req, res) => {
  try {
    const discordStatus = botStats.getDiscordStatus(discordClient);
    res.json(discordStatus);
  } catch (error) {
    Logger.error('[API] Error getting Discord status:', error);
    res.status(500).json({ error: 'Failed to get Discord status' });
  }
});

// Get Discord statistics with detailed information (proxy to bot process)
router.get('/discord/stats', async (req, res) => {
  try {
    Logger.info('[BOT_STATS_API] Discord stats requested, proxying to bot process');
    
    const INTERNAL_BOT_PORT = process.env.INTERNAL_BOT_PORT || 3002;
    const botUrl = `http://localhost:${INTERNAL_BOT_PORT}/discord/stats`;
    
    const response = await fetch(botUrl);
    
    if (!response.ok) {
      if (response.status === 503) {
        Logger.warn('[BOT_STATS_API] Bot process reports Discord client not ready');
        return res.status(503).json({ error: 'Discord client not ready' });
      }
      throw new Error(`Bot process responded with status: ${response.status}`);
    }
    
    const data = await response.json();
    Logger.info(`[BOT_STATS_API] Discord stats received from bot process - ${data.totalGuilds} guilds, ${data.totalUsers} users`);
    
    res.json(data);
  } catch (error) {
    Logger.error('[BOT_STATS_API] Error getting Discord stats from bot process:', error);
    
    // Return fallback data if bot process is not available
    res.status(503).json({ 
      error: 'Discord client not ready',
      guilds: [],
      totalGuilds: 0,
      totalUsers: 0,
      totalChannels: 0,
      totalRoles: 0,
      timestamp: new Date().toISOString(),
      botUser: null,
      note: 'Bot process not available or Discord client not ready'
    });
  }
});

// Get MongoDB status
router.get('/mongo', async (req, res) => {
  try {
    const mongoStatus = await botStats.getMongoStatus();
    res.json(mongoStatus);
  } catch (error) {
    Logger.error('[API] Error getting MongoDB status:', error);
    res.status(500).json({ error: 'Failed to get MongoDB status' });
  }
});

// Get Redis status
router.get('/redis', async (req, res) => {
  try {
    const redisStatus = await botStats.getRedisStatus();
    res.json(redisStatus);
  } catch (error) {
    Logger.error('[API] Error getting Redis status:', error);
    res.status(500).json({ error: 'Failed to get Redis status' });
  }
});

// Get performance metrics
router.get('/performance', (req, res) => {
  try {
    const performanceMetrics = botStats.getPerformanceMetrics();
    res.json(performanceMetrics);
  } catch (error) {
    Logger.error('[API] Error getting performance metrics:', error);
    res.status(500).json({ error: 'Failed to get performance metrics' });
  }
});

// Get error statistics
router.get('/errors', (req, res) => {
  try {
    const errorStats = botStats.getErrorStats();
    res.json(errorStats);
  } catch (error) {
    Logger.error('[API] Error getting error stats:', error);
    res.status(500).json({ error: 'Failed to get error stats' });
  }
});

// Get uptime
router.get('/uptime', (req, res) => {
  try {
    const uptime = botStats.getUptime();
    res.json(uptime);
  } catch (error) {
    Logger.error('[API] Error getting uptime:', error);
    res.status(500).json({ error: 'Failed to get uptime' });
  }
});

// Record command execution (for internal use)
router.post('/record-command', (req, res) => {
  try {
    const { commandName, executionTime } = req.body;
    botStats.recordCommand(commandName, executionTime);
    res.json({ success: true });
  } catch (error) {
    Logger.error('[API] Error recording command:', error);
    res.status(500).json({ error: 'Failed to record command' });
  }
});

// Record error (for internal use)
router.post('/record-error', (req, res) => {
  try {
    const { error, context } = req.body;
    botStats.recordError(new Error(error), context);
    res.json({ success: true });
  } catch (error) {
    Logger.error('[API] Error recording error:', error);
    res.status(500).json({ error: 'Failed to record error' });
  }
});

// Settings sync endpoints
router.get('/settings', async (req, res) => {
  try {
    if (!settingsSync.isReady()) {
      return res.status(503).json({ error: 'Settings not ready' });
    }
    
    const settings = settingsSync.getAllSettings();
    res.json(settings);
  } catch (error) {
    Logger.error('[API] Error getting settings:', error);
    res.status(500).json({ error: 'Failed to get settings' });
  }
});

router.put('/settings', async (req, res) => {
  try {
    const { path, value } = req.body;
    
    if (!path || value === undefined) {
      return res.status(400).json({ error: 'Path and value are required' });
    }
    
    const success = await settingsSync.updateSetting(path, value);
    
    if (success) {
      res.json({ success: true, message: 'Setting updated' });
    } else {
      res.status(500).json({ error: 'Failed to update setting' });
    }
  } catch (error) {
    Logger.error('[API] Error updating setting:', error);
    res.status(500).json({ error: 'Failed to update setting' });
  }
});

router.put('/settings/discord', async (req, res) => {
  try {
    const discordSettings = req.body;
    const success = await settingsSync.updateDiscordSettings(discordSettings);
    
    if (success) {
      res.json({ success: true, message: 'Discord settings updated' });
    } else {
      res.status(500).json({ error: 'Failed to update Discord settings' });
    }
  } catch (error) {
    Logger.error('[API] Error updating Discord settings:', error);
    res.status(500).json({ error: 'Failed to update Discord settings' });
  }
});

router.put('/settings/twitter', async (req, res) => {
  try {
    const twitterSettings = req.body;
    const success = await settingsSync.updateTwitterSettings(twitterSettings);
    
    if (success) {
      res.json({ success: true, message: 'Twitter settings updated' });
    } else {
      res.status(500).json({ error: 'Failed to update Twitter settings' });
    }
  } catch (error) {
    Logger.error('[API] Error updating Twitter settings:', error);
    res.status(500).json({ error: 'Failed to update Twitter settings' });
  }
});

export default router; 