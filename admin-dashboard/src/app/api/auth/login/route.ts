import { NextRequest, NextResponse } from 'next/server'

const BOT_API_URL = process.env.BOT_API_URL || 'http://localhost:3001'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // Forward the login request to the bot API
    const response = await fetch(`${BOT_API_URL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })

    const data = await response.json()

    // Create response
    const nextResponse = NextResponse.json(data, { status: response.status })

    // Forward cookies from bot API if login was successful
    if (data.success && response.headers.get('set-cookie')) {
      const cookies = response.headers.get('set-cookie')?.split(', ') || []
      
      cookies.forEach(cookie => {
        const [cookieData] = cookie.split(';')
        const [name, value] = cookieData.split('=')
        
        if (name && value) {
          // Set cookie with proper options for admin dashboard
          nextResponse.cookies.set(name, value, {
            httpOnly: name === 'token' || name === 'refreshToken',
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: name === 'refreshToken' ? 7 * 24 * 60 * 60 : 24 * 60 * 60, // 7 days for refresh, 1 day for access
          })
        }
      })
    }

    return nextResponse
  } catch (error) {
    console.error('Login proxy error:', error)
    return NextResponse.json(
      { success: false, message: 'Authentication service unavailable' },
      { status: 503 }
    )
  }
}