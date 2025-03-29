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

// PATCH - Disable/Enable a user (admin only)
export async function PATCH(request: NextRequest) {
  try {
    await connectDB();
    
    // Verify token and get user payload
    const payload = await verifyToken(request);
    if (!payload) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    // Only admin can disable/enable users
    if (payload.role !== 'admin') {
      return NextResponse.json(
        { success: false, message: 'Access denied' },
        { status: 403 }
      );
    }
    
    const body = await request.json();
    console.log("Backend received:", body);
    const { id, isDisabled } = body;
    
    if (id === undefined || isDisabled === undefined) {
      return NextResponse.json(
        { success: false, message: 'User ID and isDisabled status are required' },
        { status: 400 }
      );
    }
    
    // Update user's disabled status
    const user = await User.findById(id);
    
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'User not found' },
        { status: 404 }
      );
    }
    
    // Don't allow disabling admins
    if (user.role === 'admin' && isDisabled) {
      return NextResponse.json(
        { success: false, message: 'Cannot disable admin accounts' },
        { status: 403 }
      );
    }
    
    user.isDisabled = isDisabled;
    await user.save();
    
    return NextResponse.json({
      success: true,
      message: `User ${isDisabled ? 'disabled' : 'enabled'} successfully`,
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isDisabled: user.isDisabled
      }
    });
  } catch (error) {
    console.error('Error disabling/enabling user:', error);
    return NextResponse.json(
      { success: false, message: 'Server error' },
      { status: 500 }
    );
  }
}