import express from 'express';
import Activity from '../models/activity.js';
import Logger from '../utils/logger.js';
import cors from 'cors';

const router = express.Router();

// Enable CORS for admin dashboard
router.use(cors({
  origin: process.env.ADMIN_DASHBOARD_URL || 'http://localhost:3000',
  credentials: true
}));

// GET /api/activity - Get recent activities with filtering and pagination
router.get('/', async (req, res) => {
  try {
    Logger.info('[ACTIVITY_API] GET activities request received');
    
    const {
      limit = 50,
      page = 1,
      type,
      userId,
      status,
      category,
      days = 30
    } = req.query;

    // Build query
    const query = {};
    
    // Date filter (last N days)
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));
    query.timestamp = { $gte: startDate };
    
    // Optional filters
    if (type) query.type = type;
    if (userId) query.userId = userId;
    if (status) query.status = status;
    if (category) query.category = category;

    // Pagination
    const limitNum = Math.min(parseInt(limit), 100); // Max 100 items per page
    const skip = (parseInt(page) - 1) * limitNum;

    // Get total count for pagination
    const totalCount = await Activity.countDocuments(query);

    // Get activities
    const activities = await Activity.find(query)
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(); // Use lean() for better performance

    // Add formatted time ago
    const activitiesWithTimeAgo = activities.map(activity => ({
      ...activity,
      timeAgo: formatTimeAgo(activity.timestamp)
    }));

    const totalPages = Math.ceil(totalCount / limitNum);

    Logger.info(`[ACTIVITY_API] Retrieved ${activities.length} activities (page ${page}/${totalPages})`);

    res.json({
      success: true,
      activities: activitiesWithTimeAgo,
      pagination: {
        currentPage: parseInt(page),
        totalPages,
        totalCount,
        limit: limitNum,
        hasNext: parseInt(page) < totalPages,
        hasPrev: parseInt(page) > 1
      },
      filters: {
        type,
        userId,
        status,
        category,
        days: parseInt(days)
      },
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    Logger.error('[ACTIVITY_API] Error fetching activities:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch activities',
      message: error.message
    });
  }
});

// GET /api/activity/stats - Get activity statistics
router.get('/stats', async (req, res) => {
  try {
    Logger.info('[ACTIVITY_API] GET activity stats request received');
    
    const { days = 7 } = req.query;
    
    // Get activity stats
    const stats = await Activity.getActivityStats(parseInt(days));
    
    // Get total activities in the period
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));
    
    const totalActivities = await Activity.countDocuments({
      timestamp: { $gte: startDate }
    });

    // Get activities by status
    const statusStats = await Activity.aggregate([
      {
        $match: {
          timestamp: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    // Get activities by category
    const categoryStats = await Activity.aggregate([
      {
        $match: {
          timestamp: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 }
        }
      }
    ]);

    // Get daily activity counts
    const dailyStats = await Activity.aggregate([
      {
        $match: {
          timestamp: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$timestamp' },
            month: { $month: '$timestamp' },
            day: { $dayOfMonth: '$timestamp' }
          },
          count: { $sum: 1 }
        }
      },
      {
        $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 }
      }
    ]);

    Logger.info(`[ACTIVITY_API] Activity stats retrieved for last ${days} days`);

    res.json({
      success: true,
      stats: {
        totalActivities,
        period: `${days} days`,
        byType: stats,
        byStatus: statusStats,
        byCategory: categoryStats,
        daily: dailyStats
      },
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    Logger.error('[ACTIVITY_API] Error fetching activity stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch activity stats',
      message: error.message
    });
  }
});

// GET /api/activity/types - Get available activity types
router.get('/types', async (req, res) => {
  try {
    Logger.info('[ACTIVITY_API] GET activity types request received');
    
    // Get unique activity types from the database
    const types = await Activity.distinct('type');
    const statuses = await Activity.distinct('status');
    const categories = await Activity.distinct('category');

    res.json({
      success: true,
      types: types.sort(),
      statuses: statuses.sort(),
      categories: categories.sort(),
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    Logger.error('[ACTIVITY_API] Error fetching activity types:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch activity types',
      message: error.message
    });
  }
});

// GET /api/activity/:id - Get specific activity by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    Logger.info(`[ACTIVITY_API] GET activity by ID: ${id}`);

    const activity = await Activity.findById(id).lean();
    
    if (!activity) {
      return res.status(404).json({
        success: false,
        error: 'Activity not found'
      });
    }

    // Add formatted time ago
    activity.timeAgo = formatTimeAgo(activity.timestamp);

    res.json({
      success: true,
      activity,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    Logger.error('[ACTIVITY_API] Error fetching activity by ID:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch activity',
      message: error.message
    });
  }
});

// POST /api/activity/cleanup - Clean old activities (admin only)
router.post('/cleanup', async (req, res) => {
  try {
    Logger.info('[ACTIVITY_API] POST cleanup request received');

    const result = await Activity.cleanOldActivities();

    Logger.info(`[ACTIVITY_API] Cleaned up ${result.deletedCount} old activities`);

    res.json({
      success: true,
      message: `Cleaned up ${result.deletedCount} old activities`,
      deletedCount: result.deletedCount,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    Logger.error('[ACTIVITY_API] Error cleaning up activities:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to cleanup activities',
      message: error.message
    });
  }
});

// Helper function to format time ago
function formatTimeAgo(timestamp) {
  const now = new Date();
  const diff = now - new Date(timestamp);
  
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString();
}

export default router;