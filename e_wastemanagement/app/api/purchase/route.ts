import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Purchase from '@/models/Purchase';
import '@/models/EWasteItem'; // Import for populate reference
import { jwtVerify } from 'jose';

// Helper function to verify the JWT token
async function verifyToken(request: NextRequest) {
  const token = request.cookies.get('accessToken')?.value;
  
  if (!token) {
    return null;
  }
  
  try {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      console.error("JWT_SECRET is not defined in environment variables");
      return null;
    }
    
    const { payload } = await jwtVerify(
      token,
      new TextEncoder().encode(secret)
    );
    
    return payload;
  } catch (error) {
    console.error('Token verification failed:', error);
    return null;
  }
}

export async function GET(request: NextRequest) {
  try {
    // Verify user is authenticated
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }
    
    const userId = userData.id;
    console.log('User ID from token:', userId); // Debug log
    
    await connectDB();
    
    // Find all purchases for this user
    const purchases = await Purchase.find({ userId })
      .populate('itemId')
      .sort({ createdAt: -1 });
    
    console.log(`Found ${purchases.length} purchases for user ${userId}`); // Debug log
    
    return NextResponse.json({
      items: purchases,
      totalCount: purchases.length
    });
  } catch (error) {
    console.error('Error fetching purchases:', error);
    return NextResponse.json(
      { error: 'Failed to fetch purchases', details: (error as Error).message },
      { status: 500 }
    );
  }
}