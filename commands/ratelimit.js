import {
  SlashCommandBuilder,
  PermissionFlagsBits,
} from 'discord.js';
import Logger from "../utils/logger.js";
import rateLimiter from "../utils/rateLimiter.js";
import ChannelValidator from "../utils/channelValidator.js";

export default {
  data: new SlashCommandBuilder()
    .setName('ratelimit')
    .setDescription('Admin command to manage rate limits')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand(subcommand =>
      subcommand
        .setName('info')
        .setDescription('Get rate limit information for a user')
        .addUserOption(option =>
          option.setName('user')
            .setDescription('User to check rate limits for')
            .setRequired(true)
        )
        .addStringOption(option =>
          option.setName('action')
            .setDescription('Action to check (verify, general, api)')
            .setRequired(false)
            .addChoices(
              { name: 'Verify', value: 'verify' },
              { name: 'General', value: 'general' },
              { name: 'API', value: 'api' }
            )
        )
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('reset')
        .setDescription('Reset rate limits for a user')
        .addUserOption(option =>
          option.setName('user')
            .setDescription('User to reset rate limits for')
            .setRequired(true)
        )
        .addStringOption(option =>
          option.setName('action')
            .setDescription('Action to reset (verify, general, api)')
            .setRequired(false)
            .addChoices(
              { name: 'Verify', value: 'verify' },
              { name: 'General', value: 'general' },
              { name: 'API', value: 'api' }
            )
        )
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('list')
        .setDescription('List all rate limit keys for a user')
        .addUserOption(option =>
          option.setName('user')
            .setDescription('User to list rate limits for')
            .setRequired(true)
        )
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
      const targetUser = interaction.options.getUser('user');
      const action = interaction.options.getString('action');

      Logger.info(`[RATE_LIMIT_ADMIN] Admin ${interaction.user.username} used ${subcommand} command for user ${targetUser.username}`);

      if (subcommand === 'info') {
        await this.handleInfo(interaction, targetUser, action);
      } else if (subcommand === 'reset') {
        await this.handleReset(interaction, targetUser, action);
      } else if (subcommand === 'list') {
        await this.handleList(interaction, targetUser);
      }

    } catch (error) {
      Logger.error('[RATE_LIMIT_ADMIN] Error in rate limit admin command:', error);
      await interaction.reply({
        content: '❌ An error occurred while processing the rate limit command.',
        ephemeral: true
      });
    }
  },

  async handleInfo(interaction, targetUser, action) {
    try {
      await interaction.deferReply({ ephemeral: true });

      if (action) {
        // Check specific action
        const rateLimitInfo = await rateLimiter.getRateLimitInfo(targetUser.id, action);
        
        const embed = {
          color: rateLimitInfo.limited ? 0xff0000 : 0x00ff00,
          title: `Rate Limit Info for ${targetUser.username}`,
          fields: [
            {
              name: 'Action',
              value: action,
              inline: true
            },
            {
              name: 'Status',
              value: rateLimitInfo.limited ? '🔴 Rate Limited' : '🟢 Not Limited',
              inline: true
            },
            {
              name: 'Remaining Attempts',
              value: rateLimitInfo.remaining.toString(),
              inline: true
            }
          ],
          timestamp: new Date().toISOString()
        };

        if (rateLimitInfo.limited) {
          const resetTime = new Date(rateLimitInfo.resetTime * 1000);
          embed.fields.push({
            name: 'Reset Time',
            value: resetTime.toLocaleString(),
            inline: true
          });
          embed.fields.push({
            name: 'Retry After',
            value: `${Math.ceil(rateLimitInfo.retryAfter / 60)} minutes`,
            inline: true
          });
        }

        await interaction.editReply({ embeds: [embed] });

      } else {
        // Check all actions
        const actions = ['verify', 'general', 'api'];
        const rateLimitInfos = {};

        for (const act of actions) {
          rateLimitInfos[act] = await rateLimiter.getRateLimitInfo(targetUser.id, act);
        }

        const embed = {
          color: 0x0099ff,
          title: `Rate Limit Overview for ${targetUser.username}`,
          fields: [],
          timestamp: new Date().toISOString()
        };

        for (const [act, info] of Object.entries(rateLimitInfos)) {
          embed.fields.push({
            name: `${act.charAt(0).toUpperCase() + act.slice(1)}`,
            value: info.limited ? '🔴 Limited' : '🟢 OK',
            inline: true
          });
        }

        await interaction.editReply({ embeds: [embed] });
      }

    } catch (error) {
      Logger.error('[RATE_LIMIT_ADMIN] Error in handleInfo:', error);
      await interaction.editReply({
        content: '❌ An error occurred while getting rate limit information.',
        ephemeral: true
      });
    }
  },

  async handleReset(interaction, targetUser, action) {
    try {
      await interaction.deferReply({ ephemeral: true });

      if (action) {
        // Reset specific action
        const success = await rateLimiter.resetRateLimit(targetUser.id, action);
        
        if (success) {
          await interaction.editReply({
            content: `✅ Successfully reset rate limits for **${targetUser.username}** (${action})`,
            ephemeral: true
          });
        } else {
          await interaction.editReply({
            content: '❌ Failed to reset rate limits.',
            ephemeral: true
          });
        }

      } else {
        // Reset all actions
        const actions = ['verify', 'general', 'api'];
        let successCount = 0;

        for (const act of actions) {
          const success = await rateLimiter.resetRateLimit(targetUser.id, act);
          if (success) successCount++;
        }

        await interaction.editReply({
          content: `✅ Reset rate limits for **${targetUser.username}**\n\n**Actions reset:** ${successCount}/${actions.length}`,
          ephemeral: true
        });
      }

    } catch (error) {
      Logger.error('[RATE_LIMIT_ADMIN] Error in handleReset:', error);
      await interaction.editReply({
        content: '❌ An error occurred while resetting rate limits.',
        ephemeral: true
      });
    }
  },

  async handleList(interaction, targetUser) {
    try {
      await interaction.deferReply({ ephemeral: true });

      const keys = await rateLimiter.getUserRateLimitKeys(targetUser.id);
      
      if (keys.length === 0) {
        await interaction.editReply({
          content: `📝 **${targetUser.username}** has no active rate limit keys.`,
          ephemeral: true
        });
        return;
      }

      const embed = {
        color: 0x0099ff,
        title: `Rate Limit Keys for ${targetUser.username}`,
        description: keys.map(key => `\`${key}\``).join('\n'),
        timestamp: new Date().toISOString()
      };

      await interaction.editReply({ embeds: [embed] });

    } catch (error) {
      Logger.error('[RATE_LIMIT_ADMIN] Error in handleList:', error);
      await interaction.editReply({
        content: '❌ An error occurred while listing rate limit keys.',
        ephemeral: true
      });
    }
  }
}; 