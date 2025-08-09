import { NextRequest, NextResponse } from 'next/server'

// Bot API URL
const BOT_API_URL = process.env.BOT_API_URL || 'http://localhost:3001'

export async function GET(request: NextRequest) {
  try {
    // Get authentication headers
    const authHeader = request.headers.get('authorization')
    const token = request.cookies.get('token')?.value

    if (!authHeader && !token) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    console.log(`Attempting to fetch Discord server info from: ${BOT_API_URL}/api/bot-stats/discord/stats`)
    
    // Fetch Discord server information from the bot's API
    const response = await fetch(`${BOT_API_URL}/api/bot-stats/discord/stats?t=${Date.now()}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache',
        'Authorization': authHeader || `Bearer ${token}`,
        'Cookie': request.headers.get('cookie') || '',
      },
      // Add timeout to prevent hanging
      signal: AbortSignal.timeout(5000)
    })

    if (!response.ok) {
      throw new Error(`Bot API responded with status: ${response.status}`)
    }

    const serverInfo = await response.json()
    console.log('Discord server info fetched successfully')
    
    return NextResponse.json(serverInfo)
  } catch (error) {
    console.error('Error fetching Discord server info:', error)
    
    // Return empty server info if bot API is unavailable
    return NextResponse.json({
      guilds: [],
      totalGuilds: 0,
      totalUsers: 0,
      totalChannels: 0,
      totalRoles: 0
    })
  }
} 