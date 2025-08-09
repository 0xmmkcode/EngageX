import { SlashCommandBuilder } from 'discord.js';
import { getCacheStats, clearAllEngagementCache } from '../utils/engagementCache.js';
import Logger from '../utils/logger.js';
import ChannelValidator from "../utils/channelValidator.js";

const data = new SlashCommandBuilder()
  .setName('cache')
  .setDescription('Cache management commands')
  .addSubcommand(subcommand =>
    subcommand
      .setName('stats')
      .setDescription('Show cache statistics')
  )
  .addSubcommand(subcommand =>
    subcommand
      .setName('clear')
      .setDescription('Clear all engagement cache')
  );

async function execute(interaction) {
  const subcommand = interaction.options.getSubcommand();
  
  try {
    // Check if bot should respond in this channel
    const shouldRespond = await ChannelValidator.shouldRespondInChannel(interaction.channelId, interaction.guildId);
    if (!shouldRespond) {
      const responseChannelId = await ChannelValidator.getResponseChannelId();
      await interaction.reply({
        content: `❌ **Wrong Channel!** This command can only be used in <#${responseChannelId}>.`,
        ephemeral: true
      });
      return;
    }

    if (subcommand === 'stats') {
      const stats = await getCacheStats();
      
      const embed = {
        color: 0x0099ff,
        title: '📊 Cache Statistics',
        fields: [
          {
            name: '❤️ Likes Cache',
            value: `${stats.likes?.cachedTweets || 0} tweets cached (TTL: ${stats.likes?.ttl || 300}s)`,
            inline: true
          },
          {
            name: '🔄 Retweets Cache',
            value: `${stats.retweets?.cachedTweets || 0} tweets cached (TTL: ${stats.retweets?.ttl || 600}s)`,
            inline: true
          },
          {
            name: '💬 Comments Cache',
            value: `${stats.comments?.cachedTweets || 0} tweets cached (TTL: ${stats.comments?.ttl || 900}s)`,
            inline: true
          }
        ],
        timestamp: new Date().toISOString()
      };
      
      await interaction.reply({ embeds: [embed] });
      
    } else if (subcommand === 'clear') {
      await clearAllEngagementCache();
      
      const embed = {
        color: 0x00ff00,
        title: '🧹 Cache Cleared',
        description: 'All engagement cache has been cleared successfully.',
        timestamp: new Date().toISOString()
      };
      
      await interaction.reply({ embeds: [embed] });
    }
    
  } catch (error) {
    Logger.error(`[CACHE_CMD] Error in cache command:`, error);
    await interaction.reply({ 
      content: '❌ Error occurred while managing cache.',
      ephemeral: true 
    });
  }
}

export default { data, execute }; 