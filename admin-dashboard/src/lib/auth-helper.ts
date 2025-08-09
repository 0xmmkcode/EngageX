import { NextRequest } from 'next/server'

export function getAuthHeaders(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  const token = request.cookies.get('token')?.value

  if (!authHeader && !token) {
    return null
  }

  return {
    'Content-Type': 'application/json',
    'Authorization': authHeader || `Bearer ${token}`,
    'Cookie': request.headers.get('cookie') || '',
  }
}

export function isAuthenticated(request: NextRequest): boolean {
  const authHeader = request.headers.get('authorization')
  const token = request.cookies.get('token')?.value
  return !!(authHeader || token)
}