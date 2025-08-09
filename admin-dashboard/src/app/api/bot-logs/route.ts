import { NextRequest, NextResponse } from 'next/server';

const BOT_API_URL = process.env.BOT_API_URL || 'http://localhost:3001';

export async function GET(request: NextRequest) {
  try {
    console.log('[ADMIN_DASHBOARD] GET /api/bot-logs request received');
    
    // Get authentication headers
    const authHeader = request.headers.get('authorization');
    const token = request.cookies.get('token')?.value;

    if (!authHeader && !token) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }
    
    const url = new URL(request.url);
    const lines = url.searchParams.get('lines') || '50';
    
    console.log(`[ADMIN_DASHBOARD] Proxying logs request to bot API for ${lines} lines`);
    
    try {
      // Proxy request to bot API
      const botResponse = await fetch(`${BOT_API_URL}/api/bot-control/logs?lines=${lines}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': authHeader || `Bearer ${token}`,
          'Cookie': request.headers.get('cookie') || '',
        },
      });
      
      if (!botResponse.ok) {
        const errorData = await botResponse.json().catch(() => ({ message: 'Bot API error' }));
        return NextResponse.json({ 
          success: false, 
          message: errorData.message || 'Failed to get logs from bot' 
        }, { status: botResponse.status });
      }
      
      const result = await botResponse.json();
      console.log(`[ADMIN_DASHBOARD] Retrieved logs from bot API: ${result.count || 0} lines`);
      
      return NextResponse.json(result);
      
    } catch (error) {
      console.error('[ADMIN_DASHBOARD] Error proxying logs request:', error);
      return NextResponse.json({
        success: false,
        message: 'Failed to get logs from bot',
        error: error instanceof Error ? error.message : 'Unknown error'
      }, { status: 500 });
    }
    
  } catch (error) {
    console.error('[ADMIN_DASHBOARD] Error in logs GET endpoint:', error);
    return NextResponse.json({ 
      success: false, 
      message: 'Failed to fetch logs' 
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log('[ADMIN_DASHBOARD] POST /api/bot-logs request received');
    
    const body = await request.json();
    console.log('[ADMIN_DASHBOARD] Request body:', body);
    
    const { action, lines = 50 } = body;
    
    if (!action || !['get', 'stream', 'clear'].includes(action)) {
      console.warn(`[ADMIN_DASHBOARD] Invalid action: ${action}`);
      return NextResponse.json({ 
        success: false, 
        message: 'Invalid action. Must be get, stream, or clear' 
      }, { status: 400 });
    }
    
    console.log(`[ADMIN_DASHBOARD] Processing ${action} action for ${lines} lines`);
    
    switch (action) {
      case 'get':
        try {
          // Get authentication headers
          const authHeader = request.headers.get('authorization');
          const token = request.cookies.get('token')?.value;

          if (!authHeader && !token) {
            return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
          }

          // Proxy request to bot API
          const botResponse = await fetch(`${BOT_API_URL}/api/bot-control/logs`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': authHeader || `Bearer ${token}`,
              'Cookie': request.headers.get('cookie') || '',
            },
            body: JSON.stringify({ action: 'get', lines }),
          });
          
          if (!botResponse.ok) {
            const errorData = await botResponse.json().catch(() => ({ message: 'Bot API error' }));
            return NextResponse.json({ 
              success: false, 
              message: errorData.message || 'Failed to get logs from bot' 
            }, { status: botResponse.status });
          }
          
          const result = await botResponse.json();
          console.log(`[ADMIN_DASHBOARD] Retrieved logs from bot API: ${result.count || 0} lines`);
          
          return NextResponse.json(result);
          
        } catch (error) {
          console.error('[ADMIN_DASHBOARD] Error getting logs:', error);
          return NextResponse.json({
            success: false,
            message: 'Failed to get logs',
            error: error instanceof Error ? error.message : 'Unknown error'
          }, { status: 500 });
        }
        
      case 'stream':
        // For now, just return a message that streaming is not implemented in this endpoint
        console.log('[ADMIN_DASHBOARD] Stream action requested (not implemented in this endpoint)');
        return NextResponse.json({
          success: true,
          message: 'Stream action requested (not implemented in this endpoint)',
          timestamp: new Date().toISOString()
        });
        
      case 'clear':
        try {
          // Clear Docker logs (this is a destructive action, so we'll just return success)
          console.log('[ADMIN_DASHBOARD] Log clear requested (not implemented for safety)');
          
          return NextResponse.json({
            success: true,
            message: 'Log clear requested (not implemented for safety)',
            timestamp: new Date().toISOString()
          });
          
        } catch (error) {
          console.error('[ADMIN_DASHBOARD] Error clearing logs:', error);
          return NextResponse.json({
            success: false,
            message: 'Failed to clear logs',
            error: error instanceof Error ? error.message : 'Unknown error'
          }, { status: 500 });
        }
        
      default:
        return NextResponse.json({ 
          success: false, 
          message: 'Invalid action' 
        }, { status: 400 });
    }
    
  } catch (error) {
    console.error('[ADMIN_DASHBOARD] Error processing logs request:', error);
    return NextResponse.json({ 
      success: false, 
      message: 'Failed to process logs request' 
    }, { status: 500 });
  }
} 