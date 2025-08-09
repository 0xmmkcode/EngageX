import express from 'express';
import Logger from '../utils/logger.js';

const router = express.Router();

Logger.info('[BOT_LOGS_API] Bot logs API module loaded');

// GET /api/bot-logs - Get recent bot logs
router.get('/', async (req, res) => {
  try {
    Logger.info('[BOT_LOGS_API] GET logs request received');
    
    // For now, just return a test response
    Logger.info('[BOT_LOGS_API] Returning test response');
    
    res.json({
      success: true,
      logs: [
        '[BOT_LOGS_API] Test log entry 1',
        '[BOT_LOGS_API] Test log entry 2',
        '[BOT_LOGS_API] Test log entry 3'
      ],
      count: 3,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    Logger.error('[BOT_LOGS_API] Error in logs endpoint:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to get logs' 
    });
  }
});

// POST /api/bot-logs - Stream logs or perform log actions
router.post('/', async (req, res) => {
  try {
    Logger.info('[BOT_LOGS_API] POST logs request received');
    Logger.info(`[BOT_LOGS_API] Request body:`, req.body);
    
    const { action, lines = 50 } = req.body;
    
    if (!action || !['get', 'stream', 'clear'].includes(action)) {
      Logger.warn(`[BOT_LOGS_API] Invalid action: ${action}`);
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid action. Must be get, stream, or clear' 
      });
    }
    
    Logger.info(`[BOT_LOGS_API] Processing ${action} action for ${lines} lines`);
    
    // For now, just return a test response
    Logger.info('[BOT_LOGS_API] Returning test response for POST');
    
    res.json({
      success: true,
      logs: [
        `[BOT_LOGS_API] Test log entry for ${action}`,
        `[BOT_LOGS_API] Lines requested: ${lines}`,
        `[BOT_LOGS_API] Action processed: ${action}`
      ],
      count: 3,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    Logger.error('[BOT_LOGS_API] Error in logs POST endpoint:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to process logs request' 
    });
  }
});

export default router; 