import Activity from '../models/activity.js';
import Logger from './logger.js';

class ActivityLogger {
  constructor() {
    this.sessionId = this.generateSessionId();
  }

  generateSessionId() {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Log a user verification activity
   */
  async logUserVerification(userId, username, userDisplayName, verificationData = {}) {
    try {
      const activity = new Activity({
        type: 'user_verified_account',
        userId,
        username,
        userDisplayName,
        title: 'User Account Verified',
        description: `${userDisplayName || username} successfully verified their account`,
        metadata: {
          verificationMethod: verificationData.method || 'unknown',
          verificationTime: new Date(),
          ...verificationData
        },
        status: 'success',
        category: 'verification',
        sessionId: this.sessionId
      });

      await activity.save();
      Logger.info(`[ACTIVITY] User verification logged: ${username}`);
      return activity;
    } catch (error) {
      Logger.error('[ACTIVITY] Failed to log user verification:', error);
    }
  }

  /**
   * Log a user status check activity
   */
  async logStatusCheck(userId, username, userDisplayName, statusData = {}) {
    try {
      const activity = new Activity({
        type: 'user_checked_status',
        userId,
        username,
        userDisplayName,
        title: 'User Status Checked',
        description: `${userDisplayName || username} checked their verification status`,
        metadata: {
          currentStatus: statusData.status || 'unknown',
          points: statusData.points || 0,
          engagements: statusData.engagements || 0,
          checkTime: new Date(),
          ...statusData
        },
        status: 'info',
        category: 'user_action',
        sessionId: this.sessionId
      });

      await activity.save();
      Logger.info(`[ACTIVITY] Status check logged: ${username}`);
      return activity;
    } catch (error) {
      Logger.error('[ACTIVITY] Failed to log status check:', error);
    }
  }

  /**
   * Log a post verification activity
   */
  async logPostVerification(userId, username, userDisplayName, postData = {}) {
    try {
      const activity = new Activity({
        type: 'user_verified_post',
        userId,
        username,
        userDisplayName,
        title: 'Post Verification',
        description: `${userDisplayName || username} verified interaction with a post`,
        metadata: {
          postUrl: postData.url || '',
          postId: postData.id || '',
          interactionType: postData.interactionType || 'unknown',
          pointsEarned: postData.pointsEarned || 0,
          verificationTime: new Date(),
          ...postData
        },
        status: 'success',
        category: 'verification',
        sessionId: this.sessionId
      });

      await activity.save();
      Logger.info(`[ACTIVITY] Post verification logged: ${username} - ${postData.url}`);
      return activity;
    } catch (error) {
      Logger.error('[ACTIVITY] Failed to log post verification:', error);
    }
  }

  /**
   * Log a command execution
   */
  async logCommandExecution(commandName, userId, username, userDisplayName, commandData = {}) {
    try {
      const activity = new Activity({
        type: 'command_executed',
        userId,
        username,
        userDisplayName,
        title: `Command: /${commandName}`,
        description: `${userDisplayName || username} executed /${commandName} command`,
        metadata: {
          commandName,
          parameters: commandData.parameters || {},
          success: commandData.success !== false,
          executionTime: new Date(),
          responseTime: commandData.responseTime || 0,
          ...commandData
        },
        status: commandData.success !== false ? 'success' : 'error',
        category: 'command',
        guildId: commandData.guildId,
        channelId: commandData.channelId,
        sessionId: this.sessionId
      });

      await activity.save();
      Logger.info(`[ACTIVITY] Command execution logged: /${commandName} by ${username}`);
      return activity;
    } catch (error) {
      Logger.error('[ACTIVITY] Failed to log command execution:', error);
    }
  }

  /**
   * Log user joining server
   */
  async logUserJoin(userId, username, userDisplayName, guildId, guildName) {
    try {
      const activity = new Activity({
        type: 'user_joined_server',
        userId,
        username,
        userDisplayName,
        title: 'User Joined Server',
        description: `${userDisplayName || username} joined the server`,
        metadata: {
          guildName,
          joinTime: new Date()
        },
        status: 'info',
        category: 'user_action',
        guildId,
        sessionId: this.sessionId
      });

      await activity.save();
      Logger.info(`[ACTIVITY] User join logged: ${username} joined ${guildName}`);
      return activity;
    } catch (error) {
      Logger.error('[ACTIVITY] Failed to log user join:', error);
    }
  }

  /**
   * Log user leaving server
   */
  async logUserLeave(userId, username, userDisplayName, guildId, guildName) {
    try {
      const activity = new Activity({
        type: 'user_left_server',
        userId,
        username,
        userDisplayName,
        title: 'User Left Server',
        description: `${userDisplayName || username} left the server`,
        metadata: {
          guildName,
          leaveTime: new Date()
        },
        status: 'warning',
        category: 'user_action',
        guildId,
        sessionId: this.sessionId
      });

      await activity.save();
      Logger.info(`[ACTIVITY] User leave logged: ${username} left ${guildName}`);
      return activity;
    } catch (error) {
      Logger.error('[ACTIVITY] Failed to log user leave:', error);
    }
  }

  /**
   * Log Twitter account linking
   */
  async logTwitterLinking(userId, username, userDisplayName, linkingData = {}) {
    try {
      const activity = new Activity({
        type: 'user_linked_twitter',
        userId,
        username,
        userDisplayName,
        title: 'Twitter Account Linked',
        description: `${userDisplayName || username} linked their Twitter account`,
        metadata: {
          twitterHandle: linkingData.twitterHandle || '',
          verificationCode: linkingData.verificationCode || '',
          isRelink: linkingData.isRelink || false,
          linkTime: new Date(),
          guildId: linkingData.guildId,
          channelId: linkingData.channelId,
          ...linkingData
        },
        status: 'success',
        category: 'user_action',
        guildId: linkingData.guildId,
        channelId: linkingData.channelId,
        sessionId: this.sessionId
      });

      await activity.save();
      Logger.info(`[ACTIVITY] Twitter linking logged: ${username} linked ${linkingData.twitterHandle}`);
      return activity;
    } catch (error) {
      Logger.error('[ACTIVITY] Failed to log Twitter linking:', error);
    }
  }

  /**
   * Log Twitter account unlinking
   */
  async logTwitterUnlinking(userId, username, userDisplayName, unlinkingData = {}) {
    try {
      const activity = new Activity({
        type: 'user_unlinked_twitter',
        userId,
        username,
        userDisplayName,
        title: 'Twitter Account Unlinked',
        description: `${userDisplayName || username} unlinked their Twitter account`,
        metadata: {
          previousTwitterHandle: unlinkingData.previousTwitterHandle || '',
          unlinkTime: new Date(),
          guildId: unlinkingData.guildId,
          channelId: unlinkingData.channelId,
          ...unlinkingData
        },
        status: 'warning',
        category: 'user_action',
        guildId: unlinkingData.guildId,
        channelId: unlinkingData.channelId,
        sessionId: this.sessionId
      });

      await activity.save();
      Logger.info(`[ACTIVITY] Twitter unlinking logged: ${username} unlinked ${unlinkingData.previousTwitterHandle}`);
      return activity;
    } catch (error) {
      Logger.error('[ACTIVITY] Failed to log Twitter unlinking:', error);
    }
  }

  /**
   * Log post management activities
   */
  async logPostManagement(action, adminUser, postData = {}) {
    try {
      const activity = new Activity({
        type: action === 'add' ? 'post_added' : 'post_removed',
        userId: adminUser.id,
        username: adminUser.username,
        userDisplayName: adminUser.displayName,
        title: `Post ${action === 'add' ? 'Added' : 'Removed'}`,
        description: `${adminUser.displayName || adminUser.username} ${action === 'add' ? 'added' : 'removed'} a post`,
        metadata: {
          postUrl: postData.url || '',
          postId: postData.id || '',
          action,
          actionTime: new Date(),
          ...postData
        },
        status: 'info',
        category: 'moderation',
        sessionId: this.sessionId
      });

      await activity.save();
      Logger.info(`[ACTIVITY] Post ${action} logged by ${adminUser.username}`);
      return activity;
    } catch (error) {
      Logger.error(`[ACTIVITY] Failed to log post ${action}:`, error);
    }
  }

  /**
   * Log system events
   */
  async logSystemEvent(eventType, title, description, metadata = {}) {
    try {
      const activity = new Activity({
        type: eventType,
        title,
        description,
        metadata: {
          eventTime: new Date(),
          ...metadata
        },
        status: eventType.includes('error') ? 'error' : 'info',
        category: 'system',
        sessionId: this.sessionId
      });

      await activity.save();
      Logger.info(`[ACTIVITY] System event logged: ${eventType}`);
      return activity;
    } catch (error) {
      Logger.error('[ACTIVITY] Failed to log system event:', error);
    }
  }

  /**
   * Log errors
   */
  async logError(error, context = {}) {
    try {
      const activity = new Activity({
        type: 'error_occurred',
        title: 'Error Occurred',
        description: error.message || 'An unknown error occurred',
        metadata: {
          errorName: error.name,
          errorStack: error.stack,
          context,
          errorTime: new Date()
        },
        status: 'error',
        category: 'system',
        sessionId: this.sessionId
      });

      await activity.save();
      Logger.info(`[ACTIVITY] Error logged: ${error.message}`);
      return activity;
    } catch (logError) {
      Logger.error('[ACTIVITY] Failed to log error activity:', logError);
    }
  }

  /**
   * Get recent activities
   */
  async getRecentActivities(limit = 50, type = null, userId = null) {
    try {
      return await Activity.getRecentActivities(limit, type, userId);
    } catch (error) {
      Logger.error('[ACTIVITY] Failed to get recent activities:', error);
      return [];
    }
  }

  /**
   * Get activity statistics
   */
  async getActivityStats(days = 7) {
    try {
      return await Activity.getActivityStats(days);
    } catch (error) {
      Logger.error('[ACTIVITY] Failed to get activity stats:', error);
      return [];
    }
  }

  /**
   * Clean old activities
   */
  async cleanOldActivities() {
    try {
      const result = await Activity.cleanOldActivities();
      Logger.info(`[ACTIVITY] Cleaned ${result.deletedCount} old activities`);
      return result;
    } catch (error) {
      Logger.error('[ACTIVITY] Failed to clean old activities:', error);
    }
  }
}

// Export singleton instance
const activityLogger = new ActivityLogger();
export default activityLogger;