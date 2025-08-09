import { NextRequest, NextResponse } from 'next/server'

const BOT_API_URL = process.env.BOT_API_URL || 'http://localhost:3001'

export async function POST(request: NextRequest) {
  try {
    // Forward the logout request to the bot API
    const response = await fetch(`${BOT_API_URL}/api/auth/logout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': request.headers.get('cookie') || '',
      },
    })

    const data = await response.json()

    // Create response and clear cookies
    const nextResponse = NextResponse.json(data, { status: response.status })
    
    // Clear authentication cookies
    nextResponse.cookies.set('token', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 0,
    })
    
    nextResponse.cookies.set('refreshToken', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 0,
    })

    return nextResponse
  } catch (error) {
    console.error('Logout proxy error:', error)
    return NextResponse.json(
      { success: false, message: 'Logout failed' },
      { status: 500 }
    )
  }
}