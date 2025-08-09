import mongoose from 'mongoose';

const activitySchema = new mongoose.Schema({
  // Activity identification
  type: {
    type: String,
    required: true,
    enum: [
      'user_verified_account',
      'user_checked_status', 
      'user_verified_post',
      'user_joined_server',
      'user_left_server',
      'user_linked_twitter',
      'user_unlinked_twitter',
      'command_executed',
      'post_added',
      'post_removed',
      'settings_updated',
      'bot_started',
      'bot_stopped',
      'error_occurred'
    ]
  },
  
  // User information
  userId: {
    type: String,
    required: false // Some activities might not be user-specific
  },
  username: {
    type: String,
    required: false
  },
  userDisplayName: {
    type: String,
    required: false
  },
  
  // Activity details
  title: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  
  // Additional context data
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  
  // Discord context
  guildId: {
    type: String,
    required: false
  },
  channelId: {
    type: String,
    required: false
  },
  
  // Status and categorization
  status: {
    type: String,
    enum: ['success', 'warning', 'error', 'info'],
    default: 'info'
  },
  category: {
    type: String,
    enum: ['user_action', 'system', 'moderation', 'verification', 'command'],
    default: 'user_action'
  },
  
  // Timestamps
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  },
  
  // For grouping related activities
  sessionId: {
    type: String,
    required: false
  }
}, {
  timestamps: true // Adds createdAt and updatedAt
});

// Indexes for better query performance
activitySchema.index({ timestamp: -1 });
activitySchema.index({ type: 1, timestamp: -1 });
activitySchema.index({ userId: 1, timestamp: -1 });
activitySchema.index({ status: 1, timestamp: -1 });
activitySchema.index({ category: 1, timestamp: -1 });

// Compound indexes
activitySchema.index({ guildId: 1, timestamp: -1 });
activitySchema.index({ type: 1, status: 1, timestamp: -1 });

// Virtual for formatted timestamp
activitySchema.virtual('timeAgo').get(function() {
  const now = new Date();
  const diff = now - this.timestamp;
  
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return this.timestamp.toLocaleDateString();
});

// Static methods for common queries
activitySchema.statics.getRecentActivities = function(limit = 50, type = null, userId = null) {
  const query = {};
  if (type) query.type = type;
  if (userId) query.userId = userId;
  
  return this.find(query)
    .sort({ timestamp: -1 })
    .limit(limit)
    .exec();
};

activitySchema.statics.getActivitiesByDateRange = function(startDate, endDate, type = null) {
  const query = {
    timestamp: {
      $gte: startDate,
      $lte: endDate
    }
  };
  if (type) query.type = type;
  
  return this.find(query)
    .sort({ timestamp: -1 })
    .exec();
};

activitySchema.statics.getActivityStats = function(days = 7) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  
  return this.aggregate([
    {
      $match: {
        timestamp: { $gte: startDate }
      }
    },
    {
      $group: {
        _id: '$type',
        count: { $sum: 1 },
        lastActivity: { $max: '$timestamp' }
      }
    },
    {
      $sort: { count: -1 }
    }
  ]);
};

// Method to clean old activities (keep only last 30 days)
activitySchema.statics.cleanOldActivities = function() {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  
  return this.deleteMany({
    timestamp: { $lt: thirtyDaysAgo }
  });
};

const Activity = mongoose.model('Activity', activitySchema);

export default Activity;