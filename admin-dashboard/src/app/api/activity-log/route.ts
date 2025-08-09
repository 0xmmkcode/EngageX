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

    // Get query parameters for filtering
    const url = new URL(request.url)
    const limit = url.searchParams.get('limit') || '50'
    const page = url.searchParams.get('page') || '1'
    const type = url.searchParams.get('type')
    const status = url.searchParams.get('status')
    const category = url.searchParams.get('category')
    const days = url.searchParams.get('days') || '30'

    // Build query string for bot API
    const queryParams = new URLSearchParams({
      limit,
      page,
      days
    })
    if (type) queryParams.set('type', type)
    if (status) queryParams.set('status', status)
    if (category) queryParams.set('category', category)

    // Fetch activities from bot API
    const response = await fetch(`${BOT_API_URL}/api/activity?${queryParams}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': authHeader || `Bearer ${token}`,
        'Cookie': request.headers.get('cookie') || '',
      },
    })

    if (!response.ok) {
      console.error('Bot API responded with status:', response.status)
      // Return fallback data if bot API is not available
      return NextResponse.json([])
    }

    const data = await response.json()
    
    if (!data.success) {
      console.error('Bot API returned error:', data.error)
      return NextResponse.json([])
    }

    // Transform activities to match the expected format for the dashboard
    const transformedActivities = data.activities.map((activity: any) => ({
      id: activity._id,
      timestamp: activity.timestamp,
      user: activity.username || activity.userDisplayName || 'System',
      userId: activity.userId || 'system',
      action: activity.type,
      details: activity.description,
      status: activity.status,
      category: activity.category,
      metadata: activity.metadata,
      timeAgo: activity.timeAgo
    }))

    return NextResponse.json(transformedActivities)
  } catch (error) {
    console.error('Error fetching activity log:', error)
    return NextResponse.json([], { status: 500 })
  }
} 