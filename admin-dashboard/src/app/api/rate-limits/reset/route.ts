import { NextResponse } from 'next/server'
import Redis from 'ioredis'

// Connect to Redis
const connectRedis = async () => {
  const redis = new Redis({
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    password: process.env.REDIS_PASSWORD || 'redis_password',
  })
  return redis
}

export async function POST(request: Request) {
  try {
    const { userId, action } = await request.json()
    
    if (!userId || !action) {
      return NextResponse.json({ error: 'Missing userId or action' }, { status: 400 })
    }
    
    const redis = await connectRedis()
    
    // Generate the key pattern for this user and action
    const keyPattern = `${action}_rate_limit:${userId}:*`
    const keys = await redis.keys(keyPattern)
    
    if (keys.length === 0) {
      // Try without the identifier part
      const simpleKey = `${action}_rate_limit:${userId}`
      const exists = await redis.exists(simpleKey)
      if (exists) {
        await redis.del(simpleKey)
      }
    } else {
      // Delete all matching keys
      for (const key of keys) {
        await redis.del(key)
      }
    }
    
    await redis.quit()
    
    return NextResponse.json({ success: true, message: 'Rate limit reset successfully' })
  } catch (error) {
    console.error('Error resetting rate limit:', error)
    return NextResponse.json({ error: 'Failed to reset rate limit' }, { status: 500 })
  }
} 