import { NextResponse } from 'next/server';

export async function GET() {
  const response = NextResponse.json({ message: 'Logged out successfully' });

  // Remove cookies server-side
  response.cookies.set('accessToken', '', { expires: new Date(0), path: '/' });
  response.cookies.set('refreshToken', '', { expires: new Date(0), path: '/' });
  response.cookies.set('userId', '', { expires: new Date(0), path: '/' });

  return response;
}
