// app/api/auth/me/route.ts
import { NextResponse, NextRequest } from 'next/server';
import { connectDB } from '@/lib/db';
import User from '@/models/User';
import { jwtVerify } from 'jose';

export async function GET(request: NextRequest) {
  await connectDB();
  const token = request.cookies.get('accessToken')?.value;

  if (!token) {
    return NextResponse.json(
      { success: false, message: 'Not authenticated' },
      { status: 401 }
    );
  }

  try {
    const secret = process.env.JWT_SECRET!;
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret));
    
    const user = await User.findById(payload.id).select('-password');
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'User not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: 'Invalid token' },
      { status: 401 }
    );
  }
}