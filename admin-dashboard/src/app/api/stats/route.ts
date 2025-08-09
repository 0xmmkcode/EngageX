import { NextRequest, NextResponse } from 'next/server'

const BOT_API_URL = process.env.BOT_API_URL || 'http://localhost:3001'

export async function GET(request: NextRequest) {
  try {
    console.log('[ADMIN_DASHBOARD] GET /api/stats request received');
    
    // Get token from request
    const authHeader = request.headers.get('authorization')
    const token = request.cookies.get('token')?.value

    if (!authHeader && !token) {
      console.log('[ADMIN_DASHBOARD] Authentication failed - no auth headers');
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    console.log('[ADMIN_DASHBOARD] Fetching stats from bot API');

    // Get Discord stats from bot API
    const discordResponse = await fetch(`${BOT_API_URL}/api/bot-stats/discord/stats?t=${Date.now()}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': authHeader || `Bearer ${token}`,
        'Cookie': request.headers.get('cookie') || '',
      },
    })

    console.log('[ADMIN_DASHBOARD] Bot API Discord stats response status:', discordResponse.status);

    if (!discordResponse.ok) {
      throw new Error(`Bot API Discord stats responded with status: ${discordResponse.status}`)
    }

    const botData = await discordResponse.json()
    console.log('[ADMIN_DASHBOARD] Bot API Discord stats success response');
    
    // Get engagement data from bot API
    const engagementResponse = await fetch(`${BOT_API_URL}/api/bot-stats/engagement-data`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': authHeader || `Bearer ${token}`,
        'Cookie': request.headers.get('cookie') || '',
      },
    })

    console.log('[ADMIN_DASHBOARD] Bot API engagement data response status:', engagementResponse.status);

    let engagementData = {
      summary: {
        totalEngagements: 0,
        verifiedUsers: 0,
        cacheHitRate: 0
      }
    };

    if (engagementResponse.ok) {
      engagementData = await engagementResponse.json();
      console.log('[ADMIN_DASHBOARD] Bot API engagement data success response');
    } else {
      console.log('[ADMIN_DASHBOARD] Bot API engagement data failed, using defaults');
    }
    
    // Calculate stats from bot data
    // Use actual member count for consistency with users list
    const actualMemberCount = botData.guilds?.[0]?.members?.length || 0;
    
    const stats = {
      totalUsers: actualMemberCount, // Use actual cached members count for consistency
      totalServerMembers: botData.totalUsers || 0, // Keep total server count for reference
      verifiedUsers: engagementData.summary?.verifiedUsers || 0,
      totalEngagements: engagementData.summary?.totalEngagements || 0,
      cacheHitRate: engagementData.summary?.cacheHitRate || 0
    }
    
    console.log('[ADMIN_DASHBOARD] Returning combined stats:', stats);
    return NextResponse.json(stats)
  } catch (error) {
    console.error('[ADMIN_DASHBOARD] Error fetching stats from bot API:', error)
    return NextResponse.json({
      totalUsers: 0,
      totalServerMembers: 0,
      verifiedUsers: 0,
      totalEngagements: 0,
      cacheHitRate: 0
    }, { status: 500 })
  }
} 