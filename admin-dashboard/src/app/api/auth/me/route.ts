import { NextRequest, NextResponse } from 'next/server'

const BOT_API_URL = process.env.BOT_API_URL || 'http://localhost:3001'

export async function GET(request: NextRequest) {
  try {
    // Get token from Authorization header or cookie
    const authHeader = request.headers.get('authorization')
    const token = request.cookies.get('token')?.value

    let headers: Record<string, string> = {
      'Content-Type': 'application/json',
    }

    // Add authorization header if available
    if (authHeader) {
      headers['Authorization'] = authHeader
    } else if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    // Forward the request to the bot API
    const response = await fetch(`${BOT_API_URL}/api/auth/me`, {
      method: 'GET',
      headers,
    })

    const data = await response.json()

    return NextResponse.json(data, { status: response.status })
  } catch (error) {
    console.error('Get current user proxy error:', error)
    return NextResponse.json(
      { success: false, message: 'Failed to get user information' },
      { status: 500 }
    )
  }
}