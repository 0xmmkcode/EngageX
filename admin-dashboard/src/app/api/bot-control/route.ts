import { NextRequest, NextResponse } from 'next/server'

const BOT_API_URL = process.env.BOT_API_URL || 'http://localhost:3001'

export async function POST(request: NextRequest) {
  try {
    console.log('[ADMIN_DASHBOARD] POST /api/bot-control request received');
    
    // Get authentication headers
    const authHeader = request.headers.get('authorization')
    const token = request.cookies.get('token')?.value

    console.log('[ADMIN_DASHBOARD] Auth header present:', !!authHeader);
    console.log('[ADMIN_DASHBOARD] Token present:', !!token);

    if (!authHeader && !token) {
      console.log('[ADMIN_DASHBOARD] Authentication failed - no auth headers');
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    const body = await request.json()
    console.log('[ADMIN_DASHBOARD] Request body:', body);
    
    const { action } = body

    if (!action || !['stop', 'restart', 'pause', 'resume'].includes(action)) {
      console.log('[ADMIN_DASHBOARD] Invalid action:', action);
      return NextResponse.json({ error: 'Invalid action. Must be stop, restart, pause, or resume' }, { status: 400 })
    }

    console.log(`[ADMIN_DASHBOARD] Forwarding ${action} command to bot API`);

    // Send control command to bot API
    const response = await fetch(`${BOT_API_URL}/api/bot-control`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': authHeader || `Bearer ${token}`,
        'Cookie': request.headers.get('cookie') || '',
      },
      body: JSON.stringify({ action }),
    })

    console.log('[ADMIN_DASHBOARD] Bot API response status:', response.status);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ message: 'Bot API error' }))
      console.log('[ADMIN_DASHBOARD] Bot API error:', errorData);
      return NextResponse.json({ error: errorData.message || 'Failed to control bot' }, { status: response.status })
    }

    const result = await response.json()
    console.log('[ADMIN_DASHBOARD] Bot API success response:', result);
    return NextResponse.json(result)
  } catch (error) {
    console.error('[ADMIN_DASHBOARD] Error controlling bot:', error)
    return NextResponse.json({ error: 'Failed to control bot' }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    console.log('[ADMIN_DASHBOARD] GET /api/bot-control/status request received');
    
    // Get authentication headers
    const authHeader = request.headers.get('authorization')
    const token = request.cookies.get('token')?.value

    console.log('[ADMIN_DASHBOARD] Auth header present:', !!authHeader);
    console.log('[ADMIN_DASHBOARD] Token present:', !!token);

    if (!authHeader && !token) {
      console.log('[ADMIN_DASHBOARD] Authentication failed - no auth headers');
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    console.log('[ADMIN_DASHBOARD] Forwarding status request to bot API');

    // Get bot control status
    const response = await fetch(`${BOT_API_URL}/api/bot-control/status`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': authHeader || `Bearer ${token}`,
        'Cookie': request.headers.get('cookie') || '',
      },
    })

    console.log('[ADMIN_DASHBOARD] Bot API status response status:', response.status);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ message: 'Bot API error' }))
      console.log('[ADMIN_DASHBOARD] Bot API status error:', errorData);
      return NextResponse.json({ error: errorData.message || 'Failed to get bot status' }, { status: response.status })
    }

    const result = await response.json()
    console.log('[ADMIN_DASHBOARD] Bot API status success response:', result);
    return NextResponse.json(result)
  } catch (error) {
    console.error('[ADMIN_DASHBOARD] Error getting bot status:', error)
    return NextResponse.json({ error: 'Failed to get bot status' }, { status: 500 })
  }
} 