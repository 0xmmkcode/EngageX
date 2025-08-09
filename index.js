import { Client, GatewayIntentBits, Collection } from 'discord.js';
import { readdirSync } from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import express from 'express';
import config from './config.js';
import Logger from './utils/logger.js';
import redisHealth from './utils/redisHealth.js';
import botStatsApi, { setDiscordClient } from './api/bot-stats.js';
import authApi from './api/auth.js';
import botControlApi, { setDiscordClient as setBotControlClient } from './api/bot-control.js';
import logsApi from './api/logs.js';
import settingsSync from './utils/settingsSync.js';
import AuthService from './utils/auth.js';
import cookieParser from 'cookie-parser';
// import './deploy-command.js'; // registers slash commands on every bot start

Logger.info('[INDEX] Bot stats API imported successfully');
Logger.info('[INDEX] Bot stats API router:', typeof botStatsApi);

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds, 
    GatewayIntentBits.GuildMessages, 
    GatewayIntentBits.GuildMembers, 
    GatewayIntentBits.GuildPresences
  ]
});

client.commands = new Collection();

// Setup Express server for bot stats API
const app = express();
const API_PORT = process.env.API_PORT || 3001;

app.use(express.json());
app.use(cookieParser());

// Authentication routes (public)
app.use('/api/auth', authApi);

// Public status endpoint for monitoring
app.get('/api/status', async (req, res) => {
  try {
    const botStats = await import('./utils/botStats.js');
    const status = await botStats.default.getBotStatus(client);
    res.json(status);
  } catch (error) {
    Logger.error('[INDEX] Error getting public bot status:', error);
    res.status(500).json({ error: 'Failed to get bot status' });
  }
});

// Protected bot stats routes
app.use('/api/bot-stats', AuthService.authenticate, AuthService.requirePermission('dashboard'), botStatsApi);

// Protected bot control routes
app.use('/api/bot-control', AuthService.authenticate, AuthService.requirePermission('botControl'), botControlApi);

// Public logs route for testing
app.use('/api/logs', logsApi);
Logger.info('[INDEX] Public logs API registered at /api/logs');

// Protected bot logs routes
Logger.info('[INDEX] About to register bot logs API');
try {
  app.use('/api/bot-logs', logsApi);
  Logger.info('[INDEX] Bot logs API registered at /api/bot-logs (no auth)');
} catch (error) {
  Logger.error('[INDEX] Error registering bot logs API:', error);
}

// Set Discord client for the APIs immediately (fallback)
setDiscordClient(client);
setBotControlClient(client);
Logger.info('[INDEX] Discord client passed to bot control API immediately');

// Load Commands
Logger.info('[INDEX] Loading bot commands...');
for (const file of readdirSync('./commands')) {
  const command = await import(`./commands/${file}`);
  client.commands.set(command.default.data.name, command.default);
  Logger.info(`[INDEX] Loaded command: ${command.default.data.name}`);
}
Logger.info(`[INDEX] Loaded ${client.commands.size} commands`);

// Load Events
Logger.info('[INDEX] Loading bot events...');
for (const file of readdirSync('./events')) {
  const event = await import(`./events/${file}`);
  const eventName = file.split('.')[0];
  client.on(eventName, (...args) => event.default(...args, client));
  Logger.info(`[INDEX] Loaded event: ${eventName}`);
}
Logger.info('[INDEX] All events loaded');

// Set Discord client for the APIs after bot is ready
client.once('ready', () => {
  Logger.info('[INDEX] Bot ready event fired, setting up Discord client references');
  setDiscordClient(client);
  setBotControlClient(client);
  Logger.info('[INDEX] Discord client passed to bot control API after ready event');
  
  // Set bot status to online
  client.user.setStatus('online').then(() => {
    Logger.info('[INDEX] Bot status set to online');
  }).catch((error) => {
    Logger.error('[INDEX] Failed to set bot status:', error);
  });
});

// Connect MongoDB
Logger.info('[INDEX] Connecting to MongoDB...');
mongoose.connect(config.mongoUri).then(async () => {
  Logger.success('✅ MongoDB connected');
  
  // Initialize settings sync after MongoDB connection
  Logger.info('[INDEX] Initializing settings sync...');
  await settingsSync.initialize();
  
  // Initialize authentication system
  Logger.info('[INDEX] Initializing authentication system...');
  await AuthService.initializeAuth();
  Logger.info('[INDEX] Authentication system initialized');
});

// Check Redis Health on startup
setTimeout(async () => {
  try {
    const health = await redisHealth.checkHealth();
    if (health.status === 'healthy') {
      Logger.success('✅ Redis connected and healthy');
    } else {
      Logger.warn('⚠️ Redis health check failed:', health.error);
    }
  } catch (error) {
    Logger.error('❌ Redis health check error:', error);
  }
}, 5000); // Wait 5 seconds for Redis to be ready

// Retry Redis connection if initial check fails
setTimeout(async () => {
  try {
    const health = await redisHealth.checkHealth();
    if (health.status === 'healthy') {
      Logger.success('✅ Redis connection established on retry');
    } else {
      Logger.warn('⚠️ Redis still not available, continuing without Redis');
    }
  } catch (error) {
    Logger.warn('⚠️ Redis connection failed, continuing without Redis:', error.message);
  }
}, 10000); // Retry after 10 seconds

// Start API server
app.listen(API_PORT, () => {
  Logger.success(`✅ Bot stats API server running on port ${API_PORT}`);
  Logger.info(`[INDEX] API server started on port ${API_PORT}`);
  Logger.info(`[INDEX] Available API endpoints:`);
  Logger.info(`[INDEX] - POST /api/bot-control`);
  Logger.info(`[INDEX] - GET /api/bot-control/status`);
  Logger.info(`[INDEX] - GET /api/bot-stats`);
  Logger.info(`[INDEX] - POST /api/auth/login`);
});

// Start Bot
Logger.info('[INDEX] Starting Discord bot login...');
client.login(config.token).then(() => {
  Logger.info('[INDEX] Discord bot login initiated');
}).catch((error) => {
  Logger.error('[INDEX] Failed to login Discord bot:', error);
});
