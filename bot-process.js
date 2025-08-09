import { Client, GatewayIntentBits, Collection } from 'discord.js';
import { readdirSync } from 'fs';
import mongoose from 'mongoose';
import express from 'express';
import config from './config.js';
import Logger from './utils/logger.js';
import redisHealth from './utils/redisHealth.js';
import settingsSync from './utils/settingsSync.js';

// This file contains ONLY the Discord bot logic, no API server
Logger.info('[BOT_PROCESS] Starting Discord bot process...');

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages]
});

client.commands = new Collection();

// Setup internal API server for Discord stats
const app = express();
const INTERNAL_PORT = process.env.INTERNAL_BOT_PORT || 3002;

app.use(express.json());

// Discord stats endpoint
app.get('/discord/stats', async (req, res) => {
  try {
    if (!client || !client.isReady()) {
      return res.status(503).json({ error: 'Discord client not ready' });
    }

    const guildsData = [];
    
    for (const guild of client.guilds.cache.values()) {
      try {
        // Fetch all members if not already cached
        if (guild.members.cache.size < guild.memberCount) {
          Logger.info(`[BOT_PROCESS] Fetching all members for guild ${guild.name} (${guild.members.cache.size}/${guild.memberCount} cached)`);
          try {
            await guild.members.fetch({ 
              limit: 0, // Fetch all members
              withPresences: true, // Include presence data
              time: 30000 // 30 second timeout
            });
            Logger.info(`[BOT_PROCESS] Successfully fetched ${guild.members.cache.size} members for guild ${guild.name}`);
          } catch (fetchError) {
            Logger.warn(`[BOT_PROCESS] Could not fetch all members for guild ${guild.name}: ${fetchError.message}. Using cached members (${guild.members.cache.size})`);
          }
        }

        // Log status distribution for debugging
        const statusCounts = {
          online: guild.members.cache.filter(m => m.presence?.status === 'online').size,
          idle: guild.members.cache.filter(m => m.presence?.status === 'idle').size,
          dnd: guild.members.cache.filter(m => m.presence?.status === 'dnd').size,
          offline: guild.members.cache.filter(m => !m.presence || m.presence.status === 'offline').size,
          total: guild.members.cache.size
        };
        Logger.info(`[BOT_PROCESS] Status distribution for ${guild.name}:`, statusCounts);

        guildsData.push({
          id: guild.id,
          name: guild.name,
          memberCount: guild.memberCount,
          ownerId: guild.ownerId,
          createdAt: guild.createdAt,
          channels: guild.channels.cache.map(channel => ({
            id: channel.id,
            name: channel.name,
            type: channel.type,
            position: channel.position,
            parentId: channel.parentId
          })),
          roles: guild.roles.cache.map(role => ({
            id: role.id,
            name: role.name,
            color: role.color,
            position: role.position,
            permissions: role.permissions.toArray(),
            mentionable: role.mentionable,
            hoist: role.hoist
          })),
          members: guild.members.cache.map(member => {
            const memberData = {
              id: member.id,
              username: member.user.username,
              displayName: member.displayName,
              joinedAt: member.joinedAt,
              roles: member.roles.cache.map(role => ({
                id: role.id,
                name: role.name,
                color: role.color,
                position: role.position
              })),
              avatar: member.user.avatar,
              status: member.presence?.status || 'offline',
              activities: member.presence?.activities?.map(activity => ({
                name: activity.name || 'Unknown Activity',
                type: activity.type || 0,
                state: activity.state || null,
                details: activity.details || null
              })) || [],
              isBot: member.user.bot,
              premiumSince: member.premiumSince,
              nickname: member.nickname
            };
            return memberData;
          })
        });
      } catch (guildError) {
        Logger.error(`[BOT_PROCESS] Error fetching data for guild ${guild.name}:`, guildError);
        // Add guild with basic info even if member fetch fails
        guildsData.push({
          id: guild.id,
          name: guild.name,
          memberCount: guild.memberCount,
          ownerId: guild.ownerId,
          createdAt: guild.createdAt,
          channels: [],
          roles: [],
          members: [],
          error: 'Failed to fetch guild data'
        });
      }
    }

    const totalUsers = guildsData.reduce((sum, guild) => sum + guild.memberCount, 0);
    const totalChannels = guildsData.reduce((sum, guild) => sum + guild.channels.length, 0);
    const totalRoles = guildsData.reduce((sum, guild) => sum + guild.roles.length, 0);

    Logger.info(`[BOT_PROCESS] Discord stats requested - ${guildsData.length} guilds, ${totalUsers} users`);

    res.json({
      guilds: guildsData,
      totalGuilds: guildsData.length,
      totalUsers,
      totalChannels,
      totalRoles,
      timestamp: new Date().toISOString(),
      botUser: client.user ? {
        id: client.user.id,
        username: client.user.username,
        discriminator: client.user.discriminator,
        avatar: client.user.avatar
      } : null
    });
  } catch (error) {
    Logger.error('[BOT_PROCESS] Error getting Discord stats:', error);
    res.status(500).json({ error: 'Failed to get Discord stats' });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    discordReady: client?.isReady() || false,
    guilds: client?.guilds?.cache?.size || 0,
    timestamp: new Date().toISOString()
  });
});

// Start internal API server
app.listen(INTERNAL_PORT, () => {
  Logger.info(`[BOT_PROCESS] Internal API server running on port ${INTERNAL_PORT}`);
});

// Load Commands
Logger.info('[BOT_PROCESS] Loading bot commands...');
for (const file of readdirSync('./commands')) {
  const command = await import(`./commands/${file}`);
  client.commands.set(command.default.data.name, command.default);
  Logger.info(`[BOT_PROCESS] Loaded command: ${command.default.data.name}`);
}
Logger.info(`[BOT_PROCESS] Loaded ${client.commands.size} commands`);

// Load Events
Logger.info('[BOT_PROCESS] Loading bot events...');
for (const file of readdirSync('./events')) {
  const event = await import(`./events/${file}`);
  const eventName = file.split('.')[0];
  client.on(eventName, (...args) => event.default(...args, client));
  Logger.info(`[BOT_PROCESS] Loaded event: ${eventName}`);
}
Logger.info('[BOT_PROCESS] All events loaded');

// Bot ready event
client.once('ready', () => {
  Logger.info('[BOT_PROCESS] Discord bot is ready!');
  Logger.info(`[BOT_PROCESS] Logged in as ${client.user.tag}`);
  
  // Set bot status to online
  try {
    client.user.setStatus('online');
    Logger.info('[BOT_PROCESS] Bot status set to online');
  } catch (error) {
    Logger.error('[BOT_PROCESS] Failed to set bot status:', error);
  }
  
  // Send ready signal to parent process
  if (process.send) {
    process.send({ type: 'ready', user: client.user.tag });
  }
});

// Handle bot errors
client.on('error', (error) => {
  Logger.error('[BOT_PROCESS] Discord client error:', error);
  if (process.send) {
    process.send({ type: 'error', error: error.message });
  }
});

// Handle process termination signals
process.on('SIGTERM', () => {
  Logger.info('[BOT_PROCESS] Received SIGTERM, shutting down gracefully...');
  client.destroy();
  process.exit(0);
});

process.on('SIGINT', () => {
  Logger.info('[BOT_PROCESS] Received SIGINT, shutting down gracefully...');
  client.destroy();
  process.exit(0);
});

// Connect MongoDB
Logger.info('[BOT_PROCESS] Connecting to MongoDB...');
mongoose.connect(config.mongoUri).then(async () => {
  Logger.success('[BOT_PROCESS] ✅ MongoDB connected');
  
  // Initialize settings sync after MongoDB connection
  Logger.info('[BOT_PROCESS] Initializing settings sync...');
  await settingsSync.initialize();
  
  // Start Discord bot
  Logger.info('[BOT_PROCESS] Starting Discord bot login...');
  client.login(config.token).then(() => {
    Logger.info('[BOT_PROCESS] Discord bot login initiated');
  }).catch((error) => {
    Logger.error('[BOT_PROCESS] Failed to login Discord bot:', error);
    if (process.send) {
      process.send({ type: 'login_error', error: error.message });
    }
    process.exit(1);
  });
}).catch((error) => {
  Logger.error('[BOT_PROCESS] MongoDB connection failed:', error);
  if (process.send) {
    process.send({ type: 'mongodb_error', error: error.message });
  }
  process.exit(1);
});

// Check Redis Health on startup
setTimeout(async () => {
  try {
    const health = await redisHealth.checkHealth();
    if (health.status === 'healthy') {
      Logger.success('[BOT_PROCESS] ✅ Redis connected and healthy');
    } else {
      Logger.warn('[BOT_PROCESS] ⚠️ Redis health check failed:', health.error);
    }
  } catch (error) {
    Logger.error('[BOT_PROCESS] ❌ Redis health check error:', error);
  }
}, 5000); // Wait 5 seconds for Redis to be ready

Logger.info('[BOT_PROCESS] Bot process initialized');