// api/purchase/complete-purchase
import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import EWasteItem from '@/models/EWasteItem';
import Purchase from '@/models/Purchase';
import { jwtVerify } from 'jose';

export async function POST(request: NextRequest) {
  await connectDB();

  try {
    // Verify and decode the JWT to get the userId
    const userId = await verifyToken(request);

    const body = await request.json();
    const { 
      paymentIntentId, 
      itemId, 
      quantity, 
      totalPrice, 
      customerInfo 
    } = body;

    // Generate an order ID
    const orderId = `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    // Create a Google Maps link
    const address = customerInfo.address;
    const googleMapsLink = `https://maps.google.com/?q=${encodeURIComponent(address)}`;

    // Create a purchase record
    const newPurchase = new Purchase({
      userId, // Add the userId here
      itemId,
      quantity,
      totalPrice,
      customerInfo,
      paymentInfo: {
        paymentId: paymentIntentId,
        orderId: orderId,
        method: 'stripe'
      },
      status: 'COMPLETED',
      deliveryAddress: address,
      googleMapsLink: googleMapsLink
    });

    await newPurchase.save();

    // Update the item status to 'sold' and store the purchase ID
    await EWasteItem.findByIdAndUpdate(
      itemId,
      { 
        $set: { 
          status: 'sold', 
          purchaseId: newPurchase._id // Store the purchase ID
        } 
      }
    );

    return NextResponse.json({ 
      success: true, 
      message: 'Purchase completed successfully',
      purchaseId: newPurchase._id,
      orderId: orderId,
      deliveryAddress: address,
      googleMapsLink: googleMapsLink
    }, { status: 200 });
  } catch (error) {
    console.error('Error completing purchase:', error);
    return NextResponse.json({ 
      success: false,
      error: 'Failed to complete purchase',
      message: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}

// Helper function to verify and decode JWT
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
  return payload.id as string;
}