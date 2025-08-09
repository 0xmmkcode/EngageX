import rateLimiter from './rateLimiter.js';
import Logger from './logger.js';

/**
 * Rate limiting middleware for Discord commands
 * @param {string} action - Rate limit action type
 * @param {string} identifier - Additional identifier (optional)
 * @returns {Function} Middleware function
 */
export function createRateLimitMiddleware(action, identifier = '') {
  return async (interaction, next) => {
    const userId = interaction.user.id;
    const username = interaction.user.username;

    Logger.info(`[RATE_LIMIT_MIDDLEWARE] Checking rate limit for user ${username} (${userId}), action: ${action}`);

    try {
      // Check if user is rate limited
      const rateLimitInfo = await rateLimiter.isRateLimited(userId, action, identifier);

      if (rateLimitInfo.limited) {
        const retryAfter = rateLimitInfo.retryAfter ? Math.ceil(rateLimitInfo.retryAfter / 60) : 60; // Convert to minutes, default to 60 if undefined
        const resetTime = rateLimitInfo.resetTime ? new Date(rateLimitInfo.resetTime * 1000).toLocaleString() : 'Unknown';

        Logger.warn(`[RATE_LIMIT_MIDDLEWARE] User ${username} (${userId}) is rate limited for ${action}. Retry after ${retryAfter} minutes`);

        await interaction.reply({
          content: `⏰ **Rate Limited!** You've reached the maximum attempts for this action.\n\n**Try again in:** ${retryAfter} minutes\n**Reset time:** ${resetTime}`,
          ephemeral: true
        });

        return;
      }

      Logger.info(`[RATE_LIMIT_MIDDLEWARE] User ${username} (${userId}) passed rate limit check. Remaining attempts: ${rateLimitInfo.remaining}`);

      // Record the attempt
      await rateLimiter.recordAttempt(userId, action, identifier);

      // Continue to the next middleware/command
      return await next();

    } catch (error) {
      Logger.error(`[RATE_LIMIT_MIDDLEWARE] Error in rate limit middleware for user ${username}:`, error);
      
      // Fail open - allow the request if rate limiting fails
      return await next();
    }
  };
}

/**
 * Specific rate limiting middleware for verify command
 */
export const verifyRateLimit = createRateLimitMiddleware('verify');

/**
 * General rate limiting middleware for all commands
 */
export const generalRateLimit = createRateLimitMiddleware('general');

/**
 * API rate limiting middleware
 */
export const apiRateLimit = createRateLimitMiddleware('api');

/**
 * Apply multiple rate limit middlewares
 * @param {...Function} middlewares - Rate limit middlewares to apply
 * @returns {Function} Combined middleware function
 */
export function combineRateLimitMiddlewares(...middlewares) {
  return async (interaction, next) => {
    for (const middleware of middlewares) {
      const result = await middleware(interaction, () => Promise.resolve());
      if (result === undefined) {
        // Middleware blocked the request
        return;
      }
    }
    return await next();
  };
}

/**
 * Rate limit middleware with custom error message
 * @param {string} action - Rate limit action
 * @param {string} customMessage - Custom error message
 * @param {string} identifier - Additional identifier
 * @returns {Function} Middleware function
 */
export function createCustomRateLimitMiddleware(action, customMessage, identifier = '') {
  return async (interaction, next) => {
    const userId = interaction.user.id;
    const username = interaction.user.username;

    Logger.info(`[RATE_LIMIT_MIDDLEWARE] Checking custom rate limit for user ${username} (${userId}), action: ${action}`);

    try {
      const rateLimitInfo = await rateLimiter.isRateLimited(userId, action, identifier);

      if (rateLimitInfo.limited) {
        const retryAfter = rateLimitInfo.retryAfter ? Math.ceil(rateLimitInfo.retryAfter / 60) : 60;
        const resetTime = rateLimitInfo.resetTime ? new Date(rateLimitInfo.resetTime * 1000).toLocaleString() : 'Unknown';

        Logger.warn(`[RATE_LIMIT_MIDDLEWARE] User ${username} (${userId}) is rate limited for ${action}`);

        await interaction.reply({
          content: `${customMessage}\n\n**Try again in:** ${retryAfter} minutes\n**Reset time:** ${resetTime}`,
          ephemeral: true
        });

        return;
      }

      await rateLimiter.recordAttempt(userId, action, identifier);
      return await next();

    } catch (error) {
      Logger.error(`[RATE_LIMIT_MIDDLEWARE] Error in custom rate limit middleware for user ${username}:`, error);
      return await next();
    }
  };
} 