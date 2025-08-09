import express from 'express';
import AuthService from '../utils/auth.js';
import Logger from '../utils/logger.js';
import processManager from '../utils/processManager.js';

const router = express.Router();

// Legacy functions for compatibility (now use process manager)
export function setDiscordClient(client) {
  Logger.info('[BOT_CONTROL] Discord client reference set (legacy - now using process manager)');
}

export function isBotEnabled() {
  const state = processManager.getState();
  return state.status === 'running';
}

// Function to recreate Discord client (now handled by process manager)
async function recreateDiscordClient() {
  Logger.info('[BOT_CONTROL] Recreating Discord client via process manager...');
  return await processManager.restartBot();
}

// POST /api/bot-control - Control bot actions (stop, restart, pause, resume)
router.post('/', AuthService.authenticate, AuthService.requirePermission('botControl'), async (req, res) => {
  try {
    Logger.info('[BOT_CONTROL_API] POST request received');
    Logger.info(`[BOT_CONTROL_API] User: ${req.user?.username || 'unknown'}`);
    Logger.info(`[BOT_CONTROL_API] Request body:`, req.body);
    
    const { action } = req.body;
    
    if (!action || !['stop', 'restart', 'pause', 'resume'].includes(action)) {
      Logger.warn(`[BOT_CONTROL_API] Invalid action: ${action}`);
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid action. Must be stop, restart, pause, or resume' 
      });
    }
    
    Logger.info(`[BOT_CONTROL_API] Processing action: ${action}`);
    
    let result;
    
    switch (action) {
      case 'stop':
        Logger.info('[BOT_CONTROL_API] Stopping bot process...');
        result = await processManager.stopBot();
        break;
        
      case 'restart':
        Logger.info('[BOT_CONTROL_API] Restarting bot process...');
        result = await processManager.restartBot();
        break;
        
      case 'pause':
        Logger.info('[BOT_CONTROL_API] Pausing bot process...');
        result = await processManager.pauseBot();
        break;
        
      case 'resume':
        Logger.info('[BOT_CONTROL_API] Resuming bot process...');
        result = await processManager.resumeBot();
        break;
    }
    
    if (result.success) {
      Logger.success(`[BOT_CONTROL_API] Action ${action} completed successfully`);
      res.json({
        success: true,
        message: result.message,
        action: action,
        timestamp: new Date().toISOString(),
        botState: processManager.getState()
      });
    } else {
      Logger.error(`[BOT_CONTROL_API] Action ${action} failed:`, result.message);
      res.status(500).json({
        success: false,
        message: result.message,
        action: action,
        timestamp: new Date().toISOString()
      });
    }
    
  } catch (error) {
    Logger.error('[BOT_CONTROL_API] Error in bot control POST endpoint:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to process bot control request',
      error: error.message 
    });
  }
});

// GET /api/bot-control/status - Get bot status
router.get('/status', AuthService.authenticate, AuthService.requirePermission('botControl'), async (req, res) => {
  try {
    Logger.info('[BOT_CONTROL_API] GET status request received');
    Logger.info(`[BOT_CONTROL_API] User: ${req.user?.username || 'unknown'}`);
    
    const processState = processManager.getState();
    
    const status = {
      botStatus: processState.status,
      isRunning: processState.isRunning,
      pid: processState.pid,
      uptime: processState.uptime,
      uptimeFormatted: processManager.getFormattedUptime(),
      startTime: processState.startTime,
      lastAction: processState.lastAction,
      lastActionTime: processState.lastActionTime,
      lastError: processState.lastError,
      restartCount: processState.restartCount,
      maxRestarts: processState.maxRestarts,
      discordStatus: processState.isRunning ? 'connected' : 'disconnected', // Simplified
      timestamp: new Date().toISOString()
    };
    
    Logger.info('[BOT_CONTROL_API] Returning bot status:', status);
    
    res.json({
      success: true,
      status: status
    });
    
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
    
    const processState = processManager.getState();
    
    // Return process state information as logs
    const mockLogs = [
      `[${new Date().toISOString()}] [INFO] Process Manager Logs - Bot running as independent process`,
      `[${new Date().toISOString()}] [INFO] Bot Status: ${processState.status}`,
      `[${new Date().toISOString()}] [INFO] Process ID: ${processState.pid || 'none'}`,
      `[${new Date().toISOString()}] [INFO] Uptime: ${processManager.getFormattedUptime()}`,
      `[${new Date().toISOString()}] [INFO] Restart Count: ${processState.restartCount}/${processState.maxRestarts}`,
      `[${new Date().toISOString()}] [INFO] Last Error: ${processState.lastError || 'none'}`,
      `[${new Date().toISOString()}] [INFO] Is Running: ${processState.isRunning}`,
      `[${new Date().toISOString()}] [INFO] Has Process: ${processState.hasProcess}`,
      `[${new Date().toISOString()}] [INFO] Bot process runs independently from API server`,
      `[${new Date().toISOString()}] [INFO] API can restart bot even if bot crashes`
    ].slice(0, lines);
    
    Logger.info(`[BOT_CONTROL_API] Returning ${mockLogs.length} process log lines`);
    
    res.json({
      success: true,
      logs: mockLogs,
      count: mockLogs.length,
      timestamp: new Date().toISOString(),
      note: 'Process manager logs showing bot process state.'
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
        const processState = processManager.getState();
        
        // Return process state information as logs
        const mockLogs = [
          `[${new Date().toISOString()}] [INFO] Process Manager Logs - Bot running as independent process`,
          `[${new Date().toISOString()}] [INFO] Bot Status: ${processState.status}`,
          `[${new Date().toISOString()}] [INFO] Process ID: ${processState.pid || 'none'}`,
          `[${new Date().toISOString()}] [INFO] Uptime: ${processManager.getFormattedUptime()}`,
          `[${new Date().toISOString()}] [INFO] Restart Count: ${processState.restartCount}/${processState.maxRestarts}`,
          `[${new Date().toISOString()}] [INFO] Last Error: ${processState.lastError || 'none'}`,
          `[${new Date().toISOString()}] [INFO] Is Running: ${processState.isRunning}`,
          `[${new Date().toISOString()}] [INFO] Has Process: ${processState.hasProcess}`,
          `[${new Date().toISOString()}] [INFO] Bot process runs independently from API server`,
          `[${new Date().toISOString()}] [INFO] API can restart bot even if bot crashes`
        ].slice(0, lines);
        
        Logger.info(`[BOT_CONTROL_API] Returning ${mockLogs.length} process log lines`);
        
        res.json({
          success: true,
          logs: mockLogs,
          count: mockLogs.length,
          timestamp: new Date().toISOString(),
          note: 'Process manager logs showing bot process state.'
        });
        break;
        
      case 'stream':
        res.json({
          success: false,
          message: 'Log streaming not implemented for process manager',
          note: 'Process manager logs are generated on demand'
        });
        break;
        
      case 'clear':
        res.json({
          success: false,
          message: 'Log clearing not applicable for process manager',
          note: 'Process manager logs are generated dynamically'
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

export default router;