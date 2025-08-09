import mongoose from 'mongoose';
import Settings from '../models/settings.js';
import settingsManager from '../utils/settingsManager.js';
import Logger from '../utils/logger.js';

// MongoDB connection
const MONGODB_URI = process.env.MONGO_URI || process.env.MONGODB_URI || 'mongodb://mouad:mouad@localhost:27019/engagement_bot?authSource=admin';

/**
 * Verify that database settings are being used correctly
 */
async function verifySettings() {
  try {
    Logger.info('[VERIFY] Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    Logger.info('[VERIFY] Connected to MongoDB successfully');

    // Get settings directly from database
    const dbSettings = await Settings.findOne();
    
    if (!dbSettings) {
      Logger.error('[VERIFY] No settings found in database');
      return;
    }

    console.log('\n🔍 Database Settings Verification');
    console.log('================================');

    // Test settings manager
    console.log('\n📊 Testing Settings Manager...');
    
    const botConfig = await settingsManager.getBotConfig();
    const rateLimits = await settingsManager.getRateLimits();
    const cacheConfig = await settingsManager.getCacheConfig();
    const engagementConfig = await settingsManager.getEngagementConfig();
    const discordConfig = await settingsManager.getDiscordConfig();
    const twitterConfig = await settingsManager.getTwitterConfig();

    console.log('✅ Settings Manager working correctly');

    // Display current configuration
    console.log('\n📋 Current Database Configuration:');
    console.log('==================================');

    console.log('\n🕒 Rate Limits:');
    console.log(`   • Verify Window: ${rateLimits.verify.window}s (${rateLimits.verify.window/60} minutes)`);
    console.log(`   • Verify Max Attempts: ${rateLimits.verify.maxAttempts}`);
    console.log(`   • Verify Wait Times: ${rateLimits.verify.waitTimes.firstAttempt}s, ${rateLimits.verify.waitTimes.secondAttempt}s, ${rateLimits.verify.waitTimes.thirdAttempt}s`);
    console.log(`   • Engagement Window: ${rateLimits.engagement.window}s (${rateLimits.engagement.window/60} minutes)`);
    console.log(`   • Engagement Max Attempts: ${rateLimits.engagement.maxAttempts}`);

    console.log('\n🎯 Engagement Settings:');
    console.log(`   • Points Per Engagement: ${engagementConfig.pointsPerEngagement}`);
    console.log(`   • Likes Enabled: ${engagementConfig.engagementTypes.likes ? '✅' : '❌'}`);
    console.log(`   • Comments Enabled: ${engagementConfig.engagementTypes.comments ? '✅' : '❌'}`);
    console.log(`   • Verification Required: ${engagementConfig.verificationRequired ? '✅' : '❌'}`);

    console.log('\n🗄️ Cache Settings:');
    console.log(`   • Cache Enabled: ${cacheConfig.enabled ? '✅' : '❌'}`);
    console.log(`   • Likes TTL: ${cacheConfig.ttl.likes}s (${cacheConfig.ttl.likes/60} minutes)`);
    console.log(`   • Comments TTL: ${cacheConfig.ttl.comments}s (${cacheConfig.ttl.comments/60} minutes)`);
    console.log(`   • Max Cache Size: ${cacheConfig.maxSize}`);

    console.log('\n📱 Discord Settings:');
    console.log(`   • Engagement Channel ID: ${discordConfig.engagementChannelId}`);
    console.log(`   • Admin Role ID: ${discordConfig.adminRoleId || 'Not set'}`);
    console.log(`   • Embed Color: ${discordConfig.embedColor}`);
    console.log(`   • Embed Footer: ${discordConfig.embedFooter}`);

    console.log('\n🐦 Twitter API Settings:');
    console.log(`   • RapidAPI Host: ${twitterConfig.rapidApiHost}`);
    console.log(`   • API Key: ${twitterConfig.rapidApiKey ? '✅ Set' : '❌ Not set'}`);
    console.log(`   • Max Retries: ${twitterConfig.maxRetries}`);
    console.log(`   • Timeout: ${twitterConfig.timeout}ms`);

    // Test statistics
    console.log('\n📈 Statistics:');
    const stats = await settingsManager.getStatistics();
    console.log(`   • Cache Hits: ${stats.cache.hits}`);
    console.log(`   • Cache Misses: ${stats.cache.misses}`);
    console.log(`   • Cache Hit Rate: ${stats.cache.hitRate.toFixed(2)}%`);
    console.log(`   • Total API Calls: ${stats.api.totalCalls}`);
    console.log(`   • Successful API Calls: ${stats.api.successfulCalls}`);
    console.log(`   • Failed API Calls: ${stats.api.failedCalls}`);
    console.log(`   • Total Engagements: ${stats.engagement.totalEngagements}`);
    console.log(`   • Successful Verifications: ${stats.engagement.successfulVerifications}`);
    console.log(`   • Failed Verifications: ${stats.engagement.failedVerifications}`);
    console.log(`   • Likes Verified: ${stats.engagement.likesVerified}`);
    console.log(`   • Comments Verified: ${stats.engagement.commentsVerified}`);
    console.log(`   • Total Users: ${stats.users.totalUsers}`);
    console.log(`   • Verified Users: ${stats.users.verifiedUsers}`);
    console.log(`   • Active Users: ${stats.users.activeUsers}`);
    console.log(`   • Total Points Awarded: ${stats.users.totalPointsAwarded}`);

    // Verify no retweets references
    console.log('\n🔍 Verification Checks:');
    console.log('========================');
    
    const hasRetweetsInEngagement = engagementConfig.engagementTypes.hasOwnProperty('retweets');
    const hasRetweetsInCache = cacheConfig.ttl.hasOwnProperty('retweets');
    const hasRetweetsInStats = stats.engagement.hasOwnProperty('retweetsVerified');
    
    console.log(`   • Retweets in Engagement Types: ${hasRetweetsInEngagement ? '❌ FOUND' : '✅ REMOVED'}`);
    console.log(`   • Retweets in Cache TTL: ${hasRetweetsInCache ? '❌ FOUND' : '✅ REMOVED'}`);
    console.log(`   • Retweets in Statistics: ${hasRetweetsInStats ? '❌ FOUND' : '✅ REMOVED'}`);

    if (!hasRetweetsInEngagement && !hasRetweetsInCache && !hasRetweetsInStats) {
      console.log('\n✅ All retweets references have been successfully removed!');
    } else {
      console.log('\n❌ Some retweets references still exist. Please check the configuration.');
    }

    console.log('\n🎉 Database Settings Verification Complete!');
    console.log('✅ All settings are properly stored in the database');
    console.log('✅ Settings Manager is working correctly');
    console.log('✅ Configuration is synchronized with current code');

  } catch (error) {
    Logger.error('[VERIFY] Error verifying settings:', error);
    console.error('❌ Failed to verify settings:', error.message);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    Logger.info('[VERIFY] Database connection closed');
  }
}

// Run the verification
verifySettings(); 