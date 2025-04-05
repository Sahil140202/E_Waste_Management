import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Purchase from '@/models/Purchase';
import '@/models/EWasteItem'; // Import for populate reference
import { jwtVerify } from 'jose';

// Force dynamic route handling
export const dynamic = 'force-dynamic';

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

// Updated route handler without context param
export async function GET(request: NextRequest) {
  try {
    // Connect to DB first
    await connectDB();
    
    // Verify user is authenticated
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }
    
    const userId = typeof userData.id === 'string' ? userData.id : null;

    if (!userId) {
      return NextResponse.json(
        { error: 'Invalid user ID' },
        { status: 400 }
      );
    }
    
    // Extract ID from URL path instead of using context
    const pathSegments = new URL(request.url).pathname.split('/');
    const purchaseId = pathSegments[pathSegments.length - 1];
    
    await connectDB();
    
    // Find purchase by ID and populate the item data
    const purchase = await Purchase.findById(purchaseId).populate('itemId');
    
    if (!purchase) {
      return NextResponse.json(
        { error: 'Purchase not found' },
        { status: 404 }
      );
    }
    
    // Check if the user is authorized to access this purchase
    // Either they are the buyer or the seller of the item
    if (purchase.userId.toString() !== userId.toString() && 
        (purchase.itemId?.sellerId && purchase.itemId.sellerId.toString() !== userId.toString())) {
      return NextResponse.json(
        { error: 'Not authorized to view this purchase' },
        { status: 403 }
      );
    }
    
    // Format the delivery details to match what the frontend expects
    return NextResponse.json({
      deliveryAddress: purchase.deliveryAddress,
      googleMapsLink: purchase.googleMapsLink || 
        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(purchase.deliveryAddress)}`
    });
  } catch (error) {
    console.error(`Error fetching purchase:`, error);
    return NextResponse.json(
      { error: 'Failed to fetch purchase', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}