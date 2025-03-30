// api/purchase/complete-purchase
import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import EWasteItem from '@/models/EWasteItem';
import Purchase from '@/models/Purchase';

export async function POST(request: NextRequest) {
  await connectDB();

  try {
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
    const googleMapsLink = `https://maps.google.com/maps?q=${encodeURIComponent(address)}`;

    // Create a purchase record
    const newPurchase = new Purchase({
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