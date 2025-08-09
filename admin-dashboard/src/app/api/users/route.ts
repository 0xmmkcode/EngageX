import { NextRequest, NextResponse } from 'next/server'

const BOT_API_URL = process.env.BOT_API_URL || 'http://localhost:3001'

export async function GET(request: NextRequest) {
  try {
    // Get authentication headers
    const authHeader = request.headers.get('authorization')
    const token = request.cookies.get('token')?.value

    if (!authHeader && !token) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    // Get users from bot API
    const response = await fetch(`${BOT_API_URL}/api/bot-stats/discord/stats?t=${Date.now()}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': authHeader || `Bearer ${token}`,
        'Cookie': request.headers.get('cookie') || '',
      },
    })

    if (!response.ok) {
      throw new Error(`Bot API responded with status: ${response.status}`)
    }

    const botData = await response.json()
    
    // Transform Discord members to user format
    // Note: This only includes cached/active members from Discord.js
    // The total server member count may be higher than this list
    const users = botData.guilds?.[0]?.members?.map((member: { id: string; displayName?: string; username?: string; joinedAt?: string }) => ({
      id: member.id,
      discordId: member.id,
      username: member.displayName || member.username,
      twitterHandle: null, // Not available from Discord API
      twitterUserId: null,
      isVerified: false, // Would need to come from bot's user database
      points: 0, // Would need to come from bot's user database
      totalEngagements: 0, // Would need to come from bot's user database
      lastEngagement: null,
      createdAt: member.joinedAt,
      updatedAt: new Date(),
      source: 'discord'
    })) || []
    
    return NextResponse.json(users)
  } catch (error) {
    console.error('Error fetching users from bot API:', error)
    return NextResponse.json([], { status: 500 })
  }
} 