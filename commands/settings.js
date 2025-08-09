import { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } from 'discord.js';
import settingsManager from '../utils/settingsManager.js';
import Logger from '../utils/logger.js';
import ChannelValidator from "../utils/channelValidator.js";

const data = new SlashCommandBuilder()
  .setName('settings')
  .setDescription('Bot settings and configuration management')
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
  .addSubcommand(subcommand =>
    subcommand
      .setName('view')
      .setDescription('View current bot settings')
      .addStringOption(option =>
        option.setName('category')
          .setDescription('Settings category to view')
          .setRequired(false)
          .addChoices(
            { name: 'All Settings', value: 'all' },
            { name: 'Rate Limits', value: 'rateLimits' },
            { name: 'Engagement', value: 'engagement' },
            { name: 'Cache', value: 'cache' },
            { name: 'Discord', value: 'discord' },
            { name: 'Twitter API', value: 'twitter' }
          )
      )
  )
  .addSubcommand(subcommand =>
    subcommand
      .setName('update')
      .setDescription('Update bot settings')
      .addStringOption(option =>
        option.setName('category')
          .setDescription('Settings category to update')
          .setRequired(true)
          .addChoices(
            { name: 'Rate Limits', value: 'rateLimits' },
            { name: 'Engagement', value: 'engagement' },
            { name: 'Cache', value: 'cache' },
            { name: 'Discord', value: 'discord' },
            { name: 'Twitter API', value: 'twitter' }
          )
      )
      .addStringOption(option =>
        option.setName('setting')
          .setDescription('Specific setting to update')
          .setRequired(true)
      )
      .addStringOption(option =>
        option.setName('value')
          .setDescription('New value for the setting')
          .setRequired(true)
      )
  )
  .addSubcommand(subcommand =>
    subcommand
      .setName('stats')
      .setDescription('View bot statistics')
      .addStringOption(option =>
        option.setName('category')
          .setDescription('Statistics category to view')
          .setRequired(false)
          .addChoices(
            { name: 'All Statistics', value: 'all' },
            { name: 'Cache', value: 'cache' },
            { name: 'API', value: 'api' },
            { name: 'Engagement', value: 'engagement' },
            { name: 'Users', value: 'users' }
          )
      )
  )
  .addSubcommand(subcommand =>
    subcommand
      .setName('users')
      .setDescription('View user data')
      .addStringOption(option =>
        option.setName('action')
          .setDescription('Action to perform')
          .setRequired(true)
          .addChoices(
            { name: 'List All Users', value: 'list' },
            { name: 'View User', value: 'view' },
            { name: 'Update User', value: 'update' }
          )
      )
      .addStringOption(option =>
        option.setName('user_id')
          .setDescription('Discord user ID')
          .setRequired(false)
      )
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

    if (subcommand === 'view') {
      await handleViewSettings(interaction);
    } else if (subcommand === 'update') {
      await handleUpdateSettings(interaction);
    } else if (subcommand === 'stats') {
      await handleViewStats(interaction);
    } else if (subcommand === 'users') {
      await handleUserManagement(interaction);
    }
  } catch (error) {
    Logger.error(`[SETTINGS_CMD] Error in settings command:`, error);
    await interaction.reply({ 
      content: '❌ Error occurred while managing settings.',
      ephemeral: true 
    });
  }
}

async function handleViewSettings(interaction) {
  const category = interaction.options.getString('category') || 'all';
  const config = await settingsManager.getBotConfig();
  
  const embed = new EmbedBuilder()
    .setColor(0x0099ff)
    .setTitle('⚙️ Bot Settings')
    .setTimestamp();
  
  if (category === 'all' || category === 'rateLimits') {
    embed.addFields({
      name: '🕒 Rate Limits',
      value: `**Verify Window:** ${config.rateLimits.verify.window}s\n` +
             `**Max Attempts:** ${config.rateLimits.verify.maxAttempts}\n` +
             `**Wait Times:** ${config.rateLimits.verify.waitTimes.firstAttempt}s, ${config.rateLimits.verify.waitTimes.secondAttempt}s, ${config.rateLimits.verify.waitTimes.thirdAttempt}s\n` +
             `**Engagement Window:** ${config.rateLimits.engagement.window}s\n` +
             `**Engagement Max Attempts:** ${config.rateLimits.engagement.maxAttempts}`,
      inline: false
    });
  }
  
  if (category === 'all' || category === 'engagement') {
    embed.addFields({
      name: '🎯 Engagement',
      value: `**Points Per Engagement:** ${config.engagement.pointsPerEngagement}\n` +
             `**Likes Enabled:** ${config.engagement.engagementTypes.likes ? '✅' : '❌'}\n` +
             `**Comments Enabled:** ${config.engagement.engagementTypes.comments ? '✅' : '❌'}\n` +
             `**Verification Required:** ${config.engagement.verificationRequired ? '✅' : '❌'}`,
      inline: false
    });
  }
  
  if (category === 'all' || category === 'cache') {
    embed.addFields({
      name: '🗄️ Cache',
      value: `**Enabled:** ${config.cache.enabled ? '✅' : '❌'}\n` +
             `**Likes TTL:** ${config.cache.ttl.likes}s\n` +
             `**Retweets TTL:** ${config.cache.ttl.retweets}s\n` +
             `**Comments TTL:** ${config.cache.ttl.comments}s\n` +
             `**Max Size:** ${config.cache.maxSize}`,
      inline: false
    });
  }
  
  if (category === 'all' || category === 'discord') {
    const responseChannelText = config.discord.responseChannelId ? 
      `<#${config.discord.responseChannelId}>` : 'Any channel (not configured)';
    
    embed.addFields({
      name: '📱 Discord',
      value: `**Engagement Channel:** <#${config.discord.engagementChannelId}>\n` +
             `**Response Channel:** ${responseChannelText}\n` +
             `**Admin Role:** ${config.discord.adminRoleId || 'Not set'}\n` +
             `**Embed Color:** ${config.discord.embedColor}\n` +
             `**Embed Footer:** ${config.discord.embedFooter}`,
      inline: false
    });
  }
  
  if (category === 'all' || category === 'twitter') {
    embed.addFields({
      name: '🐦 Twitter API',
      value: `**Host:** ${config.twitter.rapidApiHost}\n` +
             `**Max Retries:** ${config.twitter.maxRetries}\n` +
             `**Timeout:** ${config.twitter.timeout}ms\n` +
             `**API Key:** ${config.twitter.rapidApiKey ? '✅ Set' : '❌ Not set'}`,
      inline: false
    });
  }
  
  await interaction.reply({ embeds: [embed] });
}

async function handleUpdateSettings(interaction) {
  const category = interaction.options.getString('category');
  const setting = interaction.options.getString('setting');
  const value = interaction.options.getString('value');
  
  let config = await settingsManager.getBotConfig();
  let updated = false;
  
  try {
    // Parse the value based on the setting
    let parsedValue = value;
    if (value.toLowerCase() === 'true') parsedValue = true;
    else if (value.toLowerCase() === 'false') parsedValue = false;
    else if (!isNaN(value)) parsedValue = Number(value);
    
    // Update the specific setting
    if (category === 'rateLimits') {
      if (config.rateLimits.verify[setting] !== undefined) {
        config.rateLimits.verify[setting] = parsedValue;
        updated = true;
      } else if (config.rateLimits.engagement[setting] !== undefined) {
        config.rateLimits.engagement[setting] = parsedValue;
        updated = true;
      }
    } else if (category === 'engagement') {
      if (config.engagement[setting] !== undefined) {
        config.engagement[setting] = parsedValue;
        updated = true;
      } else if (config.engagement.engagementTypes[setting] !== undefined) {
        config.engagement.engagementTypes[setting] = parsedValue;
        updated = true;
      }
    } else if (category === 'cache') {
      if (config.cache[setting] !== undefined) {
        config.cache[setting] = parsedValue;
        updated = true;
      } else if (config.cache.ttl[setting] !== undefined) {
        config.cache.ttl[setting] = parsedValue;
        updated = true;
      }
    } else if (category === 'discord') {
      if (config.discord[setting] !== undefined) {
        config.discord[setting] = parsedValue;
        updated = true;
      }
    } else if (category === 'twitter') {
      if (config.twitter[setting] !== undefined) {
        config.twitter[setting] = parsedValue;
        updated = true;
      }
    }
    
    if (updated) {
      await settingsManager.updateBotConfig(config);
      
      const embed = new EmbedBuilder()
        .setColor(0x00ff00)
        .setTitle('✅ Setting Updated')
        .setDescription(`**${category}.${setting}** has been updated to: **${parsedValue}**`)
        .setTimestamp();
      
      await interaction.reply({ embeds: [embed] });
    } else {
      await interaction.reply({ 
        content: `❌ Setting **${category}.${setting}** not found or cannot be updated.`,
        ephemeral: true 
      });
    }
  } catch (error) {
    Logger.error(`[SETTINGS_CMD] Error updating setting:`, error);
    await interaction.reply({ 
      content: '❌ Error updating setting. Please check the value format.',
      ephemeral: true 
    });
  }
}

async function handleViewStats(interaction) {
  const category = interaction.options.getString('category') || 'all';
  const stats = await settingsManager.getStatistics();
  
  const embed = new EmbedBuilder()
    .setColor(0x0099ff)
    .setTitle('📊 Bot Statistics')
    .setTimestamp();
  
  if (category === 'all' || category === 'cache') {
    embed.addFields({
      name: '🗄️ Cache Statistics',
      value: `**Total Requests:** ${stats.cache.totalRequests}\n` +
             `**Hits:** ${stats.cache.hits}\n` +
             `**Misses:** ${stats.cache.misses}\n` +
             `**Hit Rate:** ${stats.cache.hitRate.toFixed(2)}%\n` +
             `**Last Updated:** ${new Date(stats.cache.lastUpdated).toLocaleString()}`,
      inline: false
    });
  }
  
  if (category === 'all' || category === 'api') {
    embed.addFields({
      name: '🌐 API Statistics',
      value: `**Total Calls:** ${stats.api.totalCalls}\n` +
             `**Successful:** ${stats.api.successfulCalls}\n` +
             `**Failed:** ${stats.api.failedCalls}\n` +
             `**Avg Response Time:** ${stats.api.averageResponseTime.toFixed(2)}ms\n` +
             `**Last Updated:** ${new Date(stats.api.lastUpdated).toLocaleString()}`,
      inline: false
    });
  }
  
  if (category === 'all' || category === 'engagement') {
    embed.addFields({
      name: '🎯 Engagement Statistics',
      value: `**Total Engagements:** ${stats.engagement.totalEngagements}\n` +
             `**Successful:** ${stats.engagement.successfulVerifications}\n` +
             `**Failed:** ${stats.engagement.failedVerifications}\n` +
             `**Likes Verified:** ${stats.engagement.likesVerified}\n` +
             `**Comments Verified:** ${stats.engagement.commentsVerified}\n` +
             `**Last Updated:** ${new Date(stats.engagement.lastUpdated).toLocaleString()}`,
      inline: false
    });
  }
  
  if (category === 'all' || category === 'users') {
    embed.addFields({
      name: '👥 User Statistics',
      value: `**Total Users:** ${stats.users.totalUsers}\n` +
             `**Verified Users:** ${stats.users.verifiedUsers}\n` +
             `**Active Users:** ${stats.users.activeUsers}\n` +
             `**Total Points Awarded:** ${stats.users.totalPointsAwarded}\n` +
             `**Last Updated:** ${new Date(stats.users.lastUpdated).toLocaleString()}`,
      inline: false
    });
  }
  
  await interaction.reply({ embeds: [embed] });
}

async function handleUserManagement(interaction) {
  const action = interaction.options.getString('action');
  const userId = interaction.options.getString('user_id');
  
  if (action === 'list') {
    const users = await settingsManager.getAllUsers();
    
    const embed = new EmbedBuilder()
      .setColor(0x0099ff)
      .setTitle('👥 All Users')
      .setDescription(`Total users: **${users.length}**`)
      .setTimestamp();
    
    if (users.length > 0) {
      const userList = users.slice(0, 10).map(user => 
        `**${user.username}** (${user.discordId})\n` +
        `Points: ${user.points || 0} | Engagements: ${user.totalEngagements || 0} | Verified: ${user.isVerified ? '✅' : '❌'}`
      ).join('\n\n');
      
      embed.addFields({
        name: 'User List (Top 10)',
        value: userList,
        inline: false
      });
      
      if (users.length > 10) {
        embed.setFooter({ text: `Showing 10 of ${users.length} users` });
      }
    }
    
    await interaction.reply({ embeds: [embed] });
    
  } else if (action === 'view') {
    if (!userId) {
      await interaction.reply({ 
        content: '❌ Please provide a user ID to view.',
        ephemeral: true 
      });
      return;
    }
    
    const user = await settingsManager.getUser(userId);
    
    if (!user) {
      await interaction.reply({ 
        content: '❌ User not found.',
        ephemeral: true 
      });
      return;
    }
    
    const embed = new EmbedBuilder()
      .setColor(0x0099ff)
      .setTitle(`👤 User: ${user.username}`)
      .addFields(
        { name: 'Discord ID', value: user.discordId, inline: true },
        { name: 'Twitter Handle', value: user.twitterHandle || 'Not set', inline: true },
        { name: 'Points', value: user.points?.toString() || '0', inline: true },
        { name: 'Total Engagements', value: user.totalEngagements?.toString() || '0', inline: true },
        { name: 'Verified', value: user.isVerified ? '✅' : '❌', inline: true },
        { name: 'Last Engagement', value: user.lastEngagement ? new Date(user.lastEngagement).toLocaleString() : 'Never', inline: true },
        { name: 'Created', value: new Date(user.createdAt).toLocaleString(), inline: true },
        { name: 'Updated', value: new Date(user.updatedAt).toLocaleString(), inline: true }
      )
      .setTimestamp();
    
    await interaction.reply({ embeds: [embed] });
    
  } else if (action === 'update') {
    if (!userId) {
      await interaction.reply({ 
        content: '❌ Please provide a user ID to update.',
        ephemeral: true 
      });
      return;
    }
    
    // For now, just show available fields
    const embed = new EmbedBuilder()
      .setColor(0xffff00)
      .setTitle('⚠️ User Update')
      .setDescription('User updates are currently limited. Available fields:\n' +
                     '• points\n' +
                     '• totalEngagements\n' +
                     '• isVerified\n' +
                     '• twitterHandle\n' +
                     '• verificationCode')
      .setTimestamp();
    
    await interaction.reply({ embeds: [embed] });
  }
}

export default { data, execute }; 