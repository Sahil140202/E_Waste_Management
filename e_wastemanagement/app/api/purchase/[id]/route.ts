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

// Updated route handler with proper types
export async function GET(
  request: NextRequest,
  context: { params: { id: string } }
) {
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
    const purchaseId = context.params.id;
    
    await connectDB();
    
    // Find purchase by ID and ensure it belongs to the current user
    const purchase = await Purchase.findOne({
      _id: purchaseId,
      userId: userId
    }).populate('itemId');
    
    if (!purchase) {
      return NextResponse.json(
        { error: 'Purchase not found or unauthorized' },
        { status: 404 }
      );
    }
    
    return NextResponse.json(purchase);
  } catch (error) {
    console.error(`Error fetching purchase ${context.params.id}:`, error);
    return NextResponse.json(
      { error: 'Failed to fetch purchase', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}