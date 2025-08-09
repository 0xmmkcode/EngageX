import express from 'express';
import AuthService from '../utils/auth.js';
import Logger from '../utils/logger.js';
import { exec } from 'child_process';
import { promisify } from 'util';

const router = express.Router();
const execAsync = promisify(exec);

// Bot control state
let botState = {
  status: 'running', // running, stopped, paused
  lastAction: null,
  lastActionTime: null,
  uptime: Date.now()
};

// Global bot control flag
let botEnabled = true;

// Global reference to Discord client (will be set from index.js)
let discordClient = null;

// Function to set Discord client reference
export function setDiscordClient(client) {
  discordClient = client;
  Logger.info('[BOT_CONTROL] Discord client reference set successfully');
}

// Function to check if bot is enabled
export function isBotEnabled() {
  return botEnabled;
}

// Helper function to recreate Discord client
async function recreateDiscordClient() {
  try {
    Logger.info('[BOT_CONTROL] Starting Discord client recreation process');
    const { Client, GatewayIntentBits } = await import('discord.js');
    Logger.info('[BOT_CONTROL] Discord.js imported successfully');
    
    // Create new Discord client
    const newClient = new Client({
      intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages]
    });
    Logger.info('[BOT_CONTROL] New Discord client created');
    
    // Set up event handlers for the new client
    newClient.once('ready', () => {
      Logger.info('[BOT_CONTROL] New Discord client ready event fired');
      try {
        newClient.user.setStatus('online');
        Logger.info('[BOT_CONTROL] New client status set to online');
      } catch (error) {
        Logger.error('[BOT_CONTROL] Failed to set new client status:', error);
      }
    });
    
    Logger.info('[BOT_CONTROL] Attempting to login with new Discord client');
    // Login with the new client
    await newClient.login(process.env.DISCORD_TOKEN || process.env.BOT_TOKEN);
    Logger.info('[BOT_CONTROL] New Discord client logged in successfully');
    
    return newClient;
  } catch (error) {
    Logger.error('[BOT_CONTROL] Failed to recreate Discord client:', error);
    throw error;
  }
}

// Global variable for direct access (to avoid circular imports)
global.botEnabled = botEnabled;

// POST /api/bot-control - Control bot actions
router.post('/', AuthService.authenticate, AuthService.requirePermission('botControl'), async (req, res) => {
  try {
    Logger.info('[BOT_CONTROL_API] POST request received');
    Logger.info(`[BOT_CONTROL_API] User: ${req.user?.username || 'unknown'}`);
    Logger.info(`[BOT_CONTROL_API] Request body:`, req.body);
    
    const { action } = req.body;
    
    if (!action || !['stop', 'restart', 'pause', 'resume'].includes(action)) {
      Logger.warn(`[BOT_CONTROL_API] Invalid action requested: ${action}`);
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid action. Must be stop, restart, pause, or resume' 
      });
    }

    Logger.info(`[BOT_CONTROL_API] Valid action requested: ${action} by user ${req.user.username}`);

    switch (action) {
      case 'stop':
        Logger.info('[BOT_CONTROL_API] Processing STOP command');
        botState.status = 'stopped';
        botState.lastAction = 'stop';
        botState.lastActionTime = new Date();
        botEnabled = false; // Disable bot responses
        global.botEnabled = false; // Update global variable
        Logger.warn('[BOT_CONTROL] Bot stopped by admin');
        Logger.info(`[BOT_CONTROL] Global botEnabled set to: ${global.botEnabled}`);
        
        // Disconnect the Discord bot but keep the process alive
        Logger.info(`[BOT_CONTROL] Discord client reference: ${discordClient ? 'exists' : 'null'}`);
        if (discordClient) {
          Logger.info(`[BOT_CONTROL] Discord client ready state: ${discordClient.isReady()}`);
          if (discordClient.isReady()) {
            try {
              await discordClient.destroy();
              Logger.info('[BOT_CONTROL] Discord client destroyed successfully');
              // Set discordClient to null to indicate it's disconnected
              discordClient = null;
            } catch (error) {
              Logger.error('[BOT_CONTROL] Failed to destroy Discord client:', error);
            }
          } else {
            Logger.warn('[BOT_CONTROL] Discord client not ready, cannot destroy');
          }
        } else {
          Logger.warn('[BOT_CONTROL] No Discord client reference available');
        }
        Logger.info('[BOT_CONTROL_API] STOP command completed successfully');
        break;

      case 'restart':
        Logger.info('[BOT_CONTROL_API] Processing RESTART command');
        botState.status = 'running';
        botState.lastAction = 'restart';
        botState.lastActionTime = new Date();
        botState.uptime = Date.now();
        botEnabled = true; // Re-enable bot responses
        global.botEnabled = true; // Update global variable
        Logger.info('[BOT_CONTROL] Bot restart initiated by admin');
        
        // Recreate and restart the Discord bot
        try {
          Logger.info('[BOT_CONTROL] Starting Discord client recreation');
          discordClient = await recreateDiscordClient();
          Logger.info('[BOT_CONTROL] Discord client restarted successfully');
        } catch (error) {
          Logger.error('[BOT_CONTROL] Failed to restart Discord client:', error);
          return res.status(500).json({ 
            success: false, 
            message: 'Failed to restart bot' 
          });
        }
        Logger.info('[BOT_CONTROL_API] RESTART command completed successfully');
        break;

      case 'pause':
        Logger.info('[BOT_CONTROL_API] Processing PAUSE command');
        botState.status = 'paused';
        botState.lastAction = 'pause';
        botState.lastActionTime = new Date();
        botEnabled = false; // Disable bot responses
        global.botEnabled = false; // Update global variable
        Logger.warn('[BOT_CONTROL] Bot paused by admin');
        
        // Set bot to away status
        if (discordClient && discordClient.isReady()) {
          try {
            discordClient.user.setStatus('idle');
            Logger.info('[BOT_CONTROL] Bot status set to idle');
          } catch (error) {
            Logger.error('[BOT_CONTROL] Failed to set bot status:', error);
          }
        }
        Logger.info('[BOT_CONTROL_API] PAUSE command completed successfully');
        break;

      case 'resume':
        Logger.info('[BOT_CONTROL_API] Processing RESUME command');
        botState.status = 'running';
        botState.lastAction = 'resume';
        botState.lastActionTime = new Date();
        botEnabled = true; // Re-enable bot responses
        global.botEnabled = true; // Update global variable
        Logger.info('[BOT_CONTROL] Bot resumed by admin');
        
        // Set bot back to online status
        if (discordClient && discordClient.isReady()) {
          try {
            discordClient.user.setStatus('online');
            Logger.info('[BOT_CONTROL] Bot status set to online');
          } catch (error) {
            Logger.error('[BOT_CONTROL] Failed to set bot status:', error);
          }
        }
        Logger.info('[BOT_CONTROL_API] RESUME command completed successfully');
        break;
    }

    Logger.info(`[BOT_CONTROL_API] Sending success response for action: ${action}`);
    res.json({
      success: true,
      message: `Bot ${action} successful`,
      botState
    });

  } catch (error) {
    Logger.error('[BOT_CONTROL_API] Error controlling bot:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to control bot' 
    });
  }
});

// GET /api/bot-control/status - Get bot control status
router.get('/status', AuthService.authenticate, AuthService.requirePermission('botControl'), async (req, res) => {
  try {
    Logger.info('[BOT_CONTROL_API] GET status request received');
    Logger.info(`[BOT_CONTROL_API] User requesting status: ${req.user?.username || 'unknown'}`);
    
    const currentUptime = Date.now() - botState.uptime;
    Logger.info(`[BOT_CONTROL_API] Current uptime: ${currentUptime}ms`);
    
    // Get actual Discord client status
    let discordStatus = 'unknown';
    Logger.info(`[BOT_CONTROL] Checking Discord client status. Client exists: ${discordClient ? 'yes' : 'no'}`);
    
    if (discordClient) {
      try {
        Logger.info(`[BOT_CONTROL] Discord client ready state: ${discordClient.isReady()}`);
        if (discordClient.isReady()) {
          discordStatus = 'connected';
          Logger.info('[BOT_CONTROL] Discord status: connected');
        } else {
          // Simplified status check - if client exists but not ready, it's connecting or disconnected
          discordStatus = 'disconnected';
          Logger.info('[BOT_CONTROL] Discord status: disconnected (not ready)');
        }
      } catch (error) {
        Logger.error('[BOT_CONTROL] Error checking Discord client status:', error);
        discordStatus = 'error';
      }
    } else {
      discordStatus = 'disconnected';
      Logger.info('[BOT_CONTROL] Discord status: disconnected (no client)');
    }
    
    const responseData = {
      success: true,
      botState: {
        ...botState,
        currentUptime,
        uptimeFormatted: formatUptime(currentUptime),
        discordStatus
      }
    };
    
    Logger.info(`[BOT_CONTROL_API] Status response:`, responseData);
    res.json(responseData);

  } catch (error) {
    Logger.error('[BOT_CONTROL_API] Error getting bot status:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to get bot status' 
    });
  }
});

// GET /api/bot-control/logs - Get recent bot logs
router.get('/logs', AuthService.authenticate, AuthService.requirePermission('botControl'), async (req, res) => {
  try {
    Logger.info('[BOT_CONTROL_API] GET logs request received');
    Logger.info(`[BOT_CONTROL_API] User: ${req.user?.username || 'unknown'}`);
    
    const lines = parseInt(req.query.lines) || 50;
    Logger.info(`[BOT_CONTROL_API] Requesting ${lines} lines of logs`);
    
    // Since we can't access Docker logs from inside the container,
    // we'll return a message explaining this limitation and some basic info
    const mockLogs = [
      `[${new Date().toISOString()}] [INFO] Bot Control Logs - Docker logs not accessible from inside container`,
      `[${new Date().toISOString()}] [INFO] Bot Status: ${botState.status}`,
      `[${new Date().toISOString()}] [INFO] Last Action: ${botState.lastAction || 'none'}`,
      `[${new Date().toISOString()}] [INFO] Uptime: ${formatUptime(Date.now() - botState.uptime)}`,
      `[${new Date().toISOString()}] [INFO] Discord Status: ${discordClient ? (discordClient.isReady() ? 'connected' : 'disconnected') : 'no client'}`,
      `[${new Date().toISOString()}] [INFO] Bot Enabled: ${botEnabled}`,
      `[${new Date().toISOString()}] [INFO] To view full Docker logs, use: docker-compose logs bot`,
      `[${new Date().toISOString()}] [INFO] Or: docker logs engagement-bot-bot-1`,
      `[${new Date().toISOString()}] [INFO] This is a simulated log view showing current bot state`,
      `[${new Date().toISOString()}] [INFO] For real-time logs, check the Docker container directly`
    ].slice(0, lines);
    
    Logger.info(`[BOT_CONTROL_API] Returning ${mockLogs.length} simulated log lines`);
    
    res.json({
      success: true,
      logs: mockLogs,
      count: mockLogs.length,
      timestamp: new Date().toISOString(),
      note: 'Docker logs not accessible from inside container. This is a simulated view.'
    });
    
  } catch (error) {
    Logger.error('[BOT_CONTROL_API] Error in logs endpoint:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to get logs' 
    });
  }
});

// POST /api/bot-control/logs - Stream logs or perform log actions
router.post('/logs', AuthService.authenticate, AuthService.requirePermission('botControl'), async (req, res) => {
  try {
    Logger.info('[BOT_CONTROL_API] POST logs request received');
    Logger.info(`[BOT_CONTROL_API] User: ${req.user?.username || 'unknown'}`);
    Logger.info(`[BOT_CONTROL_API] Request body:`, req.body);
    
    const { action, lines = 50 } = req.body;
    
    if (!action || !['get', 'stream', 'clear'].includes(action)) {
      Logger.warn(`[BOT_CONTROL_API] Invalid action: ${action}`);
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid action. Must be get, stream, or clear' 
      });
    }
    
    Logger.info(`[BOT_CONTROL_API] Processing ${action} action for ${lines} lines`);
    
    switch (action) {
      case 'get':
        // Return simulated logs with current bot state
        const mockLogs = [
          `[${new Date().toISOString()}] [INFO] Bot Control Logs - Docker logs not accessible from inside container`,
          `[${new Date().toISOString()}] [INFO] Bot Status: ${botState.status}`,
          `[${new Date().toISOString()}] [INFO] Last Action: ${botState.lastAction || 'none'}`,
          `[${new Date().toISOString()}] [INFO] Uptime: ${formatUptime(Date.now() - botState.uptime)}`,
          `[${new Date().toISOString()}] [INFO] Discord Status: ${discordClient ? (discordClient.isReady() ? 'connected' : 'disconnected') : 'no client'}`,
          `[${new Date().toISOString()}] [INFO] Bot Enabled: ${botEnabled}`,
          `[${new Date().toISOString()}] [INFO] To view full Docker logs, use: docker-compose logs bot`,
          `[${new Date().toISOString()}] [INFO] Or: docker logs engagement-bot-bot-1`,
          `[${new Date().toISOString()}] [INFO] This is a simulated log view showing current bot state`,
          `[${new Date().toISOString()}] [INFO] For real-time logs, check the Docker container directly`
        ].slice(0, lines);
        
        Logger.info(`[BOT_CONTROL_API] Returning ${mockLogs.length} simulated log lines`);
        
        res.json({
          success: true,
          logs: mockLogs,
          count: mockLogs.length,
          timestamp: new Date().toISOString(),
          note: 'Docker logs not accessible from inside container. This is a simulated view.'
        });
        break;
        
      case 'stream':
        res.json({
          success: false,
          message: 'Log streaming not available - Docker logs not accessible from inside container',
          note: 'Use docker-compose logs -f bot from the host system for real-time logs'
        });
        break;
        
      case 'clear':
        res.json({
          success: false,
          message: 'Log clearing not available - Docker logs not accessible from inside container',
          note: 'Use docker-compose logs --tail=0 bot > /dev/null from the host system to clear logs'
        });
        break;
    }
    
  } catch (error) {
    Logger.error('[BOT_CONTROL_API] Error in logs POST endpoint:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to process logs request' 
    });
  }
});

// Helper function to format uptime
function formatUptime(ms) {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) {
    return `${days}d ${hours % 24}h ${minutes % 60}m`;
  } else if (hours > 0) {
    return `${hours}h ${minutes % 60}m`;
  } else if (minutes > 0) {
    return `${minutes}m ${seconds % 60}s`;
  } else {
    return `${seconds}s`;
  }
}

export default router; 