import mongoose from 'mongoose';
import Settings from '../models/settings.js';
import Logger from '../utils/logger.js';

// MongoDB connection
const MONGODB_URI = process.env.MONGO_URI || process.env.MONGODB_URI || 'mongodb://mouad:mouad@localhost:27019/engagement_bot?authSource=admin';

/**
 * Update existing settings to remove retweets and ensure current configuration
 */
async function updateSettings() {
  try {
    Logger.info('[UPDATE] Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    Logger.info('[UPDATE] Connected to MongoDB successfully');

    // Get existing settings
    const existingSettings = await Settings.findOne();
    
    if (!existingSettings) {
      Logger.error('[UPDATE] No settings found in database');
      return;
    }

    Logger.info('[UPDATE] Found existing settings, updating...');

    // Update the settings to remove retweets and ensure current configuration
    const updatedConfig = {
      botConfig: {
        // Rate Limiting Settings
        rateLimits: {
          verify: {
            window: 1800, // 30 minutes
            maxAttempts: 2,
            waitTimes: {
              firstAttempt: 0, // 0 minutes
              secondAttempt: 300, // 5 minutes
              thirdAttempt: 3600 // 1 hour
            }
          },
          engagement: {
            window: 3600, // 1 hour
            maxAttempts: 1
          }
        },
        
        // Engagement Settings (removed retweets)
        engagement: {
          pointsPerEngagement: 15,
          engagementTypes: {
            likes: true,
            comments: true
          },
          verificationRequired: true
        },
        
        // Cache Settings (removed retweets)
        cache: {
          enabled: true,
          ttl: {
            likes: 300, // 5 minutes
            comments: 900 // 15 minutes
          },
          maxSize: 1000
        },
        
        // Discord Settings
        discord: {
          engagementChannelId: '1402992235603034133',
          adminRoleId: '',
          embedColor: '#0099ff',
          embedFooter: 'Engagement Bot'
        },
        
        // Twitter API Settings
        twitter: {
          rapidApiKey: '850e72f045msh60733e803e4d255p1e728ejsn14467f5228c1',
          rapidApiHost: 'twitter154.p.rapidapi.com',
          maxRetries: 3,
          timeout: 10000
        }
      }
    };

    // Update the settings
    existingSettings.botConfig = updatedConfig.botConfig;
    existingSettings.metadata.updatedAt = new Date();
    
    await existingSettings.save();
    
    Logger.info('[UPDATE] Settings updated successfully');
    Logger.info('[UPDATE] Updated configuration:', JSON.stringify(existingSettings.getBotConfig(), null, 2));
    
    // Display summary
    console.log('\n🎉 Database Settings Updated!');
    console.log('📊 Changes Made:');
    console.log('   ❌ Removed retweets from engagement types');
    console.log('   ❌ Removed retweets from cache TTL');
    console.log('   ✅ Updated to current configuration');
    console.log('\n📋 Current Settings:');
    console.log('   • Rate Limits: Verify (2 attempts, 30min window)');
    console.log('   • Engagement: 15 points per engagement');
    console.log('   • Cache: Likes (5min), Comments (15min)');
    console.log('   • Discord: Channel ID 1402992235603034133');
    console.log('   • Twitter API: RapidAPI configured');
    console.log('\n✅ Database is now synchronized with current settings!');

  } catch (error) {
    Logger.error('[UPDATE] Error updating settings:', error);
    console.error('❌ Failed to update database:', error.message);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    Logger.info('[UPDATE] Database connection closed');
  }
}

// Run the update
updateSettings(); 