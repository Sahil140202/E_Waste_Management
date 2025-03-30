import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import User from '@/models/User';
import { jwtVerify } from 'jose';

// Helper function to verify JWT token
async function verifyToken(request: NextRequest) {
  let token: string | undefined;

  // First try to get token from Authorization header
  const authHeader = request.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  } 
  // If not found, try to get from cookie
  else {
    const cookie = request.cookies.get('accessToken');
    token = cookie?.value;
  }

  if (!token) {
    throw new Error('Unauthorized: No token provided');
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET not defined');
  }

  const { payload } = await jwtVerify(token, new TextEncoder().encode(secret));
  return payload;
}

// GET - Get current user information
export async function GET(request: NextRequest) {
  try {
    await connectDB();
    
    // Verify token and get user payload
    const payload: any = await verifyToken(request);
    if (!payload || !payload.id) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    // Get current user data
    const user = await User.findById(payload.id).select('-password');
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'User not found' },
        { status: 404 }
      );
    }
    
    // Transform user data to consistent format
    const transformedUser = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      isDisabled: user.isDisabled,
      createdAt: user.createdAt,
      department: user.department,
      lastLogin: user.lastLogin
    };
    
    return NextResponse.json({ success: true, data: transformedUser });
  } catch (error) {
    console.error('Error fetching current user:', error);
    return NextResponse.json(
      { success: false, message: 'Server error' },
      { status: 500 }
    );
  }
}