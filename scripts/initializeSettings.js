import mongoose from 'mongoose';
import Settings from '../models/settings.js';
import Logger from '../utils/logger.js';

// MongoDB connection
const MONGODB_URI = process.env.MONGO_URI || process.env.MONGODB_URI || 'mongodb://mouad:mouad@localhost:27019/engagement_bot?authSource=admin';

/**
 * Initialize database with current settings
 */
async function initializeSettings() {
  try {
    Logger.info('[INIT] Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    Logger.info('[INIT] Connected to MongoDB successfully');

    // Check if settings already exist
    const existingSettings = await Settings.findOne();
    
    if (existingSettings) {
      Logger.info('[INIT] Settings already exist in database');
      Logger.info('[INIT] Current settings:', JSON.stringify(existingSettings.getBotConfig(), null, 2));
      return;
    }

    Logger.info('[INIT] Creating initial settings...');

    // Create initial settings with current configuration
    const initialSettings = new Settings({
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
        
        // Engagement Settings
        engagement: {
          pointsPerEngagement: 15,
          engagementTypes: {
            likes: true,
            comments: true
          },
          verificationRequired: true
        },
        
        // Cache Settings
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
      },
      
      // Statistics
      statistics: {
        // Cache Statistics
        cache: {
          hits: 0,
          misses: 0,
          totalRequests: 0,
          hitRate: 0,
          lastUpdated: new Date()
        },
        
        // API Statistics
        api: {
          totalCalls: 0,
          successfulCalls: 0,
          failedCalls: 0,
          averageResponseTime: 0,
          lastUpdated: new Date()
        },
        
        // Engagement Statistics
        engagement: {
          totalEngagements: 0,
          successfulVerifications: 0,
          failedVerifications: 0,
          likesVerified: 0,
          commentsVerified: 0,
          lastUpdated: new Date()
        },
        
        // User Statistics
        users: {
          totalUsers: 0,
          verifiedUsers: 0,
          activeUsers: 0,
          totalPointsAwarded: 0,
          lastUpdated: new Date()
        }
      },
      
      // User Data (empty initially)
      users: [],
      
      // System Metadata
      metadata: {
        version: '1.0.0',
        lastBackup: null,
        maintenanceMode: false,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    });

    // Save the settings
    await initialSettings.save();
    
    Logger.info('[INIT] Settings created successfully');
    Logger.info('[INIT] Initial configuration:', JSON.stringify(initialSettings.getBotConfig(), null, 2));
    
    // Display summary
    console.log('\n🎉 Database Initialization Complete!');
    console.log('📊 Settings Summary:');
    console.log('   • Rate Limits: Verify (2 attempts, 30min window)');
    console.log('   • Engagement: 15 points per engagement');
    console.log('   • Cache: Likes (5min), Comments (15min)');
    console.log('   • Discord: Channel ID 1402992235603034133');
    console.log('   • Twitter API: RapidAPI configured');
    console.log('\n✅ Database is ready for use!');

  } catch (error) {
    Logger.error('[INIT] Error initializing settings:', error);
    console.error('❌ Failed to initialize database:', error.message);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    Logger.info('[INIT] Database connection closed');
  }
}

// Run the initialization
initializeSettings(); 