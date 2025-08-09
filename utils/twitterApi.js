import Logger from './logger.js';
import { 
  getCachedEngagement, 
  setCachedEngagement, 
  checkUserInCachedEngagement 
} from './engagementCache.js';

const RAPIDAPI_KEY = process.env.RAPIDAPI_KEY || '850e72f045msh60733e803e4d255p1e728ejsn14467f5228c1';
const RAPIDAPI_HOST = 'twitter154.p.rapidapi.com';

export async function getUserDetails(username) {
  try {
    Logger.info(`[TWITTER_API] Starting API call for username: ${username}`);
    
    // Remove @ symbol if present
    const cleanUsername = username.replace('@', '');
    Logger.info(`[TWITTER_API] Cleaned username: ${cleanUsername}`);
    
    const url = `https://${RAPIDAPI_HOST}/user/details?username=${cleanUsername}`;
    Logger.info(`[TWITTER_API] API URL: ${url}`);
    
    Logger.info(`[TWITTER_API] Making fetch request with headers:`, {
      'x-rapidapi-host': RAPIDAPI_HOST,
      'x-rapidapi-key': RAPIDAPI_KEY ? '***HIDDEN***' : 'MISSING'
    });
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'x-rapidapi-host': RAPIDAPI_HOST,
        'x-rapidapi-key': RAPIDAPI_KEY,
      },
    });

    Logger.info(`[TWITTER_API] Response status: ${response.status} ${response.statusText}`);

    if (!response.ok) {
      Logger.error(`[TWITTER_API] HTTP error! status: ${response.status}`);
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    Logger.info(`[TWITTER_API] Response data received:`, {
      hasData: !!data,
      keys: data ? Object.keys(data) : [],
      description: data?.description ? `"${data.description}"` : 'NOT FOUND'
    });
    
    return data;
  } catch (error) {
    Logger.error(`[TWITTER_API] Error fetching Twitter user details for ${username}:`, error);
    Logger.error(`[TWITTER_API] Error message:`, error.message);
    throw error;
  }
}

export function extractVerificationCode(description) {
  Logger.info(`[EXTRACT_CODE] Extracting verification code from description: "${description}"`);
  
  if (!description) {
    Logger.info(`[EXTRACT_CODE] No description provided`);
    return null;
  }
  
  // Look for discord- followed by alphanumeric characters
  const regex = /discord-[a-z0-9]+/i;
  Logger.info(`[EXTRACT_CODE] Using regex: ${regex}`);
  
  const match = description.match(regex);
  Logger.info(`[EXTRACT_CODE] Regex match result:`, match);
  
  const result = match ? match[0] : null;
  Logger.info(`[EXTRACT_CODE] Extracted code: ${result || 'NOT FOUND'}`);
  
  return result;
}

export function generateVerificationCode(length = 6) {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `discord-${result}`;
}

export async function getTweetDetails(tweetId) {
  try {
    Logger.info(`[TWITTER_API] Starting tweet details API call for tweet ID: ${tweetId}`);
    
    const url = `https://${RAPIDAPI_HOST}/tweet/details?tweet_id=${tweetId}`;
    Logger.info(`[TWITTER_API] Tweet details API URL: ${url}`);
    
    Logger.info(`[TWITTER_API] Making fetch request with headers:`, {
      'x-rapidapi-host': RAPIDAPI_HOST,
      'x-rapidapi-key': RAPIDAPI_KEY ? '***HIDDEN***' : 'MISSING'
    });
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'x-rapidapi-host': RAPIDAPI_HOST,
        'x-rapidapi-key': RAPIDAPI_KEY,
      },
    });

    Logger.info(`[TWITTER_API] Tweet details response status: ${response.status} ${response.statusText}`);

    if (!response.ok) {
      Logger.error(`[TWITTER_API] HTTP error! status: ${response.status}`);
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    Logger.info(`[TWITTER_API] Tweet details response data received:`, {
      hasData: !!data,
      keys: data ? Object.keys(data) : [],
      tweetId: data?.tweet_id,
      text: data?.text ? `"${data.text.substring(0, 50)}..."` : 'NOT FOUND'
    });
    
    return data;
  } catch (error) {
    Logger.error(`[TWITTER_API] Error fetching tweet details for ${tweetId}:`, error);
    Logger.error(`[TWITTER_API] Error message:`, error.message);
    throw error;
  }
}

// Engagement verification endpoints
const ENGAGEMENT_ENDPOINTS = {
  comments: `https://${RAPIDAPI_HOST}/tweet/replies`, // Using RapidAPI endpoint
  likes: `https://${RAPIDAPI_HOST}/tweet/favoriters` // Using RapidAPI endpoint
};

/**
 * Check if a user has commented on a specific tweet
 * @param {string} username - Twitter username to check
 * @param {string} tweetId - Tweet ID to check for comments
 * @returns {Promise<boolean>} - True if user commented on the tweet
 */
export async function checkUserComment(username, tweetId) {
  try {
    Logger.info(`[TWITTER_API] Checking if user ${username} commented on tweet ${tweetId}`);
    
    // First, check cache
    const cachedResult = await checkUserInCachedEngagement(username, tweetId, 'comments');
    if (cachedResult !== false) {
      Logger.info(`[TWITTER_API] Using cached result for comments check: ${cachedResult}`);
      return cachedResult;
    }
    
    // If not in cache, fetch from API
    Logger.info(`[TWITTER_API] Cache miss, fetching from API for tweet ${tweetId}`);
    
    const response = await fetch(`${ENGAGEMENT_ENDPOINTS.comments}?tweet_id=${tweetId}`, {
      method: 'GET',
      headers: {
        'x-rapidapi-host': RAPIDAPI_HOST,
        'x-rapidapi-key': RAPIDAPI_KEY,
      }
    });

    if (!response.ok) {
      Logger.error(`[TWITTER_API] Comments API error: ${response.status}`);
      return false;
    }

    const data = await response.json();
    Logger.info(`[TWITTER_API] Comments API response received for tweet ${tweetId}:`, {
      hasData: !!data,
      repliesCount: data?.replies?.length || 0,
      hasContinuationToken: !!data?.continuation_token
    });
    
    // Cache the API response
    await setCachedEngagement(tweetId, 'comments', data);
    
    // Check if the user is in the replies list
    if (data.replies && Array.isArray(data.replies)) {
      const userFound = data.replies.some(reply => 
        reply.user && reply.user.username && 
        reply.user.username.toLowerCase() === username.toLowerCase()
      );
      
      Logger.info(`[TWITTER_API] User ${username} comment check result: ${userFound ? 'COMMENTED' : 'NOT COMMENTED'}`);
      return userFound;
    }
    
    Logger.warn(`[TWITTER_API] No replies data found for tweet ${tweetId}`);
    return false;
    
  } catch (error) {
    Logger.error(`[TWITTER_API] Error checking user comment for ${username}:`, error);
    return false;
  }
}

/**
 * Check if a user has liked a specific tweet
 * @param {string} username - Twitter username to check
 * @param {string} tweetId - Tweet ID to check for likes
 * @returns {Promise<boolean>} - True if user liked the tweet
 */
export async function checkUserLike(username, tweetId) {
  try {
    Logger.info(`[TWITTER_API] Checking if user ${username} liked tweet ${tweetId}`);
    
    // First, check cache
    const cachedResult = await checkUserInCachedEngagement(username, tweetId, 'likes');
    if (cachedResult !== false) {
      Logger.info(`[TWITTER_API] Using cached result for likes check: ${cachedResult}`);
      return cachedResult;
    }
    
    // If not in cache, fetch from API
    Logger.info(`[TWITTER_API] Cache miss, fetching from API for tweet ${tweetId}`);
    
    const response = await fetch(`${ENGAGEMENT_ENDPOINTS.likes}?tweet_id=${tweetId}`, {
      method: 'GET',
      headers: {
        'x-rapidapi-host': RAPIDAPI_HOST,
        'x-rapidapi-key': RAPIDAPI_KEY,
      }
    });

    if (!response.ok) {
      Logger.error(`[TWITTER_API] Likes API error: ${response.status}`);
      return false;
    }

    const data = await response.json();
    Logger.info(`[TWITTER_API] Likes API response received for tweet ${tweetId}:`, {
      hasData: !!data,
      favoritersCount: data?.favoriters?.length || 0,
      hasContinuationToken: !!data?.continuation_token
    });
    
    // Cache the API response
    await setCachedEngagement(tweetId, 'likes', data);
    
    // Check if the user is in the favoriters list
    if (data.favoriters && Array.isArray(data.favoriters)) {
      const userFound = data.favoriters.some(favoriter => 
        favoriter.username.toLowerCase() === username.toLowerCase()
      );
      
      Logger.info(`[TWITTER_API] User ${username} like check result: ${userFound ? 'LIKED' : 'NOT LIKED'}`);
      return userFound;
    }
    
    Logger.warn(`[TWITTER_API] No favoriters data found for tweet ${tweetId}`);
    return false;
    
  } catch (error) {
    Logger.error(`[TWITTER_API] Error checking user like for ${username}:`, error);
    return false;
  }
}



/**
 * Check if user has engaged with a tweet (liked or commented)
 * @param {string} username - Twitter username to check
 * @param {string} tweetId - Tweet ID to check
 * @returns {Promise<{engaged: boolean, type: string, details: object}>}
 */
export async function checkUserEngagement(username, tweetId) {
  try {
    Logger.info(`[TWITTER_API] Checking engagement for user ${username} on tweet ${tweetId}`);
    
    // Check engagement types (likes and comments only)
    const [hasLiked, hasCommented] = await Promise.all([
      checkUserLike(username, tweetId),
      checkUserComment(username, tweetId)
    ]);

    const engagement = {
      liked: hasLiked,
      commented: hasCommented,
      engaged: hasLiked || hasCommented
    };

    // Determine engagement type for display
    let type = 'none';
    if (engagement.engaged) {
      const types = [];
      if (hasLiked) types.push('liked');
      if (hasCommented) types.push('commented');
      type = types.join(', ');
    }

    Logger.info(`[TWITTER_API] Engagement result for ${username}:`, engagement);
    
    return {
      engaged: engagement.engaged,
      type: type,
      details: engagement
    };
    
  } catch (error) {
    Logger.error(`[TWITTER_API] Error checking user engagement for ${username}:`, error);
    return {
      engaged: false,
      type: 'error',
      details: { error: error.message }
    };
  }
} 