import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import User from '@/models/User';
import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';

export async function POST(request: NextRequest) {
  try {
    await connectDB();
    
    const body = await request.json();
    const { name, email, password, role } = body;
    
    // Check if user already exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return NextResponse.json(
        { success: false, message: 'User already exists' },
        { status: 400 }
      );
    }
    
    // Ensure JWT_SECRET is set
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      console.error("JWT_SECRET is not defined in environment variables");
      return NextResponse.json(
        { success: false, message: 'Server configuration error' },
        { status: 500 }
      );
    }

    // For admin registration, verify the token to ensure the creator is an admin
    let finalRole = role || 'user';
    if (finalRole === 'admin') {
      // Get token from cookies or Authorization header
      const token = request.cookies.get("accessToken")?.value || 
                   request.headers.get('Authorization')?.replace('Bearer ', '');
      
      if (!token) {
        return NextResponse.json(
          { success: false, message: 'Authentication required for admin creation' },
          { status: 401 }
        );
      }

      try {
        // Verify tokens
        const { payload } = await jwtVerify(token, new TextEncoder().encode(secret));
        const creatorRole = payload.role as string;
        
        // Only admins can create other admins
        if (creatorRole !== 'admin') {
          return NextResponse.json(
            { success: false, message: 'Insufficient permissions to create admin accounts' },
            { status: 403 }
          );
        }
      } catch (error) {
        return NextResponse.json(
          { success: false, message: 'Invalid or expired token' },
          { status: 401 }
        );
      }
    } else {
      // For normal user registration, no token verification needed
      finalRole = 'user'; // Force 'user' role regardless of what was submitted
    }
    
    // Create new user
    const user = await User.create({
      name,
      email,
      password, // Password will be hashed via the pre-save hook in the User model
      role: finalRole,
    });

    // Generate JWT token using jose
    const token = await new SignJWT({ 
      id: user._id.toString(), 
      email: user.email,
      role: user.role 
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime('30d')
      .sign(new TextEncoder().encode(secret));

    // Create response with token
    const response = NextResponse.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });

    // Set the cookie manually
    response.headers.set(
      'Set-Cookie',
      `accessToken=${token}; HttpOnly; Secure=${process.env.NODE_ENV === 'production'}; SameSite=Lax; Path=/; Max-Age=${30 * 24 * 60 * 60}`
    );
    
    return response;
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json(
      { success: false, message: 'Server error' },
      { status: 500 }
    );
  }
}