import { NextRequest, NextResponse } from 'next/server';

const BOT_API_URL = process.env.BOT_API_URL || 'http://localhost:3001';

export async function GET(request: NextRequest) {
  try {
    console.log('[ADMIN_DASHBOARD] GET /api/engagement-data request received');
    
    // Get authentication headers
    const authHeader = request.headers.get('authorization');
    const token = request.cookies.get('token')?.value;

    if (!authHeader && !token) {
      console.log('[ADMIN_DASHBOARD] Authentication failed - no auth headers');
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    console.log('[ADMIN_DASHBOARD] Forwarding engagement data request to bot API');

    // Get engagement data from bot API
    const response = await fetch(`${BOT_API_URL}/api/bot-stats/engagement-data`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': authHeader || `Bearer ${token}`,
        'Cookie': request.headers.get('cookie') || '',
      },
    });

    console.log('[ADMIN_DASHBOARD] Bot API engagement data response status:', response.status);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ message: 'Bot API error' }));
      console.log('[ADMIN_DASHBOARD] Bot API engagement data error:', errorData);
      return NextResponse.json({ 
        error: errorData.message || 'Failed to get engagement data' 
      }, { status: response.status });
    }

    const result = await response.json();
    console.log('[ADMIN_DASHBOARD] Bot API engagement data success response');
    return NextResponse.json(result);
  } catch (error) {
    console.error('[ADMIN_DASHBOARD] Error getting engagement data:', error);
    return NextResponse.json({ 
      error: 'Failed to get engagement data' 
    }, { status: 500 });
  }
} 