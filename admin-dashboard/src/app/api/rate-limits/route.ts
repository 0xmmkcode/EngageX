import { NextRequest, NextResponse } from 'next/server'
import Redis from 'ioredis'

const BOT_API_URL = process.env.BOT_API_URL || 'http://localhost:3001'

// Connect to Redis
const connectRedis = async () => {
  const redis = new Redis({
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    password: process.env.REDIS_PASSWORD || 'redis_password',
  })
  return redis
}

// Get Discord user info from bot API
const getDiscordUserInfo = async (userId: string, authHeader?: string, token?: string) => {
  try {
    const response = await fetch(`${BOT_API_URL}/api/bot-stats/discord/stats`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': authHeader || `Bearer ${token}`,
      },
    })

    if (!response.ok) {
      return null
    }

    const data = await response.json()
    const member = data.guilds?.[0]?.members?.find((m: any) => m.id === userId)
    return member ? {
      username: member.username,
      displayName: member.displayName,
      joinedAt: member.joinedAt,
      avatar: member.avatar
    } : null
  } catch (error) {
    console.error('Error fetching Discord user info:', error)
    return null
  }
}

// Get bot user info from database
const getBotUserInfo = async (userId: string, authHeader?: string, token?: string) => {
  try {
    const response = await fetch(`${BOT_API_URL}/api/users/${userId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': authHeader || `Bearer ${token}`,
      },
    })

    if (!response.ok) {
      return null
    }

    const data = await response.json()
    return data
  } catch (error) {
    console.error('Error fetching bot user info:', error)
    return null
  }
}

// Get rate limit settings from bot API
const getRateLimitSettings = async (authHeader?: string, token?: string) => {
  try {
    const response = await fetch(`${BOT_API_URL}/api/bot-stats/settings`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': authHeader || `Bearer ${token}`,
      },
    })

    if (!response.ok) {
      return null
    }

    const data = await response.json()
    return data.rateLimits || null
  } catch (error) {
    console.error('Error fetching rate limit settings:', error)
    return null
  }
}

export async function GET(request: NextRequest) {
  try {
    // Get authentication headers
    const authHeader = request.headers.get('authorization')
    const token = request.cookies.get('token')?.value

    if (!authHeader && !token) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }
    
    const redis = await connectRedis()
    
    // Get rate limit settings from bot API
    const rateLimitSettings = await getRateLimitSettings(authHeader, token)
    
    // Default settings if API fails
    const defaultSettings = {
      verify: {
        window: 1800, // 30 minutes
        maxAttempts: 2,
        waitTimes: {
          secondAttempt: 300, // 5 minutes
          thirdAttempt: 1800  // 30 minutes
        }
      },
      general: {
        window: 60, // 1 minute
        maxAttempts: 5
      },
      api: {
        window: 300, // 5 minutes
        maxAttempts: 10
      }
    }
    
    const settings = rateLimitSettings || defaultSettings
    
    // Get all rate limit keys
    const keys = await redis.keys('*rate_limit*')
    
    const rateLimits = []
    const userInfoCache = new Map()
    
    for (const key of keys) {
      try {
        // Parse the key to extract user ID and action
        const parts = key.split(':')
        if (parts.length >= 2) {
          const action = parts[0]
          const userId = parts[1]
          
          // Get the attempts for this key
          const attempts = await redis.zrange(key, 0, -1, 'WITHSCORES')
          const attemptCount = attempts.length / 2
          
          // Get the oldest and newest attempts to calculate reset time
          const oldestAttempts = await redis.zrange(key, 0, 0, 'WITHSCORES')
          const newestAttempts = await redis.zrange(key, -1, -1, 'WITHSCORES')
          
          let resetTime = new Date()
          let firstAttemptTime = new Date()
          let lastAttemptTime = new Date()
          let isLimited = false
          let remaining = 0
          let maxAttempts = 0
          
          const now = Math.floor(Date.now() / 1000)
          const actionType = action.replace('_rate_limit', '')
          const config = settings[actionType]
          
          if (!config) {
            continue // Skip if no config found
          }
          
          maxAttempts = config.maxAttempts
          
          if (oldestAttempts.length >= 2) {
            const oldestScore = parseInt(oldestAttempts[1])
            firstAttemptTime = new Date(oldestScore * 1000)
          } else if (attemptCount > 0) {
            // If we have attempts but no oldest score, use current time as fallback
            firstAttemptTime = new Date()
          }
          
          if (newestAttempts.length >= 2) {
            const newestScore = parseInt(newestAttempts[1])
            lastAttemptTime = new Date(newestScore * 1000)
          } else if (attemptCount > 0) {
            // If we have attempts but no newest score, use current time as fallback
            lastAttemptTime = new Date()
          }
          
          // Use the same logic as the bot for calculating reset times
          if (actionType === 'verify') {
            // Special verify logic
            if (attemptCount === 0) {
              isLimited = false
              remaining = config.maxAttempts
              resetTime = new Date((now + config.window) * 1000)
            } else if (attemptCount === 1) {
              const firstAttemptScore = parseInt(oldestAttempts[1])
              const timeSinceFirstAttempt = now - firstAttemptScore
              const waitTime = config.waitTimes?.secondAttempt || 300
              
              if (timeSinceFirstAttempt < waitTime) {
                isLimited = true
                remaining = 0
                resetTime = new Date((firstAttemptScore + waitTime) * 1000)
              } else {
                isLimited = false
                remaining = 1
                resetTime = new Date((now + config.window) * 1000)
              }
            } else if (attemptCount >= 2) {
              const firstAttemptScore = parseInt(oldestAttempts[1])
              const timeSinceFirstAttempt = now - firstAttemptScore
              const finalWaitTime = config.waitTimes?.thirdAttempt || 1800
              
              if (timeSinceFirstAttempt < finalWaitTime) {
                isLimited = true
                remaining = 0
                resetTime = new Date((firstAttemptScore + finalWaitTime) * 1000)
              } else {
                isLimited = false
                remaining = config.maxAttempts
                resetTime = new Date((now + config.window) * 1000)
              }
            }
          } else {
            // Default logic for general and api actions
            const windowStart = now - config.window
            const attemptsInWindow = await redis.zrangebyscore(key, windowStart, '+inf')
            const attemptsInCurrentWindow = attemptsInWindow.length
            
            if (attemptsInCurrentWindow >= config.maxAttempts) {
              isLimited = true
              remaining = 0
              
              if (oldestAttempts.length >= 2) {
                const oldestScore = parseInt(oldestAttempts[1])
                resetTime = new Date((oldestScore + config.window) * 1000)
              } else {
                resetTime = new Date((now + config.window) * 1000)
              }
            } else {
              isLimited = false
              remaining = config.maxAttempts - attemptsInCurrentWindow
              resetTime = new Date((now + config.window) * 1000)
            }
          }
          
          // Get user information (cached to avoid multiple requests)
          let userInfo = userInfoCache.get(userId)
          if (!userInfo) {
            const [discordInfo, botInfo] = await Promise.all([
              getDiscordUserInfo(userId, authHeader, token),
              getBotUserInfo(userId, authHeader, token)
            ])
            
            userInfo = {
              username: discordInfo?.username || botInfo?.discordUsername || `User${userId.slice(-4)}`,
              displayName: discordInfo?.displayName || botInfo?.username || discordInfo?.username || `User${userId.slice(-4)}`,
              avatar: discordInfo?.avatar,
              twitterHandle: botInfo?.twitterHandle,
              isVerified: botInfo?.verified_twitter || false,
              points: botInfo?.points || 0,
              joinedAt: discordInfo?.joinedAt
            }
            userInfoCache.set(userId, userInfo)
          }
          
          rateLimits.push({
            userId,
            username: userInfo.username,
            displayName: userInfo.displayName,
            avatar: userInfo.avatar,
            twitterHandle: userInfo.twitterHandle,
            isVerified: userInfo.isVerified,
            points: userInfo.points,
            joinedAt: userInfo.joinedAt,
            action: actionType,
            attempts: attemptCount,
            maxAttempts,
            remaining,
            resetTime: resetTime.toISOString(),
            firstAttemptTime: firstAttemptTime.toISOString(),
            lastAttemptTime: lastAttemptTime.toISOString(),
            isLimited,
            isExpired: resetTime.getTime() <= Date.now()
          })
        }
      } catch (error) {
        console.error(`Error processing key ${key}:`, error)
      }
    }
    
    await redis.quit()
    
    // Sort by most recent activity first
    rateLimits.sort((a, b) => new Date(b.lastAttemptTime).getTime() - new Date(a.lastAttemptTime).getTime())
    
    return NextResponse.json(rateLimits)
  } catch (error) {
    console.error('Error fetching rate limits:', error)
    return NextResponse.json([], { status: 500 })
  }
} 