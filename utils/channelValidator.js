import settingsManager from './settingsManager.js';
import Logger from './logger.js';

/**
 * Channel Validator
 * Validates if bot commands should be allowed in the current channel
 */
class ChannelValidator {
  /**
   * Check if the bot should respond in the current channel
   * @param {string} channelId - Current channel ID
   * @param {string} guildId - Guild ID (optional, for logging)
   * @returns {Promise<boolean>} Whether the bot should respond
   */
  static async shouldRespondInChannel(channelId, guildId = null) {
    try {
      const discordConfig = await settingsManager.getDiscordConfig();
      const responseChannelId = discordConfig.responseChannelId;
      
      // If no response channel is set, allow responses in any channel
      if (!responseChannelId || responseChannelId.trim() === '') {
        Logger.info(`[CHANNEL_VALIDATOR] No response channel configured, allowing response in channel ${channelId}`);
        return true;
      }
      
      // Check if current channel matches the configured response channel
      const isAllowed = channelId === responseChannelId;
      
      if (isAllowed) {
        Logger.info(`[CHANNEL_VALIDATOR] Command allowed in channel ${channelId} (matches response channel)`);
      } else {
        Logger.warn(`[CHANNEL_VALIDATOR] Command denied in channel ${channelId} (expected: ${responseChannelId})`);
      }
      
      return isAllowed;
    } catch (error) {
      Logger.error('[CHANNEL_VALIDATOR] Error checking channel validation:', error);
      // Fail open - allow response if there's an error
      return true;
    }
  }

  /**
   * Get the configured response channel ID
   * @returns {Promise<string>} Response channel ID or empty string
   */
  static async getResponseChannelId() {
    try {
      const discordConfig = await settingsManager.getDiscordConfig();
      return discordConfig.responseChannelId || '';
    } catch (error) {
      Logger.error('[CHANNEL_VALIDATOR] Error getting response channel ID:', error);
      return '';
    }
  }

  /**
   * Check if response channel is configured
   * @returns {Promise<boolean>} Whether a response channel is configured
   */
  static async isResponseChannelConfigured() {
    const responseChannelId = await this.getResponseChannelId();
    return responseChannelId && responseChannelId.trim() !== '';
  }
}

export default ChannelValidator; 