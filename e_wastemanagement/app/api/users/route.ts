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

// Check if user has admin role
function isAdmin(payload: any) {
  return payload?.role === 'admin';
}

// GET - Get all users (admin only) or current user
export async function GET(request: NextRequest) {
  try {
    await connectDB();
    
    // Verify token and get user payload
    const payload: any = await verifyToken(request);
    if (!payload) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    // Get query parameters
    const url = new URL(request.url);
    const userId = url.searchParams.get('id');
    
    // If userId is provided, get specific user
    if (userId) {
      // Only allow admin to access other users or users to access their own data
      if (!isAdmin(payload) && payload.id !== userId) {
        return NextResponse.json(
          { success: false, message: 'Access denied' },
          { status: 403 }
        );
      }
      
      // const user = await User.findById(userId).select('-password');
      // if (!user) {
      //   return NextResponse.json(
      //     { success: false, message: 'User not found' },
      //     { status: 404 }
      //   );
      // }
      const user = await User.findById(userId).select('-password');
      if (!user) {
        return NextResponse.json(
          { success: false, message: 'User not found' },
          { status: 404 }
        );
      }
      
      const transformedUser = {
        id: user._id.toString(), // Convert ObjectId to string
        name: user.name,
        email: user.email,
        role: user.role,
        isDisabled: user.isDisabled,
        createdAt: user.createdAt,
        department: user.department,
        lastLogin: user.lastLogin
      };
      
      return NextResponse.json({ success: true, data: transformedUser });
    }
    
    // Get all users (admin only)
    if (!isAdmin(payload)) {
      // Non-admin users can only access their own data
      const user = await User.findById(payload.id).select('-password');
      return NextResponse.json({ success: true, data: user });
    }
    
    // Admin can get all users
    const users = await User.find().select('-password');
    const transformedUsers = users.map(user => ({
      id: user._id.toString(), // Convert ObjectId to string
      name: user.name,
      email: user.email,
      role: user.role,
      isDisabled: user.isDisabled,
      createdAt: user.createdAt,
      department: user.department,
      lastLogin: user.lastLogin
    }));
    
    return NextResponse.json({ success: true, data: transformedUsers });
  } catch (error) {
    console.error('Error fetching users:', error);
    return NextResponse.json(
      { success: false, message: 'Server error' },
      { status: 500 }
    );
  }
}

// POST - Create a new user (admin only)
export async function POST(request: NextRequest) {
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
    
    // Only admin can create users through this endpoint
    if (!isAdmin(payload)) {
      return NextResponse.json(
        { success: false, message: 'Access denied' },
        { status: 403 }
      );
    }
    
    const body = await request.json();
    const { name, email, password, role = 'user' } = body;
    
    // Check if user already exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return NextResponse.json(
        { success: false, message: 'User with this email already exists' },
        { status: 400 }
      );
    }
    
    // Create new user
    const user = await User.create({
      name,
      email,
      password,
      role,
      isDisabled: false // Add isDisabled field with default value false
    });
    
    // Don't return password in response
    const userData = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isDisabled: user.isDisabled,
      createdAt: user.createdAt
    };
    
    return NextResponse.json(
      { success: true, message: 'User created successfully', data: userData },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating user:', error);
    
    // Handle validation errors
    if (error instanceof Error && 'errors' in (error as any)) {
      const errorMessage = Object.values((error as any).errors)
        .map((err: any) => err.message)
        .join(', ');
      
      return NextResponse.json(
        { success: false, message: errorMessage },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { success: false, message: 'Server error' },
      { status: 500 }
    );
  }
}

// PUT - Update a user
export async function PUT(request: NextRequest) {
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
    
    const body = await request.json();
    const { id, name, email, role, password } = body;
    
    // Check if user exists
    const user = await User.findById(id);
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'User not found' },
        { status: 404 }
      );
    }
    
    // Only admin can update other users or change role
    // Regular users can only update their own profile
    if (!isAdmin(payload) && (payload.id !== id || body.role)) {
      return NextResponse.json(
        { success: false, message: 'Access denied' },
        { status: 403 }
      );
    }
    
    // Update user fields
    if (name) user.name = name;
    if (email) user.email = email;
    if (password) user.password = password; // Will be hashed by the pre-save hook
    
    // Only admin can change role
    if (role && isAdmin(payload)) {
      user.role = role;
    }
    
    await user.save();
    
    // Don't return password in response
    const userData = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isDisabled: user.isDisabled,
      createdAt: user.createdAt
    };
    
    return NextResponse.json({
      success: true,
      message: 'User updated successfully',
      data: userData
    });
  } catch (error) {
    console.error('Error updating user:', error);
    
    // Handle validation errors
    if (error instanceof Error && 'errors' in (error as any)) {
      const errorMessage = Object.values((error as any).errors)
        .map((err: any) => err.message)
        .join(', ');
      
      return NextResponse.json(
        { success: false, message: errorMessage },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { success: false, message: 'Server error' },
      { status: 500 }
    );
  }
}

// DELETE - Delete a user (admin only)
export async function DELETE(request: NextRequest) {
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
    
    // Only admin can delete users
    if (!isAdmin(payload)) {
      return NextResponse.json(
        { success: false, message: 'Access denied' },
        { status: 403 }
      );
    }
    
    // Get user ID from URL
    const url = new URL(request.url);
    const userId = url.searchParams.get('id');
    
    if (!userId) {
      return NextResponse.json(
        { success: false, message: 'User ID is required' },
        { status: 400 }
      );
    }
    
    // Delete user
    const user = await User.findByIdAndDelete(userId);
    
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'User not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting user:', error);
    return NextResponse.json(
      { success: false, message: 'Server error' },
      { status: 500 }
    );
  }
}