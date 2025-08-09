import Logger from "../utils/logger.js";

export default async (client) => {
    Logger.success(`🤖 Logged in as ${client.user.tag}`);
    
    // Set bot status to online
    try {
      await client.user.setStatus('online');
      Logger.info('[READY] Bot status set to online');
    } catch (error) {
      Logger.error('[READY] Failed to set bot status:', error);
    }
  };
  