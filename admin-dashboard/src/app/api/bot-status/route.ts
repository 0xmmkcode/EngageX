import { NextRequest, NextResponse } from 'next/server'

// Bot stats API URL - use container name when in Docker
const BOT_API_URL = process.env.BOT_API_URL || 'http://bot:3001'

export async function GET(request: NextRequest) {
  try {
    // Get authentication headers (optional for bot status)
    const authHeader = request.headers.get('authorization')
    const token = request.cookies.get('token')?.value

    console.log(`Attempting to fetch bot status from: ${BOT_API_URL}/api/bot-stats/status`)
    console.log('Auth header present:', !!authHeader)
    console.log('Token present:', !!token)
    
    // Prepare headers for bot API request
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-cache',
      'Pragma': 'no-cache',
    }

    // Add auth header if available
    if (authHeader) {
      headers['Authorization'] = authHeader
    } else if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    // Add cookie header if available
    const cookieHeader = request.headers.get('cookie')
    if (cookieHeader) {
      headers['Cookie'] = cookieHeader
    }

    // Fetch comprehensive bot status from the bot's API with cache busting
    const response = await fetch(`${BOT_API_URL}/api/bot-stats/status?t=${Date.now()}`, {
      method: 'GET',
      headers,
      // Add timeout to prevent hanging
      signal: AbortSignal.timeout(5000)
    })

    if (!response.ok) {
      throw new Error(`Bot API responded with status: ${response.status}`)
    }

    const botStatus = await response.json()
    console.log('Bot API responded successfully')
    
    return NextResponse.json(botStatus)
  } catch (error) {
    console.error('Error fetching bot status:', error)
    console.log('Returning offline status due to bot API unavailability')
    
    // Return offline status if bot API is unavailable
    return NextResponse.json({
      timestamp: new Date(),
      overallHealth: 0,
      error: 'Bot API unavailable',
      system: {
        uptime: 0,
        memoryUsage: 0,
        cpuUsage: { user: 0, system: 0 },
        loadAverage: [0, 0, 0],
        totalMemory: 0,
        usedMemory: 0,
        freeMemory: 0
      },
      process: {
        pid: 0,
        memoryUsage: { heapUsed: 0, heapTotal: 0, external: 0, rss: 0 },
        cpuUsage: { user: 0, system: 0 },
        uptime: 0,
        startTime: 0,
        lastActivity: new Date()
      },
      discord: {
        connected: false,
        status: 'disconnected',
        latency: null,
        guilds: 0,
        users: 0,
        channels: 0
      },
      mongo: {
        connected: false,
        status: 'disconnected'
      },
      redis: {
        connected: false,
        status: 'disconnected'
      },
      performance: {
        totalExecutions: 0,
        averageExecutionTime: 0,
        lastActivity: new Date()
      },
      errors: {
        totalErrors: 0,
        recentErrors: [],
        errorCounts: {}
      }
    })
  }
} 