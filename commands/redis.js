import {
  SlashCommandBuilder,
  PermissionFlagsBits,
} from 'discord.js';
import Logger from "../utils/logger.js";
import redisHealth from "../utils/redisHealth.js";
import rateLimiter from "../utils/rateLimiter.js";
import ChannelValidator from "../utils/channelValidator.js";

export default {
  data: new SlashCommandBuilder()
    .setName('redis')
    .setDescription('Check Redis status and rate limiting statistics')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand(subcommand =>
      subcommand
        .setName('status')
        .setDescription('Check Redis connection status')
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('stats')
        .setDescription('Get Redis statistics and rate limiting data')
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('health')
        .setDescription('Perform a Redis health check')
    ),

  async execute(interaction) {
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

      const subcommand = interaction.options.getSubcommand();

      Logger.info(`[REDIS_CMD] Admin ${interaction.user.username} used ${subcommand} command`);

      if (subcommand === 'status') {
        await this.handleStatus(interaction);
      } else if (subcommand === 'stats') {
        await this.handleStats(interaction);
      } else if (subcommand === 'health') {
        await this.handleHealth(interaction);
      }

    } catch (error) {
      Logger.error('[REDIS_CMD] Error in Redis command:', error);
      await interaction.reply({
        content: '❌ An error occurred while checking Redis status.',
        ephemeral: true
      });
    }
  },

  async handleStatus(interaction) {
    try {
      await interaction.deferReply({ ephemeral: true });

      const health = await redisHealth.checkHealth();
      
      const embed = {
        color: health.status === 'healthy' ? 0x00ff00 : 0xff0000,
        title: '🔴 Redis Status',
        fields: [
          {
            name: 'Status',
            value: health.status === 'healthy' ? '🟢 Connected' : '🔴 Disconnected',
            inline: true
          },
          {
            name: 'Connection',
            value: health.connected ? '🟢 Active' : '🔴 Inactive',
            inline: true
          }
        ],
        timestamp: new Date().toISOString()
      };

      if (health.status === 'healthy') {
        embed.fields.push({
          name: 'Latency',
          value: `${health.latency}ms`,
          inline: true
        });
        
        if (health.lastPing) {
          embed.fields.push({
            name: 'Last Ping',
            value: health.lastPing.timestamp.toLocaleTimeString(),
            inline: true
          });
        }
      }

      if (health.connectionErrors > 0) {
        embed.fields.push({
          name: 'Connection Errors',
          value: health.connectionErrors.toString(),
          inline: true
        });
      }

      if (health.error) {
        embed.fields.push({
          name: 'Error',
          value: health.error,
          inline: false
        });
      }

      await interaction.editReply({ embeds: [embed] });

    } catch (error) {
      Logger.error('[REDIS_CMD] Error in handleStatus:', error);
      await interaction.editReply({
        content: '❌ An error occurred while checking Redis status.',
        ephemeral: true
      });
    }
  },

  async handleStats(interaction) {
    try {
      await interaction.deferReply({ ephemeral: true });

      const stats = await redisHealth.getStats();
      const rateLimitStats = await redisHealth.getRateLimitStats();
      
      const embed = {
        color: 0x0099ff,
        title: '📊 Redis Statistics',
        fields: [],
        timestamp: new Date().toISOString()
      };

      if (stats.error) {
        embed.fields.push({
          name: 'Error',
          value: stats.error,
          inline: false
        });
      } else {
        // Redis Info
        if (stats.info) {
          embed.fields.push({
            name: 'Database Size',
            value: stats.dbsize?.toString() || 'Unknown',
            inline: true
          });

          if (stats.memory) {
            embed.fields.push({
              name: 'Memory Usage',
              value: `${Math.round(stats.memory / 1024)} KB`,
              inline: true
            });
          }

          if (stats.info.redis_version) {
            embed.fields.push({
              name: 'Redis Version',
              value: stats.info.redis_version,
              inline: true
            });
          }
        }

        // Rate Limit Stats
        if (rateLimitStats.error) {
          embed.fields.push({
            name: 'Rate Limit Stats Error',
            value: rateLimitStats.error,
            inline: false
          });
        } else {
          embed.fields.push({
            name: 'Rate Limit Keys',
            value: rateLimitStats.totalRateLimitKeys?.toString() || '0',
            inline: true
          });

          embed.fields.push({
            name: 'Verified Tweets',
            value: rateLimitStats.totalVerifiedTweets?.toString() || '0',
            inline: true
          });

          // Rate limit keys by type
          if (rateLimitStats.rateLimitKeysByType) {
            const keyTypes = Object.entries(rateLimitStats.rateLimitKeysByType)
              .map(([type, count]) => `${type}: ${count}`)
              .join(', ');
            
            if (keyTypes) {
              embed.fields.push({
                name: 'Key Types',
                value: keyTypes,
                inline: false
              });
            }
          }
        }
      }

      await interaction.editReply({ embeds: [embed] });

    } catch (error) {
      Logger.error('[REDIS_CMD] Error in handleStats:', error);
      await interaction.editReply({
        content: '❌ An error occurred while getting Redis statistics.',
        ephemeral: true
      });
    }
  },

  async handleHealth(interaction) {
    try {
      await interaction.deferReply({ ephemeral: true });

      const health = await redisHealth.checkHealth();
      const stats = await redisHealth.getStats();
      
      const embed = {
        color: health.status === 'healthy' ? 0x00ff00 : 0xff0000,
        title: '🏥 Redis Health Check',
        fields: [
          {
            name: 'Overall Status',
            value: health.status === 'healthy' ? '🟢 Healthy' : '🔴 Unhealthy',
            inline: true
          },
          {
            name: 'Connection',
            value: health.connected ? '🟢 Connected' : '🔴 Disconnected',
            inline: true
          }
        ],
        timestamp: new Date().toISOString()
      };

      if (health.status === 'healthy') {
        embed.fields.push({
          name: 'Response Time',
          value: `${health.latency}ms`,
          inline: true
        });

        if (stats.info) {
          embed.fields.push({
            name: 'Uptime',
            value: stats.info.uptime_in_seconds ? 
              `${Math.floor(stats.info.uptime_in_seconds / 3600)}h ${Math.floor((stats.info.uptime_in_seconds % 3600) / 60)}m` : 
              'Unknown',
            inline: true
          });

          embed.fields.push({
            name: 'Connected Clients',
            value: stats.info.connected_clients || 'Unknown',
            inline: true
          });
        }
      }

      if (health.connectionErrors > 0) {
        embed.fields.push({
          name: '⚠️ Connection Errors',
          value: health.connectionErrors.toString(),
          inline: true
        });
      }

      if (health.error) {
        embed.fields.push({
          name: '❌ Error Details',
          value: health.error,
          inline: false
        });
      }

      await interaction.editReply({ embeds: [embed] });

    } catch (error) {
      Logger.error('[REDIS_CMD] Error in handleHealth:', error);
      await interaction.editReply({
        content: '❌ An error occurred while performing health check.',
        ephemeral: true
      });
    }
  }
}; 