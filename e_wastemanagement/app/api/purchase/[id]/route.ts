// app/api/purchase/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Purchase from '@/models/Purchase';
import '@/models/EWasteItem';
import { jwtVerify } from 'jose';

// Force dynamic behavior
export const dynamic = 'force-dynamic';

// Remove the context parameter typing and extract the ID differently
export async function GET(request: NextRequest) {
  try {
    // Extract ID from URL path
    const url = new URL(request.url);
    const purchaseId = url.pathname.split('/').pop();
    
    if (!purchaseId) {
      return NextResponse.json(
        { error: 'Purchase ID is required' },
        { status: 400 }
      );
    }
    
    // Connect to DB
    await connectDB();
    
    // Verify authentication
    const token = request.cookies.get('accessToken')?.value;
    if (!token) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }
    
    // Verify token
    let userData;
    try {
      const secret = process.env.JWT_SECRET;
      if (!secret) {
        return NextResponse.json(
          { error: 'Server configuration error' },
          { status: 500 }
        );
      }
      
      const { payload } = await jwtVerify(
        token,
        new TextEncoder().encode(secret)
      );
      
      userData = payload;
    } catch (error) {
      return NextResponse.json(
        { error: 'Invalid authentication token' },
        { status: 401 }
      );
    }
    
    const userId = userData.id as string;
    
    // Find purchase and check authorization
    const purchase = await Purchase.findById(purchaseId).populate('itemId');
    
    if (!purchase) {
      return NextResponse.json(
        { error: 'Purchase not found' },
        { status: 404 }
      );
    }
    
    // Authorization check
    if (purchase.userId.toString() !== userId.toString() && 
        (purchase.itemId?.sellerId && purchase.itemId.sellerId.toString() !== userId.toString())) {
      return NextResponse.json(
        { error: 'Not authorized to view this purchase' },
        { status: 403 }
      );
    }
    
    // Return formatted response
    return NextResponse.json({
      deliveryAddress: purchase.deliveryAddress,
      googleMapsLink: purchase.googleMapsLink || 
        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(purchase.deliveryAddress)}`
    });
  } catch (error) {
    console.error('Error fetching purchase:', error);
    return NextResponse.json(
      { error: 'Failed to fetch purchase', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}