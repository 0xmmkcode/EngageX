import { NextRequest, NextResponse } from 'next/server'

// Bot stats API URL
const BOT_API_URL = process.env.BOT_API_URL || 'http://localhost:3001'

export async function GET(request: NextRequest) {
  try {
    // Get authentication headers
    const authHeader = request.headers.get('authorization')
    const token = request.cookies.get('token')?.value

    if (!authHeader && !token) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    // Fetch Discord statistics from the bot's API
    const response = await fetch(`${BOT_API_URL}/api/bot-stats/discord/stats`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': authHeader || `Bearer ${token}`,
        'Cookie': request.headers.get('cookie') || '',
      },
      // Add timeout to prevent hanging
      signal: AbortSignal.timeout(5000)
    })

    if (!response.ok) {
      throw new Error(`Bot API responded with status: ${response.status}`)
    }

    const discordStats = await response.json()
    
    return NextResponse.json(discordStats)
  } catch (error) {
    console.error('Error fetching Discord statistics:', error)
    
    // Return fallback data if bot API is unavailable
    return NextResponse.json({
      totalGuilds: 0,
      totalUsers: 0,
      totalChannels: 0,
      totalRoles: 0,
      guilds: [],
      error: 'Discord statistics unavailable'
    })
  }
} 